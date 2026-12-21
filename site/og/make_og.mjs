// Draws the social preview image, site/og/index.png, with the page's own code: a bus stuck at a red while a parent and child wait.
//   python3 build_site.py --dev && node site/og/make_og.mjs     then commit the result; build_site.py copies it into the site
import { spawn } from 'node:child_process'; import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const here = import.meta.dirname, root = join(here, '../..'), prof = mkdtempSync(join(tmpdir(), 'og-')), port = 9890;
let html = readFileSync(join(root, 'dist/signal-priority/index.html'), 'utf8');
const hook = 'requestAnimationFrame(t => { prev = t; frame(t); });'; if (!html.includes(hook)) throw Error('the end of app.js has changed');
html = html.replace(hook, () => 'window.page = { ABOARD, drawStreet, mainCars, topPlan, size, box, dot, C, TALL };');      // hand over the drawing code; don't animate
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + prof, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let code = 0;
try {
  let tab; for (let i = 0; i < 150 && !tab; i++) { await sleep(200); try { tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'); } catch {} }
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const wait = {}; ws.onmessage = m => { m = JSON.parse(m.data); if (m.id) wait[m.id]?.(m); };
  const send = (method, params = {}) => new Promise(r => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  await send('Page.enable'); const { result: { frameTree } } = await send('Page.getFrameTree');
  await send('Page.setDocumentContent', { frameId: frameTree.frame.id, html }); await sleep(800);
  const r = await send('Runtime.evaluate', { returnByValue: true, expression: `(() => {
    const { ABOARD, drawStreet, mainCars, topPlan, size, box, dot, C, TALL } = page, w = 300, scale = 4, over = 2;      // a scene 300 wide, drawn 4 times up, and twice that for smooth edges
    const cv = document.createElement('canvas'); cv.style.cssText = 'display:block;width:' + w + 'px'; document.body.prepend(cv);
    Object.defineProperty(window, 'devicePixelRatio', { value: scale * over, configurable: true }); size(cv, TALL);
    const g = cv.getContext('2d'); g.fillText = () => {};                                                        // no words
    drawStreet(cv, { on: 'red', nose: 0, riders: ABOARD, since: -40, t: 36, cars: [], along: (v, len) => mainCars(36, topPlan(false), v, len) });
    const pole = w - 9, l = pole - 23, c = l + 13;                                                              // a bus symbol in place of the words BUS STOP
    box(g, pole - 62, 44, 72, 20, C.sky); box(g, pole, 40, 3, 30, '#9aa3ab'); box(g, l, 36, 26, 24, '#f3f2ee', 4);
    box(g, c - 8.5, 41, 17, 11.5, C.bus, 2.4); box(g, c - 6.5, 43, 13, 4.4, '#f3f2ee', 1); for (const s of [-1, 1]) dot(g, c + 4.6 * s, 53, 1.9, C.ink);
    const o = document.createElement('canvas'); o.width = 1200; o.height = 630; const f = o.getContext('2d'); f.imageSmoothingQuality = 'high';
    f.fillStyle = C.sky; f.fillRect(0, 0, 1200, 630); f.drawImage(cv, 0, 630 - TALL * scale, 1200, TALL * scale);
    return o.toDataURL('image/png'); })()` });
  if (r.result.exceptionDetails) throw Error(r.result.exceptionDetails.exception.description);
  writeFileSync(join(here, 'index.png'), Buffer.from(r.result.result.value.split(',')[1], 'base64')); console.log('wrote site/og/index.png');
} catch (e) { console.error('FAIL', e.message); code = 1; }
chrome.kill(); await sleep(400); try { rmSync(prof, { recursive: true, force: true }); } catch {} process.exit(code);
