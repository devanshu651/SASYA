import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';

const out = new URL('./screenshots/', import.meta.url);
await mkdir(out, { recursive: true });

const dir = await mkdtemp(join(tmpdir(), 'sasya-chrome-'));
const chrome = spawn(
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  [
    '--headless',
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--no-first-run',
    '--disable-background-networking',
    '--remote-debugging-port=0',
    '--user-data-dir=' + dir,
    'about:blank',
  ],
  { stdio: 'ignore', windowsHide: true },
);
const errors = [];
let ws;
try {
  let port;
  for (let i = 0; i < 100 && !port; i++) {
    try {
      port = (await readFile(join(dir, 'DevToolsActivePort'), 'utf8'))
        .split('\n')[0]
        .trim();
    } catch {
      await delay(200);
    }
  }
  assert.ok(port, 'Chrome debugging endpoint');
  const targets = await (
    await fetch('http://127.0.0.1:' + port + '/json/list')
  ).json();
  ws = new WebSocket(
    targets.find((t) => t.type === 'page').webSocketDebuggerUrl,
  );
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  let seq = 0;
  const pending = new Map();
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    if (msg.id && pending.has(msg.id)) {
      const [ok, fail] = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) fail(Error(msg.error.message));
      else ok(msg.result);
    }
    if (
      msg.method === 'Runtime.exceptionThrown' ||
      (msg.method === 'Runtime.consoleAPICalled' &&
        msg.params.type === 'error') ||
      (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error')
    )
      errors.push(msg);
  };
  const cdp = (method, params = {}) =>
    new Promise((ok, fail) => {
      const id = ++seq;
      pending.set(id, [ok, fail]);
      ws.send(JSON.stringify({ id, method, params }));
    });
  await Promise.all([
    cdp('Runtime.enable'),
    cdp('Log.enable'),
    cdp('Page.enable'),
  ]);
  const evaluate = async (expression) => {
    const result = await cdp('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    assert.ok(
      !result.exceptionDetails,
      JSON.stringify(result.exceptionDetails),
    );
    return result.result.value;
  };
  const until = async (condition) => {
    for (let i = 0; i < 400; i++) {
      if (await evaluate('Boolean(' + condition + ')')) return;
      await delay(100);
    }
    throw Error(
      'Timed out: ' +
        condition +
        ' ' +
        JSON.stringify(errors).slice(-5000) +
        ' ' +
        (await evaluate('document.body.innerText.slice(-2000)')),
    );
  };
  const key = async (value, code = value) => {
    for (const type of ['keyDown', 'keyUp'])
      await cdp('Input.dispatchKeyEvent', {
        type,
        key: value,
        code,
        ...(value === 'Enter' && type === 'keyDown'
          ? { text: '\r', unmodifiedText: '\r' }
          : {}),
        windowsVirtualKeyCode: {
          Escape: 27,
          ArrowRight: 39,
          ArrowDown: 40,
          Enter: 13,
          Tab: 9,
        }[value],
      });
  };
  const size = (width, height) =>
    cdp('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 768,
    });
  const capture = async (name) => {
    await delay(480);
    const { data } = await cdp('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: false,
    });
    await writeFile(new URL(name + '.png', out), Buffer.from(data, 'base64'));
  };
  const load = async (url, condition) => {
    await cdp('Page.navigate', { url });
    await until(condition);
    await evaluate('document.fonts.ready.then(()=>true)');
  };
  const mode = process.argv[2] ?? 'check';
  const url = 'http://127.0.0.1:5173/';
  const stage = 'document.querySelector(".warehouse-interactive")';
  const roof = 'Number(' + stage + '?.dataset.roof)';
  await size(1440, 900);
  const at = performance.now();
  await load(
    url,
    "document.querySelector('.model-stage[data-state=interactive]') && " +
      roof +
      '>1.23',
  );
  console.log(
    'Headless software WebGL navigation to settled roof (ms):',
    Math.round(performance.now() - at),
  );
  await capture('warehouse-hero-desktop');
  if (mode === 'poster') {
    const box = await evaluate(
      "(()=>{const c=document.querySelector('.model-window');const style=document.createElement('style');style.textContent='html,body,.landing,.landing-main{background:transparent!important;background-image:none!important} body *{visibility:hidden!important}.warehouse-interactive canvas{visibility:visible!important}';document.head.append(style);const r=c.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,scale:1}})()",
    );
    await cdp('Emulation.setDefaultBackgroundColorOverride', {
      color: { r: 0, g: 0, b: 0, a: 0 },
    });
    await delay(400);
    const shot = await cdp('Page.captureScreenshot', {
      format: 'webp',
      quality: 94,
      clip: box,
    });
    await writeFile(
      new URL('../public/warehouse-cutaway.webp', import.meta.url),
      Buffer.from(shot.data, 'base64'),
    );
    console.log('Saved original model poster');
  } else {
    for (const w of [360, 390, 768, 1024, 1366, 1440, 1920]) {
      await size(w, w < 500 ? 844 : w === 1366 ? 768 : 900);
      await delay(190);
      assert.ok(
        await evaluate('document.documentElement.scrollWidth<=innerWidth'),
        'Horizontal overflow at ' + w,
      );
      assert.ok(
        await evaluate(stage + '.clientWidth >= 300'),
        'Model width at ' + w,
      );
      console.log('Viewport', w, 'passed.');
      if (w === 390) await capture('warehouse-hero-mobile');
    }
    await size(1440, 900);
    await delay(300);
    await evaluate("document.querySelector('.explore-cta').click()");
    await until(roof + '>2.64');
    const readAngle = () => evaluate('Number(' + stage + '.dataset.angle)');
    const reset = () =>
      evaluate(
        'document.querySelector("[aria-label=\\"Reset warehouse view\\"]").click()',
      );
    const before = await readAngle();
    const rect = await evaluate(
      '(()=>{const r=' +
        stage +
        '.getBoundingClientRect();return {x:r.left+r.width*.44,y:r.top+r.height*.42}})()',
    );
    await cdp('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      ...rect,
      button: 'left',
      buttons: 1,
      clickCount: 1,
    });
    await cdp('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: rect.x + 75,
      y: rect.y + 10,
      button: 'left',
      buttons: 1,
    });
    await cdp('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x: rect.x + 75,
      y: rect.y + 10,
      button: 'left',
      buttons: 0,
      clickCount: 1,
    });
    await until(
      'Math.abs(Number(' + stage + '.dataset.angle)-' + before + ')>.1',
    );
    const pins = await evaluate(
      "[...document.querySelectorAll('.model-pin')].map(p=>p.style.left)",
    );
    await reset();
    await until(roof + '<1.32');
    await until('Math.abs(Number(' + stage + '.dataset.angle)-.66)<.02');
    assert.notDeepEqual(
      pins,
      await evaluate(
        "[...document.querySelectorAll('.model-pin')].map(p=>p.style.left)",
      ),
    );
    await evaluate(stage + '.focus({preventScroll:true})');
    await key('ArrowRight');
    await until('Number(' + stage + '.dataset.angle)<.58');
    await evaluate(
      "document.querySelector('.pin-02').focus({preventScroll:true})",
    );
    await key('Enter');
    await until(
      "document.getElementById('part-heading')?.textContent==='Automated ventilation'",
    );
    await key('Escape');
    await until("!document.getElementById('part-heading')");
    assert.equal(
      await evaluate("document.activeElement.getAttribute('aria-label')"),
      '02 Automated ventilation',
    );
    await reset();
    await until(roof + '<1.32');
    await evaluate('window.scrollTo(0, document.documentElement.scrollHeight)');
    await until(roof + '>1.42');
    await evaluate('window.scrollTo(0,0)');
    await until(roof + '<1.32');
    await evaluate("document.querySelector('.landing-theme').click()");
    await until("document.documentElement.dataset.theme==='dark'");
    console.log(
      'Settled sample (software renderer):',
      await evaluate('({...' + stage + '.dataset})'),
    );
    await cdp('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    });
    await load(
      url,
      "document.querySelector('.model-stage[data-state=interactive]') && " +
        roof +
        '===1.28',
    );
    await evaluate("document.querySelector('.explore-cta').click()");
    await until(roof + '===2.75');
    await cdp('Page.addScriptToEvaluateOnNewDocument', {
      source:
        "Object.defineProperty(window,'WebGL2RenderingContext',{value:undefined,configurable:true});",
    });
    await load(
      url,
      "document.querySelector('.model-stage[data-state=static]') && document.querySelector('.still-model img')?.naturalWidth>0",
    );
    await evaluate("document.querySelector('.explore-cta').click()");
    await until(
      "document.getElementById('part-heading')?.textContent==='Temperature and humidity sensor'",
    );
    console.log(
      'Pointer drag, reset, arrow key orbit, anchors, hotspot dialog, scroll, dark theme, reduced motion and fallback passed.',
    );
  }
  assert.deepEqual(errors, []);
  console.log('Browser errors: 0');
  ws.send(JSON.stringify({ id: ++seq, method: 'Browser.close' }));
  await delay(250);
} finally {
  ws?.close();
  chrome.kill();
}
