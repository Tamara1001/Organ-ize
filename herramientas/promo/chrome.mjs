// Un Chrome sin ventana manejado por su protocolo de depuración, sin dependencias. Con CHROME se elige otro ejecutable.
import { spawn } from 'node:child_process'; import { mkdtempSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
export const dormir = (s) => new Promise((r) => setTimeout(r, s * 1000));
export async function abrir(ancho, alto) {
  const dir = mkdtempSync(join(process.env.PERFIL ?? tmpdir(), 'organ-ize-promo-'));
  const p = spawn(process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--no-first-run', '--enable-gpu', '--use-angle=gl', '--ignore-gpu-blocklist', '--mute-audio', '--hide-scrollbars', `--window-size=${ancho},${alto}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const ws = new WebSocket(await new Promise((ok, no) => { let b = ''; p.stderr.on('data', (d) => { const m = (b += d).match(/DevTools listening on (ws\S+)/); if (m) ok(m[1]); }); setTimeout(() => no(new Error('Chrome no abrió: ' + b)), 40000); })); await new Promise((r) => { ws.onopen = r; });
  let n = 0; const espera = new Map(), errores = [];
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { const [ok, no] = espera.get(m.id); espera.delete(m.id); m.error ? no(new Error(JSON.stringify(m.error))) : ok(m.result); } else if (m.method === 'Runtime.exceptionThrown') errores.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); };
  const manda = (method, params = {}, sessionId) => new Promise((a, b) => { const id = ++n; espera.set(id, [a, b]); ws.send(JSON.stringify({ id, method, params, sessionId })); });
  const { targetId } = await manda('Target.createTarget', { url: 'about:blank' }), { sessionId } = await manda('Target.attachToTarget', { targetId, flatten: true }), q = (m, a) => manda(m, a, sessionId);
  await q('Page.enable'); await q('Runtime.enable');
  return {
    errores, ir: (url) => q('Page.navigate', { url }), tam: (width, height, deviceScaleFactor = 1) => q('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: false }),
    js: async (codigo) => { const r = await q('Runtime.evaluate', { expression: `(async()=>{${codigo}})()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; },
    foto: async (archivo) => { await q('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } }); const r = await q('Page.captureScreenshot', { format: 'png' }); writeFileSync(archivo, Buffer.from(r.data, 'base64')); },
    cerrar: async () => { await Promise.race([manda('Browser.close').catch(() => {}), dormir(3)]); p.kill(); },
  };
}
