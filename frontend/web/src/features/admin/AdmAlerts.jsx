import React, {useCallback, useEffect, useState} from 'react';
import {request} from '../administration/http';
import {ClientPage, EmptyState} from '../client/ui';
import Icon from '../panel/icons';
import {minutesLabel} from './homeFormat';
import {INTERVENTIONS, INTERVENTION_MIN, agoLabel, intervene, plural} from './operations';
import ReasonDialog from './ReasonDialog';
import './admin.css';

/**
 * Alertas operativas (Fase A3, D-118): lista priorizada del servidor con la acción directa de cada alerta.
 * Revisión del #70: nivel («Urgente», «Atención», «Seguimiento»), tiempos legibles y detalle del servicio.
 * Segunda revisión: 4 tarjetas de resumen por tipo que filtran; grupos plegables; filas compactas en una línea (ícono,
 * título, detalle, tiempo y acciones) con el color de la prioridad solo en el borde izquierdo y en la etiqueta; ícono
 * propio en cada acción y «Ver las N restantes» desde la sexta alerta de un grupo.
 */
const LEVELS = {urgent: ['danger', 'Urgente'], attention: ['warning', 'Atención'], follow_up: ['info', 'Seguimiento']};
const VISIBLE = 5;

/** Grupos en orden de prioridad: el pendiente por vencer y el que espera son las dos formas de «Sin técnico». */
const GROUPS = [
  {key: 'unassigned', title: 'Sin técnico', icon: 'search', tone: 'amber', types: ['pending_expiring', 'unassigned']},
  {key: 'expired_chain', title: 'Rondas vencidas', icon: 'alert', tone: 'orange', types: ['expired_chain']},
  {key: 'iot_unattended', title: 'Sensores con falla', icon: 'sensor', tone: 'rose', types: ['iot_unattended']},
  {key: 'low_performance', title: 'Desempeño bajo', icon: 'chart', tone: 'blue', types: ['low_performance']},
];

const service = item => {
  const parts = [`N.º ${item.request_id}`];
  if (item.request) parts.push(item.request.specialty, item.request.district);
  if (item.rounds_without_acceptance) parts.push(`${plural(item.rounds_without_acceptance, 'ronda', 'rondas')} sin aceptar`);
  return parts.join(' · ');
};

/** Ícono, título, detalle y tiempo de cada tipo. */
const TYPES = {
  pending_expiring: {icon: 'clock', title: () => 'Pendiente de 24 h por vencer', detail: service, time: item => `vence en ${minutesLabel(item.minutes)}`},
  unassigned: {icon: 'search', title: () => 'Sin técnico asignado', detail: service, time: item => agoLabel(item.minutes)},
  expired_chain: {icon: 'alert', title: item => `${item.rounds} rondas seguidas sin aceptación`, detail: service, time: () => ''},
  iot_unattended: {icon: 'sensor', title: () => 'Falla de sensor sin atender',
    detail: item => [item.device, item.message].filter(Boolean).join(' · ') || `Alerta del sensor N.º ${item.alert_id}, sin solicitud`,
    time: item => agoLabel(item.minutes)},
  low_performance: {icon: 'chart', title: item => `Desempeño bajo: ${item.technician.name}`,
    detail: item => `${item.offers} ofertas · ${plural(item.accepted, 'aceptada', 'aceptadas')} · ${plural(item.expired, 'vencida', 'vencidas')}`,
    time: item => `últimos ${item.days ?? 30} días`},
};

function Actions({item, navigate, onRematch}) {
  const primary = 'adm-btn adm-btn-primary adm-btn-compact';
  const secondary = 'adm-btn adm-btn-secondary adm-btn-compact';
  return <div className="adm-alert-actions">
    {item.actions.includes('rematch') && <button type="button" className={primary} aria-label={`Reenviar la solicitud ${item.request_id}`}
      onClick={() => onRematch(item.request_id)}><Icon name="bolt"/>Reenviar</button>}
    {item.actions.includes('iot') && <button type="button" className={primary} onClick={() => navigate('iot')}><Icon name="sensor"/>Ver sensores</button>}
    {item.actions.includes('review') && <button type="button" className={primary} aria-label={`Revisar el desempeño de ${item.technician.name}`}
      onClick={() => navigate('performance', {technician: item.technician.id})}><Icon name="profile"/>Revisar</button>}
    {item.actions.includes('open') && <button type="button" className={secondary} aria-label={`Ver la solicitud ${item.request_id}`}
      onClick={() => navigate('requests', {request: item.request_id})}>Ver</button>}
  </div>;
}

function Alert({item, navigate, onRematch}) {
  const type = TYPES[item.type];
  const [tone, label] = LEVELS[item.level] || LEVELS.attention;
  return <li className="adm-alert" data-tone={tone} data-level={item.level}>
    <span className="adm-alert-icon" aria-hidden="true"><Icon name={type.icon}/></span>
    <strong className="adm-alert-title">{type.title(item)}</strong>
    <span className="adm-level" data-tone={tone}>{label}</span>
    <span className="adm-alert-detail">{type.detail(item)}</span>
    <span className="adm-alert-time">{type.time(item)}</span>
    <Actions item={item} navigate={navigate} onRematch={onRematch}/>
  </li>;
}

function Group({group, items, navigate, onRematch}) {
  const [open, setOpen] = useState(true);
  const [all, setAll] = useState(false);
  const id = `adm-alert-group-${group.key}`;
  const shown = all ? items : items.slice(0, VISIBLE);
  return <section className="adm-alert-group" aria-label={group.title}>
    <h3><button type="button" className="adm-group-toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
      <span className="adm-icon-circle" data-tone={group.tone} aria-hidden="true"><Icon name={group.icon}/></span>
      <span>{group.title}</span><span className="adm-live-count" aria-hidden="true">{items.length}</span>
      <span className="adm-group-chevron" aria-hidden="true"><Icon name="chevron"/></span>
    </button></h3>
    <div id={id} hidden={!open}>
      <ol className="adm-alert-list" aria-label={`Alertas: ${group.title}`}>
        {shown.map(item => <Alert key={`${item.type}-${item.request_id ?? item.alert_id ?? item.technician?.id}`} item={item} navigate={navigate} onRematch={onRematch}/>)}
      </ol>
      {items.length > VISIBLE && !all && <button type="button" className="adm-btn adm-btn-ghost adm-more" onClick={() => setAll(true)}>
        Ver las {items.length - VISIBLE} restantes</button>}
    </div>
  </section>;
}

export default function AdmAlerts({navigate}) {
  const [state, setState] = useState({loading: true, data: null, error: ''});
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState('');
  const [filter, setFilter] = useState('');
  const load = useCallback(() => {
    setState(current => ({...current, loading: true, error: ''}));
    request('/admin/alerts').then(result => setState({loading: false, data: result.data, error: ''}))
      .catch(failure => setState({loading: false, data: null, error: failure.message}));
  }, []);
  useEffect(load, [load]);
  async function confirm(reason) {
    setDialog(current => ({...current, busy: true, error: ''}));
    try {
      const {data} = await request(`/admin/requests/${dialog.id}`);
      await intervene(dialog.id, 'rematch', reason, data.request.version);
      setNotice(INTERVENTIONS.rematch.done);
      setDialog(null);
      load();
    } catch (failure) {
      setDialog(current => ({...current, busy: false, error: failure.message}));
    }
  }
  const data = state.data;
  const items = (data?.items || []).filter(item => TYPES[item.type]);
  const groups = GROUPS.map(group => ({group, items: items.filter(item => group.types.includes(item.type))}));
  const shown = groups.filter(({group, items: list}) => list.length && (!filter || group.key === filter));
  return <ClientPage id="adm-alerts" icon="alert" tone="rose" title="Alertas operativas" className="adm-page adm-alerts"
    intro="Lo que necesita atención ahora, en orden de prioridad.">
    {notice && <p className="adm-notice" role="status"><Icon name="check"/>{notice}</p>}
    {state.error && <p className="error" role="alert">{state.error} <button type="button" className="text-button" onClick={load}>Reintentar</button></p>}
    {state.loading && !data && <p className="muted">Cargando las alertas…</p>}
    {data && !data.available && <p className="adm-note" role="note"><Icon name="info"/>
      Las reglas vigentes no traen los umbrales de las alertas (llegan con la versión 4). No mostramos alertas inventadas.</p>}
    {data?.available && items.length === 0 && <EmptyState icon="check" tone="green" title="Todo en orden" text="No hay alertas operativas por ahora."/>}
    {items.length > 0 && <>
      <div className="adm-alert-summary" role="group" aria-label="Filtrar alertas">
        {groups.map(({group, items: list}) => <button key={group.key} type="button" className="adm-summary-card" data-tone={group.tone}
          aria-pressed={filter === group.key} aria-label={`${group.title} (${list.length})`} onClick={() => setFilter(filter === group.key ? '' : group.key)}>
          <span className="adm-icon-circle" data-tone={group.tone} aria-hidden="true"><Icon name={group.icon}/></span>
          <strong>{list.length}</strong><span>{group.title}</span>
        </button>)}
      </div>
      {filter && <button type="button" className="adm-btn adm-btn-ghost" onClick={() => setFilter('')}><Icon name="close"/>Ver todas ({items.length})</button>}
      {shown.length === 0 && <p className="muted">No hay alertas de este tipo.</p>}
      {shown.map(({group, items: list}) => <Group key={group.key} group={group} items={list} navigate={navigate} onRematch={id => setDialog({id})}/>)}
    </>}
    {dialog && <ReasonDialog title={INTERVENTIONS.rematch.title(dialog.id)} description={INTERVENTIONS.rematch.description}
      confirmLabel={INTERVENTIONS.rematch.confirm} minLength={INTERVENTION_MIN} busy={dialog.busy} error={dialog.error}
      onCancel={() => setDialog(null)} onConfirm={confirm}/>}
  </ClientPage>;
}
