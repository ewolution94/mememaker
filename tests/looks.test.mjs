import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dress, LOOKS, lookFor } from '../src/lib/looks.ts';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const css = read('src/looks.css');
const rules = (id) => css.slice(css.indexOf(id === 'candy' ? '[data-look] {' : `[data-look='${id}'] {`)).split('\n}')[0];

/** The two sides of a colour in the rules. */
const sides = (rule, name) => {
  const v = new RegExp(`--${name}: (?:light-dark\\((#\\w+), (#\\w+)\\)|(#\\w+));`).exec(rule);
  assert.ok(v, name);
  return v[3] ? [v[3], v[3]] : [v[1], v[2]];
};
const light = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

test('every theme starts the page in the same colours before and after the app is there', () => {
  const boot = read('public/boot.js');
  for (const look of LOOKS) {
    const pair = [dress(look, 0, false).ground, dress(look, 0, true).ground];
    assert.ok(boot.includes(`${look.id}: ['${pair[0]}', '${pair[1]}']`), `${look.id} in boot.js should be ${pair}`);
    assert.deepEqual(sides(rules(look.id), 'g'), pair, `${look.id} in looks.css`);
    assert.equal(/--c: (#\w+);/.exec(rules(look.id))[1], look.colours[0]);
  }
});

test('an unknown theme is the first one', () => {
  assert.equal(lookFor('nope').id, 'candy');
  assert.equal(lookFor(undefined).id, 'candy');
});

test('words are readable on every colour a card brings, in every theme, light and dark', () => {
  const candy = rules('candy');
  for (const look of LOOKS) {
    const rule = rules(look.id);
    const of = (name) => sides(rule.includes(`--${name}: `) ? rule : candy, name);
    look.colours.forEach((colour, n) => {
      const on = of('on-c')[0];
      assert.ok(contrast(on, colour) >= 4.5, `${look.id}: ${on} on ${colour} is ${contrast(on, colour).toFixed(2)}`);
      for (const dark of [false, true]) {
        const { ground } = dress(look, n, dark), ink = of('ink')[+dark];
        assert.ok(contrast(ink, ground) >= 4.5, `${look.id}${dark ? ' dark' : ''}: ${ink} on ${ground} is ${contrast(ink, ground).toFixed(2)}`);
      }
    });
    for (const dark of [0, 1]) for (const small of ['dock-ink', 'dock-ink-2']) for (const under of ['dock', 'dock-2']) {
      const v = contrast(of(small)[dark], of(under)[dark]);
      assert.ok(v >= 4.5, `${look.id} ${small} on ${under}: ${v.toFixed(2)}`);
    }
  }
});
