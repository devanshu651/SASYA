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
  await cdp('Emulation.setTouchEmulationEnabled', {
    enabled: true,
    maxTouchPoints: 1,
  });
  await cdp('Emulation.setPageScaleFactor', { pageScaleFactor: 1 });
  const swipe = async (x, y, dx, dy) => {
    await cdp('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x, y }],
    });
    for (let i = 1; i <= 12; i++) {
      await cdp('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: x + (dx * i) / 12, y: y + (dy * i) / 12 }],
      });
      await delay(20);
    }
    await cdp('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
    await delay(400);
  };
  const tap = async (selector) => {
    const p = await evaluate(
      '(()=>{const r=document.querySelector(' +
        JSON.stringify(selector) +
        ').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()',
    );
    await cdp('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [p],
    });
    await cdp('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
  };
  for (const [width, height] of [
    [360, 640],
    [390, 844],
    [640, 360],
  ]) {
    await size(width, height);
    await load(
      'http://127.0.0.1:5173/',
      "document.querySelector('.model-stage[data-state=interactive]')",
    );
    await evaluate(
      "window.scrollTo(0,document.querySelector('.model-stage').getBoundingClientRect().top+scrollY-60)",
    );
    await delay(250);
    const bounds = await evaluate(
      "(()=>{const r=document.querySelector('.warehouse-interactive').getBoundingClientRect();return {x:r.x+r.width/2,y:Math.min(innerHeight-80,r.y+r.height/2)}})()",
    );
    const before = await evaluate(
      "Number(document.querySelector('.warehouse-interactive').dataset.angle)",
    );
    await swipe(bounds.x, bounds.y, 95, 4);
    await until(
      "Math.abs(Number(document.querySelector('.warehouse-interactive').dataset.angle)-" +
        before +
        ')>.1',
    );
    assert.ok(
      await evaluate(
        'scrollX===0 && document.documentElement.scrollWidth<=innerWidth',
      ),
      'sideways movement',
    );
    for (const id of ['01', '02', '03', '04']) {
      await evaluate(
        "document.querySelector('.pin-" +
          id +
          "').scrollIntoView({block:'center',inline:'nearest'})",
      );
      await delay(350);
      await tap('.pin-' + id);
      await until(
        "document.querySelector('.system-note .mono')?.textContent.includes('" +
          id +
          "')",
      );
      const inside = await evaluate(
        "(()=>{const r=document.querySelector('.system-note').getBoundingClientRect(),v=visualViewport;return r.left>=v.offsetLeft && r.right<=v.offsetLeft+v.width && r.top>=v.offsetTop && r.bottom<=v.offsetTop+v.height})()",
      );
      console.log(width, height, 'hotspot', id, 'inside viewport', inside);
      assert.ok(inside, 'Panel clipped at ' + width + ' hotspot ' + id);
      await capture('touch-' + width + '-' + id);
      await tap('[aria-label="Close component details"]');
    }
    await evaluate('window.scrollTo(0,50)');
    await delay(250);
    const initial = await evaluate('scrollY');
    const sy = await evaluate(
      'Math.min(innerHeight-35,document.querySelector(".warehouse-interactive").getBoundingClientRect().top+55)',
    );
    await swipe(bounds.x, sy, 0, -110);
    assert.ok(
      await evaluate('scrollY>' + initial + ' && scrollX===0'),
      'vertical scroll preserved',
    );
    console.log(
      width,
      height,
      'touch rotation, page position, four panels and vertical scroll passed',
    );
  }
  assert.deepEqual(errors, []);
  ws.send(JSON.stringify({ id: ++seq, method: 'Browser.close' }));
  await delay(250);
} finally {
  ws?.close();
  chrome.kill();
}
