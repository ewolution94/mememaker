import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/lib/doc.ts';
import { fit, wrap } from '../src/lib/fit.ts';
import { find } from '../src/lib/search.ts';
import { ORIGINALS, TEMPLATES, template } from '../shared/templates.mjs';

const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6, msg ?? `${a} is not ${b}`);
const box = (part) => ({ ...d.textLayer('caption', { x: 100, y: 100, w: 400, h: 200 }), ...part });
/** Where a box's top left corner is on the canvas, turned. */
const topLeft = (l) => {
  const a = (l.turn * Math.PI) / 180;
  return [l.x + l.w / 2 - (l.w / 2) * Math.cos(a) + (l.h / 2) * Math.sin(a), l.y + l.h / 2 - (l.w / 2) * Math.sin(a) - (l.h / 2) * Math.cos(a)];
};

test('a template opens with an empty text in every slot', () => {
  for (const t of [...ORIGINALS, ...TEMPLATES]) {
    const doc = d.fromTemplate(t);
    assert.equal(d.texts(doc).length, t.slots.length);
    assert.ok(d.texts(doc).every((l) => l.text === ''));
    assert.ok(d.isDoc(JSON.parse(JSON.stringify(doc))));
  }
});

test('a picture is 1000 units wide at any size, its two texts inside it', () => {
  for (const [w, h] of [[4000, 3000], [400, 1200], [3000, 200]]) {
    const doc = d.fromPicture('x', w, h);
    assert.equal(doc.h, Math.round((1000 * h) / w));
    const [top, bottom] = d.texts(doc);
    assert.ok(top.y >= 0 && top.y + top.h <= bottom.y && bottom.y + bottom.h <= doc.h, `${w}x${h}`);
  }
});

test('the export: at least 1000 and at most 2400 wide, never over 4096 tall, white space included', () => {
  const size = (doc) => [d.frame(doc).w * d.exportScale(doc), d.frame(doc).h * d.exportScale(doc)].map(Math.round);
  assert.deepEqual(size(d.fromPicture('x', 300, 300)), [1000, 1000]);
  assert.deepEqual(size(d.fromPicture('x', 6000, 6000)), [2400, 2400]);
  assert.equal(size(d.fromPicture('x', 1000, 9000))[1], 4096);
  const doc = d.fromTemplate(template('no-yes'));
  doc.space = { top: 210, bottom: 130, colour: '#ffffff' };
  assert.deepEqual(size(doc), [1600, 2144]);
});

test('white space lies outside the picture: nothing on it moves', () => {
  const doc = d.fromTemplate(template('no-yes'));
  doc.space.top = 210;
  assert.deepEqual(d.frame(doc), { x: 0, y: -210, w: 1000, h: 1210 });
});

test('a touch finds the topmost box, turned ones too', () => {
  const doc = d.blank();
  const a = box(), b = box({ x: 300, turn: 90 });
  doc.layers = [a, b];
  assert.equal(d.layerAt(doc, 450, 200).id, b.id);
  assert.equal(d.layerAt(doc, 150, 200).id, a.id);
  // b lies on its side: past its flat end, but inside its upright one
  assert.equal(d.layerAt(doc, 500, 20).id, b.id);
  assert.equal(d.layerAt(doc, 690, 200), undefined);
  assert.equal(d.layerAt(doc, 95, 200), undefined);
  assert.equal(d.layerAt(doc, 95, 200, 10).id, a.id);
});

test('pulling the corner keeps the opposite one where it is, at any angle', () => {
  for (const turn of [0, 30, 90, -135]) {
    const l = box({ turn });
    const next = { ...l, ...d.resizeTo(l, 700, 650) };
    const [ax, ay] = topLeft(l), [bx, by] = topLeft(next);
    near(ax, bx, `x at ${turn}`);
    near(ay, by, `y at ${turn}`);
    assert.ok(next.w >= d.MIN_BOX && next.h >= d.MIN_BOX);
  }
});

test('a picture keeps its shape, and no box gets smaller than a finger can hold', () => {
  const pic = { id: 'p', kind: 'pic', image: 'x', flip: false, turn: 20, x: 100, y: 100, w: 300, h: 150 };
  const big = d.resizeTo(pic, 900, 500), tiny = d.resizeTo(pic, -900, -900);
  near(big.w / big.h, 2);
  near(tiny.w / tiny.h, 2);
  assert.ok(Math.min(tiny.w, tiny.h) >= d.MIN_BOX - 1e-6);
});

test('a pinch grows a box around its middle, and its letters with it', () => {
  const l = box(), next = d.scaled(l, 2);
  near(next.x + next.w / 2, l.x + l.w / 2);
  near(next.y + next.h / 2, l.y + l.h / 2);
  near(next.style.max, l.style.max * 2);
  assert.ok(d.scaled(l, 0.001).h >= d.MIN_BOX - 1e-6);
});

test('angles hold on to the straight ones; a dragged box to the middle, and it never gets lost', () => {
  assert.deepEqual([2, -3, 10, 88, 181, 270, 361].map((a) => d.snapTurn(a)), [0, 0, 10, 90, 180, -90, 0]);
  const doc = d.blank(), l = box();
  const mid = d.snapMove(doc, l, 303, 100, 8);
  assert.deepEqual([mid.x, mid.vertical, mid.horizontal], [300, true, false]);
  const far = d.snapMove(doc, l, -5000, 5000, 8);
  assert.deepEqual([far.x + l.w / 2, far.y + l.h / 2], [0, 1000]);
});

// Every letter half as wide as it is tall: enough of a font for the arithmetic.
const width = (s) => s.length * 50;
const opts = { max: 100, lead: 1.2, width };

test('text is as large as its box allows, in whole words', () => {
  assert.deepEqual(fit('Hi', { w: 500, h: 200 }, opts), { size: 100, lines: ['Hi'], step: 120 });
  const long = fit('one two three four five six seven', { w: 300, h: 200 }, opts);
  assert.ok(long.size < 100 && long.lines.length * long.step <= 200 + 1e-6);
  assert.equal(long.lines.join(' '), 'one two three four five six seven');
  assert.ok(long.lines.every((l) => (width(l) * long.size) / 100 <= 300 + 1e-6));
});

test('line breaks stay, blank lines too; a word no size can hold is broken, not lost', () => {
  assert.deepEqual(wrap('a\n\nb c', 1000, width), ['a', '', 'b c']);
  const word = 'x'.repeat(200);
  const out = fit(word, { w: 200, h: 100 }, opts);
  assert.ok(out.lines.length > 1);
  assert.equal(out.lines.join(''), word);
});

test('search: names before synonyms, both languages, accents or not', () => {
  assert.equal(find(TEMPLATES, '').length, TEMPLATES.length);
  assert.equal(find(TEMPLATES, 'two but')[0].id, 'two-buttons');
  assert.equal(find(TEMPLATES, 'zwei knöpfe')[0].id, 'two-buttons');
  assert.equal(find(TEMPLATES, 'zwei knopfe')[0].id, 'two-buttons');
  assert.equal(find(TEMPLATES, 'drake')[0].id, 'no-yes');
  assert.deepEqual(find(TEMPLATES, 'zzz'), []);
  assert.equal(find(ORIGINALS, 'drake')[0].id, 'drake-hotline-bling');
  assert.equal(find(ORIGINALS, 'abgelenkt')[0].id, 'distracted-boyfriend');
  assert.equal(find(ORIGINALS, 'grus plan')[0].id, 'grus-plan');
});
