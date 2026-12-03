// A little headless Chrome driver for the development tools (Node 22+, standard library only):
// serves game/ on a local port, starts Chrome with a throwaway profile and talks to one page over
// the DevTools protocol. Not part of the hand-in.
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json',
};

/** Serves `root` on 127.0.0.1 at a free port; resolves to { port, close }. */
export async function serveDirectory(root) {
  const base = resolve(root);
  const server = createServer((request, response) => {
    let path = decodeURIComponent(new URL(request.url, 'http://local').pathname);
    if (path.endsWith('/')) path += 'index.html';
    const file = resolve(join(base, path));
    if (!file.startsWith(base + sep) || !existsSync(file) || !statSync(file).isFile()) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    createReadStream(file).pipe(response);
  });
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
  return { port: server.address().port, close: () => server.close() };
}

/** Starts headless Chrome at `width` x `height` and opens one page; resolves to a session. */
export async function openChrome({ chromePath, width = 1280, height = 720 }) {
  const profile = mkdtempSync(join(tmpdir(), 'wearwords-chrome-'));
  const chrome = spawn(chromePath, [
    '--headless=new', `--user-data-dir=${profile}`, '--remote-debugging-port=0', `--window-size=${width},${height}`,
    '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', 'about:blank',
  ], { stdio: 'ignore' });

  let url = null;
  for (let attempt = 0; attempt < 100 && !url; attempt += 1) {
    try {
      const [port, path] = readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n');
      if (port && path) url = `ws://127.0.0.1:${port}${path}`;
    } catch {
      // Chrome has not written the file yet.
    }
    if (!url) await new Promise((wait) => setTimeout(wait, 100));
  }
  if (!url) {
    chrome.kill();
    throw new Error('Chrome did not open its DevTools port');
  }

  const socket = new WebSocket(url);
  await new Promise((ready) => socket.addEventListener('open', ready, { once: true }));
  let nextId = 0;
  const waiting = new Map();
  const errors = [];
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.id && waiting.has(message.id)) {
      const { done, fail } = waiting.get(message.id);
      waiting.delete(message.id);
      if (message.error) fail(new Error(message.error.message));
      else done(message.result);
    } else if (message.method === 'Runtime.exceptionThrown') {
      errors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
    } else if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
      errors.push(message.params.args.map((arg) => arg.value ?? arg.description).join(' '));
    }
  });
  const call = (method, params = {}, sessionId) => {
    nextId += 1;
    socket.send(JSON.stringify({ id: nextId, method, params, sessionId }));
    return new Promise((done, fail) => waiting.set(nextId, { done, fail }));
  };

  const { targetId } = await call('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await call('Target.attachToTarget', { targetId, flatten: true });
  const send = (method, params) => call(method, params, sessionId);
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });

  return {
    send,
    errors,
    /** Evaluates `expression` in the page and returns its value. */
    async evaluate(expression) {
      const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    },
    /** Waits until `expression` is true in the page, up to `ms` milliseconds. */
    async waitFor(expression, ms = 15000) {
      for (let waited = 0; waited < ms; waited += 100) {
        if (await this.evaluate(expression).catch(() => false)) return true;
        await new Promise((wait) => setTimeout(wait, 100));
      }
      return false;
    },
    close() {
      socket.close();
      chrome.kill();
      setTimeout(() => {
        try {
          rmSync(profile, { recursive: true, force: true });
        } catch {
          // Chrome may still hold the profile; the temp folder is the system's to clear.
        }
      }, 500);
    },
  };
}

export const DEFAULT_CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
