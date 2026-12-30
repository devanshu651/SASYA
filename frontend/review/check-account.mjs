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
  const privatePosts = [];
  const previous = ws.onmessage;
  ws.onmessage = (e) => {
    previous(e);
    const m = JSON.parse(e.data);
    if (m.method === 'Network.requestWillBeSent' && m.params.request.postData)
      privatePosts.push(true);
  };
  for (const width of [1440, 360]) {
    await size(width, width === 360 ? 800 : 900);
    await load(
      'http://127.0.0.1:5173/',
      "document.querySelector('.landing-header')",
    );
    if (width === 360)
      await evaluate("document.querySelector('.nav-toggle').click()");
    await evaluate("document.querySelector('a.sign-in').click()");
    await until(
      "location.pathname==='/login' && document.querySelector('.account-main')",
    );
    assert.equal(await evaluate('document.activeElement.tagName'), 'H1');
    await cdp('Input.dispatchKeyEvent', {
      type: 'keyDown',
      key: 'Tab',
      code: 'Tab',
      windowsVirtualKeyCode: 9,
    });
    await cdp('Input.dispatchKeyEvent', {
      type: 'keyUp',
      key: 'Tab',
      code: 'Tab',
      windowsVirtualKeyCode: 9,
    });
    assert.equal(await evaluate('document.activeElement.type'), 'email');
    await cdp('Input.insertText', { text: 'preview@example.com' });
    await evaluate("document.querySelector('input[type=password]').focus()");
    await cdp('Input.insertText', { text: 'sample-value' });
    await evaluate(
      'document.querySelector(\'[aria-label="Show password"]\').click()',
    );
    assert.equal(
      await evaluate("document.querySelector('.with-action').type"),
      'text',
    );
    await evaluate(
      "document.querySelector('form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}))",
    );
    assert.ok(
      await evaluate("document.querySelector('button[type=submit]').disabled"),
    );
    assert.ok(
      await evaluate(
        "!JSON.stringify({...localStorage}).includes('preview@example.com') && !JSON.stringify({...localStorage}).includes('sample-value')",
      ),
    );
    assert.deepEqual(privatePosts, []);
    await evaluate("document.querySelector('.account-switch a').click()");
    await until("location.pathname==='/signup'");
    assert.equal(
      await evaluate("document.querySelector('input[type=email]').value"),
      '',
    );
    for (const page of ['signup', 'login']) {
      if (page === 'login') {
        await evaluate("document.querySelector('.account-switch a').click()");
        await until("location.pathname==='/login'");
      }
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
        const shot = await cdp('Page.captureScreenshot', { format: 'png' });
        await writeFile(
          new URL('account-' + page + '-' + width + '-' + theme + '.png', out),
          Buffer.from(shot.data, 'base64'),
        );
      }
    }
    await evaluate("document.querySelector('.account-demo').click()");
    await until(
      "location.pathname==='/' && location.hash==='#walkthrough' && document.querySelector('.walkthrough')",
    );
    assert.ok(
      await evaluate(
        "Math.abs(document.querySelector('.walkthrough').getBoundingClientRect().top)<4",
      ),
      'Walkthrough anchor',
    );
    assert.ok(
      await evaluate(
        "document.querySelector('.walkthrough').innerText.includes('Example scenario')",
      ),
    );
    await evaluate(
      "window.scrollTo(0,0);document.querySelector('.get-started').click()",
    );
    await until("location.pathname==='/signup'");
    console.log(
      width,
      'navigation, keyboard focus, password toggle, empty route state, disabled submit, storage/network privacy, themes and demo anchor passed',
    );
  }
  assert.deepEqual(errors, []);
  ws.send(JSON.stringify({ id: ++seq, method: 'Browser.close' }));
  await delay(250);
} finally {
  ws?.close();
  chrome.kill();
}
