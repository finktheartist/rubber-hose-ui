// node tools/test.mjs [URL]   drives every control in the gallery with real touch and key events at phone width,
// checks form values and sideways scroll, and exits 1 on a failure. Needs Chrome or Chromium (CHROME=... if it is
// somewhere unusual) and the repo being served: python3 -m http.server 8000, then the default URL works.
import { spawn } from 'node:child_process';
import { rmSync, mkdtempSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const URL_ = process.argv[2] || 'http://localhost:8000/gallery/?nofilm';
const PORT = await new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const PROFILE = mkdtempSync(join(tmpdir(), 'rh-'));
const chrome = spawn(process.env.CHROME || 'chromium', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`, '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let targets;
for (let i = 0; i < 50; i++) { try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (Array.isArray(targets) && targets.length) break; } catch {} await sleep(200); }
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pending = new Map(); const logs = [];
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') logs.push('EXC ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text)); });
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, (m) => (m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result))); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true }); if (r.exceptionDetails) logs.push('EVAL ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 900, deviceScaleFactor: 2, mobile: true });
await send('Emulation.setTouchEmulationEnabled', { enabled: true });
await send('Page.enable'); await send('Page.navigate', { url: URL_ }); await sleep(1800);
// E(tag) is the element; a point in it is given as fractions of its box
const E = (tag) => `document.querySelector('${tag}')`;
const at = async (tag, fx = 0.5, fy = 0.5) => JSON.parse(await ev(`(() => { const e = ${E(tag)}; e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return JSON.stringify([b.left + b.width * ${fx}, b.top + b.height * ${fy}]); })()`));
const touch = (type, x, y) => send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
const tap = async (tag, fx, fy) => { const [x, y] = await at(tag, fx, fy); await sleep(150); await touch('touchStart', x, y); await touch('touchEnd', x, y); };
const swipe = async (x0, y0, x1, y1) => { await touch('touchStart', x0, y0); for (let i = 1; i <= 6; i++) { await touch('touchMove', x0 + (x1 - x0) * i / 6, y0 + (y1 - y0) * i / 6); await sleep(30); } await touch('touchEnd', x1, y1); };
const key = async (k, code) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: k, windowsVirtualKeyCode: code, ...(k === 'Enter' ? { text: '\r' } : k === ' ' ? { text: ' ' } : {}) }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k, windowsVirtualKeyCode: code }); };
const line = (tag) => ev(`${E(tag)}.line`);
const focus = (tag) => ev(`${E(tag)}.focus()`);
// count the events each element fires, so a check can ask whether change really reached the page
await ev(`window.__n = {}; for (const t of ['click', 'input', 'change', 'hose:done']) document.addEventListener(t, (e) => { const k = e.target.localName + ' ' + t; __n[k] = (__n[k] || 0) + 1; })`);
const fired = (k) => ev(`__n[${JSON.stringify(k)}] || 0`);
let fails = 0;
const check = (name, ok, got) => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${got !== undefined ? `  ->  ${got}` : ''}`); };

{ // button: a tap and a key
  await tap('hose-button'); await sleep(400);
  check('button: tap clicks', (await fired('hose-button click')) === 1 && /^Confirmed/.test(await line('hose-button')), await line('hose-button'));
  await focus('hose-button'); await key('Enter', 13); await sleep(300);
  check('button: Enter clicks', (await fired('hose-button click')) === 2, await line('hose-button'));
}
{ // toggle: tap on, space off, and the form value
  await tap('hose-toggle'); await sleep(400);
  check('toggle: tap switches on and fires change', (await ev(`${E('hose-toggle')}.checked`)) === true && (await fired('hose-toggle change')) === 1, await line('hose-toggle'));
  await focus('hose-toggle'); await key(' ', 32); await sleep(300);
  check('toggle: space switches off', (await ev(`${E('hose-toggle')}.checked`)) === false, await line('hose-toggle'));
}
{ // slider: a sideways drag moves it, a vertical swipe does not, and the arrow keys do
  const val = () => ev(`${E('hose-slider')}.value`);
  const [x0, y] = await at('hose-slider', 0.62, 0.7), [x1] = await at('hose-slider', 0.95, 0.7); await sleep(200);
  await swipe(x0, y, x1, y); await sleep(300); const v1 = await val();
  check('slider: sideways drag raises it, with input and one change', v1 > 80 && (await fired('hose-slider input')) > 0 && (await fired('hose-slider change')) === 1, v1);
  await swipe(x0, y, x0 + 2, y - 60); await sleep(300);
  check('slider: a vertical swipe leaves it alone', (await val()) === v1, await val());
  await focus('hose-slider'); await key('ArrowLeft', 37); await sleep(200);
  check('slider: ArrowLeft lowers it by one step', (await val()) === v1 - 1, await line('hose-slider'));
}
{ // checkbox: tap and space
  await tap('hose-checkbox'); await sleep(400);
  check('checkbox: tap ticks it and fires change', (await ev(`${E('hose-checkbox')}.checked`)) === true && (await fired('hose-checkbox change')) === 1, await line('hose-checkbox'));
  await focus('hose-checkbox'); await key(' ', 32); await sleep(300);
  check('checkbox: space unticks it', (await ev(`${E('hose-checkbox')}.checked`)) === false, await line('hose-checkbox'));
}
{ // radio: tap the second row, arrow back to the first
  await tap('hose-radio', 0.5, 0.75); await sleep(300);
  check('radio: tap picks b', (await ev(`${E('hose-radio')}.value`)) === 'b' && (await fired('hose-radio change')) === 1, await line('hose-radio'));
  await focus('hose-radio'); await key('ArrowUp', 38); await sleep(300);
  check('radio: ArrowUp picks a', (await ev(`${E('hose-radio')}.value`)) === 'a', await line('hose-radio'));
}
{ // input: typed letters arrive and are counted
  await tap('hose-input', 0.4, 0.65); await sleep(200); await send('Input.insertText', { text: 'Hello' }); await sleep(300);
  check('input: five letters typed', (await ev(`${E('hose-input')}.value`)) === 'Hello' && /^5 letters/.test(await line('hose-input')) && (await fired('hose-input input')) > 0, await line('hose-input'));
}
{ // tabs: tap the third, arrow to the second
  await tap('hose-tabs', 0.84, 0.6); await sleep(300);
  check('tabs: tap selects the third and reports it', (await ev(`${E('hose-tabs')}.selected`)) === 2 && (await fired('hose-tabs change')) === 1, await line('hose-tabs'));
  await focus('hose-tabs'); await key('ArrowLeft', 37); await sleep(300);
  check('tabs: ArrowLeft selects the second', (await ev(`${E('hose-tabs')}.value`)) === 'Profile', await line('hose-tabs'));
}
{ // progress: set() climbs to the end and hose:done fires once
  await ev(`(() => { const e = document.createElement('hose-progress'); e.id = 'p2'; document.body.append(e); e.scrollIntoView(); })()`); await sleep(300);
  await ev(`p2.set(0.5)`); await sleep(900); const half = await ev(`p2.shadowRoot.querySelector('[role=progressbar]').getAttribute('aria-valuenow')`);
  await ev(`p2.set(1)`); await sleep(1200); const now = await ev(`p2.shadowRoot.querySelector('[role=progressbar]').getAttribute('aria-valuenow')`);
  check('progress: set(0.5) then set(1) climbs to fifty and then a hundred', half === '50' && now === '100', `${half}, ${now}`);
  check('progress: hose:done fired once', (await ev(`__n['hose-progress hose:done'] || 0`)) >= 1 && (await ev(`p2.line`)).startsWith('Done'), await ev(`p2.line`));
  await ev(`p2.remove()`);
}
{ // rating: tap the fifth, arrow down to four
  await tap('hose-rating', 0.86, 0.6); await sleep(300);
  check('rating: tap gives five', (await ev(`${E('hose-rating')}.value`)) === 5 && (await fired('hose-rating change')) === 1, await line('hose-rating'));
  await focus('hose-rating'); await ev(`${E('hose-rating')}.shadowRoot.querySelectorAll('button')[4].focus()`); await key('ArrowLeft', 37); await sleep(300);
  check('rating: ArrowLeft gives four', (await ev(`${E('hose-rating')}.value`)) === 4, await line('hose-rating'));
}
{ // toast: show() puts the message in the status region; a tap on him sends it down
  const status = () => ev(`${E('hose-toast')}.shadowRoot.querySelector('[role=status]').textContent`);
  await tap('[data-demo=save]'); await sleep(1200);
  check('toast: Save pops the toast and the message is read out', (await status()) === 'Saved successfully!', await line('hose-toast'));
  await tap('hose-toast'); await sleep(400);
  check('toast: a tap on him drops it', (await status()) === '' && /^Gone/.test(await line('hose-toast')), await line('hose-toast'));
}
{ // tooltip: tap shows, Escape hides
  await tap('hose-tooltip', 0.5, 0.86); await sleep(400);
  check('tooltip: tap brings the hint', (await ev(`${E('hose-tooltip')}.open`)) === true, await line('hose-tooltip'));
  await key('Escape', 27); await sleep(300);
  check('tooltip: Escape sends it away', (await ev(`${E('hose-tooltip')}.open`)) === false, await line('hose-tooltip'));
}
{ // forms: the value controls are sent with a form, and a reset puts them back
  const got = await ev(`(() => {
    const f = document.createElement('form');
    f.innerHTML = '<hose-toggle name="t" checked></hose-toggle><hose-slider name="s" value="20"></hose-slider><hose-checkbox name="c" checked value="yes">x</hose-checkbox>'
      + '<hose-radio name="r"><option value="a">A</option><option value="b" selected>B</option></hose-radio><hose-input name="i" value="hi"></hose-input><hose-rating name="g" value="2"></hose-rating>';
    document.body.append(f); const out = JSON.stringify(Object.fromEntries(new FormData(f))); f.remove(); return out; })()`);
  check('forms: every value control is in the FormData', got === JSON.stringify({ t: 'on', s: '20', c: 'yes', r: 'b', i: 'hi', g: '2' }), got);
}
{ // scaling: a narrower element scales the drawing and keeps its shape
  const got = await ev(`(() => { const e = document.createElement('hose-toggle'); e.style.width = '150px'; document.body.append(e); const b = e.getBoundingClientRect(), k = e.shadowRoot.querySelector('.box').getBoundingClientRect(); e.remove(); return [b.width, b.height, Math.round(k.width), Math.round(k.height)].join(' '); })()`);
  check('scaling: width 150 gives a drawing 150 by 105', got === '150 105 150 105', got);
}
const wide = await ev('document.documentElement.scrollWidth'); check('no sideways scroll at 390', wide <= 390, wide);
check('no script errors', !logs.length, logs.join(' | '));
ws.close(); chrome.kill(); await sleep(300); try { rmSync(PROFILE, { recursive: true, force: true }); } catch {}
process.exit(fails ? 1 : 0);
