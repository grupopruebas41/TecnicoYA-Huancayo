// S07-TC-270 a 279 · Fase A4 del panel del administrador (Personas): Usuarios con barra de filtros, chips por rol, orden
// del servidor, tabla que pasa a tarjetas y detalle con pestañas y teléfono enmascarado (D-127); Verificación con bandeja
// por pestañas, vista previa segura y nota de 10 a 500 caracteres; Desempeño de técnicos (D-126, umbrales de D-118).
import React from 'react';
import {afterEach, beforeEach, expect, test, vi} from 'vitest';
import {cleanup, fireEvent, render, screen, waitFor, within} from '@testing-library/react';
import UsersAdmin from './UsersAdmin';
import AdmVerification from './AdmVerification';
import AdmPerformance from './AdmPerformance';
import {fetchBlob, request} from '../administration/http';

vi.mock('../administration/http', () => ({request: vi.fn(), fetchBlob: vi.fn(), download: vi.fn(), serverNow: () => Date.now()}));

const NOW = new Date('2026-12-01T15:00:00.000Z');
const person = (overrides = {}) => ({id: 21, name: 'Rosa Huamán', given_names: 'Rosa', family_names: 'Huamán', email: 'rosa@example.test',
  phone_masked: '••• ••• 321', role: 'client', status: 'active', plan: 'premium', district: {id: 1, name: 'Huancayo'},
  created_at: '2026-11-20T15:00:00.000Z', version: 2, ...overrides});
const usersPage = (items = [person(), person({id: 22, name: 'Luis Rojas', role: 'technician', plan: null, status: 'blocked', email: 'luis@example.test'})]) =>
  ({data: {items, page: 1, per_page: 20, total: 45, role_counts: {client: 30, technician: 12, admin: 3}}});
const detail = (overrides = {}) => ({user: person(overrides), client: overrides.role === 'technician' ? null : {client_type: 'household', business_name: null, plan: 'premium'},
  technician: overrides.role === 'technician' ? {id: 9, status: 'active', verification_status: 'approved', experience_years: 4} : null,
  requests: [], audit: []});
const paged = items => ({data: {items, page: 1, per_page: 10, total: items.length}});

const queueItem = (overrides = {}) => ({id: 31, user_id: 61, display_name: 'Técnico Antiguo', status: 'pending_verification', verification_status: 'pending',
  experience_years: 5, district: 'Huancayo', documents_count: 2, waiting_since: '2026-11-28T15:00:00.000Z', last_review_reason: null, version: 3, ...overrides});
const queue = (items, counts = {pending: 2, observed: 1, approved: 4}) => ({data: {items, tab_counts: counts}});
const card = (overrides = {}) => ({id: 31, display_name: 'Técnico Antiguo', bio: 'Redes y cableado (sintético).', experience_years: 5,
  status: 'pending_verification', verification_status: 'pending', version: 3,
  checklist: {'teléfono': true, 'servicios con tarifa': true, 'zona de atención': true, 'experiencia declarada': true, 'evidencia documental': true},
  services: [{subcategory_id: 1, subcategory_name: 'Redes', reference_fee: '70.00'}], districts: [{id: 1, name: 'Huancayo'}],
  documents: [
    {id: 7, document_type: 'Documento de identidad', review_status: 'pending', mime_type: 'image/png', byte_size: 30044,
      preview_url: 'http://api.test/api/v1/admin/technicians/31/documents/7/preview'},
    {id: 8, document_type: 'Certificado o constancia técnica', review_status: 'pending', mime_type: 'application/pdf', byte_size: 900,
      preview_url: 'http://api.test/api/v1/admin/technicians/31/documents/8/preview'}],
  reviews: [], ...overrides});

const performance = (items) => ({data: {days: 30, thresholds: {min_offers: 5, acceptance_percent: 40, expired_offers: 3}, items,
  generated_at: '2026-12-01T15:00:00.000Z'}});
const metric = (overrides = {}) => ({technician_id: 9, user_id: 61, name: 'Técnico Bueno', status: 'active', offers: 5, accepted: 4, acceptance_percent: 80,
  avg_response_minutes: 6, expired: 0, cancellations: 2, completed: 2, alert: false, alert_reasons: [], ...overrides});

let routes;
let calls;
beforeEach(() => {
  vi.useFakeTimers({shouldAdvanceTime: true, now: NOW});
  routes = {};
  calls = [];
  request.mockImplementation(async (path, body, method) => {
    calls.push({path, body, method});
    const key = Object.keys(routes).sort((a, b) => b.length - a.length).find(prefix => path === prefix || path.startsWith(`${prefix}?`));
    if (key) return routes[key](path, body, method);
    if (path === '/catalog/districts') return {data: [{id: 1, name: 'Huancayo'}, {id: 2, name: 'El Tambo'}]};
    if (path === '/catalog/specialties') return {data: []};
    return {data: []};
  });
  vi.stubGlobal('URL', Object.assign(URL, {createObjectURL: vi.fn(() => 'blob:vista-previa'), revokeObjectURL: vi.fn()}));
});
afterEach(() => { cleanup(); vi.resetAllMocks(); vi.useRealTimers(); vi.unstubAllGlobals(); });
const last = prefix => calls.filter(call => call.path.startsWith(prefix)).at(-1)?.path;

test('S07-TC-270 Usuarios lleva el total en el título, chips por rol con contador, filtros de plan, estado y distrito, y ordena en el servidor', async () => {
  routes['/admin/users'] = () => usersPage();
  render(<UsersAdmin currentUserId={7}/>);
  expect(await screen.findByRole('heading', {name: 'Usuarios · 45'})).toBeInTheDocument();
  const chips = screen.getByRole('group', {name: 'Filtrar por rol'});
  expect(within(chips).getAllByRole('button').map(button => button.textContent)).toEqual(['Todos (45)', 'Clientes (30)', 'Técnicos (12)', 'Administradores (3)']);
  const table = screen.getByRole('table', {name: 'Usuarios (45)'});
  const rosa = within(table).getByText('Rosa Huamán').closest('tr');
  expect(within(rosa).getByText('Premium')).toBeInTheDocument();
  expect(within(rosa).getByText('Activo').closest('.adm-status')).toHaveAttribute('data-tone', 'success');
  expect(within(rosa).getByText('Activo').closest('.adm-status').querySelector('svg')).not.toBeNull();
  expect(within(table).getByText('Bloqueado').closest('.adm-status')).toHaveAttribute('data-tone', 'danger');
  expect([...table.querySelectorAll('tbody tr:first-child td')].map(cell => cell.dataset.label)).toEqual(['Nombre', 'Rol', 'Estado', 'Plan', 'Distrito', 'Alta', 'Acciones']);
  expect(table.textContent).not.toContain('987654321');

  fireEvent.click(within(chips).getByRole('button', {name: 'Técnicos (12)'}));
  await waitFor(() => expect(last('/admin/users')).toBe('/admin/users?role=technician&page=1&per_page=20'));
  fireEvent.change(screen.getByLabelText('Plan'), {target: {value: 'premium'}});
  fireEvent.change(screen.getByLabelText('Estado'), {target: {value: 'blocked'}});
  fireEvent.change(screen.getByLabelText('Distrito'), {target: {value: '2'}});
  await waitFor(() => expect(last('/admin/users')).toBe('/admin/users?role=technician&status=blocked&plan=premium&district_id=2&page=1&per_page=20'));
  fireEvent.click(screen.getByRole('button', {name: 'Nombre'}));
  await waitFor(() => expect(last('/admin/users')).toContain('sort=name&dir=asc'));
  expect(screen.getByRole('columnheader', {name: /Nombre/})).toHaveAttribute('aria-sort', 'ascending');
  fireEvent.click(screen.getByRole('button', {name: 'Nombre'}));
  await waitFor(() => expect(last('/admin/users')).toContain('sort=name&dir=desc'));
  fireEvent.click(screen.getByRole('button', {name: 'Limpiar filtros'}));
  await waitFor(() => expect(last('/admin/users')).toBe('/admin/users?page=1&per_page=20'));
  fireEvent.click(screen.getByRole('button', {name: 'Siguiente'}));
  await waitFor(() => expect(last('/admin/users')).toContain('page=2'));
});

test('S07-TC-271 el detalle tiene pestañas con teclado; Datos enmascara el teléfono y «Mostrar» lo pide aparte [D-127]', async () => {
  routes['/admin/users'] = () => usersPage();
  routes['/admin/users/21'] = () => ({data: detail()});
  routes['/admin/users/21/phone-reveal'] = () => ({data: {phone: '987654321'}});
  routes['/admin/users/21/activity'] = () => paged([{action: 'auth.password_changed', occurred_at: '2026-11-30T15:00:00.000Z'}]);
  routes['/admin/users/21/requests'] = () => paged([{id: 5, status: 'completed', subcategory: 'Redes', district: 'Huancayo', created_at: '2026-11-29T15:00:00.000Z'}]);
  routes['/admin/users/21/audit'] = () => paged([{action: 'user.blocked', reason: 'Reportes repetidos (sintético).', actor: 'Ana Quispe', occurred_at: '2026-11-28T15:00:00.000Z'}]);
  render(<UsersAdmin currentUserId={7} intent={{user: 21}}/>);
  const tabs = await screen.findByRole('tablist', {name: 'Secciones del usuario'});
  expect(within(tabs).getAllByRole('tab').map(tab => tab.textContent)).toEqual(['Datos', 'Actividad', 'Solicitudes', 'Auditoría']);
  const data = screen.getByRole('tabpanel', {name: 'Datos'});
  expect(within(data).getByText('••• ••• 321')).toBeInTheDocument();
  expect(data).not.toHaveTextContent('Dirección');
  fireEvent.click(within(data).getByRole('button', {name: 'Mostrar el teléfono'}));
  expect(await within(data).findByText('987654321')).toBeInTheDocument();
  expect(calls.find(call => call.path === '/admin/users/21/phone-reveal')).toMatchObject({method: 'POST'});
  expect(within(data).queryByRole('button', {name: 'Mostrar el teléfono'})).not.toBeInTheDocument();

  const first = within(tabs).getByRole('tab', {name: 'Datos'});
  first.focus();
  fireEvent.keyDown(first, {key: 'ArrowRight'});
  expect(within(tabs).getByRole('tab', {name: 'Actividad'})).toHaveFocus();
  expect(within(tabs).getByRole('tab', {name: 'Actividad'})).toHaveAttribute('aria-selected', 'true');
  expect(await screen.findByRole('tabpanel', {name: 'Actividad'})).toHaveTextContent('Contraseña cambiada');
  fireEvent.keyDown(within(tabs).getByRole('tab', {name: 'Actividad'}), {key: 'End'});
  expect(await screen.findByRole('tabpanel', {name: 'Auditoría'})).toHaveTextContent('Reportes repetidos (sintético).');
  fireEvent.click(within(tabs).getByRole('tab', {name: 'Solicitudes'}));
  expect(await screen.findByRole('tabpanel', {name: 'Solicitudes'})).toHaveTextContent('N.º 5');
});

test('S07-TC-272 un técnico muestra la pestaña Ofertas con su tiempo de respuesta; un error de «Mostrar» se avisa sin revelar nada', async () => {
  routes['/admin/users/22'] = () => ({data: detail({id: 22, name: 'Luis Rojas', role: 'technician', plan: null})});
  routes['/admin/users/22/phone-reveal'] = () => { throw Object.assign(new Error('No tienes permiso para realizar esta acción.'), {status: 403}); };
  routes['/admin/users/22/offers'] = () => paged([{id: 3, request_id: 5, status: 'accepted', subcategory: 'Redes', district: 'Huancayo',
    available_at: '2026-11-30T15:00:00.000Z', responded_at: '2026-11-30T15:06:00.000Z', response_minutes: 6}]);
  routes['/admin/users'] = () => usersPage();
  render(<UsersAdmin currentUserId={7} intent={{user: 22}}/>);
  const tabs = await screen.findByRole('tablist', {name: 'Secciones del usuario'});
  expect(within(tabs).getAllByRole('tab').map(tab => tab.textContent)).toEqual(['Datos', 'Actividad', 'Ofertas', 'Auditoría']);
  fireEvent.click(screen.getByRole('button', {name: 'Mostrar el teléfono'}));
  expect(await screen.findByRole('alert')).toHaveTextContent('No tienes permiso para realizar esta acción.');
  expect(screen.getByText('••• ••• 321')).toBeInTheDocument();
  fireEvent.click(within(tabs).getByRole('tab', {name: 'Ofertas'}));
  const panel = await screen.findByRole('tabpanel', {name: 'Ofertas'});
  expect(await within(panel).findByText('Aceptada')).toBeInTheDocument();
  expect(panel).toHaveTextContent('Respondió en 6 min');
});

test('S07-TC-273 editar deja el teléfono vacío para no cambiarlo y no muestra la dirección actual [D-127]', async () => {
  const sent = [];
  routes['/admin/users/21'] = (path, body, method) => { if (method) { sent.push(body); return {data: person({version: 3})}; } return {data: detail()}; };
  routes['/admin/users'] = () => usersPage();
  render(<UsersAdmin currentUserId={7} intent={{user: 21}}/>);
  fireEvent.click(await screen.findByRole('button', {name: 'Editar'}));
  const phone = await screen.findByLabelText('Teléfono');
  expect(phone).toHaveValue('');
  expect(screen.getByText('Termina en 321. Déjalo vacío para no cambiarlo.')).toBeInTheDocument();
  expect(screen.getByLabelText('Dirección de referencia (opcional)')).toHaveValue('');
  fireEvent.change(screen.getByLabelText('Apellidos'), {target: {value: 'Huamán Soto'}});
  fireEvent.change(screen.getByLabelText('Motivo (queda en la auditoría)'), {target: {value: 'Corrigió su apellido.'}});
  fireEvent.click(screen.getByRole('button', {name: 'Guardar cambios'}));
  await waitFor(() => expect(sent[0]).toEqual({family_names: 'Huamán Soto', reason: 'Corrigió su apellido.', expected_version: 2}));

  fireEvent.click(await screen.findByRole('button', {name: 'Editar'}));
  fireEvent.change(await screen.findByLabelText('Teléfono'), {target: {value: '81234'}});
  fireEvent.change(screen.getByLabelText('Motivo (queda en la auditoría)'), {target: {value: 'Nuevo número.'}});
  fireEvent.click(screen.getByRole('button', {name: 'Guardar cambios'}));
  expect(await screen.findByText('El teléfono debe tener 9 dígitos y empezar en 9.')).toBeInTheDocument();
  expect(sent).toHaveLength(1);
});

test('S07-TC-274 Verificación tiene pestañas con contador, ordena por antigüedad y dice cuánto espera cada técnico', async () => {
  routes['/admin/technicians'] = path => (path.includes('tab=observed')
    ? queue([queueItem({id: 33, display_name: 'Técnica Observada', verification_status: 'rejected', last_review_reason: 'Foto ilegible (sintético).',
      waiting_since: '2026-11-30T15:00:00.000Z'})])
    : queue([queueItem(), queueItem({id: 32, display_name: 'Técnica Reciente', waiting_since: '2026-12-01T10:00:00.000Z'})]));
  render(<AdmVerification/>);
  const tabs = await screen.findByRole('tablist', {name: 'Bandeja de verificación'});
  await waitFor(() => expect(within(tabs).getAllByRole('tab').map(tab => tab.textContent)).toEqual(['Por revisar2', 'Observados1', 'Aprobados4']));
  expect(last('/admin/technicians')).toBe('/admin/technicians?tab=pending');
  const cards = screen.getAllByRole('button', {name: /^Revisar a /});
  expect(cards.map(button => button.getAttribute('aria-label'))).toEqual(['Revisar a Técnico Antiguo', 'Revisar a Técnica Reciente']);
  expect(cards[0]).toHaveTextContent('Esperando hace 3 días');
  expect(cards[1]).toHaveTextContent('Esperando hace 5 h');
  fireEvent.click(within(tabs).getByRole('tab', {name: /Observados/}));
  await waitFor(() => expect(last('/admin/technicians')).toBe('/admin/technicians?tab=observed'));
  expect(await screen.findByRole('button', {name: 'Revisar a Técnica Observada'})).toHaveTextContent('Foto ilegible (sintético).');
});

test('S07-TC-275 la vista previa pide el documento con la sesión y lo muestra en <img> o en un marco, sin enlaces de descarga', async () => {
  routes['/admin/technicians'] = () => queue([queueItem()]);
  routes['/admin/technicians/31'] = () => ({data: card()});
  fetchBlob.mockImplementation(async path => (path.endsWith('/8/preview') ? new Blob(['%PDF'], {type: 'application/pdf'}) : new Blob(['png'], {type: 'image/png'})));
  render(<AdmVerification/>);
  fireEvent.click(await screen.findByRole('button', {name: 'Revisar a Técnico Antiguo'}));
  const docs = await screen.findByRole('region', {name: 'Documentos'});
  expect(docs.querySelector('a[href]')).toBeNull();
  expect(docs).toHaveTextContent('Solo tú lo ves y cada vista queda en la auditoría.');
  fireEvent.click(within(docs).getByRole('button', {name: 'Ver Documento de identidad'}));
  expect(await within(docs).findByRole('img', {name: 'Vista previa: Documento de identidad'})).toHaveAttribute('src', 'blob:vista-previa');
  expect(fetchBlob).toHaveBeenCalledWith('/admin/technicians/31/documents/7/preview');
  fireEvent.click(within(docs).getByRole('button', {name: 'Ver Certificado o constancia técnica'}));
  const frame = await within(docs).findByTitle('Vista previa: Certificado o constancia técnica');
  expect(frame.tagName).toBe('IFRAME');
  expect(frame).toHaveAttribute('src', 'blob:vista-previa');
  expect(URL.revokeObjectURL).toHaveBeenCalled();
});

test('S07-TC-276 aprobar u observar exige una nota de 10 a 500 caracteres, avisa el resultado y actualiza contadores y menú', async () => {
  let reviewed = null;
  let counts = {pending: 2, observed: 1, approved: 4};
  routes['/admin/technicians'] = () => queue(reviewed ? [] : [queueItem()], counts);
  routes['/admin/technicians/31'] = () => ({data: card()});
  routes['/admin/technicians/31/reviews'] = (path, body) => {
    if (body.reason.startsWith('Conflicto')) throw Object.assign(new Error('La información cambió. Actualiza y vuelve a intentarlo.'), {status: 409});
    reviewed = body; counts = {pending: 1, observed: 2, approved: 4}; return {data: {id: 1}};
  };
  const onResolved = vi.fn();
  render(<AdmVerification onResolved={onResolved}/>);
  fireEvent.click(await screen.findByRole('button', {name: 'Revisar a Técnico Antiguo'}));
  fireEvent.click(await screen.findByRole('button', {name: 'Observar'}));
  let dialog = screen.getByRole('dialog', {name: 'Observar a Técnico Antiguo'});
  fireEvent.change(within(dialog).getByLabelText('Nota para el técnico (queda en la auditoría)'), {target: {value: 'Muy corta'}});
  fireEvent.click(within(dialog).getByRole('button', {name: 'Observar'}));
  expect(within(dialog).getByText('Escribe la nota (al menos 10 caracteres).')).toBeInTheDocument();
  expect(within(dialog).getByLabelText('Nota para el técnico (queda en la auditoría)')).toHaveAttribute('maxLength', '500');
  fireEvent.change(within(dialog).getByLabelText('Nota para el técnico (queda en la auditoría)'), {target: {value: 'Conflicto de versión sintético.'}});
  fireEvent.click(within(dialog).getByRole('button', {name: 'Observar'}));
  expect(await within(dialog).findByRole('alert')).toHaveTextContent('La información cambió.');
  fireEvent.change(within(dialog).getByLabelText('Nota para el técnico (queda en la auditoría)'), {target: {value: '  La foto del certificado no se lee.  '}});
  fireEvent.click(within(dialog).getByRole('button', {name: 'Observar'}));
  await waitFor(() => expect(reviewed).toEqual({decision: 'reject', reason: 'La foto del certificado no se lee.', expected_version: 3}));
  expect(await screen.findByRole('status')).toHaveTextContent('Observamos a Técnico Antiguo y le avisamos.');
  expect(onResolved).toHaveBeenCalledTimes(1);
  const tabs = screen.getByRole('tablist', {name: 'Bandeja de verificación'});
  await waitFor(() => expect(within(tabs).getByRole('tab', {name: /Por revisar/})).toHaveTextContent('Por revisar1'));
  dialog = screen.queryByRole('dialog');
  expect(dialog).toBeNull();
});

test('S07-TC-277 en Aprobados se suspende y se reactiva con motivo y confirmación', async () => {
  let status = 'active';
  routes['/admin/technicians'] = () => queue([queueItem({verification_status: 'approved', status})], {pending: 0, observed: 0, approved: 1});
  routes['/admin/technicians/31'] = () => ({data: card({verification_status: 'approved', status})});
  routes['/admin/technicians/31/suspension'] = (path, body) => { status = 'suspended'; return {data: {id: 31, status, version: 4, sent: body}}; };
  render(<AdmVerification/>);
  const tabs = await screen.findByRole('tablist', {name: 'Bandeja de verificación'});
  fireEvent.click(within(tabs).getByRole('tab', {name: /Aprobados/}));
  fireEvent.click(await screen.findByRole('button', {name: 'Revisar a Técnico Antiguo'}));
  expect(screen.queryByRole('button', {name: 'Aprobar'})).not.toBeInTheDocument();
  fireEvent.click(await screen.findByRole('button', {name: 'Suspender'}));
  const dialog = screen.getByRole('dialog', {name: 'Suspender a Técnico Antiguo'});
  fireEvent.change(within(dialog).getByLabelText('Motivo (queda en la auditoría)'), {target: {value: 'Ofertas vencidas repetidas (sintético).'}});
  fireEvent.click(within(dialog).getByRole('button', {name: 'Suspender'}));
  await waitFor(() => expect(calls.find(call => call.path === '/admin/technicians/31/suspension')?.body)
    .toEqual({reason: 'Ofertas vencidas repetidas (sintético).', expected_version: 3}));
  expect(await screen.findByRole('status')).toHaveTextContent('Suspendimos a Técnico Antiguo. Sus sesiones se cerraron.');
  expect(await screen.findByRole('button', {name: 'Reactivar'})).toBeInTheDocument();
});

test('S07-TC-278 Desempeño muestra las métricas, la señal con ícono y texto, «—» sin datos y aclara que las cancelaciones no cuentan [D-126]', async () => {
  routes['/admin/technicians/performance'] = () => performance([
    metric(),
    metric({technician_id: 10, user_id: 62, name: 'Técnico Bajo', offers: 5, accepted: 1, acceptance_percent: 20, avg_response_minutes: 3.5, expired: 2,
      cancellations: 0, completed: 1, alert: true, alert_reasons: ['acceptance']}),
    metric({technician_id: 11, user_id: 63, name: 'Técnico Nuevo', offers: 0, accepted: 0, acceptance_percent: null, avg_response_minutes: null,
      expired: 0, cancellations: 0, completed: 0})]);
  const navigate = vi.fn();
  render(<AdmPerformance navigate={navigate}/>);
  const table = await screen.findByRole('table', {name: 'Desempeño de técnicos (3)'});
  expect(screen.getByRole('note')).toHaveTextContent('Las cancelaciones son solo informativas: no cuentan para la señal.');
  const low = within(table).getByText('Técnico Bajo').closest('tr');
  expect(within(low).getByText('Desempeño bajo').closest('.adm-status')).toHaveAttribute('data-tone', 'warning');
  expect(within(low).getByText('Desempeño bajo').closest('.adm-status').querySelector('svg')).not.toBeNull();
  expect(low).toHaveTextContent('20 %');
  expect(low).toHaveTextContent('1 de 5');
  expect(low).toHaveTextContent('3.5 min'); // es-PE usa punto decimal
  expect(within(low).getByText('Aceptación menor al 40 %')).toBeInTheDocument();
  const quiet = within(table).getByText('Técnico Nuevo').closest('tr');
  expect(within(quiet).getAllByText('—').length).toBeGreaterThanOrEqual(2);
  expect(within(quiet).getByText('Sin datos')).toBeInTheDocument();
  expect(within(table).getByRole('columnheader', {name: /Cancelaciones/})).toHaveTextContent('Solo informativa');
  fireEvent.click(within(low).getByRole('button', {name: 'Ver el perfil de Técnico Bajo'}));
  expect(navigate).toHaveBeenCalledWith('users', {user: 62});
});

test('S07-TC-279 Desempeño filtra solo las alertas, ordena en el servidor y tiene estado vacío y error con reintento', async () => {
  let fail = true;
  routes['/admin/technicians/performance'] = path => {
    if (fail) { fail = false; throw new Error('El servicio no está disponible. Inténtalo nuevamente más tarde.'); }
    return performance(path.includes('alert=1') ? [] : [metric()]);
  };
  render(<AdmPerformance navigate={vi.fn()}/>);
  expect(await screen.findByRole('alert')).toHaveTextContent('El servicio no está disponible.');
  fireEvent.click(screen.getByRole('button', {name: 'Reintentar'}));
  expect(await screen.findByRole('table', {name: 'Desempeño de técnicos (1)'})).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', {name: 'Aceptación'}));
  await waitFor(() => expect(last('/admin/technicians/performance')).toBe('/admin/technicians/performance?sort=acceptance&dir=desc'));
  fireEvent.click(screen.getByRole('button', {name: 'Solo con desempeño bajo'}));
  await waitFor(() => expect(last('/admin/technicians/performance')).toContain('alert=1'));
  expect(screen.getByRole('button', {name: 'Solo con desempeño bajo'})).toHaveAttribute('aria-pressed', 'true');
  expect(await screen.findByText('Ningún técnico tiene desempeño bajo en los últimos 30 días.')).toBeInTheDocument();
});
