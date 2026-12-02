import {apiMessage} from './labels';
let serverOffset = 0;
export const serverNow = () => Date.now() + serverOffset;
const origin = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status, fields, code) {
    super(message);
    this.status = status;
    this.fields = fields === undefined ? {} : fields;
    this.code = code;
  }
}

async function send(path, options = {}) {
  let response;
  try {
    response = await fetch(`${origin}${path}`, {
      credentials: 'include', signal: AbortSignal.timeout(15000), ...options,
      headers: {Accept: 'application/json', ...options.headers},
    });
  } catch {
    throw new ApiError('No pudimos confirmar el resultado. Revisa tu conexión y consulta el estado antes de repetir la operación.', 0);
  }
  if (response.status === 204) return null;
  const body = await response.json().catch(() => null);
  const timestamp = Date.parse(body?.meta?.server_time);
  if (Number.isFinite(timestamp)) serverOffset = timestamp - Date.now();
  if (!response.ok) { const reference = body?.meta?.request_id; throw new ApiError(apiMessage(body?.error?.message || body?.message || statusMessage(response.status)) + (reference ? ' Referencia: ' + reference : ''), response.status, body?.error?.fields || body?.errors, body?.error?.code); }
  // Un 200 ilegible no confirma una operación: consultamos el estado sin repetir la escritura.
  // La autenticación de canales usa el contrato nativo de Pusher, sin sobre data.
  if (path === '/api/v1/broadcasting/auth' && typeof body?.auth === 'string') return {data: body};
  if (!body || typeof body !== 'object' || !('data' in body)) throw new ApiError('No pudimos confirmar el resultado. Revisa tu conexión y consulta el estado antes de repetir la operación.', 0);
  return body;
}

function statusMessage(status) {
  const messages = {
    401: 'Tu sesión no está activa. Inicia sesión nuevamente.',
    403: 'No tienes permiso para realizar esta acción.',
    409: 'La información cambió. Actualiza y vuelve a intentarlo.',
    419: 'Tu sesión venció. Actualiza la página e inicia sesión nuevamente.',
    422: 'Revisa los campos indicados.',
    429: 'Hay demasiados intentos. Espera antes de volver a intentarlo.',
  };
  return messages[status] || 'El servicio no está disponible. Inténtalo nuevamente más tarde.';
}

export async function request(path, body, method = body ? 'POST' : 'GET', options = {}) {
  const headers = {...options.headers};
  if (!['GET', 'HEAD'].includes(method)) {
    await send('/sanctum/csrf-cookie');
    const cookie = document.cookie.split('; ').find(item => item.startsWith('XSRF-TOKEN='));
    if (!cookie) throw new ApiError('No se pudo preparar la sesión segura. Permite las cookies y vuelve a intentarlo.', 419);
    headers['X-XSRF-TOKEN'] = decodeURIComponent(cookie.slice('XSRF-TOKEN='.length));
  }
  const multipart = body instanceof FormData;
  if (body !== undefined && !multipart) headers['Content-Type'] = 'application/json';
  return send(`/api/v1${path}`, {method, headers, ...(body !== undefined ? {body: multipart ? body : JSON.stringify(body)} : {})});
}

/**
 * Fase A4 del panel del administrador: pide un archivo con la sesión (streaming autorizado) y lo devuelve como Blob, para
 * mostrarlo con una URL local (vista previa de un documento) sin enlaces de descarga ni URL reutilizables.
 */
export async function fetchBlob(path) {
  let response;
  try {
    response = await fetch(`${origin}/api/v1${path}`, {credentials: 'include', cache: 'no-store', signal: AbortSignal.timeout(30000)});
  } catch {
    throw new ApiError('No pudimos cargar el documento. Revisa tu conexión e inténtalo nuevamente.', 0);
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(apiMessage(body?.error?.message || body?.message || statusMessage(response.status)), response.status);
  }
  return response.blob();
}

/**
 * Fase A3 del panel del administrador: descarga un archivo de la API (por ejemplo el CSV de Solicitudes) con la sesión y
 * lo guarda con el nombre que manda el servidor. Devuelve {truncated} cuando el servidor avisa que cortó el archivo.
 */
export async function download(path, fallbackName) {
  let response;
  try {
    response = await fetch(`${origin}/api/v1${path}`, {credentials: 'include', signal: AbortSignal.timeout(30000), headers: {Accept: 'text/csv, application/json'}});
  } catch {
    throw new ApiError('No pudimos descargar el archivo. Revisa tu conexión e inténtalo nuevamente.', 0);
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const reference = body?.meta?.request_id;
    throw new ApiError(apiMessage(body?.error?.message || body?.message || statusMessage(response.status)) + (reference ? ' Referencia: ' + reference : ''), response.status);
  }
  const name = /filename="?([^";]+)"?/.exec(response.headers.get('Content-Disposition') || '')?.[1] || fallbackName;
  const url = URL.createObjectURL(await response.blob());
  const link = Object.assign(document.createElement('a'), {href: url, download: name});
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return {truncated: response.headers.get('X-Export-Truncated') === '1'};
}

/**
 * Fase T4: sube un archivo a POST /media informando el avance (0 a 100) para la barra de progreso. Usa XMLHttpRequest
 * porque fetch no informa el avance de la subida. Misma sesión, la misma cookie CSRF y los mismos mensajes que request().
 */
export async function uploadWithProgress(form, onProgress = () => {}) {
  await send('/sanctum/csrf-cookie');
  const cookie = document.cookie.split('; ').find(item => item.startsWith('XSRF-TOKEN='));
  if (!cookie) throw new ApiError('No se pudo preparar la sesión segura. Permite las cookies y vuelve a intentarlo.', 419);
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${origin}/api/v1/media`);
    xhr.withCredentials = true;
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.setRequestHeader('X-XSRF-TOKEN', decodeURIComponent(cookie.slice('XSRF-TOKEN='.length)));
    xhr.upload.onprogress = event => { if (event.lengthComputable) onProgress(Math.round(event.loaded / event.total * 100)); };
    xhr.onerror = () => reject(new ApiError('No pudimos subir el archivo. Revisa tu conexión e inténtalo de nuevo.', 0));
    xhr.onload = () => {
      let body = null;
      try { body = JSON.parse(xhr.responseText); } catch { body = null; }
      if (xhr.status >= 200 && xhr.status < 300 && body?.data) { onProgress(100); resolve(body); return; }
      reject(new ApiError(apiMessage(body?.error?.message || body?.message || statusMessage(xhr.status)), xhr.status,
        body?.error?.fields || body?.errors, body?.error?.code));
    };
    xhr.send(form);
  });
}
