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
  const load = async (url, condition) => {
    await cdp('Page.navigate', { url });
    await until(condition);
    await evaluate('document.fonts.ready.then(()=>true)');
  };
  const fill = async (name, value) => {
    await evaluate("document.querySelector('[name=" + name + "]').focus()");
    await cdp('Input.insertText', { text: value });
  };
  for (const width of [1440, 360]) {
    await size(width, width === 360 ? 800 : 1000);
    await load(
      'http://127.0.0.1:5173/app/dashboard',
      "document.querySelector('.dashboard-attention')?.innerText.includes('Check this crop batch')",
    );
    assert.ok(
      await evaluate(
        "document.body.innerText.includes('Sample warehouse and batch') && document.body.innerText.includes('Mock mode')",
      ),
    );
    for (const theme of ['light', 'dark']) {
      await evaluate(
        'document.querySelector(\'[aria-label="' +
          theme +
          ' theme"]\').click()',
      );
      await until("document.documentElement.dataset.theme==='" + theme + "'");
      assert.ok(
        await evaluate('document.documentElement.scrollWidth<=innerWidth'),
      );
      const clip = await evaluate(
        '({x:0,y:0,width:innerWidth,height:Math.max(innerHeight,document.documentElement.scrollHeight),scale:1})',
      );
      const { data } = await cdp('Page.captureScreenshot', {
        format: 'png',
        captureBeyondViewport: true,
        clip,
      });
      await writeFile(
        new URL('dashboard-' + width + '-' + theme + '.png', out),
        Buffer.from(data, 'base64'),
      );
    }
    await evaluate("document.querySelector('.dashboard-walkthrough').click()");
    await until(
      "location.hash==='#walkthrough' && document.querySelector('.walkthrough')",
    );
    await load(
      'http://127.0.0.1:5173/onboarding/warehouse',
      "document.querySelector('[name=warehouse]')",
    );
    await fill('warehouse', 'East store');
    await fill('location', 'Akola');
    await evaluate("document.querySelector('button[type=submit]').click()");
    await until("document.querySelector('[name=device]')");
    await evaluate(
      "document.querySelector('[name=device]').click();document.querySelector('button[type=submit]').click()",
    );
    await until("document.querySelector('[name=crop]')");
    await fill('crop', 'Chickpea');
    await fill('kg', '840');
    await evaluate("document.querySelector('button[type=submit]').click()");
    await until("document.querySelector('.setup-open-dashboard')");
    await evaluate("document.querySelector('.setup-open-dashboard').click()");
    await until(
      "document.querySelector('.dashboard-title h1')?.textContent==='East store'",
    );
    assert.ok(
      await evaluate(
        "document.querySelector('.dashboard-title').innerText.includes('Chickpea') && document.querySelector('.dashboard-title').innerText.includes('840') && document.querySelector('.dashboard-title').innerText.includes('Akola')",
      ),
    );
    assert.ok(
      await evaluate(
        "document.querySelector('.dashboard-context-note').innerText.includes('separate')",
      ),
    );
    await cdp('Page.reload');
    await until(
      "document.querySelector('.dashboard-title h1')?.textContent==='Sample warehouse'",
    );
    console.log(
      width,
      'light/dark layout, Mock telemetry, setup context, walkthrough and refresh reset passed',
    );
  }
  assert.deepEqual(errors, []);
  ws.send(JSON.stringify({ id: ++seq, method: 'Browser.close' }));
  await delay(250);
} finally {
  ws?.close();
  chrome.kill();
}
