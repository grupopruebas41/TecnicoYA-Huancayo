// Genera el PNG sintético «DOCUMENTO DE DEMOSTRACIÓN» de la Fase A4 (DemoSeeder) con Playwright y le agrega un bloque tEXt
// con el mismo rótulo, para que también se pueda comprobar sin mirar la imagen. Uso: node demo-doc-png.mjs <salida.png>
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {deflateSync, crc32} from 'node:zlib';
import path from 'node:path';

const [out] = process.argv.slice(2);
const require = createRequire(import.meta.url);
const {chromium} = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const html = `<!doctype html><html lang="es"><meta charset="utf-8"><body style="margin:0;font-family:Segoe UI,Arial,sans-serif">
<div style="width:640px;height:400px;box-sizing:border-box;padding:28px 32px;background:repeating-linear-gradient(135deg,#f4f6fb 0 18px,#eef1f8 18px 36px);border:6px solid #c0392b;position:relative;color:#1f2937">
  <div style="font-size:14px;letter-spacing:.12em;color:#6b7280">TÉCNICOYA HUANCAYO · VERIFICACIÓN</div>
  <div style="margin-top:18px;font-size:40px;font-weight:800;color:#c0392b;line-height:1.1">DOCUMENTO DE<br>DEMOSTRACIÓN</div>
  <div style="margin-top:22px;font-size:18px">Sin datos reales · No válido como identificación</div>
  <div style="margin-top:28px;display:flex;gap:18px;align-items:center">
    <div style="width:96px;height:96px;border-radius:12px;background:#d1d5db;display:grid;place-items:center;font-size:12px;color:#4b5563">FOTO<br>SINTÉTICA</div>
    <div style="font-size:16px;line-height:1.6">Nombre: Técnico Demo<br>N.º: 00000000<br>Uso: datos de prueba del panel</div>
  </div>
  <div style="position:absolute;right:28px;bottom:22px;font-size:13px;color:#6b7280">@example.test</div>
</div></body></html>`;
const browser = await chromium.launch({executablePath: path.join(process.env.LOCALAPPDATA, 'ms-playwright/chromium-1248/chrome-win64/chrome.exe')});
const page = await browser.newPage({viewport: {width: 640, height: 400}});
await page.setContent(html);
const png = await page.screenshot({clip: {x: 0, y: 0, width: 640, height: 400}});
await browser.close();

// Bloque tEXt «Comment» antes de IEND (latin-1).
const text = Buffer.concat([Buffer.from('Comment\0', 'latin1'), Buffer.from('DOCUMENTO DE DEMOSTRACIÓN - sin datos reales', 'latin1')]);
const type = Buffer.from('tEXt', 'latin1');
const length = Buffer.alloc(4); length.writeUInt32BE(text.length);
const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([type, text])) >>> 0);
const iend = png.length - 12;
writeFileSync(out, Buffer.concat([png.subarray(0, iend), length, type, text, crc, png.subarray(iend)]));
console.log('ok', out);
void deflateSync;
