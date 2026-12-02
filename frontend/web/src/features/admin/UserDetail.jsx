import React, {useCallback, useEffect, useState} from 'react';
import {request} from '../administration/http';
import ReasonDialog from './ReasonDialog';
import UserForm from './UserForm';
import {ROLE_LABELS, eventLabel, formatDateTime} from './adminRules';
import {OfferStatus, RequestStatus} from './operations';
import {Pager, TabPanel, Tabs, UserStatus, initials, listOf} from './people';
import {ClientPage, EmptyState} from '../client/ui';
import Icon from '../panel/icons';

/** Acciones con motivo (D-85). Cada una dice qué hace antes de confirmarla. */
const ACTIONS = {
  block: {label: 'Bloquear', title: 'Bloquear cuenta', confirm: 'Bloquear', danger: true, path: 'block', method: 'POST',
    description: 'La persona no podrá entrar ni enviar solicitudes, y se cierran sus sesiones. Las atenciones en curso siguen (D-32).', done: 'Cuenta bloqueada.'},
  unblock: {label: 'Desbloquear', title: 'Desbloquear cuenta', confirm: 'Desbloquear', path: 'unblock', method: 'POST',
    description: 'La persona podrá volver a entrar con su contraseña.', done: 'Cuenta desbloqueada.'},
  reset: {label: 'Restablecer acceso', title: 'Restablecer acceso', confirm: 'Restablecer', path: 'access-reset', method: 'POST',
    description: 'Su contraseña deja de funcionar, se cierran sus sesiones y recibe un enlace para elegir una nueva.', done: 'Acceso restablecido: le enviamos el enlace por correo.'},
  sessions: {label: 'Cerrar sesiones', title: 'Cerrar todas las sesiones', confirm: 'Cerrar sesiones', path: 'sessions', method: 'DELETE',
    description: 'Se cierran sus sesiones abiertas en todos los dispositivos. Puede volver a entrar con su contraseña.', done: 'Sesiones cerradas.'},
  activation: {label: 'Reenviar activación', title: 'Reenviar enlace de activación', confirm: 'Reenviar', path: 'activation-link', method: 'POST',
    description: 'Le enviamos un enlace nuevo que vence en 72 horas; el anterior deja de servir.', done: 'Enlace de activación reenviado.', noVersion: true},
  // Fase 6 (D-98): el plan del cliente cambia con motivo y queda en la auditoría; sin pagos.
  premium: {label: 'Activar Premium', title: 'Activar el plan Premium', confirm: 'Activar Premium', path: 'plan', method: 'PATCH', extra: {plan: 'premium'},
    description: 'El cliente verá Mi hogar / Mi negocio: equipos, sensores simulados, alertas, promociones y garantías. No hay cobro.', done: 'Plan Premium activado.'},
  free: {label: 'Volver a Free', title: 'Volver al plan Free', confirm: 'Volver a Free', path: 'plan', method: 'PATCH', extra: {plan: 'free'},
    description: 'El cliente deja de ver Mi hogar / Mi negocio. Sus equipos se conservan.', done: 'El cliente volvió al plan Free.'},
  delete: {label: 'Eliminar', title: 'Eliminar cuenta', confirm: 'Eliminar cuenta', danger: true, method: 'DELETE', word: 'ELIMINAR',
    description: 'Se borran sus datos personales (nombre, correo, teléfono, direcciones) y no podrá entrar. Sus solicitudes se conservan sin datos personales. No se puede deshacer.', done: 'Cuenta eliminada: sus datos personales se anonimizaron.'},
};
const VERIFICATION_LABELS = {pending: 'por revisar', rejected: 'observada', approved: 'aprobada'};
const TAB_PER_PAGE = 10;

function actionsFor(user, client) {
  if (user.status === 'anonymized') return [];
  const actions = ['edit'];
  if (client) actions.push(client.plan === 'premium' ? 'free' : 'premium');
  if (user.status === 'blocked') actions.push('unblock'); else actions.push('block');
  if (user.status === 'pending_activation') actions.push('activation');
  return [...actions, 'reset', 'sessions', 'delete'];
}

/** D-127: el teléfono se ve enmascarado; «Mostrar» lo pide a un endpoint aparte que lo audita y no se guarda en ningún lado. */
function Phone({user}) {
  const [phone, setPhone] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function reveal() {
    setBusy(true); setError('');
    try { setPhone((await request(`/admin/users/${user.id}/phone-reveal`, {}, 'POST')).data.phone || '—'); }
    catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }
  if (!user.phone_masked) return <dd>—</dd>;
  return <dd className="adm-phone">
    <span>{phone ?? user.phone_masked}</span>
    {phone === null && <button type="button" className="adm-btn adm-btn-ghost adm-btn-compact" aria-label="Mostrar el teléfono" disabled={busy}
      aria-busy={busy} onClick={reveal}><Icon name="search"/>Mostrar</button>}
    {phone === null && !error && <small className="muted">Al mostrarlo queda en la auditoría.</small>}
    {error && <span className="error" role="alert">{error}</span>}
  </dd>;
}

/** Pestaña paginada que se carga al abrirla. */
function HistoryTab({path, empty, render}) {
  const [page, setPage] = useState(1);
  const [state, setState] = useState({loading: true, data: null, error: ''});
  useEffect(() => {
    let active = true;
    setState(current => ({...current, loading: true, error: ''}));
    request(`${path}?page=${page}&per_page=${TAB_PER_PAGE}`)
      .then(result => { if (active) setState({loading: false, data: listOf(result.data), error: ''}); })
      .catch(failure => { if (active) setState({loading: false, data: null, error: failure.message}); });
    return () => { active = false; };
  }, [path, page]);
  if (state.error) return <p className="error" role="alert">{state.error}</p>;
  if (!state.data) return <p className="muted" aria-busy="true">Cargando…</p>;
  if (!state.data.items.length) return <p className="adm-empty-small">{empty}</p>;
  return <>
    <ol className="adm-history">{state.data.items.map((item, index) => <li key={item.id ?? index}>{render(item)}</li>)}</ol>
    <Pager label="Páginas de la pestaña" page={page} total={state.data.total} perPage={TAB_PER_PAGE} noun="registros" onPage={setPage}/>
  </>;
}

export default function UserDetail({id, currentUserId, notice: initialNotice = '', onBack}) {
  const [state, setState] = useState({loading: true, data: null, error: ''});
  const [editing, setEditing] = useState(false);
  const [action, setAction] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(initialNotice);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('data');
  const load = useCallback(() => {
    setState(current => ({...current, loading: true}));
    return request(`/admin/users/${id}`).then(result => setState({loading: false, data: result.data, error: ''}))
      .catch(failure => setState({loading: false, data: null, error: failure.message}));
  }, [id]);
  useEffect(() => { load(); }, [load]);
  const data = state.data;
  const own = data?.user.id === currentUserId;

  async function run(reason) {
    const spec = ACTIONS[action];
    setBusy(true); setError('');
    try {
      const body = {reason, ...(!spec.noVersion && {expected_version: data.user.version}), ...(spec.word ? {confirmation: spec.word} : {}), ...(spec.extra || {})};
      await request(`/admin/users/${id}${spec.path ? `/${spec.path}` : ''}`, body, spec.method);
      setAction(null); setNotice(spec.done);
      await load();
    } catch (failure) {
      setError(failure.message);
    } finally { setBusy(false); }
  }

  const user = data?.user;
  const tabs = user ? [{id: 'data', label: 'Datos'}, {id: 'activity', label: 'Actividad'},
    ...(data.client ? [{id: 'requests', label: 'Solicitudes'}] : []), ...(data.technician ? [{id: 'offers', label: 'Ofertas'}] : []),
    {id: 'audit', label: 'Auditoría'}] : [];
  const prefix = `adm-user-${id}`;
  return <ClientPage id="adm-user" icon="profile" tone="blue" title={user ? user.name : 'Usuario'} className="adm-page adm-user"
    actions={<button type="button" className="adm-btn adm-btn-ghost" onClick={onBack}>← Volver a usuarios</button>}>
    {state.loading && !data && <p className="muted" aria-busy="true">Cargando usuario…</p>}
    {state.error && <p className="error" role="alert">{state.error}</p>}
    {data && (editing
      ? <section className="adm-card"><UserForm user={user} profile={data.client} onCancel={() => setEditing(false)}
        onSaved={async message => { setEditing(false); setNotice(message); await load(); }}/></section>
      : <>
        <header className="adm-card adm-user-head">
          <span className="adm-avatar is-large" aria-hidden="true">{initials(user.name)}</span>
          <div className="adm-user-summary">
            <p className="adm-user-meta"><span>{ROLE_LABELS[user.role]}</span><UserStatus status={user.status}/>
              {data.client && <span className="adm-status" data-tone={data.client.plan === 'premium' ? 'info' : 'slate'}>
                <Icon name="star"/>{data.client.plan === 'premium' ? 'Premium' : 'Free'}</span>}</p>
            <p className="muted">{user.email} · {user.district?.name || 'Sin distrito'}</p>
          </div>
          <div className="adm-request-actions" role="group" aria-label="Acciones de la cuenta">
            {actionsFor(user, data.client).map(name => <button key={name} type="button"
              className={'adm-btn adm-btn-compact ' + (name === 'delete' || name === 'block' ? 'adm-btn-danger' : 'adm-btn-secondary')}
              disabled={own && name !== 'edit'} aria-describedby={own && name !== 'edit' ? 'admin-own-reason' : undefined}
              onClick={() => { setNotice(''); setError(''); if (name === 'edit') setEditing(true); else setAction(name); }}>
              {name === 'edit' ? 'Editar' : ACTIONS[name].label}</button>)}
          </div>
          {own && <p id="admin-own-reason" className="muted">Es tu propia cuenta: estas acciones se hacen desde Mi perfil.</p>}
        </header>
        {notice && <p className="adm-notice" role="status"><Icon name="check"/>{notice}</p>}
        {!action && error && <p className="error" role="alert">{error}</p>}
        <section className="adm-card adm-user-tabs">
          <Tabs label="Secciones del usuario" tabs={tabs} current={tab} onChange={setTab} idPrefix={prefix}/>
          <TabPanel idPrefix={prefix} id={tab}>
            {tab === 'data' && <dl className="adm-data adm-data-grid">
              <div><dt>Correo</dt><dd>{user.email}</dd></div>
              <div><dt>Teléfono</dt><Phone key={user.version} user={user}/></div>
              <div><dt>Distrito</dt><dd>{user.district?.name || '—'}</dd></div>
              <div><dt>Alta</dt><dd>{formatDateTime(user.created_at)}</dd></div>
              {data.client && <div><dt>Plan</dt><dd>{data.client.plan === 'premium' ? `Premium${data.client.plan_since ? ` desde ${formatDateTime(data.client.plan_since)}` : ''}` : 'Free'}</dd></div>}
              {data.client && <div><dt>Tipo de cliente</dt><dd>{data.client.client_type === 'mype' ? `MYPE${data.client.business_name ? ` · ${data.client.business_name}` : ''}` : 'Hogar'}</dd></div>}
              {data.technician && <div><dt>Técnico</dt><dd>{data.technician.experience_years} años de experiencia · verificación {VERIFICATION_LABELS[data.technician.verification_status] || data.technician.verification_status}</dd></div>}
            </dl>}
            {tab === 'activity' && <HistoryTab path={`/admin/users/${id}/activity`} empty="Sin actividad registrada de esta cuenta."
              render={item => <><strong>{eventLabel(item.action)}</strong><span className="muted">{formatDateTime(item.occurred_at)}</span></>}/>}
            {tab === 'requests' && <HistoryTab path={`/admin/users/${id}/requests`} empty="Este cliente todavía no tiene solicitudes."
              render={item => <><strong>N.º {item.id} · {item.subcategory}</strong><span className="muted">{item.district} · {formatDateTime(item.created_at)}</span>
                <RequestStatus status={item.status}/></>}/>}
            {tab === 'offers' && <HistoryTab path={`/admin/users/${id}/offers`} empty="Este técnico todavía no recibió ofertas."
              render={item => <><strong>Solicitud N.º {item.request_id} · {item.subcategory}</strong>
                <span className="muted">{item.district} · {formatDateTime(item.available_at)}{item.response_minutes !== null ? ` · Respondió en ${item.response_minutes} min` : ''}</span>
                <OfferStatus status={item.status}/></>}/>}
            {tab === 'audit' && <HistoryTab path={`/admin/users/${id}/audit`} empty="Sin acciones registradas sobre esta cuenta."
              render={item => <><strong>{eventLabel(item.action)}</strong>
                <span className="muted">{formatDateTime(item.occurred_at)}{item.actor ? ` · ${item.actor}` : ''}</span>
                {item.reason && <p>{item.reason}</p>}</>}/>}
          </TabPanel>
        </section>
      </>)}
    {!data && !state.loading && !state.error && <EmptyState icon="users" tone="blue" title="No encontramos este usuario."/>}
    {action && <ReasonDialog danger={ACTIONS[action].danger} word={ACTIONS[action].word} title={ACTIONS[action].title} description={ACTIONS[action].description}
      confirmLabel={ACTIONS[action].confirm} busy={busy} error={error} onCancel={() => { setAction(null); setError(''); }} onConfirm={run}/>}
  </ClientPage>;
}
