import React, {useCallback, useEffect, useRef, useState} from 'react';
import {request} from '../administration/http';
import {useRealtimeResource} from '../realtime/Realtime';
import {EmptyState, ClientPage} from '../client/ui';
import Icon from '../panel/icons';
import {minutesLabel, shortDateTime} from './homeFormat';
import {SPECIALTY_ICONS, agoLabel, plural} from './operations';
import './admin.css';

/**
 * Emparejamiento en vivo (Fase A3): se actualiza con la señal del canal privado admin.matching (Reverb) y, sin conexión
 * en tiempo real, cada 30 s; la cuenta regresiva usa la hora del servidor.
 * Segunda revisión del #70: indicadores con color e ícono y una frase («3 ofertas vencen en los próximos 10 min»);
 * tablero en 3 columnas con contador («Buscando técnico», sin ofertas abiertas; «Ofertas abiertas»; «Pendiente de 24 h»)
 * y una franja de «Vencidas recientes»; tarjetas compactas que abren el detalle con un clic, ordenadas por urgencia, con
 * el mini anillo y su mm:ss; filtros por especialidad y distrito; estado vacío por columna. DEF-86: el pendiente ya
 * vencido va en la franja con «Venció hace X».
 */
const POLL_MS = 30000;
const SOON_SECONDS = 300;
const NEXT_MINUTES = 10;
/** Espera de una solicitud sin ofertas abiertas desde la que se marca (umbral «sin técnico» de D-118, en minutos). */
const LONG_WAIT_MINUTES = 30;
const PENDING_SOON_MINUTES = 120;

const secondsLeft = (iso, now) => Math.max(0, Math.floor((Date.parse(iso) - now) / 1000));
const mmss = seconds => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
const minutesSince = (iso, now) => Math.max(0, Math.floor((now - Date.parse(iso)) / 60000));
const URGENCY = {ok: 'success', soon: 'warning', expired: 'danger'};

/** Mini anillo como el del Inicio del técnico: la parte que queda del plazo de la oferta. */
function MiniRing({seconds, total}) {
  const radius = 15;
  const length = 2 * Math.PI * radius;
  const share = total > 0 ? Math.min(1, seconds / total) : 0;
  return <svg viewBox="0 0 36 36" className="adm-mini-ring" data-tone={seconds === 0 ? 'danger' : seconds < SOON_SECONDS ? 'warning' : 'success'} aria-hidden="true">
    <circle cx="18" cy="18" r={radius} className="adm-mini-ring-track"/>
    <circle cx="18" cy="18" r={radius} className="adm-mini-ring-bar" strokeDasharray={length} strokeDashoffset={length * (1 - share)}/>
  </svg>;
}

function roundLabel({round, open_offers: open}) {
  if (!round) return 'Preparando la primera ronda';
  const parts = [`Ronda ${round.round_no}`, plural(round.open_count ?? open.length, 'oferta abierta', 'ofertas abiertas')];
  if (round.expired_count) parts.push(plural(round.expired_count, 'vencida', 'vencidas'));
  return parts.join(' · ');
}

/** Tarjeta con su urgencia ya calculada: [clave, rótulo, orden (menor = más urgente)]. */
function offerCard(item, now) {
  const first = [...item.open_offers].sort((a, b) => Date.parse(a.expires_at) - Date.parse(b.expires_at))[0];
  const seconds = secondsLeft(first.expires_at, now);
  const total = first.available_at ? Math.max(1, Math.floor((Date.parse(first.expires_at) - Date.parse(first.available_at)) / 1000)) : 600;
  let urgency = ['ok', 'Con tiempo'];
  if (seconds === 0) urgency = ['expired', 'Vencida'];
  else if (seconds < SOON_SECONDS) urgency = ['soon', 'Vence pronto'];
  return {item, urgency, order: seconds, detail: roundLabel(item), timer: {seconds, total}};
}

function searchingCard(item, now) {
  const waiting = minutesSince(item.submitted_at, now);
  return {item, urgency: waiting >= LONG_WAIT_MINUTES ? ['soon', 'Espera larga'] : ['ok', 'Buscando'], order: -waiting, detail: roundLabel(item)};
}

function pendingCard(item, now) {
  const left = Math.ceil((Date.parse(item.pending_expires_at) - now) / 60000);
  let urgency = ['ok', 'En plazo'];
  if (left <= 0) urgency = ['expired', 'Vencida'];
  else if (left <= PENDING_SOON_MINUTES) urgency = ['soon', 'Vence pronto'];
  return {item, urgency, order: left, detail: left > 0 ? `Vence en ${minutesLabel(left)}` : `Venció ${agoLabel(minutesSince(item.pending_expires_at, now))}`};
}

function Card({card, now, navigate}) {
  const {item, urgency: [key, label], detail, timer} = card;
  return <li>
    <button type="button" className="adm-live-card" data-urgency={key} aria-label={`Ver la solicitud ${item.id}`}
      onClick={() => navigate('requests', {request: item.id})}>
      <span className="adm-live-specialty" aria-hidden="true"><Icon name={SPECIALTY_ICONS[item.specialty_code] || 'requests'}/></span>
      <span className="adm-live-main">
        <span className="adm-live-line">
          <strong title={`N.º ${item.id} · ${item.subcategory}`}>N.º {item.id} · {item.subcategory}</strong>
          <span className="adm-level" data-tone={URGENCY[key]}>{label}</span>
        </span>
        <span className="adm-live-meta">
          <span><Icon name="pin"/>{item.district}</span>
          <span><Icon name="clock"/>{agoLabel(minutesSince(item.submitted_at, now))}</span>
          <span className="adm-live-round">{detail}</span>
        </span>
      </span>
      {timer && <span className="adm-live-timer">
        <MiniRing seconds={timer.seconds} total={timer.total}/>
        <span role="timer" aria-label={`Vencimiento de la primera oferta de la solicitud ${item.id}`} className="adm-countdown">
          {timer.seconds === 0 ? 'Venció' : mmss(timer.seconds)}</span>
      </span>}
      <span className="adm-live-go" aria-hidden="true"><Icon name="chevron"/></span>
    </button>
  </li>;
}

function Column({title, icon, tone, cards, empty, now, navigate}) {
  return <section className="adm-card adm-live-column" aria-label={title} data-tone={tone}>
    <h3><span className="adm-icon-circle" data-tone={tone} aria-hidden="true"><Icon name={icon}/></span>{title}
      <span className="adm-live-count" aria-hidden="true">{cards.length}</span></h3>
    {cards.length === 0
      ? <div className="adm-empty-small"><EmptyState icon={icon} tone={tone} title={empty}/></div>
      : <ul className="adm-live-list">{[...cards].sort((a, b) => a.order - b.order).map(card => <Card key={card.item.id} card={card} now={now} navigate={navigate}/>)}</ul>}
  </section>;
}

export default function AdmLive({navigate}) {
  const [state, setState] = useState({data: null, error: ''});
  const [now, setNow] = useState(() => Date.now());
  const [filters, setFilters] = useState({specialty: '', district: ''});
  const skew = useRef(0);
  const load = useCallback(() => request('/admin/matching/live').then(result => {
    skew.current = Date.parse(result.data.server_time) - Date.now();
    setNow(Date.now() + skew.current);
    setState({data: result.data, error: ''});
  }).catch(failure => setState(current => ({...current, error: failure.message}))), []);
  const connected = useRealtimeResource('admin.matching', ['matching.changed'], load);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (connected) return undefined;
    const timer = setInterval(load, POLL_MS);
    return () => clearInterval(timer);
  }, [connected, load]);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now() + skew.current), 1000);
    return () => clearInterval(timer);
  }, []);
  const data = state.data;
  const shown = item => (!filters.specialty || item.specialty === filters.specialty) && (!filters.district || item.district === filters.district);
  const searching = (data?.searching || []).filter(shown);
  const withOffers = searching.filter(item => item.open_offers.length > 0).map(item => offerCard(item, now));
  const withoutOffers = searching.filter(item => item.open_offers.length === 0).map(item => searchingCard(item, now));
  const pending = (data?.pending || []).filter(shown).map(item => pendingCard(item, now));
  const overdue = (data?.pending_overdue || []).filter(shown);
  const expired = data?.expired_offers || [];
  const openOffers = searching.flatMap(item => item.open_offers);
  const soon = openOffers.filter(offer => { const left = secondsLeft(offer.expires_at, now); return left > 0 && left <= NEXT_MINUTES * 60; }).length;
  const options = key => [...new Set([...(data?.searching || []), ...(data?.pending || [])].map(item => item[key]))].sort();
  const kpis = [['search', 'blue', 'Buscando técnico', withoutOffers.length], ['bolt', 'amber', 'Ofertas abiertas', openOffers.length],
    ['clock', 'violet', 'Pendiente de 24 h', pending.length], ['alert', 'rose', 'Vencidas recientes', expired.length + overdue.length]];
  return <ClientPage id="adm-live" icon="bolt" tone="blue" title="Emparejamiento en vivo" className="adm-page adm-live"
    intro="Solicitudes que buscan técnico ahora, con sus ofertas abiertas."
    actions={<p role="status" aria-label="Conexión" className="adm-connection" data-live={connected}>
      <span className="adm-connection-dot" aria-hidden="true"/>{connected ? 'En vivo' : 'Actualiza cada 30 s'}</p>}>
    {state.error && <p className="error" role="alert">{state.error} <button type="button" className="text-button" onClick={load}>Reintentar</button></p>}
    {!data && !state.error && <p className="muted">Cargando el tablero…</p>}
    {data && <>
      <div className="adm-live-summary" role="group" aria-label="Resumen del emparejamiento">
        {kpis.map(([icon, tone, label, value]) => <div key={label} className="adm-kpi" data-tone={tone}>
          <span className="adm-icon-circle" data-tone={tone} aria-hidden="true"><Icon name={icon}/></span>
          <strong>{value}</strong><span>{label}</span>
        </div>)}
      </div>
      <p className="adm-live-phrase" role="note"><Icon name="clock"/>{soon === 0
        ? `Ninguna oferta vence en los próximos ${NEXT_MINUTES} min`
        : `${plural(soon, 'oferta vence', 'ofertas vencen')} en los próximos ${NEXT_MINUTES} min`}</p>
      <div className="adm-filter-controls adm-live-filters" role="group" aria-label="Filtrar el tablero">
        <label><span>Especialidad</span><select value={filters.specialty} onChange={event => setFilters({...filters, specialty: event.target.value})}>
          <option value="">Todas</option>{options('specialty').map(name => <option key={name} value={name}>{name}</option>)}</select></label>
        <label><span>Distrito</span><select value={filters.district} onChange={event => setFilters({...filters, district: event.target.value})}>
          <option value="">Todos</option>{options('district').map(name => <option key={name} value={name}>{name}</option>)}</select></label>
      </div>
      <div className="adm-live-board">
        <Column title="Buscando técnico" icon="search" tone="blue" cards={withoutOffers} empty="Nadie espera sin ofertas." now={now} navigate={navigate}/>
        <Column title="Ofertas abiertas" icon="bolt" tone="amber" cards={withOffers} empty="No hay ofertas abiertas ahora." now={now} navigate={navigate}/>
        <Column title="Pendiente de 24 h" icon="clock" tone="violet" cards={pending} empty="No hay solicitudes en el pendiente." now={now} navigate={navigate}/>
      </div>
      <section className="adm-card adm-live-strip" aria-label="Vencidas recientes">
        <h3><span className="adm-icon-circle" data-tone="rose" aria-hidden="true"><Icon name="alert"/></span>Vencidas recientes
          <span className="adm-live-count" aria-hidden="true">{expired.length + overdue.length}</span></h3>
        {expired.length + overdue.length === 0 ? <p className="muted">Nada venció en las últimas 24 horas.</p> : <ul className="adm-live-expired">
          {overdue.map(item => <li key={`p-${item.id}`}>
            <button type="button" className="adm-strip-item" aria-label={`Ver la solicitud ${item.id}`} onClick={() => navigate('requests', {request: item.id})}>
              <strong>N.º {item.id} · {item.subcategory}</strong><span className="muted">Pendiente de 24 h · {item.district}</span>
              <span className="adm-overdue-time">Venció {agoLabel(minutesSince(item.pending_expires_at, now))}</span>
            </button>
          </li>)}
          {expired.map(offer => <li key={`o-${offer.id}`}>
            <button type="button" className="adm-strip-item" aria-label={`Ver la solicitud ${offer.request_id}`} onClick={() => navigate('requests', {request: offer.request_id})}>
              <strong>N.º {offer.request_id} · {offer.subcategory}</strong><span className="muted">Oferta de {offer.technician.name}</span>
              <span>{shortDateTime(offer.expires_at)}</span>
            </button>
          </li>)}
        </ul>}
      </section>
    </>}
  </ClientPage>;
}
