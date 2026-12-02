// Fase A4 del panel del administrador (Personas): capturas a 1366 y 390 px, en tema claro y oscuro, con demo-admin
// (DemoSeeder) en el slot A (tecnicoya_testing): Usuarios (tabla o tarjetas), el detalle con pestañas (Datos y Auditoría),
// la bandeja de Verificación, la ficha con la vista previa del documento de demostración y Desempeño de técnicos. Mide
// desborde horizontal, centrado, texto partido en vertical, imágenes rotas, controles de menos de 44 px y el contraste de
// los encabezados. Datos sintéticos; la contraseña se genera al vuelo y no se guarda.
// Uso: node <script> <repo> <outDir> <prefix>
import {spawn, spawnSync} from 'node:child_process';
import {readFileSync, writeFileSync, mkdirSync, openSync, closeSync, writeSync, unlinkSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {parseEnv} from 'node:util';
import {createRequire} from 'node:module';
import path from 'node:path';

const [root, outDir, prefix, only = ''] = process.argv.slice(2);
const wanted = only ? new Set(only.split(',')) : null;
const require = createRequire(import.meta.url);
const {chromium} = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const backend = path.join(root, 'backend/api');
const frontend = path.join(root, 'frontend/web');
const php = 'C:/xampp/php/php.exe';
const api = 'http://127.0.0.1:8001';
const web = 'http://127.0.0.1:5174';
const fixture = parseEnv(readFileSync(path.join(backend, '.env.testing'), 'utf8'));
const password = randomBytes(24).toString('base64url');
const env = {...process.env, ...fixture, TECNICOYA_SLOT: 'A', APP_ENV: 'testing', APP_DEBUG: 'false',
  APP_KEY: `base64:${randomBytes(32).toString('base64')}`, APP_URL: api,
  DB_CONNECTION: 'mysql', DB_HOST: '127.0.0.1', DB_PORT: '3306', DB_DATABASE: 'tecnicoya_testing', DB_USERNAME: 'tecnicoya_test',
  SESSION_DRIVER: 'database', SESSION_COOKIE: 'tecnicoya_e2e_a_session', SESSION_DOMAIN: 'null',
  SESSION_SECURE_COOKIE: 'false', SESSION_HTTP_ONLY: 'true', CACHE_STORE: 'array', BROADCAST_CONNECTION: 'log', QUEUE_CONNECTION: 'sync',
  SANCTUM_STATEFUL_DOMAINS: '127.0.0.1:5174', CORS_ALLOWED_ORIGINS: web, VITE_API_URL: api,
  TECNICOYA_API_URL: api, TECNICOYA_WEB_URL: web, TECNICOYA_DEMO_PASSWORD: password};
delete env.ELECTRON_RUN_AS_NODE;

const lock = path.join(root, 'tmp/e2e-slot-A.lock');
const fd = openSync(lock, 'wx'); writeSync(fd, String(process.pid)); closeSync(fd);
const services = [];
const run = (args, label, extra = {}) => new Promise((ok, ko) => {
  const child = spawn(php, args, {cwd: backend, env: {...env, ...extra}, stdio: ['ignore', 'inherit', 'inherit'], windowsHide: true});
  child.on('exit', code => code === 0 ? ok() : ko(new Error(`${label}: ${code}`)));
});
async function ready(url) {
  for (let i = 0; i < 90; i++) {
    try { if ((await fetch(url, {signal: AbortSignal.timeout(1500)})).ok) return; } catch {}
    await new Promise(r => setTimeout(r, 1000));
  }
  throw new Error('sin respuesta ' + url);
}
function stop() {
  for (const child of services) spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], {stdio: 'ignore'});
  try { unlinkSync(lock); } catch {}
}

const report = {};
try {
  if (env.DB_DATABASE !== 'tecnicoya_testing') throw new Error('base no permitida');
  await run(['artisan', 'migrate:fresh', '--force', '--no-ansi'], 'migrate');
  // DemoSeeder solo corre con APP_ENV=local; la base sigue siendo tecnicoya_testing.
  await run(['artisan', 'db:seed', '--class=DemoSeeder', '--force', '--no-ansi'], 'demo', {APP_ENV: 'local'});
  // La bienvenida y el tutorial ya se capturaron en la Fase A1: aquí demo-admin los tiene vistos.
  await run(['artisan', 'tinker', '--no-ansi',
    "--execute=DB::table('users')->where('email', 'demo-admin@example.test')->update(['onboarding_completed_at' => now(), 'tour_completed_at' => now()]);"], 'visitas');
  services.push(spawn(php, ['artisan', 'serve', '--host=127.0.0.1', '--port=8001', '--no-reload'], {cwd: backend, env: {...env, PHP_CLI_SERVER_WORKERS: '4'}, stdio: 'ignore', windowsHide: true}));
  services.push(spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host=127.0.0.1', '--port=5174', '--strictPort'], {cwd: frontend, env, stdio: 'ignore', windowsHide: true}));
  await ready(api + '/api/health');
  await ready(web);
  mkdirSync(outDir, {recursive: true});
  const browser = await chromium.launch({executablePath: path.join(process.env.LOCALAPPDATA, 'ms-playwright/chromium-1248/chrome-win64/chrome.exe'),
    args: ['--renderer-process-limit=1', '--disable-gpu', '--disable-extensions', '--disable-background-networking']});

  const measure = page => page.evaluate(() => {
    const content = document.querySelector('.panel-content');
    const main = document.querySelector('.panel-main');
    const box = content?.getBoundingClientRect();
    const mainBox = main?.getBoundingClientRect();
    const visible = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
    // Texto partido en vertical: un elemento en línea con 2+ caracteres más alto que ancho y con varias líneas.
    const vertical = [...document.querySelectorAll('.panel-content span, .panel-content strong, .panel-content h3, .panel-content small')]
      .filter(el => visible(el) && el.children.length === 0 && el.textContent.trim().length >= 3)
      .filter(el => { const r = el.getBoundingClientRect(); const line = parseFloat(getComputedStyle(el).lineHeight) || 20; return r.height > line * 2.2 && r.width < 40; })
      .map(el => el.textContent.trim()).slice(0, 10);
    const small = [...document.querySelectorAll('.panel-content button, .panel-content a[href], .panel-content summary')]
      .filter(visible).filter(el => { const r = el.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; })
      .map(el => (el.getAttribute('aria-label') || el.textContent).trim().slice(0, 40)).slice(0, 10);
    return {
      overflowX: document.documentElement.scrollWidth > innerWidth,
      centrado: box && mainBox ? Math.abs((box.left - mainBox.left) - (mainBox.right - box.right)) < 4 : null,
      vertical,
      imagenesRotas: [...document.querySelectorAll('.panel-content img')].filter(img => img.complete && img.naturalWidth === 0).map(img => img.getAttribute('src')),
      menos44: small,
      desbordan: [...document.querySelectorAll('body *')].filter(el => el.getBoundingClientRect().right > innerWidth + 1 && getComputedStyle(el).position !== 'fixed')
        .map(el => el.tagName.toLowerCase() + '.' + [...el.classList].join('.')).slice(0, 6),
    };
  });

  const login = async (page, account) => {
    await page.goto(web + '/#cuenta', {waitUntil: 'load', timeout: 90000});
    await page.waitForSelector('[data-cy=login-email]', {timeout: 90000});
    await page.fill('[data-cy=login-email]', `${account}@example.test`);
    await page.fill('[data-cy=login-password]', password);
    await page.click('[data-cy=login-submit]');
    await page.waitForSelector('[data-cy=portal-admin]');
  };
  const setTheme = async (page, theme) => {
    if (await page.evaluate(() => document.documentElement.dataset.theme) === theme) return;
    await page.click('.panel-avatar-button');
    await page.getByRole('tab', {name: 'Apariencia'}).click();
    await page.getByText(theme === 'light' ? 'Claro' : 'Oscuro', {exact: true}).click();
    await page.waitForFunction(value => document.documentElement.dataset.theme === value, theme);
    await page.waitForTimeout(400);
    await page.keyboard.press('Escape');
  };
  const shot = async (page, name) => {
    report[name] = await measure(page);
    await page.screenshot({path: `${outDir}/${prefix}-${name}.png`, fullPage: true});
  };

  for (const [width, height] of [[1366, 900], [390, 844]]) {
    for (const theme of ['light', 'dark']) {
      const context = await browser.newContext({viewport: {width, height}, reducedMotion: 'reduce'});
      const page = await context.newPage();
      page.on('pageerror', error => { report.errores = [...(report.errores || []), String(error)]; });
      await login(page, 'demo-admin');
      await setTheme(page, theme);
      const label = `${width}-${theme === 'light' ? 'claro' : 'oscuro'}`;
      const menu = async name => {
        if (width < 760) await page.click('.panel-drawer-toggle');
        await page.locator('.panel-sidebar nav').getByRole('button', {name: new RegExp('^' + name)}).first().click();
        await page.waitForTimeout(900);
      };
      // Contraste de los encabezados de las tablas (AA ≥ 4,5:1).
      const header = table => page.evaluate(selector => {
        const th = document.querySelector(selector + ' thead th');
        // El navegador puede devolver el color en otro formato (color-mix): se lleva a sRGB pintándolo en un canvas.
        const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
        const ctx = canvas.getContext('2d');
        const rgb = value => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 1, 1); ctx.fillStyle = value; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3); };
        const lum = ([r, g, b]) => { const c = [r, g, b].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
        const bg = getComputedStyle(th.closest('thead')).backgroundColor;
        const [a, b] = [lum(rgb(getComputedStyle(th).color)), lum(rgb(bg))].sort((x, y) => y - x);
        return {contraste: Math.round(((a + 0.05) / (b + 0.05)) * 100) / 100, color: getComputedStyle(th).color, fondo: bg};
      }, table);
      const steps = [
        ['usuarios', async () => {
          await menu('Usuarios');
          await page.locator('.adm-users-table').waitFor();
          report[`${label}-encabezado-usuarios`] = await header('.adm-users-table');
        }],
        ['usuario-detalle', async () => {
          await page.getByRole('button', {name: 'Ver a Cliente Demo MYPE'}).click();
          await page.getByRole('tablist', {name: 'Secciones del usuario'}).waitFor();
        }],
        ['usuario-auditoria', async () => {
          await page.getByRole('tab', {name: 'Auditoría'}).click();
          await page.waitForTimeout(700);
        }],
        ['verificacion', async () => {
          await menu('Verificación de técnicos');
          await page.locator('.adm-queue-card').first().waitFor();
        }],
        ['verificacion-ficha', async () => {
          await page.getByRole('button', {name: 'Revisar a Técnico Demo Revisión Antigua'}).click();
          await page.getByRole('button', {name: 'Ver Documento de identidad'}).click();
          await page.locator('.adm-preview img').waitFor();
          await page.waitForTimeout(500);
        }],
        ['desempeno', async () => {
          await menu('Desempeño de técnicos');
          await page.locator('.adm-performance-table').waitFor();
          report[`${label}-encabezado-desempeno`] = await header('.adm-performance-table');
        }],
      ];
      for (const [name, go] of steps) {
        try { await go(); await page.waitForTimeout(400); await shot(page, `${label}-${name}`); }
        catch (error) { report[`${label}-${name}`] = {fallo: String(error).slice(0, 200)}; }
      }
      await context.close();
    }
  }
  await browser.close();
  writeFileSync(path.join(outDir, `${prefix}-capturas.json`), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 1).slice(0, 8000));
} finally {
  stop();
}
