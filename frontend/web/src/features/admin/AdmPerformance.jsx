import React, {useCallback, useEffect, useRef, useState} from 'react';
import {request} from '../administration/http';
import {toQuery} from './adminRules';
import {SortHeader, TechnicianStatus, listOf} from './people';
import {ClientPage, EmptyState} from '../client/ui';
import Icon from '../panel/icons';

/**
 * Desempeño de técnicos, Fase A4 (D-126): los últimos 30 días con datos reales. Aceptación, tiempo medio de respuesta,
 * ofertas vencidas, cancelaciones (solo informativas) y trabajos completados, con la señal «Desempeño bajo» de los umbrales
 * de D-118 (color, ícono y texto), «—» sin datos, orden en el servidor, filtro «Solo con desempeño bajo» y acceso al perfil.
 */
const number = new Intl.NumberFormat('es-PE', {maximumFractionDigits: 1});

function Signal({row, thresholds}) {
  if (row.alert) {
    return <span className="adm-signal">
      <span className="adm-status" data-tone="warning"><Icon name="alert"/>Desempeño bajo</span>
      {row.alert_reasons.map(reason => <small key={reason}>{reason === 'acceptance'
        ? `Aceptación menor al ${thresholds?.acceptance_percent ?? 40} %` : `${thresholds?.expired_offers ?? 3} o más vencidas`}</small>)}
    </span>;
  }
  if (!row.offers) return <span className="adm-status" data-tone="slate"><Icon name="info"/>Sin datos</span>;
  return <span className="adm-status" data-tone="success"><Icon name="check"/>Sin alerta</span>;
}

export default function AdmPerformance({navigate}) {
  const [sort, setSort] = useState(null);
  const [onlyAlerts, setOnlyAlerts] = useState(false);
  const [state, setState] = useState({loading: true, data: null, error: ''});
  const latest = useRef(0);
  const load = useCallback(() => {
    const ticket = ++latest.current;
    setState(current => ({...current, loading: true, error: ''}));
    request(`/admin/technicians/performance${toQuery({...(sort ? {sort: sort.key, dir: sort.dir} : {}), alert: onlyAlerts ? 1 : ''})}`)
      .then(result => { if (ticket === latest.current) setState({loading: false, data: listOf(result.data), error: ''}); })
      .catch(failure => { if (ticket === latest.current) setState({loading: false, data: null, error: failure.message}); });
  }, [sort, onlyAlerts]);
  useEffect(() => { load(); }, [load]);
  const toggleSort = column => setSort(current => ({key: column,
    dir: current?.key === column ? (current.dir === 'asc' ? 'desc' : 'asc') : (column === 'name' ? 'asc' : 'desc')}));
  const data = state.data;
  const thresholds = data?.thresholds;
  const lows = data?.items.filter(row => row.alert).length ?? 0;
  return <ClientPage id="adm-performance" icon="star" tone="violet" title="Desempeño de técnicos" className="adm-page adm-performance"
    intro={`Últimos ${data?.days ?? 30} días, calculado con las ofertas y los trabajos reales.`}>
    <p className="adm-note" role="note"><Icon name="info"/><span>
      {thresholds ? `La señal «Desempeño bajo» aparece con ${thresholds.min_offers} o más ofertas y aceptación menor al ${thresholds.acceptance_percent} % o ${thresholds.expired_offers} o más vencidas. `
        : 'Sin umbrales en las reglas vigentes: la señal no se calcula. '}
      Las cancelaciones son solo informativas: no cuentan para la señal.</span></p>
    <div className="adm-filterbar adm-performance-bar">
      <button type="button" className="adm-btn adm-btn-secondary adm-btn-compact" aria-pressed={onlyAlerts} onClick={() => setOnlyAlerts(!onlyAlerts)}>
        <Icon name="alert"/>Solo con desempeño bajo</button>
      {data && <span className="muted">{data.items.length} {data.items.length === 1 ? 'técnico' : 'técnicos'}{!onlyAlerts ? ` · ${lows} con desempeño bajo` : ''}</span>}
    </div>
    {state.error && <div className="adm-retry"><p className="error" role="alert">{state.error}</p>
      <button type="button" className="adm-btn adm-btn-secondary" onClick={load}>Reintentar</button></div>}
    {data && (!data.items.length
      ? <EmptyState icon="star" tone="violet" title={onlyAlerts ? 'Ningún técnico tiene desempeño bajo en los últimos 30 días.'
        : 'Todavía no hay técnicos con datos en los últimos 30 días.'} text="Las métricas aparecen cuando los técnicos reciben ofertas."/>
      : <div className="adm-table-wrap adm-card adm-table-card">
        <table className="adm-table adm-responsive adm-performance-table" aria-busy={state.loading}>
          <caption className="sr-only">Desempeño de técnicos ({data.items.length})</caption>
          <thead><tr>
            <SortHeader label="Técnico" column="name" sort={sort} onSort={toggleSort}/>
            <SortHeader label="Aceptación" column="acceptance" sort={sort} onSort={toggleSort}/>
            <SortHeader label="Respuesta media" column="response" sort={sort} onSort={toggleSort}/>
            <SortHeader label="Vencidas" column="expired" sort={sort} onSort={toggleSort}/>
            <SortHeader label="Cancelaciones" column="cancellations" sort={sort} onSort={toggleSort}>
              <small className="adm-th-note">Solo informativa</small></SortHeader>
            <SortHeader label="Completados" column="completed" sort={sort} onSort={toggleSort}/>
            <th scope="col">Señal</th><th scope="col"><span className="sr-only">Acciones</span></th>
          </tr></thead>
          <tbody>{data.items.map(row => <tr key={row.technician_id} data-alert={row.alert || undefined}>
            <td data-label="Técnico"><span className="adm-person"><span><strong>{row.name}</strong>
              <small><TechnicianStatus status={row.status}/></small></span></span></td>
            <td data-label="Aceptación">{row.acceptance_percent === null ? '—'
              : <span className="adm-metric"><strong>{row.acceptance_percent} %</strong><small>{row.accepted} de {row.offers}</small></span>}</td>
            <td data-label="Respuesta media">{row.avg_response_minutes === null ? '—' : `${number.format(row.avg_response_minutes)} min`}</td>
            <td data-label="Vencidas">{row.expired}</td>
            <td data-label="Cancelaciones">{row.cancellations}</td>
            <td data-label="Completados">{row.completed}</td>
            <td data-label="Señal"><Signal row={row} thresholds={thresholds}/></td>
            <td data-label="Acciones"><button type="button" className="adm-btn adm-btn-secondary adm-btn-compact adm-row-open"
              aria-label={`Ver el perfil de ${row.name}`} onClick={() => navigate?.('users', {user: row.user_id})}>Ver perfil</button></td>
          </tr>)}</tbody>
        </table>
      </div>)}
  </ClientPage>;
}
