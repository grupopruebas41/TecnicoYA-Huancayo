import React, {useCallback, useEffect, useRef, useState} from 'react';
import {request} from '../administration/http';
import UserDetail from './UserDetail';
import UserForm from './UserForm';
import {ROLE_LABELS, USER_STATUS_LABELS, formatDate, toQuery} from './adminRules';
import {Pager, SortHeader, UserStatus, initials, listOf} from './people';
import {limaDay} from './homeFormat';
import {ClientPage, EmptyState} from '../client/ui';
import Icon from '../panel/icons';
import './admin.css';

/**
 * Usuarios (bloque C, D-85), Fase A4: título con el total, barra de filtros compacta (chips por rol con su contador,
 * búsqueda con ícono, estado, plan, distrito y fecha de alta en un solo control), orden en el servidor, tabla que a 390 px
 * pasa a tarjetas y detalle con pestañas. El teléfono solo se ve enmascarado (D-127).
 */
const PER_PAGE = 20;
const emptyFilters = {q: '', role: '', status: '', plan: '', district_id: '', created_from: '', created_to: ''};
const ROLE_CHIPS = [['client', 'Clientes'], ['technician', 'Técnicos'], ['admin', 'Administradores']];
const ROLE_ICONS = {client: 'home', technician: 'wrench', admin: 'verify'};
const RANGES = [['', 'Cualquier fecha'], ['7', 'Últimos 7 días'], ['30', 'Últimos 30 días'], ['custom', 'Personalizado']];
const limaDaysAgo = days => limaDay(new Date(Date.now() - days * 86400000));

function PlanTag({plan}) {
  if (!plan) return <span className="adm-muted">—</span>;
  return plan === 'premium' ? <span className="adm-status" data-tone="info"><Icon name="star"/>Premium</span> : <span>Free</span>;
}

export default function UsersAdmin({currentUserId, intent}) {
  const [view, setView] = useState(() => {
    if (intent === 'create') return {name: 'create'};
    if (intent?.user) return {name: 'detail', id: intent.user};
    return {name: 'list'};
  });
  const [filters, setFilters] = useState(emptyFilters);
  const [search, setSearch] = useState('');
  const [range, setRange] = useState('');
  const [sort, setSort] = useState(null);
  const [page, setPage] = useState(1);
  const [state, setState] = useState({loading: true, data: null, error: ''});
  const [districts, setDistricts] = useState([]);
  const [notice, setNotice] = useState('');
  // Como en Solicitudes (DEF-84): solo se aplica la respuesta de la última consulta.
  const latest = useRef(0);
  const load = useCallback(() => {
    const ticket = ++latest.current;
    setState(current => ({...current, loading: true, error: ''}));
    return request(`/admin/users${toQuery({...filters, ...(sort ? {sort: sort.key, dir: sort.dir} : {}), page, per_page: PER_PAGE})}`)
      .then(result => { if (ticket === latest.current) setState({loading: false, data: listOf(result.data), error: ''}); })
      .catch(failure => { if (ticket === latest.current) setState({loading: false, data: null, error: failure.message}); });
  }, [filters, sort, page]);
  useEffect(() => { if (view.name === 'list') load(); }, [load, view.name]);
  useEffect(() => { request('/catalog/districts').then(result => setDistricts(result.data)).catch(() => setDistricts([])); }, []);
  // La búsqueda se aplica al dejar de escribir (o con Enter) para no consultar en cada tecla.
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters(current => (current.q === search.trim() ? current : {...current, q: search.trim()}));
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);
  const change = patch => { setFilters(current => ({...current, ...patch})); setPage(1); };
  const filter = name => ({value: filters[name], onChange: event => change({[name]: event.target.value})});
  const chooseRange = value => {
    setRange(value);
    if (value === 'custom') return;
    change(value ? {created_from: limaDaysAgo(Number(value) - 1), created_to: limaDay(new Date())} : {created_from: '', created_to: ''});
  };
  const clear = () => { setSearch(''); setRange(''); setSort(null); change(emptyFilters); };
  const dirty = search !== '' || range !== '' || sort !== null || Object.values(filters).some(value => value !== '');
  const toggleSort = column => {
    setSort(current => ({key: column, dir: current?.key === column ? (current.dir === 'asc' ? 'desc' : 'asc') : (column === 'name' ? 'asc' : 'desc')}));
    setPage(1);
  };
  const open = id => { setNotice(''); setView({name: 'detail', id}); };

  if (view.name === 'create') {
    return <ClientPage id="adm-user-create" icon="users" tone="blue" title="Usuarios" className="adm-page adm-users">
      <section className="adm-card"><UserForm onCancel={() => setView({name: 'list'})}
        onSaved={(message, created) => { setNotice(message); setView({name: 'detail', id: created.id}); }}/></section>
    </ClientPage>;
  }
  if (view.name === 'detail') {
    return <UserDetail id={view.id} currentUserId={currentUserId} notice={notice} onBack={() => { setNotice(''); setView({name: 'list'}); }}/>;
  }
  const data = state.data;
  const counts = data?.role_counts || null;
  const all = counts ? Object.values(counts).reduce((sum, value) => sum + value, 0) : null;
  return <ClientPage id="adm-users" icon="users" tone="blue" title={data ? `Usuarios · ${data.total}` : 'Usuarios'} className="adm-page adm-users"
    intro="Busca, filtra y administra las cuentas de clientes, técnicos y administradores."
    actions={<button type="button" className="adm-btn adm-btn-primary" onClick={() => { setNotice(''); setView({name: 'create'}); }}>
      <Icon name="plus"/>Crear usuario</button>}>
    {notice && <p className="adm-notice" role="status"><Icon name="check"/>{notice}</p>}
    <div className="adm-filterbar">
      <div className="adm-chips adm-status-chips" role="group" aria-label="Filtrar por rol">
        <button type="button" aria-pressed={filters.role === ''} onClick={() => change({role: ''})}>Todos{counts ? ` (${all})` : ''}</button>
        {ROLE_CHIPS.map(([role, label]) => <button key={role} type="button" aria-pressed={filters.role === role}
          onClick={() => change({role})}>{label}{counts ? ` (${counts[role] ?? 0})` : ''}</button>)}
      </div>
      <form className="adm-filter-controls" role="search" aria-label="Buscar usuarios"
        onSubmit={event => { event.preventDefault(); change({q: search.trim()}); }}>
        <label className="adm-search"><span>Buscar por nombre o correo</span>
          <span className="adm-search-box"><Icon name="search"/><input type="search" maxLength={120} placeholder="Nombre o correo" value={search}
            onChange={event => setSearch(event.target.value)}/></span>
        </label>
        <label><span>Estado</span><select {...filter('status')}><option value="">Todos (sin eliminados)</option>
          {Object.entries(USER_STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label><span>Plan</span><select {...filter('plan')}><option value="">Todos</option><option value="free">Free</option>
          <option value="premium">Premium</option></select></label>
        <label><span>Distrito</span><select {...filter('district_id')}><option value="">Todos</option>
          {districts.map(district => <option key={district.id} value={district.id}>{district.name}</option>)}</select></label>
        <label><span>Fecha de alta</span><select value={range} onChange={event => chooseRange(event.target.value)}>
          {RANGES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        {range === 'custom' && <>
          <label><span>Desde</span><input type="date" {...filter('created_from')}/></label>
          <label><span>Hasta</span><input type="date" {...filter('created_to')}/></label>
        </>}
        <button type="button" className="adm-btn adm-btn-ghost adm-clear" disabled={!dirty} onClick={clear}><Icon name="close"/>Limpiar filtros</button>
      </form>
    </div>
    {state.error && <p className="error" role="alert">{state.error}</p>}
    {data && (!data.items.length
      ? <EmptyState icon="users" tone="blue" title="Ningún usuario coincide con los filtros." text="Prueba con otro rol, estado o distrito."/>
      : <>
        <div className="adm-table-wrap adm-card adm-table-card">
          <table className="adm-table adm-responsive adm-users-table" aria-busy={state.loading}>
            <caption className="sr-only">Usuarios ({data.total})</caption>
            <thead><tr><SortHeader label="Nombre" column="name" sort={sort} onSort={toggleSort}/><th scope="col">Rol</th><th scope="col">Estado</th>
              <th scope="col">Plan</th><th scope="col">Distrito</th><SortHeader label="Alta" column="created_at" sort={sort} onSort={toggleSort}/>
              <th scope="col"><span className="sr-only">Acciones</span></th></tr></thead>
            <tbody>{data.items.map(user => <tr key={user.id} className="adm-row-click" onClick={() => open(user.id)}>
              <td data-label="Nombre"><span className="adm-person">
                <span className="adm-avatar" aria-hidden="true">{initials(user.name)}</span>
                <span><strong>{user.name}</strong><small>{user.email}</small></span></span></td>
              <td data-label="Rol"><span className="adm-role"><Icon name={ROLE_ICONS[user.role] || 'profile'}/>{ROLE_LABELS[user.role]}</span></td>
              <td data-label="Estado"><UserStatus status={user.status}/></td>
              <td data-label="Plan"><PlanTag plan={user.plan}/></td>
              <td data-label="Distrito">{user.district?.name || '—'}</td>
              <td data-label="Alta">{formatDate(user.created_at)}</td>
              <td data-label="Acciones"><button type="button" className="adm-btn adm-btn-secondary adm-btn-compact adm-row-open"
                aria-label={`Ver a ${user.name}`} onClick={event => { event.stopPropagation(); open(user.id); }}>Ver</button></td>
            </tr>)}</tbody>
          </table>
        </div>
        <Pager label="Páginas de usuarios" page={page} total={data.total} perPage={PER_PAGE} noun="usuarios" onPage={setPage}/>
      </>)}
  </ClientPage>;
}
