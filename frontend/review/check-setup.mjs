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
  await cdp('Network.enable');
  let setupRequests = 0;
  const previous = ws.onmessage;
  ws.onmessage = (e) => {
    previous(e);
    const m = JSON.parse(e.data);
    if (
      m.method === 'Network.requestWillBeSent' &&
      m.params.request.method !== 'GET'
    )
      setupRequests++;
  };
  const key = async (k, code = k) => {
    const n = { Tab: 9, Enter: 13, ' ': 32 }[k];
    for (const type of ['keyDown', 'keyUp'])
      await cdp('Input.dispatchKeyEvent', {
        type,
        key: k,
        code,
        windowsVirtualKeyCode: n,
        ...(k === 'Enter' && type === 'keyDown' ? { text: '\r' } : {}),
      });
  };
  const text = async (name, value) => {
    await evaluate("document.querySelector('[name=" + name + "]').focus()");
    await cdp('Input.insertText', { text: value });
  };
  const shot = async (name) => {
    await delay(180);
    const clip = await evaluate(
      '({x:0,y:0,width:innerWidth,height:Math.max(innerHeight,document.documentElement.scrollHeight),scale:1})',
    );
    const { data } = await cdp('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      clip,
    });
    await writeFile(new URL(name + '.png', out), Buffer.from(data, 'base64'));
  };
  for (const width of [360, 1440]) {
    await size(width, width === 360 ? 800 : 1000);
    await load(
      'http://127.0.0.1:5173/signup',
      "document.querySelector('.account-main')",
    );
    assert.ok(
      await evaluate("document.querySelector('button[type=submit]').disabled"),
    );
    await evaluate(
      "[...document.querySelectorAll('a')].find(a=>a.textContent==='Preview warehouse setup').click()",
    );
    await until("document.querySelector('h1')?.textContent==='Your warehouse'");
    assert.equal(await evaluate('document.activeElement.tagName'), 'H1');
    await key('Tab');
    assert.equal(await evaluate('document.activeElement.name'), 'warehouse');
    await cdp('Input.insertText', { text: 'West shed' });
    await key('Tab');
    assert.equal(await evaluate('document.activeElement.name'), 'location');
    await cdp('Input.insertText', { text: 'Nagpur' });
    await shot('setup-' + width + '-warehouse');
    await evaluate("document.querySelector('button[type=submit]').focus()");
    await key('Enter');
    await until(
      "document.querySelector('h1')?.textContent==='Choose a data source'",
    );
    await key('Tab');
    assert.equal(await evaluate('document.activeElement.name'), 'device');
    await key(' ', 'Space');
    await shot('setup-' + width + '-device');
    await evaluate("document.querySelector('button[type=submit]').focus()");
    await key('Enter');
    await until(
      "document.querySelector('h1')?.textContent==='Your first crop batch'",
    );
    await text('crop', 'Finger millet');
    await text('kg', '-4');
    await evaluate("document.querySelector('button[type=submit]').click()");
    await until(
      "document.querySelector('[name=kg]').getAttribute('aria-invalid')==='true'",
    );
    await evaluate("document.querySelector('[name=kg]').select()");
    await cdp('Input.insertText', { text: '1000.5' });
    await shot('setup-' + width + '-batch');
    await evaluate(
      "[...document.querySelectorAll('button')].find(b=>b.textContent==='Back').click()",
    );
    await until(
      "document.querySelector('h1')?.textContent==='Choose a data source'",
    );
    assert.ok(
      await evaluate("document.querySelector('[name=device]').checked"),
    );
    await evaluate("document.querySelector('button[type=submit]').click()");
    await until("document.querySelector('[name=kg]')?.value==='1000.5'");
    await evaluate("document.querySelector('button[type=submit]').focus()");
    await key('Enter');
    await until(
      "document.querySelector('h1')?.textContent==='Review your setup'",
    );
    for (const value of [
      'West shed',
      'Nagpur',
      'Simulated readings',
      'Finger millet',
      '1,000.5 kg',
    ])
      assert.ok(
        await evaluate(
          "document.querySelector('.setup-summary').innerText.includes(" +
            JSON.stringify(value) +
            ')',
        ),
      );
    assert.ok(
      await evaluate('document.documentElement.scrollWidth<=innerWidth'),
    );
    await shot('setup-' + width + '-review');
    await evaluate(
      "[...document.querySelectorAll('button')].find(b=>b.textContent==='Edit crop batch').click()",
    );
    await until(
      "document.querySelector('[name=crop]')?.value==='Finger millet'",
    );
    await evaluate("document.querySelector('button[type=submit]').click()");
    await until(
      "document.querySelector('h1')?.textContent==='Review your setup'",
    );
    assert.equal(setupRequests, 0);
    assert.ok(
      await evaluate(
        "!JSON.stringify({...localStorage}).includes('West shed')",
      ),
    );
    await evaluate("document.querySelector('.setup-actions a').click()");
    await until(
      "location.hash==='#walkthrough' && document.querySelector('.walkthrough')",
    );
    console.log(
      width,
      'keyboard flow, invalid weight, Back draft, summary, edit, no setup requests/storage and demo link passed',
    );
  }
  assert.deepEqual(errors, []);
  ws.send(JSON.stringify({ id: ++seq, method: 'Browser.close' }));
  await delay(250);
} finally {
  ws?.close();
  chrome.kill();
}
