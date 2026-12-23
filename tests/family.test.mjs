import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// What Mememaker hands Dashboard (public/ewo.config.json), checked with Folio's own rules, and the order a
// setting is decided in: this device's own choice, then Dashboard's value, then the built-in one
// (src/lib/defaults.ts, and public/boot.js before first paint).
import { checkManifest, resolve } from '../vendor/ewo/elements/config-core.js';
import { languageFor, themeFor } from '../src/lib/defaults.ts';

const manifest = JSON.parse(readFileSync(new URL('../public/ewo.config.json', import.meta.url), 'utf8'));

test('the manifest is one Dashboard takes: the family’s language and theme', () => {
  const { ok, problems, manifest: checked } = checkManifest(manifest);
  assert.deepEqual(problems, []);
  assert.ok(ok);
  assert.equal(checked.app, 'mememaker');
  assert.deepEqual(Object.keys(checked.settings), ['lang', 'theme']);
});

test('this device first, then Dashboard, then the browser', () => {
  const { values } = resolve(manifest, { family: { lang: 'de', theme: 'dark' } });
  assert.equal(languageFor('system', values.lang, 'en'), 'de');
  assert.equal(languageFor('en', values.lang, 'de'), 'en');
  assert.equal(themeFor('system', values.theme), 'dark');
  assert.equal(themeFor('light', values.theme), 'light');
  const none = resolve(manifest, {}).values;
  assert.equal(languageFor('system', none.lang, 'de'), 'de');
  assert.equal(themeFor('system', none.theme), 'system');
});
