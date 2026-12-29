import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
const out = new URL('./screenshots/', import.meta.url);
await mkdir(out, { recursive: true });
let production;

const dir = await mkdtemp(join(tmpdir(), 'sasya-chrome-'));
const chrome = spawn(
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  [
    '--headless',
    '--disable-gpu',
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
    for (let i = 0; i < 100; i++) {
      if (await evaluate('Boolean(' + condition + ')')) return;
      await delay(100);
    }
    throw Error('Timed out: ' + condition);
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
  const guide = 'http://127.0.0.1:5173';
  await size(1440, 900);
  await load(
    guide + '/dev/design-system',
    "document.querySelector('#guide-title') && location.pathname==='/dev/design-system'",
  );
  assert.equal(
    await evaluate("document.querySelectorAll('.guide-section').length"),
    14,
  );
  assert.equal(
    await evaluate('document.documentElement.dataset.theme'),
    'light',
  );
  assert.equal(
    await evaluate(
      'document.fonts.check(\'600 28px "Manrope Variable"\') && document.fonts.check(\'400 16px "Inter Variable"\')',
    ),
    true,
  );
  await capture('desktop-light');
  const axe = await readFile(
    new URL(import.meta.resolve('axe-core/axe.min.js')),
    'utf8',
  );
  await cdp('Runtime.evaluate', { expression: axe });
  const scan = async (theme) => {
    const violations = await evaluate(
      "axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}).then(r=>r.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>[n.target,n.failureSummary])})))",
    );
    console.log('Accessibility scan:', theme, JSON.stringify(violations));
    assert.deepEqual(violations, []);
  };
  await scan('light');
  await evaluate(
    'document.querySelector(\'header [aria-label="dark theme"]\').click()',
  );
  await until("document.documentElement.dataset.theme==='dark'");
  await capture('desktop-dark');
  await scan('dark');
  await load(
    guide + '/dev/design-system',
    "document.querySelector('#guide-title') && document.documentElement.dataset.theme==='dark'",
  );
  await evaluate(
    'document.querySelector(\'header [aria-label="light theme"]\').click()',
  );
  for (const width of [360, 390, 768, 1024, 1440, 1920]) {
    await size(width, width < 500 ? 844 : 900);
    await delay(120);
    const layout = await evaluate(
      "({w:innerWidth,actual:document.documentElement.scrollWidth,over: [...document.querySelectorAll('.guide-section')].filter(s=>s.getBoundingClientRect().right>innerWidth+1).map(s=>s.id)})",
    );
    assert.equal(layout.w, width);
    assert.ok(layout.actual <= width, JSON.stringify(layout));
    assert.deepEqual(layout.over, []);
    console.log('Viewport verified:', width);
    if (width === 390) {
      await capture('mobile');
      await evaluate("document.querySelector('#index-toggle').click()");
      await until("document.querySelector('#mobile-index-panel')");
      await key('Escape');
      await until("!document.querySelector('#mobile-index-panel')");
    }
  }
  await size(1440, 900);
  await evaluate("document.getElementById('warehouse').scrollIntoView()");
  await capture('warehouse');
  await evaluate("document.querySelector('#feedback button').focus()");
  await key('Enter');
  await until("document.querySelector('[role=dialog]')");
  await key('Tab');
  assert.ok(
    await evaluate("!!document.activeElement.closest('[role=dialog]')"),
  );
  await key('Escape');
  await until("!document.querySelector('[role=dialog]')");
  assert.equal(
    await evaluate('document.activeElement.textContent'),
    'Open dialog',
  );
  await evaluate("document.querySelector('[role=tab]').focus()");
  await key('ArrowRight');
  await until(
    "document.activeElement.getAttribute('role')==='tab' && document.activeElement.textContent==='Comparison'",
  );
  await evaluate(
    "document.querySelector('#tables button[aria-haspopup=menu]').focus()",
  );
  await key('ArrowDown');
  await until("document.querySelector('[role=menu]')");
  await key('Escape');
  await cdp('Emulation.setEmulatedMedia', {
    features: [
      { name: 'prefers-color-scheme', value: 'dark' },
      { name: 'prefers-reduced-motion', value: 'reduce' },
    ],
  });
  await evaluate(
    'document.querySelector(\'header [aria-label="system theme"]\').click()',
  );
  await until("document.documentElement.dataset.theme==='dark'");
  assert.equal(
    await evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches"),
    true,
  );
  await load(
    guide + '/dev/verification',
    "document.body.innerText.includes('Frontend environment ready') && document.body.innerText.includes('Simulated data')",
  );
  production = await preview({
    preview: { host: '127.0.0.1', port: 0, strictPort: false },
    logLevel: 'silent',
  });
  const base = 'http://127.0.0.1:' + production.httpServer.address().port;
  await load(base, "document.getElementById('storage-headline')");
  for (const path of ['/dev/design-system', '/dev/verification'])
    await load(
      base + path,
      "document.body.innerText.includes('Page not found')",
    );
  console.log('Production root and exclusion of both dev routes verified.');
  assert.deepEqual(errors, []);
  console.log(
    'Console errors: 0. Dialog focus, Escape, tabs, menu keyboard input, theme persistence and reduced-motion preference verified.',
  );
  await cdp('Browser.close');
} finally {
  await production?.close();
  ws?.close();
  chrome.kill();
}
