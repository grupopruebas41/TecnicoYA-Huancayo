import React, {useRef} from 'react';
import {USER_STATUS_LABELS} from './adminRules';
import Icon from '../panel/icons';

/**
 * Fase A4 del panel del administrador (Personas): piezas comunes de Usuarios, Verificación y Desempeño. Estados con color,
 * ícono y texto (nunca solo color), pestañas accesibles con teclado, orden por columna y paginación.
 */
const USER_TONES = {active: ['success', 'check'], blocked: ['danger', 'lock'], pending_activation: ['warning', 'clock'], anonymized: ['slate', 'close']};

export function UserStatus({status}) {
  const [tone, icon] = USER_TONES[status] || ['slate', 'info'];
  return <span className="adm-status" data-tone={tone}><Icon name={icon}/>{USER_STATUS_LABELS[status] || status}</span>;
}

const TECHNICIAN_TONES = {active: ['success', 'check', 'Activo'], suspended: ['danger', 'lock', 'Suspendido'],
  pending_verification: ['info', 'clock', 'Por verificar'], inactive: ['slate', 'close', 'Inactivo']};

export function TechnicianStatus({status}) {
  const [tone, icon, label] = TECHNICIAN_TONES[status] || ['slate', 'info', status];
  return <span className="adm-status" data-tone={tone}><Icon name={icon}/>{label}</span>;
}

/** Iniciales para el círculo del usuario («Rosa Huamán» → «RH»). */
export const initials = name => String(name || '').split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0].toUpperCase()).join('') || '·';

/**
 * Pestañas (patrón WAI-ARIA con activación automática): flechas, Inicio y Fin mueven el foco y la selección; solo la
 * pestaña activa queda en el orden de tabulación. `tabs`: [{id, label, count?}].
 */
export function Tabs({label, tabs, current, onChange, idPrefix}) {
  const list = useRef(null);
  function keys(event, index) {
    const moves = {ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1};
    if (!(event.key in moves)) return;
    event.preventDefault();
    const next = (moves[event.key] + tabs.length) % tabs.length;
    onChange(tabs[next].id);
    list.current.querySelectorAll('[role="tab"]')[next]?.focus();
  }
  return <div className="adm-tabs" role="tablist" aria-label={label} ref={list}>
    {tabs.map((tab, index) => <button key={tab.id} type="button" role="tab" id={`${idPrefix}-tab-${tab.id}`} aria-controls={`${idPrefix}-panel-${tab.id}`}
      aria-selected={tab.id === current} tabIndex={tab.id === current ? 0 : -1} onClick={() => onChange(tab.id)} onKeyDown={event => keys(event, index)}>
      <span>{tab.label}</span>{tab.count !== undefined && tab.count !== null && <span className="adm-tab-count">{tab.count}</span>}
    </button>)}
  </div>;
}

export function TabPanel({idPrefix, id, children}) {
  return <div role="tabpanel" id={`${idPrefix}-panel-${id}`} aria-labelledby={`${idPrefix}-tab-${id}`} className="adm-tabpanel" tabIndex={0}>
    {children}
  </div>;
}

/** Encabezado que ordena (en el servidor): la flecha solo se ve en la columna ordenada. */
export function SortHeader({label, column, sort, onSort, children = null}) {
  const active = sort?.key === column;
  return <th scope="col" aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
    <button type="button" className={'adm-sort' + (active ? ' is-active' : '')} onClick={() => onSort(column)}>
      <span>{label}</span><span className="adm-sort-arrow" aria-hidden="true">{active && sort.dir === 'asc' ? '↑' : '↓'}</span>
    </button>
    {children}
  </th>;
}

export function Pager({label, page, total, perPage, noun, onPage}) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  if (pages <= 1) return null;
  return <nav className="adm-pagination" aria-label={label}>
    <button type="button" className="adm-btn adm-btn-secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>Anterior</button>
    <span>Página {page} de {pages} · {total} {noun}</span>
    <button type="button" className="adm-btn adm-btn-secondary" disabled={page >= pages} onClick={() => onPage(page + 1)}>Siguiente</button>
  </nav>;
}

/** Respuesta paginada con `items` siempre en una lista (una respuesta inesperada no rompe la pantalla). */
export const listOf = data => ({...(data && typeof data === 'object' && !Array.isArray(data) ? data : {}), items: Array.isArray(data?.items) ? data.items : []});
