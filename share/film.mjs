// Films one loop of the opening animation from the built page, for posting as a video.
//   python3 build_site.py --dev, serve dist/ on 127.0.0.1:8791, then: share/film.sh
// node share/film.mjs <out dir> <worker> <workers>     writes f0000.jpg, f0001.jpg, ...
import { spawn } from 'node:child_process'; import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const [, , OUT, wk = '0', wn = '1'] = process.argv, FPS = 30, W = 450, H = 562.5, SCALE = 1080 / W, port = 9900 + +wk;
const PAGE = 'http://127.0.0.1:8791/signal-priority/', prof = mkdtempSync(join(tmpdir(), 'film-')); mkdirSync(OUT, { recursive: true });
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + prof, '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const done = code => { chrome.kill(); setTimeout(() => { try { rmSync(prof, { recursive: true, force: true }); } catch {} process.exit(code); }, 400); };
try {
  let tab; for (let i = 0; i < 150 && !tab; i++) { await sleep(200); try { tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'); } catch {} }
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const wait = {}; ws.onmessage = m => { m = JSON.parse(m.data); if (m.id) wait[m.id]?.(m); };
  const send = (method, params = {}) => new Promise(r => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  const run = async e => { const r = (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result; if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description); return r.result.value; };
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: W, height: Math.ceil(H), deviceScaleFactor: SCALE, mobile: true });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
  // the page's clock only moves when told to, so every frame is exactly 1/30 second apart
  await send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.requestAnimationFrame = f => { window.__next = f; return 1; }; window.__now = 0; window.__step = () => window.__next(window.__now += 1000 / ' + FPS + ');' });
  await send('Page.navigate', { url: PAGE }); 
  for (let i = 0; i < 100 && !(await run("!!(window.__next && document.querySelector('#scenes'))").catch(() => false)); i++) await sleep(150);
  await run(`(async () => {
    const s = document.createElement('style');
    s.textContent = \`header, footer, section, #more, #pause, .playbar, #real { display: none !important; } html, body { overflow: hidden; margin: 0; padding: 0 !important; }
      main.hl { padding: 30px 14px 0 !important; max-width: none; } .hl h1 { font-size: 37.5px !important; line-height: 1.1 !important; margin: 0 0 20px !important; }
      #scenes { gap: 12px !important; } .hl .ask { font-size: 23px !important; margin: 9px 0 1px !important; white-space: nowrap; }
      .end { margin-top: 21px; font: 600 16.5px/1.3 var(--font-sans); color: var(--text); } .end div { display: flex; justify-content: space-between; align-items: baseline; margin-top: 9px; color: var(--accent); } .end span { font: 400 13px var(--font-sans); color: var(--text-3); }\`;
    document.head.append(s);
    const e = document.createElement('div'); e.className = 'end'; e.innerHTML = 'Holding the green is called transit signal priority.<div>maxmautner.com/signal-priority <span>3× speed</span></div>'; document.querySelector('#scenes').after(e);
    await document.fonts.ready; window.dispatchEvent(new Event('resize'));
  })()`);
  await sleep(300); await run('__step()');                                     // the first call only sets the clock
  const N = Math.floor(71.5 / 3 * FPS);                                        // one loop: 71.5 seconds at 3 times real speed
  for (let i = 0; i < N; i++) {
    if (i % wn == wk) { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 96, clip: { x: 0, y: 0, width: W, height: H, scale: 1 } }); writeFileSync(join(OUT, `f${String(i).padStart(4, '0')}.jpg`), Buffer.from(r.result.data, 'base64')); }
    await run('__step()');
  }
  console.log(`worker ${wk}: done, ${N} frames in the loop`); done(0);
} catch (e) { console.error('FAIL', e.message); done(1); }
