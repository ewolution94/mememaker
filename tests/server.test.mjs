import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
// The production server on the built page: its headers, and that it answers for nothing it shouldn't.
// Needs `npm run build` first (CI builds before it tests); skipped without one.
const root = new URL('..', import.meta.url).pathname;
const built = existsSync(`${root}dist/index.html`);
const port = 8390 + Math.floor(Math.random() * 100);
const url = `http://127.0.0.1:${port}`;
let child;

before(async () => {
  if (!built) return;
  child = spawn(process.execPath, ['server/server.mjs', '--port', String(port)], { cwd: root, env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' }, stdio: 'ignore' });
  for (let i = 0; i < 100; i++) {
    if (await fetch(`${url}/healthz`).then((r) => r.ok, () => false)) return;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error('the server did not start');
});
after(() => child?.kill());

test('the page, on every address the app has', { skip: !built }, async () => {
  for (const path of ['/', '/t/no-yes', '/t/0-days-without', '/edit']) {
    const res = await fetch(url + path);
    assert.equal(res.status, 200, path);
    assert.match(await res.text(), /<div id="app">/);
  }
});

test('its content policy: our own origin, blob: for the pictures people pick, imgflip for the originals', { skip: !built }, async () => {
  const csp = (await fetch(url)).headers.get('content-security-policy');
  assert.match(csp, /img-src[^;]*'self'[^;]*blob:/);
  assert.match(csp, /default-src 'self'/);
  // imgflip for pictures only, never for anything that runs, and nobody else.
  assert.match(csp, /img-src[^;]*https:\/\/i\.imgflip\.com/);
  assert.match(csp, /connect-src[^;]*https:\/\/i\.imgflip\.com/);
  assert.doesNotMatch(csp.replaceAll('https://i.imgflip.com', ''), /https?:/);
  assert.doesNotMatch(csp, /script-src[^;]*imgflip|script-src[^;]*'unsafe-(inline|eval)'/);
});

test('the pre-paint script is in the page, and the policy lets exactly that one run', { skip: !built }, async () => {
  const res = await fetch(url);
  const scripts = [...(await res.text()).matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1);
  assert.ok(res.headers.get('content-security-policy').includes(`'sha256-${createHash('sha256').update(scripts[0][1]).digest('base64')}'`));
});

test('drawings come as SVG; a file that is not there is a 404, not the page', { skip: !built }, async () => {
  assert.match((await fetch(`${url}/templates/no-yes.svg`)).headers.get('content-type'), /svg/);
  assert.equal((await fetch(`${url}/templates/nope.svg`)).status, 404);
  assert.equal((await fetch(`${url}/assets/nope.js`)).status, 404);
});
