import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
// The templates and stickers as data against the drawings they name (tools/art.mjs writes those).
import { ORIGINALS, TEMPLATES } from '../shared/templates.mjs';
import { STICKERS, EMOJI } from '../shared/stickers.mjs';
import { STRINGS, translate } from '../src/lib/strings.ts';

const at = (p) => new URL(`../public/${p}`, import.meta.url);
const size = (file) => /viewBox="0 0 (\d+) (\d+)"/.exec(readFileSync(at(file), 'utf8')).slice(1).map(Number);

test('every template has its drawing, at the size its slots are laid out on', () => {
  assert.equal(new Set(TEMPLATES.map((t) => t.id)).size, TEMPLATES.length);
  assert.deepEqual(readdirSync(at('templates')).sort(), TEMPLATES.map((t) => `${t.id}.svg`).sort());
  for (const t of TEMPLATES) assert.deepEqual(size(`templates/${t.id}.svg`), [t.w, t.h], t.id);
});

test('every template: ids the address takes, both names, a joke for every slot in both languages', () => {
  for (const t of TEMPLATES) {
    assert.match(t.id, /^[a-z-]+$/);
    assert.equal(t.w, 1000, t.id);
    assert.ok(t.slots.length && t.name.en && t.name.de, t.id);
    for (const lang of ['en', 'de']) assert.equal(t.example[lang].length, t.slots.length, `${t.id} ${lang}`);
    for (const s of t.slots) assert.ok(s.x >= 0 && s.y >= 0 && s.x + s.w <= t.w && s.y + s.h <= t.h, `${t.id}: a slot leaves the picture`);
  }
});

test('every original: an address of its own, a picture at imgflip, slots inside it, no copy of it here', () => {
  const ids = [...ORIGINALS, ...TEMPLATES].map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(ORIGINALS.map((t) => t.src)).size, ORIGINALS.length);
  for (const t of ORIGINALS) {
    assert.match(t.id, /^[a-z0-9-]+$/);
    assert.match(t.src, /^https:\/\/i\.imgflip\.com\/[a-z0-9]+\.(jpg|png)$/, t.id);
    assert.ok(t.w === 1000 && t.h > 0 && t.px > 0 && t.slots.length && t.name.en, t.id);
    for (const s of t.slots) assert.ok(s.x >= 0 && s.y >= 0 && s.w >= 40 && s.h >= 40 && s.x + s.w <= t.w && s.y + s.h <= t.h, `${t.id}: a slot leaves the picture`);
  }
});

test('every sticker has its drawing in its own shape', () => {
  assert.deepEqual(readdirSync(at('stickers')).sort(), STICKERS.map((s) => `${s.id}.svg`).sort());
  for (const s of STICKERS) assert.deepEqual(size(`stickers/${s.id}.svg`), [s.w, s.h], s.id);
  assert.equal(new Set(EMOJI).size, EMOJI.length);
});

test('the drawings carry nothing that runs and nothing from elsewhere', () => {
  for (const file of [...TEMPLATES.map((t) => `templates/${t.id}.svg`), ...STICKERS.map((s) => `stickers/${s.id}.svg`)]) {
    const svg = readFileSync(at(file), 'utf8').replace('http://www.w3.org/2000/svg', '');
    assert.doesNotMatch(svg, /<script|<foreignObject|\son\w+=|https?:/, file);
  }
});

test('the offline list names every drawing', () => {
  const list = JSON.parse(readFileSync(at('art.json'), 'utf8'));
  assert.deepEqual(list.toSorted(), [...TEMPLATES.map((t) => `/templates/${t.id}.svg`), ...STICKERS.map((s) => `/stickers/${s.id}.svg`)].sort());
});

test('English and German say the same things, with the same blanks', () => {
  assert.deepEqual(Object.keys(STRINGS.de), Object.keys(STRINGS.en));
  const blanks = (s) => [...s.matchAll(/\{\w+\}/g)].map(String).sort();
  for (const key of Object.keys(STRINGS.en)) assert.deepEqual(blanks(STRINGS.de[key]), blanks(STRINGS.en[key]), key);
  assert.equal(translate('en', 'text.n', { n: 2 }), 'Text 2');
});
