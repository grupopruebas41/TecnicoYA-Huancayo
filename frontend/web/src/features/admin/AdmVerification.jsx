import React, {useCallback, useEffect, useRef, useState} from 'react';
import {fetchBlob, request} from '../administration/http';
import ReasonDialog from './ReasonDialog';
import {agoLabel} from './operations';
import {TabPanel, Tabs, TechnicianStatus, initials, listOf} from './people';
import {ClientPage, EmptyState} from '../client/ui';
import Icon from '../panel/icons';

/**
 * Verificación de técnicos, Fase A4: bandeja con pestañas Por revisar, Observados y Aprobados (con su contador), de la
 * espera más larga a la más corta; ficha con requisitos, servicios, zonas y documentos con vista previa segura (se pide con
 * la sesión y se muestra con una URL local: imágenes en <img>, PDF en un marco; sin enlaces de descarga); aprobar u observar
 * con nota de 10 a 500 caracteres; suspender y reactivar a los aprobados con motivo. Al resolver se actualizan los
 * contadores de la bandeja y del menú (onResolved).
 */
const TABS = [['pending', 'Por revisar'], ['observed', 'Observados'], ['approved', 'Aprobados']];
const SINCE = {pending: 'Esperando', observed: 'Observado', approved: 'Aprobado'};
const EMPTY = {pending: 'No hay técnicos por revisar.', observed: 'No hay técnicos observados.', approved: 'Todavía no hay técnicos aprobados.'};
const NOTE_MIN = 10;
const minutesSince = value => Math.max(0, Math.floor((Date.now() - Date.parse(value)) / 60000));
const kb = bytes => `${Math.max(1, Math.round(bytes / 1024))} KB`;

const DECISIONS = {
  approve: {open: 'Aprobar', title: name => `Aprobar a ${name}`, confirm: 'Aprobar', danger: false,
    description: 'El técnico queda activo y verificado y empieza a recibir ofertas. Le avisamos con tu nota.', done: name => `Aprobamos a ${name} y le avisamos.`},
  reject: {open: 'Observar', title: name => `Observar a ${name}`, confirm: 'Observar', danger: true,
    description: 'El técnico sigue sin recibir ofertas y ve tu nota para corregir lo que falta.', done: name => `Observamos a ${name} y le avisamos.`},
};
const STATUS_ACTIONS = {
  active: {open: 'Suspender', path: 'suspension', title: name => `Suspender a ${name}`, confirm: 'Suspender', danger: true,
    description: 'El técnico deja de recibir ofertas y se cierran sus sesiones. Sus trabajos en curso siguen (D-32).',
    done: name => `Suspendimos a ${name}. Sus sesiones se cerraron.`},
  suspended: {open: 'Reactivar', path: 'reactivation', title: name => `Reactivar a ${name}`, confirm: 'Reactivar', danger: false,
    description: 'El técnico vuelve a recibir ofertas.', done: name => `Reactivamos a ${name}.`},
};

/** Vista previa de un documento: se pide al abrirla y la URL local se libera al cerrarla o al cambiar de documento. */
function Preview({technicianId, document}) {
  const [state, setState] = useState({url: null, error: ''});
  useEffect(() => {
    let url = null;
    let active = true;
    fetchBlob(`/admin/technicians/${technicianId}/documents/${document.id}/preview`)
      .then(blob => { url = URL.createObjectURL(blob); if (active) setState({url, error: ''}); })
      .catch(failure => { if (active) setState({url: null, error: failure.message}); });
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [technicianId, document.id]);
  if (state.error) return <p className="error" role="alert">{state.error}</p>;
  if (!state.url) return <p className="muted" aria-busy="true">Cargando la vista previa…</p>;
  const label = `Vista previa: ${document.document_type}`;
  return document.mime_type === 'application/pdf'
    ? <iframe className="adm-preview-frame" src={state.url} title={label}/>
    : <img className="adm-preview-image" src={state.url} alt={label}/>;
}

function Review({technician, onBack, onDone}) {
  const [state, setState] = useState({data: null, error: ''});
  const [viewing, setViewing] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const load = useCallback(() => request(`/admin/technicians/${technician.id}`)
    .then(result => setState({data: result.data, error: ''})).catch(failure => setState({data: null, error: failure.message})), [technician.id]);
  useEffect(() => { load(); }, [load]);
  const data = state.data;
  const name = data?.display_name || technician.display_name;

  async function confirm(reason) {
    setBusy(true); setError('');
    try {
      if (dialog.kind === 'decision') {
        await request(`/admin/technicians/${technician.id}/reviews`, {decision: dialog.key, reason, expected_version: data.version});
        setDialog(null);
        onDone(DECISIONS[dialog.key].done(name));
        return;
      }
      const spec = STATUS_ACTIONS[data.status];
      await request(`/admin/technicians/${technician.id}/${spec.path}`, {reason, expected_version: data.version});
      setDialog(null);
      setNotice(spec.done(name));
      await load();
      onDone(null);
    } catch (failure) {
      setError(failure.fields?.reason?.[0] || failure.message);
    } finally { setBusy(false); }
  }

  const spec = dialog && (dialog.kind === 'decision' ? DECISIONS[dialog.key] : STATUS_ACTIONS[data.status]);
  const statusAction = data && data.verification_status === 'approved' ? STATUS_ACTIONS[data.status] : null;
  return <section className="adm-review" aria-label={`Revisión de ${name}`}>
    <button type="button" className="adm-btn adm-btn-ghost" onClick={onBack}>← Volver a la bandeja</button>
    {state.error && <p className="error" role="alert">{state.error}</p>}
    {!data && !state.error && <p className="muted" aria-busy="true">Cargando la ficha…</p>}
    {notice && <p className="adm-notice" role="status"><Icon name="check"/>{notice}</p>}
    {data && <>
      <header className="adm-card adm-user-head">
        <span className="adm-avatar is-large" aria-hidden="true">{initials(name)}</span>
        <div className="adm-user-summary">
          <h3>{name}</h3>
          <p className="adm-user-meta"><TechnicianStatus status={data.status}/><span>{data.experience_years ?? '—'} años de experiencia</span></p>
        </div>
        <div className="adm-request-actions" role="group" aria-label="Decisión de la verificación">
          {data.verification_status === 'pending' && Object.entries(DECISIONS).map(([key, item]) => <button key={key} type="button"
            className={'adm-btn adm-btn-compact ' + (key === 'approve' ? 'adm-btn-primary' : 'adm-btn-danger')}
            onClick={() => { setError(''); setDialog({kind: 'decision', key}); }}><Icon name={key === 'approve' ? 'check' : 'flag'}/>{item.open}</button>)}
          {statusAction && <button type="button" className={'adm-btn adm-btn-compact ' + (statusAction.danger ? 'adm-btn-danger' : 'adm-btn-primary')}
            onClick={() => { setError(''); setNotice(''); setDialog({kind: 'status'}); }}><Icon name={statusAction.danger ? 'lock' : 'check'}/>{statusAction.open}</button>}
        </div>
      </header>
      <div className="adm-request-grid">
        <section className="adm-card" aria-labelledby="adm-review-checklist">
          <h3 id="adm-review-checklist">Requisitos</h3>
          <ul className="adm-checklist">{Object.entries(data.checklist || {}).map(([item, ok]) => <li key={item}>
            <span className="adm-status" data-tone={ok ? 'success' : 'warning'}><Icon name={ok ? 'check' : 'alert'}/>{ok ? 'Completo' : 'Falta'}</span>
            <span>{item.charAt(0).toUpperCase() + item.slice(1)}</span></li>)}</ul>
        </section>
        <section className="adm-card" aria-labelledby="adm-review-services">
          <h3 id="adm-review-services">Servicios y zonas</h3>
          {data.bio && <p>{data.bio}</p>}
          <ul className="adm-plain-list">{(data.services || []).map(service => <li key={service.subcategory_id}>
            {service.subcategory_name} · S/ {service.reference_fee}</li>)}</ul>
          <p className="muted">{data.districts?.map(district => district.name).join(', ') || 'Sin zona declarada.'}</p>
        </section>
      </div>
      <section className="adm-card adm-documents" aria-labelledby="adm-review-documents">
        <h3 id="adm-review-documents">Documentos</h3>
        <p className="adm-note"><Icon name="lock"/>Solo tú lo ves y cada vista queda en la auditoría.</p>
        {!data.documents?.length ? <p className="adm-empty-small">El técnico todavía no subió documentos.</p>
          : <ul className="adm-document-list">{data.documents.map(document => <li key={document.id}>
            <span className="adm-icon-circle" data-tone="teal" aria-hidden="true"><Icon name={document.mime_type === 'application/pdf' ? 'book' : 'image'}/></span>
            <span><strong>{document.document_type}</strong><small>{document.mime_type === 'application/pdf' ? 'PDF' : 'Imagen'}{document.byte_size ? ` · ${kb(document.byte_size)}` : ''}</small></span>
            <button type="button" className="adm-btn adm-btn-secondary adm-btn-compact" aria-pressed={viewing?.id === document.id}
              aria-label={`Ver ${document.document_type}`} onClick={() => setViewing(viewing?.id === document.id ? null : document)}>
              <Icon name="search"/>{viewing?.id === document.id ? 'Ocultar' : 'Ver'}</button>
          </li>)}</ul>}
        {viewing && <div className="adm-preview"><Preview key={viewing.id} technicianId={technician.id} document={viewing}/></div>}
      </section>
      {data.reviews?.length > 0 && <section className="adm-card" aria-labelledby="adm-review-history">
        <h3 id="adm-review-history">Revisiones anteriores</h3>
        <ol className="adm-history">{data.reviews.map((review, index) => <li key={index}>
          <strong>{review.decision === 'reject' ? 'Observado' : 'Aprobado'}</strong><span className="muted">{agoLabel(minutesSince(review.reviewed_at))}</span>
          <p>{review.reason}</p></li>)}</ol>
      </section>}
    </>}
    {dialog && <ReasonDialog title={spec.title(name)} description={spec.description} confirmLabel={spec.confirm} danger={spec.danger}
      minLength={dialog.kind === 'decision' ? NOTE_MIN : 5} busy={busy} error={error}
      label={dialog.kind === 'decision' ? 'Nota para el técnico (queda en la auditoría)' : 'Motivo (queda en la auditoría)'}
      noun={dialog.kind === 'decision' ? 'la nota' : 'el motivo'} onCancel={() => { setDialog(null); setError(''); }} onConfirm={confirm}/>}
  </section>;
}

export default function AdmVerification({onResolved}) {
  const [tab, setTab] = useState('pending');
  const [state, setState] = useState({loading: true, data: null, error: ''});
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState('');
  const latest = useRef(0);
  const load = useCallback(() => {
    const ticket = ++latest.current;
    setState(current => ({...current, loading: true, error: ''}));
    request(`/admin/technicians?tab=${tab}`)
      .then(result => { if (ticket === latest.current) setState({loading: false, data: listOf(result.data), error: ''}); })
      .catch(failure => { if (ticket === latest.current) setState({loading: false, data: null, error: failure.message}); });
  }, [tab]);
  useEffect(() => { load(); }, [load]);
  const counts = state.data?.tab_counts;
  const done = message => {
    load();
    onResolved?.();
    if (message) { setNotice(message); setSelected(null); }
  };
  return <ClientPage id="adm-verification" icon="verify" tone="green" title="Verificación de técnicos" className="adm-page adm-verification"
    intro="Revisa los documentos y aprueba u observa con una nota para el técnico.">
    {selected ? <Review technician={selected} onBack={() => setSelected(null)} onDone={done}/> : <>
      {notice && <p className="adm-notice" role="status"><Icon name="check"/>{notice}</p>}
      <Tabs label="Bandeja de verificación" idPrefix="adm-verification" current={tab}
        tabs={TABS.map(([id, label]) => ({id, label, count: counts ? counts[id] : null}))} onChange={value => { setTab(value); setNotice(''); }}/>
      <TabPanel idPrefix="adm-verification" id={tab}>
        {state.error && <p className="error" role="alert">{state.error}</p>}
        {state.data && (!state.data.items.length
          ? <EmptyState icon="verify" tone="green" title={EMPTY[tab]}/>
          : <ul className="adm-queue">{state.data.items.map(item => <li key={item.id}>
            <button type="button" className="adm-queue-card" aria-label={`Revisar a ${item.display_name}`} onClick={() => { setNotice(''); setSelected(item); }}>
              <span className="adm-avatar" aria-hidden="true">{initials(item.display_name)}</span>
              <span className="adm-queue-main">
                <strong>{item.display_name}</strong>
                <small>{item.district || 'Sin distrito'} · {item.experience_years ?? '—'} años · {item.documents_count} {item.documents_count === 1 ? 'documento' : 'documentos'}</small>
                {item.last_review_reason && tab === 'observed' && <small className="adm-queue-note">{item.last_review_reason}</small>}
              </span>
              <span className="adm-queue-side">
                {tab === 'approved' ? <TechnicianStatus status={item.status}/> : null}
                <span className="adm-queue-time"><Icon name="clock"/>{SINCE[tab]} {agoLabel(minutesSince(item.waiting_since))}</span>
              </span>
            </button>
          </li>)}</ul>)}
      </TabPanel>
    </>}
  </ClientPage>;
}
