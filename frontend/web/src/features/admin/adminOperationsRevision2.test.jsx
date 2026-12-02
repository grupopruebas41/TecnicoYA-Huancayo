// S07-TC-244 a 247 · Segunda revisión del #70 (Fase A3 del panel del administrador): tabla de Solicitudes legible (AA, flecha
// de orden solo en la columna ordenada, filas clicables) con título con el total y barra de filtros compacta; tablero en
// vivo en 3 columnas con indicadores, frase, tarjetas compactas clicables, orden por urgencia y filtros; Alertas con
// tarjetas de resumen que filtran, grupos plegables, filas compactas, íconos propios y «Ver las N restantes».
import React from 'react';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {afterEach, beforeEach, expect, test, vi} from 'vitest';
import {act, cleanup, fireEvent, render, screen, waitFor, within} from '@testing-library/react';
import RequestsAdmin from './RequestsAdmin';
import AdmLive from './AdmLive';
import AdmAlerts from './AdmAlerts';
import {request} from '../administration/http';

vi.mock('../administration/http', () => ({request: vi.fn(), download: vi.fn(), serverNow: () => Date.now()}));
vi.mock('../realtime/Realtime', () => ({useRealtimeResource: () => false, RealtimeProvider: ({children}) => children}));

const NOW = '2026-11-25T15:00:00.000Z';
const css = readFileSync(resolve('src/features/admin/adm.css'), 'utf8').replace(/\r\n/g, '\n');
const rule = selector => { const start = css.lastIndexOf(`${selector} {`); return start < 0 ? '' : css.slice(start, css.indexOf('}', start)); };

const row = (overrides = {}) => ({id: 41, status: 'sent', specialty: 'Cómputo', specialty_code: 'computo', subcategory: 'Hardware', district: 'Huancayo',
  client: 'Cliente Demo', technician: null, created_at: '2026-11-25T14:10:00.000Z', submitted_at: '2026-11-25T14:10:00.000Z', ...overrides});
const list = (path = '') => ({data: {items: [row(), row({id: 42, status: 'assigned', specialty: 'Electricidad', specialty_code: 'electricidad',
  technician: {id: 4, name: 'Luz Demo'}, created_at: '2026-11-24T10:00:00.000Z'})], page: 1, per_page: 20, total: 2,
  status_counts: {sent: 2, pending_availability: 1, assigned: 1, expired: 1}, query: path}});
const offer = (id, name, expires, available = '2026-11-25T14:58:00.000Z') => ({id, technician: {id, name}, available_at: available, expires_at: expires});
const live = () => ({
  server_time: NOW,
  searching: [
    {id: 41, status: 'sent', specialty: 'Electricidad', specialty_code: 'electricidad', subcategory: 'Tableros', district: 'Chilca',
      submitted_at: '2026-11-25T14:10:00.000Z', pending_expires_at: null,
      round: {round_no: 1, status: 'open', opened_at: '2026-11-25T14:58:00.000Z', expires_at: '2026-11-25T15:08:00.000Z', open_count: 2, expired_count: 1},
      open_offers: [offer(2, 'Luz Demo', '2026-11-25T15:08:00.000Z'), offer(3, 'Raúl Demo', '2026-11-25T15:08:00.000Z')]},
    {id: 45, status: 'sent', specialty: 'Cómputo', specialty_code: 'computo', subcategory: 'Redes', district: 'Huancayo',
      submitted_at: '2026-11-25T14:40:00.000Z', pending_expires_at: null,
      round: {round_no: 2, status: 'open', opened_at: '2026-11-25T14:53:00.000Z', expires_at: '2026-11-25T15:03:00.000Z', open_count: 1, expired_count: 0},
      open_offers: [offer(6, 'Ana Demo', '2026-11-25T15:03:00.000Z', '2026-11-25T14:53:00.000Z')]},
    {id: 44, status: 'sent', specialty: 'Cómputo', specialty_code: 'computo', subcategory: 'Hardware', district: 'Huancayo',
      submitted_at: '2026-11-25T14:20:00.000Z', pending_expires_at: null, round: null, open_offers: []},
  ],
  pending: [],
  pending_overdue: [{id: 39, specialty: 'Cómputo', specialty_code: 'computo', subcategory: 'Redes', district: 'El Tambo', pending_expires_at: '2026-11-25T14:15:00.000Z'}],
  expired_offers: [{id: 7, request_id: 40, subcategory: 'Tableros', technician: {id: 3, name: 'Técnico Ocupado Demo'}, expires_at: '2026-11-25T14:30:00.000Z'}],
});
const unassigned = (id, minutes, level = 'attention') => ({type: 'unassigned', level, priority: 2, request_id: id, alert_id: null, minutes, actions: ['open', 'rematch'],
  request: {specialty: 'Cómputo', subcategory: 'Hardware', district: 'Huancayo'}, rounds_without_acceptance: 3});
const alerts = () => ({available: true, generated_at: NOW, items: [
  {type: 'pending_expiring', level: 'attention', priority: 1, request_id: 43, alert_id: null, minutes: 40, actions: ['open', 'rematch'],
    request: {specialty: 'Cómputo', subcategory: 'Hardware', district: 'Huancayo'}, rounds_without_acceptance: 1},
  unassigned(12, 38893, 'urgent'), ...[50, 51, 52, 53, 54, 55].map(id => unassigned(id, 45)),
  {type: 'expired_chain', level: 'attention', priority: 3, request_id: 40, alert_id: null, minutes: null, rounds: 2, actions: ['open'],
    request: {specialty: 'Electricidad', subcategory: 'Tableros', district: 'Chilca'}, rounds_without_acceptance: 2},
  {type: 'iot_unattended', level: 'urgent', priority: 4, request_id: null, alert_id: 8, minutes: 125, device: 'Vitrina 1', message: 'Temperatura fuera de rango', actions: ['iot']},
  {type: 'low_performance', level: 'follow_up', priority: 5, request_id: null, alert_id: null, minutes: null, technician: {id: 3, name: 'Técnico Ocupado Demo'},
    offers: 6, accepted: 1, expired: 4, days: 30, actions: ['review']},
]});

let routes;
beforeEach(() => {
  document.documentElement.dataset.motion = 'reduce';
  routes = {
    'GET /admin/requests': (body, path) => list(path),
    'GET /admin/requests/41': () => ({data: {request: {...row(), version: 3, description: 'Sintética.', mode: 'asap', subcategories: ['Hardware'], reference_fee: null},
      client: {id: 1, name: 'Cliente Demo', district: 'Huancayo', plan: 'free'}, technician: null, offers: {}, offer_list: [], timeline: [],
      actions: {cancel: false, rematch: false}, action_reasons: null}}),
    'GET /catalog/districts': () => ({data: [{id: 1, name: 'Huancayo'}]}),
    'GET /catalog/specialties': () => ({data: [{id: 1, name: 'Cómputo'}]}),
    'GET /admin/matching/live': () => ({data: live()}),
    'GET /admin/alerts': () => ({data: alerts()}),
  };
  request.mockImplementation(async (path, body, method = body ? 'POST' : 'GET') => {
    const key = `${method} ${path.split('?')[0]}`;
    return routes[key] ? routes[key](body, path) : {data: []};
  });
});
afterEach(() => { cleanup(); vi.resetAllMocks(); vi.useRealTimers(); delete document.documentElement.dataset.motion; });

test('S07-TC-244 la tabla de Solicitudes tiene encabezados AA, flecha solo en la columna ordenada y filas con más contraste que se abren con un clic', async () => {
  render(<RequestsAdmin/>);
  const table = await screen.findByRole('table', {name: /Solicitudes/});
  // Encabezados con el texto secundario del tema (no el beige global de la portada), peso 600 y fondo suave.
  expect(rule('.adm-page thead')).toMatch(/color:\s*var\(--ty-muted\)/);
  expect(rule('.adm-page thead')).toMatch(/background:/);
  expect(rule('.adm-page thead th')).toMatch(/font-weight:\s*600/);
  expect(rule('.adm-sort')).toMatch(/display:\s*inline-flex/);
  expect(rule('.adm-sort')).toMatch(/white-space:\s*nowrap/);
  expect(table.querySelectorAll('.adm-sort.is-active')).toHaveLength(0);
  fireEvent.click(within(table).getByRole('button', {name: /Creada/}));
  expect(within(table).getByRole('button', {name: /Creada/})).toHaveClass('is-active');
  expect(within(table).getByRole('button', {name: /N\.º/})).not.toHaveClass('is-active');

  const [first, second] = within(table).getAllByRole('row').slice(1);
  expect(first.querySelector('.adm-row-id')).toHaveTextContent('42');
  expect(second.querySelector('.adm-service-icon svg')).not.toBeNull();
  expect(within(second).getByText('Sin asignar')).toHaveClass('adm-unassigned');
  expect(within(first).getByText('Luz Demo')).toBeInTheDocument();
  expect(within(first).getByRole('button', {name: 'Ver la solicitud 42'})).toHaveClass('adm-btn-secondary', 'adm-btn-compact');
  fireEvent.click(within(second).getByText('Huancayo'));
  expect(await screen.findByRole('region', {name: 'Solicitud N.º 41'})).toBeInTheDocument();
});

test('S07-TC-245 el título trae el total y la barra de filtros tiene chips con contador, rango de fechas en un control, búsqueda y «Limpiar filtros»', async () => {
  vi.useFakeTimers({toFake: ['Date']});
  vi.setSystemTime(new Date(NOW));
  render(<RequestsAdmin/>);
  expect(await screen.findByRole('heading', {name: 'Solicitudes · 2'})).toBeInTheDocument();
  const chips = screen.getByRole('group', {name: 'Filtrar por estado'});
  expect(within(chips).getAllByRole('button').map(button => button.textContent)).toEqual(
    ['Todas (5)', 'Buscando (2)', 'Pendiente 24 h (1)', 'Asignadas (1)', 'Vencidas (1)', 'Canceladas (0)']);
  const clear = screen.getByRole('button', {name: 'Limpiar filtros'});
  expect(clear).toBeDisabled();
  expect(screen.getByLabelText('N.º de solicitud').closest('.adm-search-box').querySelector('svg')).not.toBeNull();

  fireEvent.click(within(chips).getByRole('button', {name: 'Vencidas (1)'}));
  await waitFor(() => expect(request).toHaveBeenLastCalledWith(expect.stringContaining('status=expired')));
  expect(within(chips).getByRole('button', {name: 'Vencidas (1)'})).toHaveAttribute('aria-pressed', 'true');
  fireEvent.change(screen.getByLabelText('Fecha de creación'), {target: {value: '7'}});
  await waitFor(() => expect(request).toHaveBeenLastCalledWith(expect.stringContaining('created_from=2026-11-19&created_to=2026-11-25')));
  expect(screen.queryByLabelText('Desde')).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Fecha de creación'), {target: {value: 'custom'}});
  expect(screen.getByLabelText('Desde')).toBeInTheDocument();
  expect(screen.getByLabelText('Hasta')).toBeInTheDocument();

  expect(clear).toBeEnabled();
  fireEvent.click(clear);
  await waitFor(() => expect(request).toHaveBeenLastCalledWith('/admin/requests?page=1&per_page=20'));
  expect(within(chips).getByRole('button', {name: 'Todas (5)'})).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByLabelText('Fecha de creación')).toHaveValue('');
});

test('S07-TC-246 el tablero va en 3 columnas con indicadores y frase, tarjetas compactas clicables por urgencia, franja de vencidas y filtros', async () => {
  vi.useFakeTimers({toFake: ['Date', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout']});
  vi.setSystemTime(new Date(NOW));
  const navigate = vi.fn();
  render(<AdmLive navigate={navigate}/>);
  await act(async () => { await Promise.resolve(); });
  const summary = screen.getByRole('group', {name: 'Resumen del emparejamiento'});
  expect([...summary.querySelectorAll('.adm-kpi')].map(kpi => kpi.textContent)).toEqual(
    ['1Buscando técnico', '3Ofertas abiertas', '0Pendiente de 24 h', '2Vencidas recientes']);
  expect([...summary.querySelectorAll('.adm-kpi')].map(kpi => kpi.getAttribute('data-tone'))).toEqual(['blue', 'amber', 'violet', 'rose']);
  expect(screen.getByRole('note')).toHaveTextContent('3 ofertas vencen en los próximos 10 min');

  const searching = screen.getByRole('region', {name: 'Buscando técnico'});
  const offers = screen.getByRole('region', {name: 'Ofertas abiertas'});
  const pending = screen.getByRole('region', {name: 'Pendiente de 24 h'});
  expect(searching.querySelector('.adm-live-count')).toHaveTextContent('1');
  expect(within(searching).getByRole('button', {name: 'Ver la solicitud 44'})).toHaveTextContent('Espera larga');
  // Orden por urgencia: la 45 vence a los 3 min y va antes que la 41 (8 min).
  const cards = within(offers).getAllByRole('button');
  expect(cards.map(card => card.getAttribute('aria-label'))).toEqual(['Ver la solicitud 45', 'Ver la solicitud 41']);
  expect(cards[0]).toHaveAttribute('data-urgency', 'soon');
  expect(cards[0]).toHaveTextContent('Vence pronto');
  expect(cards[1]).toHaveTextContent('N.º 41 · Tableros');
  expect(cards[1]).toHaveTextContent('Chilca');
  expect(cards[1]).toHaveTextContent('hace 50 min');
  expect(cards[1]).toHaveTextContent('Ronda 1 · 2 ofertas abiertas · 1 vencida');
  expect(cards[1].querySelector('svg.adm-mini-ring')).not.toBeNull();
  expect(cards[1].querySelector('.adm-live-specialty svg')).not.toBeNull();
  expect(within(cards[1]).getByRole('timer')).toHaveTextContent('08:00');
  expect(screen.queryByRole('button', {name: 'Ver solicitud'})).not.toBeInTheDocument();
  fireEvent.click(cards[1]);
  expect(navigate).toHaveBeenCalledWith('requests', {request: 41});
  expect(pending.querySelector('.adm-empty-small svg.cx-art')).not.toBeNull();

  const strip = screen.getByRole('region', {name: 'Vencidas recientes'});
  expect(strip).toHaveTextContent('N.º 39 · Redes');
  expect(strip).toHaveTextContent('Venció hace 45 min');
  expect(strip).toHaveTextContent('Técnico Ocupado Demo');

  fireEvent.change(screen.getByLabelText('Distrito'), {target: {value: 'Chilca'}});
  expect(within(offers).getAllByRole('button').map(card => card.getAttribute('aria-label'))).toEqual(['Ver la solicitud 41']);
  expect(within(searching).queryAllByRole('button')).toHaveLength(0);
  fireEvent.change(screen.getByLabelText('Distrito'), {target: {value: ''}});
  fireEvent.change(screen.getByLabelText('Especialidad'), {target: {value: 'Cómputo'}});
  expect(within(offers).getAllByRole('button').map(card => card.getAttribute('aria-label'))).toEqual(['Ver la solicitud 45']);
});

test('S07-TC-247 las alertas tienen resumen que filtra, grupos plegables, filas compactas con su tiempo, íconos propios y «Ver las N restantes»', async () => {
  const navigate = vi.fn();
  render(<AdmAlerts navigate={navigate}/>);
  const summary = await screen.findByRole('group', {name: 'Filtrar alertas'});
  expect(within(summary).getAllByRole('button').map(button => button.getAttribute('aria-label'))).toEqual(
    ['Sin técnico (8)', 'Rondas vencidas (1)', 'Sensores con falla (1)', 'Desempeño bajo (1)']);

  const group = screen.getByRole('region', {name: 'Sin técnico'});
  expect(within(group).getAllByRole('listitem')).toHaveLength(5);
  fireEvent.click(within(group).getByRole('button', {name: 'Ver las 3 restantes'}));
  expect(within(group).getAllByRole('listitem')).toHaveLength(8);
  const urgent = within(group).getAllByRole('listitem').find(li => li.textContent.includes('N.º 12'));
  expect(urgent).toHaveAttribute('data-tone', 'danger');
  expect(urgent.querySelector('.adm-alert-time')).toHaveTextContent('hace 27 días');
  expect(urgent.querySelector('.adm-alert-detail')).toHaveTextContent('N.º 12 · Cómputo · Huancayo · 3 rondas sin aceptar');
  expect(within(urgent).getByText('Urgente')).toHaveClass('adm-level');
  const rematch = within(urgent).getByRole('button', {name: 'Reenviar la solicitud 12'});
  expect(rematch).toHaveClass('adm-btn-primary');
  expect(rematch.querySelector('svg[data-icon="bolt"]')).not.toBeNull();
  expect(within(urgent).getByRole('button', {name: 'Ver la solicitud 12'})).toHaveClass('adm-btn-secondary');

  const toggle = within(group).getByRole('button', {name: /Sin técnico/, expanded: true});
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(within(group).queryAllByRole('listitem')).toHaveLength(0);

  fireEvent.click(within(summary).getByRole('button', {name: 'Sensores con falla (1)'}));
  expect(within(summary).getByRole('button', {name: 'Sensores con falla (1)'})).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getAllByRole('region').filter(region => region.classList.contains('adm-alert-group')).map(region => region.getAttribute('aria-label')))
    .toEqual(['Sensores con falla']);
  expect(screen.getByRole('button', {name: 'Ver sensores'}).querySelector('svg[data-icon="sensor"]')).not.toBeNull();
  fireEvent.click(within(summary).getByRole('button', {name: 'Desempeño bajo (1)'}));
  const review = screen.getByRole('button', {name: 'Revisar el desempeño de Técnico Ocupado Demo'});
  expect(review.querySelector('svg[data-icon="profile"]')).not.toBeNull();
  fireEvent.click(within(summary).getByRole('button', {name: 'Desempeño bajo (1)'}));
  expect(screen.getAllByRole('region').filter(region => region.classList.contains('adm-alert-group'))).toHaveLength(4);
});
