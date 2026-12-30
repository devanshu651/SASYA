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
  for (const [width, height] of [
    [1440, 1000],
    [390, 844],
    [360, 640],
  ]) {
    await size(width, height);
    await load(
      'http://127.0.0.1:5173/',
      "document.querySelector('.walkthrough')",
    );
    await evaluate(
      "document.querySelector('.walkthrough').scrollIntoView({block:'start'})",
    );
    for (const [weight, total, difference] of [
      [980, '₹21,060', '₹1,060 more'],
      [900, '₹19,300', '₹700 less'],
    ]) {
      await evaluate(
        "document.getElementsByName('saleable-weight')[0].focus()",
      );
      await cdp('Input.dispatchKeyEvent', {
        type: 'keyDown',
        key: weight === 900 ? 'ArrowRight' : ' ',
        code: weight === 900 ? 'ArrowRight' : 'Space',
        windowsVirtualKeyCode: weight === 900 ? 39 : 32,
      });
      await cdp('Input.dispatchKeyEvent', {
        type: 'keyUp',
        key: weight === 900 ? 'ArrowRight' : ' ',
        code: weight === 900 ? 'ArrowRight' : 'Space',
        windowsVirtualKeyCode: weight === 900 ? 39 : 32,
      });
      await until(
        "document.querySelector('.comparison-results').innerText.includes(" +
          JSON.stringify(difference) +
          ')',
      );
      assert.ok(
        await evaluate(
          "document.querySelector('.comparison-results').innerText.includes(" +
            JSON.stringify(total) +
            ')',
        ),
      );
      assert.ok(
        await evaluate('document.documentElement.scrollWidth<=innerWidth'),
        'Horizontal overflow',
      );
      await evaluate(
        "document.querySelector('.walkthrough').scrollIntoView({block:'start'})",
      );
      await delay(150);
      const clip = await evaluate(
        "(()=>{const r=document.querySelector('.walkthrough').getBoundingClientRect();return {x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height,scale:1}})()",
      );
      const { data } = await cdp('Page.captureScreenshot', {
        format: 'png',
        captureBeyondViewport: true,
        clip,
      });
      await writeFile(
        new URL('walkthrough-' + width + '-' + weight + '.png', out),
        Buffer.from(data, 'base64'),
      );
      console.log(
        width,
        weight,
        total,
        difference,
        'keyboard selection and layout passed',
      );
    }
  }
  assert.deepEqual(errors, []);
  ws.send(JSON.stringify({ id: ++seq, method: 'Browser.close' }));
  await delay(250);
} finally {
  ws?.close();
  chrome.kill();
}
