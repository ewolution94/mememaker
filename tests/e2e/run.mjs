// Mememaker end to end, in real browsers against the production server: a fresh build and its CSP.
//
//   node tests/e2e/run.mjs [--no-build] [--headed] [--port N] [--grep words] [--browser chromium|webkit]
//
// Every test runs in a fresh context, three at a time in each browser, and fails, on top of its own asserts, when
// the page logs an error or asks anything of another origin but imgflip's pictures, which a stand-in
// answers (`npm run check:originals` asks the real one). Two fingers go through Chromium's DevTools
// protocol (Playwright's touchscreen only taps), so that one is Chromium's alone.
// Locally only: CI runs the unit tests and the server's.

import { chromium, webkit } from 'playwright';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const option = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
/** A port nobody uses, so two runs side by side don't end up on one server. */
const free = () => new Promise((resolve) => {
  const s = net.createServer().listen(0, () => {
    const { port } = s.address();
    s.close(() => resolve(port));
  });
});
const port = Number(option('--port', 0)) || await free();
const grep = option('--grep', '');
const base = `http://localhost:${port}`;

if (!args.includes('--no-build')) {
  const { build } = await import('vite');
  await build({ root, logLevel: 'warn' });
}
const child = spawn(process.execPath, ['server/server.mjs', '--port', String(port)], { cwd: root, env: { ...process.env, PORT: String(port) }, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; ; i++) {
  if (await fetch(`${base}/healthz`).then((r) => r.ok, () => false)) break;
  if (i > 100) throw new Error('The server did not start');
  await new Promise((r) => setTimeout(r, 100));
}

const DESK = { viewport: { width: 1280, height: 800 } };
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };

const tests = [];
const test = (name, opts, run) => tests.push({ name, opts, run });

// ---- helpers ----------------------------------------------------------------------
/** The nth text's field on a wide screen, which shows them all. */
const field = (page, n) => page.locator('[data-text] ewo-field textarea').nth(n);
/** A phone has one field; its numbered dots say which text it writes. */
const dot = (page, n) => page.locator('.dots').getByRole('button', { name: `Text ${n + 1}`, exact: true });
const write = async (page, n, words) => {
  await dot(page, n).click();
  await field(page, 0).fill(words);
};
const button = (page, name) => page.getByRole('button', { name, exact: true });
const tool = (page, name) => page.locator('nav').getByText(name, { exact: true });
/** A colour in the canvas, at a point given as fractions of it. */
const pixel = (page, fx, fy) => page.evaluate(([x, y]) => {
  const c = document.querySelector('.stage canvas');
  return [...c.getContext('2d').getImageData(Math.round(x * c.width), Math.round(y * c.height), 1, 1).data];
}, [fx, fy]);
const settled = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const kept = (page) => page.evaluate(() => new Promise((resolve) => {
  const open = indexedDB.open('mememaker', 1);
  open.onsuccess = () => {
    const all = open.result.transaction('drafts').objectStore('drafts').getAll();
    all.onsuccess = () => (open.result.close(), resolve(all.result.map((d) => ({ doc: d.doc, thumb: !!d.thumb }))));
  };
}));
/** Waits until what's kept on the device passes a check: the app saves by itself, half a second later. */
async function until(page, ok, why) {
  for (let i = 0; i < 40; i++) {
    const all = await kept(page);
    if (ok(all)) return all;
    await page.waitForTimeout(100);
  }
  assert.fail(`${why}: ${JSON.stringify(await kept(page)).slice(0, 600)}`);
}
/** Where the meme is, once it has landed. */
const stageBox = async (page) => {
  await page.locator('.stage').evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  return page.locator('.stage').boundingBox();
};
const drag = async (page, from, to) => {
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, { steps: 4 });
  await page.mouse.move(...to, { steps: 4 });
  await page.mouse.up();
};
const middle = async (loc) => {
  const b = await loc.boundingBox();
  return [b.x + b.width / 2, b.y + b.height / 2];
};
const noSideways = async (page) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the page scrolls sideways');
/** A picture made in the page: left half red, right half blue. */
const picture = async (page, w = 900, h = 600, type = 'image/png') => Buffer.from(await page.evaluate(async ([w, h, type]) => {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const g = c.getContext('2d');
  g.fillStyle = '#ff0000'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#0000ff'; g.fillRect(w / 2, 0, w, h);
  return c.toDataURL(type).split(',')[1];
}, [w, h, type]), 'base64');
const pngSize = (buf) => [buf.readUInt32BE(16), buf.readUInt32BE(20)];

// ---- the deck ---------------------------------------------------------------------
const who = (page) => page.locator('.who').textContent();
const top = (page) => page.locator('.cd[data-o="0"]');

test('the deck: the round buttons, the arrow keys and the strip turn it, and it has no end', PHONE, async (page) => {
  await page.goto(base);
  assert.equal(await who(page), 'Drake Hotline Bling');
  await noSideways(page);
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => document.querySelector('.who').textContent === 'Two Buttons');
  await button(page, 'The one before').click();
  await button(page, 'The one before').click();
  assert.notEqual(await who(page), 'Drake Hotline Bling');
  await page.keyboard.press('ArrowRight');
  assert.equal(await who(page), 'Drake Hotline Bling');
  // Its colour goes with it.
  const ground = () => page.evaluate(() => [document.documentElement.style.getPropertyValue('--g'), document.querySelector('meta[name="theme-color"]').content]);
  const [was] = await ground();
  await page.locator('.strip button').nth(2).click();
  assert.equal(await who(page), 'Distracted Boyfriend');
  await settled(page);
  const [now, bar] = await ground();
  assert.ok(now !== was && bar === now, `${was}, ${now}, ${bar}`);
  await button(page, 'Surprise me').click();
  assert.notEqual(await who(page), 'Distracted Boyfriend');
  // Never more than the cards near the top.
  assert.ok(await page.locator('.cd').count() <= 7);
});

test('on a phone the deck is a pile: a swipe to either side throws the card off, the button brings it back', PHONE, async (page) => {
  await page.goto(base);
  await top(page).waitFor();
  await page.waitForTimeout(500);
  const at = await middle(top(page));
  const name = (n) => page.waitForFunction((x) => document.querySelector('.who').textContent === x, n);
  const thrown = () => page.locator('.cd[data-o="-1"]').evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).e);
  await drag(page, at, [at[0] - 150, at[1]]);
  await name('Two Buttons');
  await page.waitForTimeout(700);
  assert.ok(await thrown() < -300, 'off to the left');
  await drag(page, at, [at[0] + 150, at[1]]);
  await name('Distracted Boyfriend');
  await page.waitForTimeout(700);
  assert.ok(await thrown() > 300, 'off to the right');
  await noSideways(page);
  // The last one back, then the one before that.
  await button(page, 'The one before').click();
  await name('Two Buttons');
  await button(page, 'The one before').click();
  await name('Drake Hotline Bling');
  // Also after a jump: what was on top last, not its neighbour.
  await page.locator('.strip button').nth(5).click();
  await button(page, 'Surprise me').click();
  await button(page, 'The one before').click();
  await button(page, 'The one before').click();
  await name('Drake Hotline Bling');
});

test('two memes of your own are a pile too: each swipe slips one under the other', PHONE, async (page) => {
  for (const words of ['One', 'Two']) {
    await page.goto(`${base}/t/drake-hotline-bling`);
    await field(page, 0).fill(words);
    await until(page, (all) => all.some((d) => d.doc.layers[0].text === words), words);
  }
  await page.goto(base);
  await button(page, 'Yours 2').click();
  await page.waitForTimeout(600);
  const at = await middle(top(page));
  for (const [way, words] of [[150, 'One'], [150, 'Two'], [-150, 'One'], [-150, 'Two']]) {
    assert.equal(await page.locator('.cd').count(), 2);
    assert.equal(await page.locator('.cd[data-o="1"]').count(), 1);
    await drag(page, at, [at[0] + way, at[1]]);
    await page.waitForFunction((x) => document.querySelector('.who').textContent === x, words);
    await page.waitForTimeout(500);
  }
});

test('a heart puts a template on the favourites pile, first in line, still there next time; taking it out can be undone', PHONE, async (page) => {
  await page.goto(base);
  const heart = (name) => button(page, `Favourite: ${name}`);
  await heart('Drake Hotline Bling').click();
  assert.equal(await heart('Drake Hotline Bling').getAttribute('aria-pressed'), 'true');
  await page.keyboard.press('ArrowRight');
  assert.equal(await heart('Two Buttons').getAttribute('aria-pressed'), 'false');
  await heart('Two Buttons').click();
  // From the page with all of them too, without opening the template.
  await page.getByRole('link', { name: 'All 213 memes' }).click();
  await heart('Surprised Koala').click();
  assert.equal(new URL(page.url()).pathname, '/all');
  assert.equal(await heart('Two Buttons').getAttribute('aria-pressed'), 'true');
  await button(page, 'Back').click();
  await page.reload();
  await button(page, 'Favourites 3').click();
  assert.equal(await who(page), 'Surprised Koala');
  await page.keyboard.press('ArrowRight');
  assert.equal(await who(page), 'Two Buttons');
  // Into the template and back: still on this pile, on this card.
  await page.getByRole('link', { name: 'Write on it' }).click();
  await field(page, 0).waitFor();
  await button(page, 'Back').click();
  await button(page, 'Favourites 3').waitFor();
  assert.equal(await page.locator('.hearts').getAttribute('aria-pressed'), 'true');
  assert.equal(await who(page), 'Two Buttons');
  // Out of the pile, and back to where it lay.
  await heart('Two Buttons').click();
  await button(page, 'Favourites 2').waitFor();
  assert.equal(await who(page), 'Drake Hotline Bling');
  await button(page, 'Undo').click();
  await button(page, 'Favourites 3').waitFor();
  assert.equal(await who(page), 'Two Buttons');
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('mememaker:favourites'))), ['surprised-koala', 'two-buttons', 'drake-hotline-bling']);
});

test('the last heart gone, the templates are back; what was kept is checked when it is read', PHONE, async (page) => {
  await page.goto(base);
  await page.evaluate(() => localStorage.setItem('mememaker:favourites', '["two-buttons","no-such-template",7,"two-buttons"]'));
  await page.reload();
  await button(page, 'Favourites 1').click();
  await button(page, 'Favourite: Two Buttons').click();
  await page.waitForFunction(() => !document.querySelector('.which'));
  assert.equal(await who(page), 'Two Buttons');
  await page.evaluate(() => localStorage.setItem('mememaker:favourites', '{broken'));
  await page.reload();
  await top(page).waitFor();
  assert.equal(await page.locator('.which').count(), 0);
});

test('no name is cut off on a phone or a laptop, and the heart stands right beside it', PHONE, async (page) => {
  await page.goto(base);
  await top(page).waitFor();
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [[390, 844], [320, 640], [1280, 800]]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(150);
    const bad = await page.evaluate(async () => {
      const out = [];
      const words = document.querySelector('.who span');
      for (let i = 0; i < 213; i++) {
        await new Promise((r) => setTimeout(r));
        const range = document.createRange();
        range.selectNodeContents(words);
        const lines = [...range.getClientRects()];
        const line = parseFloat(getComputedStyle(words).lineHeight);
        const rows = Math.round(words.scrollHeight / line);
        const room = Number(getComputedStyle(words).webkitLineClamp);
        const gap = document.querySelector('.title .heart').getBoundingClientRect().left - Math.max(...lines.map((r) => r.right));
        if (rows > room || gap > 16 || gap < -1) out.push(`${words.textContent}: ${rows} rows of ${room}, heart ${Math.round(gap)} px away`);
        dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
      }
      return out;
    });
    assert.deepEqual(bad, [], `${width} px`);
  }
});

test('the text boxes on the cards can be switched off, and stay off', PHONE, async (page) => {
  await page.goto(base);
  await page.locator('.cd i').first().waitFor();
  await page.locator('ewo-settings-button').click();
  await page.locator('ewo-switch', { hasText: 'Text boxes on the cards' }).click();
  await page.waitForFunction(() => !document.querySelector('.cd i'));
  await page.reload();
  await top(page).waitFor();
  await page.waitForTimeout(400);
  assert.equal(await page.locator('.cd i').count(), 0);
  await page.locator('ewo-settings-button').click();
  await page.locator('ewo-switch', { hasText: 'Text boxes on the cards' }).click();
  await page.locator('.cd i').first().waitFor();
});

test('the home fits a small phone, one on its side and a desktop in German, with a pile of your own', { ...PHONE, locale: 'de-DE', lang: null }, async (page) => {
  await page.goto(`${base}/t/distracted-boyfriend`);
  await field(page, 0).fill('Meins');
  await until(page, ([d]) => d?.doc.layers[0].text === 'Meins');
  await page.evaluate(() => localStorage.setItem('mememaker:favourites', '["two-buttons","drake-hotline-bling"]'));
  for (const look of ['candy', 'stickers', 'marshmallow', 'newspaper', 'computer']) {
    await page.evaluate((l) => localStorage.setItem('mememaker:look', l), look);
    await page.goto(base);
    await page.evaluate(() => document.fonts.ready);
    await button(page, 'Deine 1').click();
    for (const [width, height] of [[390, 844], [360, 700], [320, 640], [844, 390], [667, 375], [1024, 768], [1440, 860]]) {
      await page.setViewportSize({ width, height });
      await settled(page);
      const out = await page.evaluate(() => {
        const box = (el) => el.getBoundingClientRect(), track = box(document.querySelector('.which'));
        const cut = [...document.querySelectorAll('.home :is(.ring, .pill, .all, .which, .heart, ewo-settings-button)')].filter((el) => box(el).left < 8 || box(el).right > innerWidth - 8);
        const spilt = [...document.querySelectorAll('.which button')].filter((el) => box(el).left < track.left - 1 || box(el).right > track.right + 1 || el.scrollWidth > el.clientWidth);
        return [...cut, ...spilt].map((el) => el.className || el.textContent);
      });
      assert.deepEqual(out, [], `${look} at ${width}`);
    }
    await page.setViewportSize({ width: 390, height: 844 });
  }
});

test('templates and your own memes are named side by side, and each leads back to where it was', PHONE, async (page) => {
  await page.goto(base);
  await top(page).waitFor();
  assert.equal(await page.locator('.which').count(), 0);
  await page.goto(`${base}/t/distracted-boyfriend`);
  await field(page, 0).fill('Mine');
  await until(page, ([d]) => d?.doc.layers[0].text === 'Mine');
  await button(page, 'Back').click();
  await button(page, 'Yours 1').click();
  assert.equal(await who(page), 'Mine');
  const pressed = () => page.locator('.which [aria-pressed="true"]').allTextContents();
  assert.deepEqual(await pressed(), ['Yours1']);
  // The one that's on stays on, and the arrow keys still turn the deck, not the switch.
  await button(page, 'Yours 1').click();
  await page.keyboard.press('ArrowRight');
  assert.deepEqual(await pressed(), ['Yours1']);
  await button(page, 'Templates').click();
  assert.equal(await who(page), 'Distracted Boyfriend');
  assert.deepEqual(await pressed(), ['Templates']);
  await page.getByRole('link', { name: 'All 213 memes' }).waitFor();
  for (const width of [390, 360, 320]) {
    await page.setViewportSize({ width, height: 700 });
    await noSideways(page);
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('.which button')].every((b) => b.scrollWidth <= b.clientWidth && b.getBoundingClientRect().right <= innerWidth - 10)), `${width}: cut off`);
  }
});

test('the editor’s bar fits small phones in German too, in every theme', { ...PHONE, locale: 'de-DE', lang: null }, async (page) => {
  for (const look of ['candy', 'stickers', 'marshmallow', 'newspaper', 'computer']) {
    await page.goto(base);
    await page.evaluate((l) => localStorage.setItem('mememaker:look', l), look);
    await page.goto(`${base}/t/drake-hotline-bling`);
    await button(page, 'Speichern').waitFor();
    await page.evaluate(() => document.fonts.ready);
    for (const width of [390, 375, 360, 320]) {
      await page.setViewportSize({ width, height: 700 });
      const [back, steps, settings] = await page.evaluate(() => [...document.querySelectorAll('.shell header > *')].map((x) => { const r = x.getBoundingClientRect(); return [r.left, r.right]; }));
      assert.ok(settings[1] <= width - 10 && back[1] < steps[0] && steps[1] < settings[0], `${look} at ${width}: ${JSON.stringify([back, steps, settings])}`);
      assert.ok(Math.abs(steps[0] + steps[1] - width) <= 2, `${look} at ${width}: not in the middle`);
    }
  }
});

test('a button grows under the mouse without its words moving or being scaled', DESK, async (page) => {
  for (const look of ['candy', 'computer']) {
    await page.goto(base);
    await page.evaluate((l) => localStorage.setItem('mememaker:look', l), look);
    await page.reload();
    await settled(page);
    for (const sel of ['.own', 'button.ring.small', '.pill', '.go .ring']) {
      await page.mouse.move(5, 300);
      await page.waitForTimeout(250);
      const el = page.locator(sel).first();
      await el.evaluate((b) => {
        const what = b.querySelector('svg, .word') ?? b.firstChild;
        const r = document.createRange();
        r.selectNodeContents(what);
        const at = () => { const x = what.getBoundingClientRect ? what.getBoundingClientRect() : r.getBoundingClientRect(); return [x.left, x.top, x.width, x.height].join(); };
        window.seen = new Set([`${at()} none`]);
        window.rings = new Set();
        const look = () => { seen.add(`${at()} ${getComputedStyle(b).transform}`); rings.add(getComputedStyle(b, '::before').boxShadow); window.raf = requestAnimationFrame(look); };
        look();
      });
      const calm = await el.evaluate((b) => getComputedStyle(b, '::before').boxShadow);
      await el.hover();
      await page.waitForTimeout(350);
      const [seen, grown, steps] = await el.evaluate((b) => { cancelAnimationFrame(raf); return [[...window.seen], getComputedStyle(b, '::before').boxShadow, window.rings.size]; });
      assert.equal(seen.length, 1, `${look} ${sel}: ${seen}`);
      assert.notEqual(grown, calm, `${look} ${sel} doesn't react`);
      assert.ok(steps > 3, `${look} ${sel}: jumps instead of growing`);
    }
  }
});

test('the cat beside the name stands on the colour of the card', PHONE, async (page) => {
  await page.goto(base);
  const tile = () => page.locator('h1 .mark').evaluate((el) => getComputedStyle(el).backgroundColor);
  await page.waitForTimeout(600);
  assert.equal(await tile(), 'rgb(255, 107, 61)');
  assert.ok(await page.locator('h1 .mark img').evaluate((el) => el.naturalWidth > 0));
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(700);
  assert.equal(await tile(), 'rgb(92, 195, 255)');
});

test('on a wide screen a swipe goes the way it is pulled, a short pull lets go, a tap opens the card', DESK, async (page) => {
  await page.goto(base);
  await top(page).waitFor();
  await page.waitForTimeout(500);
  const at = await middle(top(page));
  await drag(page, at, [at[0] - 160, at[1]]);
  await page.waitForFunction(() => document.querySelector('.who').textContent === 'Two Buttons');
  assert.equal(new URL(page.url()).pathname, '/');
  await page.waitForTimeout(600);
  await drag(page, at, [at[0] + 160, at[1]]);
  await page.waitForFunction(() => document.querySelector('.who').textContent === 'Drake Hotline Bling');
  await page.waitForTimeout(600);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(600);
  await page.mouse.move(...at);
  await page.mouse.down();
  await page.mouse.move(at[0] - 40, at[1], { steps: 3 });
  await page.waitForTimeout(300);
  await page.mouse.up();
  assert.equal(await who(page), 'Two Buttons');
  // A neighbour comes forward; the top one opens.
  await page.locator('.cd[data-o="1"]').click();
  assert.equal(await who(page), 'Distracted Boyfriend');
  await page.waitForTimeout(600);
  await page.mouse.click(...at);
  await page.locator('.stage canvas').waitFor();
  assert.equal(new URL(page.url()).pathname, '/t/distracted-boyfriend');
  await button(page, 'Back').click();
  await top(page).waitFor();
  assert.equal(await who(page), 'Distracted Boyfriend');
});

test('all of them on one page: search narrows it down and says when nothing fits', PHONE, async (page) => {
  await page.goto(base);
  await page.getByRole('link', { name: 'All 213 memes' }).click();
  await page.locator('.tile').first().waitFor();
  const all = await page.locator('.tile').count();
  assert.equal(all, 213);
  // Under their usual names, with the link back that imgflip asks for.
  assert.equal(await page.locator('.tile .name').first().textContent(), 'Drake Hotline Bling');
  assert.equal(await page.locator('.credit a').getAttribute('href'), 'https://imgflip.com');
  await noSideways(page);
  const search = page.getByRole('searchbox');
  await search.fill('drake');
  await page.waitForFunction(() => document.querySelectorAll('.tile').length === 1);
  await search.fill('qqq');
  await page.getByText('No template for “qqq”').waitFor();
  assert.equal(await page.locator('.more ewo-button').getAttribute('href'), 'https://imgflip.com/memesearch?q=qqq');
  await search.fill('');
  await page.waitForFunction((n) => document.querySelectorAll('.tile').length === n, all);
});

test('from the page with all of them into a template and back, to where it was scrolled; then to the deck', PHONE, async (page) => {
  await page.goto(base);
  await page.getByRole('link', { name: 'All 213 memes' }).click();
  await page.locator('.tile').first().waitFor();
  await page.waitForTimeout(400);
  await page.locator('.tile[href="/t/surprised-koala"]').scrollIntoViewIfNeeded();
  await settled(page);
  const at = await page.evaluate(() => scrollY);
  assert.ok(at > 200);
  await page.locator('.tile[href="/t/surprised-koala"]').click();
  await page.locator('.stage canvas').waitFor();
  await button(page, 'Back').click();
  await page.locator('.tile').first().waitFor();
  await page.waitForFunction((y) => Math.abs(scrollY - y) < 4, at);
  await button(page, 'Back').click();
  await top(page).waitFor();
  assert.equal(await who(page), 'Surprised Koala');
  // Nothing was written, so nothing is kept.
  assert.equal((await kept(page)).length, 0);
});

test('the themes: picked in the settings, there before the first paint next time, readable in each', PHONE, async (page) => {
  await page.goto(base);
  await page.locator('ewo-settings-button').click();
  for (const [name, id, font] of [['Stickers', 'stickers', 'Titan One'], ['Marshmallow', 'marshmallow', 'Fredoka'], ['Newspaper', 'newspaper', 'Anton'], ['Old computer', 'computer', 'Jersey 15'], ['Candy', 'candy', 'Bowlby One']]) {
    await page.getByRole('radio', { name }).click();
    await page.waitForFunction((x) => document.documentElement.dataset.look === x, id);
    assert.ok((await page.locator('.who').evaluate((el) => getComputedStyle(el).fontFamily)).includes(font), name);
    assert.equal(await page.getByRole('radio', { name }).getAttribute('aria-checked'), 'true');
  }
  await page.getByRole('radio', { name: 'Newspaper' }).click();
  await page.waitForFunction(() => document.documentElement.dataset.look === 'newspaper');
  await page.addInitScript(() => addEventListener('DOMContentLoaded', () => (window.first = [document.documentElement.dataset.look, document.querySelector('meta[name="theme-color"]').content])));
  await page.reload();
  assert.deepEqual(await page.evaluate(() => window.first), ['newspaper', '#f3eee2']);
});

// ---- writing ----------------------------------------------------------------------
test('what is typed shows on the meme, is kept by itself, and is there after a reload', PHONE, async (page) => {
  await page.goto(`${base}/t/two-buttons`);
  await write(page, 0, 'Fix it');
  await write(page, 2, 'Me');
  await until(page, ([d]) => d?.doc.layers[2].text === 'Me' && d.thumb, 'kept');
  assert.match(page.url(), /\/edit#[a-z0-9]+$/);
  await page.reload();
  await field(page, 0).waitFor();
  assert.equal(await field(page, 0).inputValue(), 'Fix it');
  await noSideways(page);
  await page.goto(base);
  await button(page, 'Yours 1').click();
  await page.waitForFunction(() => document.querySelector('.who').textContent === 'Fix it');
  await page.getByRole('link', { name: 'Keep writing' }).click();
  await field(page, 0).waitFor();
  assert.equal(await field(page, 0).inputValue(), 'Fix it');
});

test('a hundred quick changes to a fresh template touch the history once, and the last one is kept', PHONE, async (page) => {
  // Safari throws after 100 history calls in 10 seconds.
  await page.addInitScript(() => {
    window.calls = 0;
    const original = history.replaceState;
    history.replaceState = function (...args) {
      window.calls++;
      return original.apply(this, args);
    };
  });
  await page.goto(`${base}/t/drake-hotline-bling`);
  await field(page, 0).waitFor();
  await page.evaluate(() => (window.calls = 0));
  await field(page, 0).evaluate(async (el) => {
    for (let i = 1; i <= 130; i++) {
      el.value = `Change ${i}`;
      el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
      await new Promise((r) => setTimeout(r));
    }
  });
  await until(page, (all) => all[0]?.doc.layers.some((l) => l.text === 'Change 130'), 'the last change was not kept');
  assert.equal(await page.evaluate(() => window.calls), 1);
  assert.match(page.url(), /\/edit#[a-z0-9]+$/);
});

test('a phone writes one text after the other in one field, and the arrow ends in saving', PHONE, async (page) => {
  await page.goto(`${base}/t/distracted-boyfriend`);
  await page.getByText('2 to go').waitFor();
  await field(page, 0).fill('New');
  await field(page, 0).focus();
  await button(page, 'Next text').click();
  await page.waitForFunction(() => document.activeElement?.localName === 'ewo-field');
  await page.keyboard.type('Me');
  await button(page, 'Next text').click();
  await page.keyboard.type('Old');
  await page.getByText('Last one').waitFor();
  await until(page, ([d]) => d?.doc.layers.map((l) => l.text).join() === 'New,Me,Old', 'all three');
  await button(page, 'Finish and save').click();
  await page.locator('.shot img').waitFor();
});

test('a template: its picture on the canvas, the link to imgflip, saved at 1000 px or its own size', DESK, async (page) => {
  await page.goto(`${base}/t/drake-hotline-bling`);
  await field(page, 0).fill('Drawn');
  await page.waitForFunction(() => document.querySelector('.stage canvas').getContext('2d').getImageData(8, 8, 1, 1).data[2] > 150);
  assert.equal(await page.locator('.credit a').getAttribute('href'), 'https://imgflip.com');
  await button(page, 'Save').click();
  await page.locator('.shot img').waitFor();
  const [file] = await Promise.all([page.waitForEvent('download'), button(page, 'Save the picture').click()]);
  assert.deepEqual(pngSize(await readFile(await file.path())), [1200, 1200]);
});

test('imgflip out of reach: the editor says so, and a blank canvas still works', DESK, async (page) => {
  await page.route('https://i.imgflip.com/**', (r) => r.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' } }));
  await page.goto(`${base}/t/disaster-girl`);
  await page.getByText('A picture didn’t load', { exact: false }).first().waitFor();
  await page.goto(base);
  await button(page, 'Blank canvas').click();
  await field(page, 0).waitFor();
  await field(page, 0).fill('Fine');
  await button(page, 'Save').click();
  await page.locator('.shot img').waitFor();
});

test('undo and redo, by button and by key, take typing back in one step', DESK, async (page) => {
  await page.goto(`${base}/t/drake-hotline-bling`);
  await field(page, 0).pressSequentially('Hello', { delay: 10 });
  await button(page, 'Undo').click();
  assert.equal(await field(page, 0).inputValue(), '');
  await button(page, 'Redo').click();
  assert.equal(await field(page, 0).inputValue(), 'Hello');
  await field(page, 0).focus();
  await page.keyboard.press('ControlOrMeta+z');
  assert.equal(await field(page, 0).inputValue(), '');
  await page.keyboard.press('ControlOrMeta+Shift+z');
  assert.equal(await field(page, 0).inputValue(), 'Hello');
});

test('the look of one text, and of all of them with none selected', DESK, async (page) => {
  await page.goto(`${base}/t/drake-hotline-bling`);
  await field(page, 0).fill('One');
  await field(page, 1).fill('Two');
  await page.getByRole('radio', { name: 'Loud' }).click();
  await page.getByRole('radio', { name: 'Left' }).click();
  await button(page, 'All capitals').click();
  await page.getByRole('radio', { name: 'Behind' }).click();
  await button(page, 'Yellow').click();
  const styles = ([d]) => d.doc.layers.map((l) => l.style);
  const [first, second] = styles(await until(page, ([d]) => d?.doc.layers[1].style.plate, 'the look of one'));
  assert.deepEqual([first.font, first.plate, first.align, first.caps], ['caption', null, 'center', false]);
  assert.deepEqual([second.font, second.plate, second.align, second.caps], ['loud', '#ffd21f', 'left', true]);
  // Beside the meme: nothing selected, so the panel speaks for all.
  await page.locator('.stage').focus();
  await page.keyboard.press('Escape');
  await page.getByText('All texts').waitFor();
  await page.getByRole('radio', { name: 'Typed' }).click();
  await until(page, (d) => styles(d).every((s) => s.font === 'typed'), 'the look of all');
});

test('the size slider always shows: a full box grows with the letters, and goes back in one step', DESK, async (page) => {
  await page.goto(`${base}/t/distracted-boyfriend`);
  await field(page, 0).fill('A shiny new framework');
  const was = (await until(page, ([d]) => d?.doc.layers[0].text.endsWith('framework'), 'typed'))[0].doc.layers[0];
  const b = await page.locator('.sizes ewo-slider').boundingBox();
  await drag(page, [b.x + 40, b.y + b.height / 2], [b.x + b.width * 0.6, b.y + b.height / 2]);
  const now = (await until(page, ([d]) => d.doc.layers[0].style.max > 120, 'larger'))[0].doc.layers[0];
  assert.ok(now.h > was.h * 1.3 && now.y + now.h <= 667, `${was.h} to ${now.h}`);
  await button(page, 'Undo').click();
  assert.equal((await until(page, ([d]) => d.doc.layers[0].style.max < 60, 'undone'))[0].doc.layers[0].h, was.h);
});

test('typing on a selected text goes into its field, from the first letter', DESK, async (page) => {
  await page.goto(`${base}/t/drake-hotline-bling`);
  await field(page, 0).waitFor();
  const b = await stageBox(page);
  await page.mouse.click(b.x + b.width * 0.75, b.y + b.height * 0.75);
  await page.keyboard.type('Hello');
  assert.equal(await field(page, 1).inputValue(), 'Hello');
});

test('on a phone Style shows all of itself at once, for one text or for all', PHONE, async (page) => {
  await page.goto(`${base}/t/distracted-boyfriend`);
  await write(page, 0, 'Me');
  await tool(page, 'Style').click();
  await button(page, 'Yellow').click();
  // Nothing to scroll for, and the meme still in sight.
  assert.ok(await page.evaluate(() => { const a = document.querySelector('.scroll'); return a.scrollHeight <= a.clientHeight + 1; }), 'the style panel scrolls');
  assert.ok((await page.locator('.stage').boundingBox()).width > 250, 'the meme shrank away');
  await noSideways(page);
  await until(page, ([d]) => d?.doc.layers[0].style.colour === '#ffd21f' && d.doc.layers[1].style.colour === '#ffffff', 'one in yellow');
  await button(page, 'All').click();
  await button(page, 'Pink').click();
  await until(page, ([d]) => d.doc.layers.every((l) => l.style.colour === '#ff4d8d'), 'all in pink');
});

test('a link to imgflip in the search opens its picture, one of ours with its text places', DESK, async (page) => {
  await page.goto(`${base}/all`);
  const search = page.getByRole('searchbox');
  await search.fill('https://imgflip.com/memetemplate/181913649/Drake-Hotline-Bling');
  await field(page, 1).waitFor();
  assert.equal(new URL(page.url()).pathname, '/t/drake-hotline-bling');
  await page.goto(`${base}/all`);
  await search.fill('https://imgflip.com/memetemplate/123456789/Something');
  await field(page, 1).waitFor();
  assert.match(page.url(), /\/edit#/);
  await page.waitForFunction(() => document.querySelector('.stage canvas').getContext('2d').getImageData(8, 8, 1, 1).data[2] > 150);
  await page.route('https://i.imgflip.com/**', (r) => r.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' } }));
  await page.goto(`${base}/all`);
  await search.fill('https://imgflip.com/memetemplate/123456780/Gone');
  await page.getByText('no picture behind that link', { exact: false }).first().waitFor();
});

// ---- moving things ----------------------------------------------------------------
test('the mouse moves a sticker, sizes and turns it by its corners; keys nudge, copy and remove it', DESK, async (page) => {
  await page.goto(`${base}/t/monkey-puppet`);
  await tool(page, 'Sticker').click();
  await button(page, 'Crown').click();
  await page.locator('.frame').waitFor();
  await page.waitForTimeout(500);
  const crown = async () => (await until(page, ([d]) => d?.doc.layers.some((l) => l.sticker), 'the crown'))[0].doc.layers.findLast((l) => l.sticker);
  const was = await crown();
  const at = await middle(page.locator('.frame'));
  await drag(page, at, [at[0] - 120, at[1] - 90]);
  await page.waitForTimeout(800);
  const moved = await crown();
  assert.ok(moved.x < was.x - 50 && moved.y < was.y - 50, 'moved');
  const size = await middle(button(page, 'Resize'));
  await drag(page, size, [size[0] + 80, size[1] + 60]);
  const turn = await middle(button(page, 'Turn'));
  await drag(page, turn, [turn[0] + 60, turn[1] + 90]);
  await page.waitForTimeout(800);
  const big = await crown();
  assert.ok(big.w > moved.w + 50, 'larger');
  assert.ok(Math.abs(big.w / big.h - was.w / was.h) < 0.01, 'in its own shape');
  assert.ok(big.turn > 5, 'turned');
  await page.locator('.stage').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ControlOrMeta+d');
  await until(page, ([d]) => d.doc.layers.filter((l) => l.sticker).length === 2, 'a copy');
  await page.keyboard.press('Delete');
  const [{ doc }] = await until(page, ([d]) => d.doc.layers.filter((l) => l.sticker).length === 1, 'removed');
  assert.equal(doc.layers.find((l) => l.sticker).x, big.x + 5);
});

test('a tap selects a text, a second one puts the cursor in its field', PHONE, async (page) => {
  await page.goto(`${base}/t/drake-hotline-bling`);
  await write(page, 1, 'Second');
  await dot(page, 0).click();
  await page.evaluate(() => document.activeElement.blur());
  const b = await stageBox(page);
  const spot = [b.x + b.width * 0.75, b.y + b.height * 0.75];
  await page.touchscreen.tap(...spot);
  await page.waitForFunction(() => document.querySelector('.dot[aria-pressed="true"]').textContent === '2');
  assert.notEqual(await page.evaluate(() => document.activeElement?.localName), 'ewo-field');
  await page.touchscreen.tap(...spot);
  await page.waitForFunction(() => document.activeElement?.localName === 'ewo-field');
  assert.equal(await field(page, 0).inputValue(), 'Second');
});

test('two fingers size and turn what is selected', { ...PHONE, only: 'chromium' }, async (page) => {
  await page.goto(`${base}/t/monkey-puppet`);
  await tool(page, 'Sticker').click();
  await button(page, 'Heart').click();
  await page.locator('.frame').waitFor();
  await page.waitForTimeout(500);
  const was = (await until(page, ([d]) => d?.doc.layers.some((l) => l.sticker), 'the heart'))[0].doc.layers.at(-1);
  const [x, y] = await middle(page.locator('.frame'));
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([px, py], id) => ({ x: px, y: py, id })) });
  await touch('touchStart', [[x - 20, y]]);
  await touch('touchStart', [[x - 20, y], [x + 20, y]]);
  for (let i = 1; i <= 6; i++) await touch('touchMove', [[x - 20 - 4 * i, y - 4 * i], [x + 20 + 4 * i, y + 4 * i]]);
  await touch('touchEnd', []);
  await page.waitForTimeout(800);
  const now = (await kept(page))[0].doc.layers.at(-1);
  assert.ok(now.w > was.w * 1.8, `${was.w} to ${now.w}`);
  assert.ok(now.turn > 15 && now.turn < 40, `turned ${now.turn}`);
  // One gesture, one step back.
  await button(page, 'Undo').click();
  const [{ doc }] = await until(page, ([d]) => d.doc.layers.at(-1).turn === 0, 'undone');
  assert.equal(doc.layers.at(-1).w, was.w);
});

test('drawing leaves ink where the pointer went; each stroke is one step', DESK, async (page) => {
  await page.goto(`${base}/t/keep-calm-and-carry-on-red`);
  await tool(page, 'Draw').click();
  await page.getByRole('button', { name: 'Blue' }).click();
  const b = await stageBox(page);
  const p = (fx, fy) => [b.x + b.width * fx, b.y + b.height * fy];
  await drag(page, p(0.1, 0.1), p(0.9, 0.1));
  await drag(page, p(0.1, 0.05), p(0.9, 0.05));
  await settled(page);
  assert.deepEqual((await pixel(page, 0.5, 0.1)).slice(0, 3), [43, 111, 224]);
  await button(page, 'Undo').click();
  await settled(page);
  assert.notDeepEqual((await pixel(page, 0.5, 0.05)).slice(0, 3), [43, 111, 224]);
  assert.deepEqual((await pixel(page, 0.5, 0.1)).slice(0, 3), [43, 111, 224]);
});

test('white space above comes with a text of its own, and goes without a trace', PHONE, async (page) => {
  await page.goto(`${base}/t/monkey-puppet`);
  const texts = await page.locator('.dots .dot').count();
  await tool(page, 'Space').click();
  const above = page.locator('ewo-segmented').first();
  await above.getByRole('radio', { name: 'M', exact: true }).click();
  await settled(page);
  assert.deepEqual((await pixel(page, 0.95, 0.02)).slice(0, 3), [255, 255, 255]);
  await button(page, 'Done').click();
  assert.equal(await page.locator('.dots .dot').count(), texts + 1);
  await tool(page, 'Space').click();
  await above.getByRole('radio', { name: 'None' }).click();
  await button(page, 'Done').click();
  assert.equal(await page.locator('.dots .dot').count(), texts);
});

// ---- own pictures and saving --------------------------------------------------------
test('a picture of one’s own: picked, written on, saved at its size, still there after a reload', DESK, async (page) => {
  await page.goto(base);
  const buffer = await picture(page, 1200, 800);
  await page.locator('.own input').setInputFiles({ name: 'two.png', mimeType: 'image/png', buffer });
  await field(page, 0).fill('Grüße vom Meer');
  await settled(page);
  assert.deepEqual((await pixel(page, 0.02, 0.5)).slice(0, 3), [255, 0, 0]);
  assert.deepEqual((await pixel(page, 0.98, 0.5)).slice(0, 3), [0, 0, 255]);
  await button(page, 'Save').click();
  await page.locator('.shot img').waitFor();
  const [file] = await Promise.all([page.waitForEvent('download'), button(page, 'Save the picture').click()]);
  assert.equal(file.suggestedFilename(), 'meme-gruesse-vom-meer.png');
  assert.deepEqual(pngSize(await readFile(await file.path())), [1200, 800]);
  await until(page, ([d]) => d?.doc.layers[0].text === 'Grüße vom Meer', 'kept');
  await page.reload();
  await page.waitForFunction(() => {
    const c = document.querySelector('.stage canvas');
    return c?.width > 300 && c.getContext('2d').getImageData(4, c.height / 2, 1, 1).data[0] === 255;
  });
});

test('a picture pasted into the editor lands on the meme; JPG is a choice that sticks', DESK, async (page) => {
  await page.goto(`${base}/t/monkey-puppet`);
  await field(page, 0).waitFor();
  const bytes = [...(await picture(page, 300, 200))];
  await page.evaluate((b) => {
    const data = new DataTransfer();
    data.items.add(new File([new Uint8Array(b)], 'x.png', { type: 'image/png' }));
    dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  }, bytes);
  await page.locator('.frame').waitFor();
  await button(page, 'Save').click();
  await page.getByRole('radio', { name: 'JPG' }).click();
  await page.locator('.shot img').waitFor();
  const [file] = await Promise.all([page.waitForEvent('download'), button(page, 'Save the picture').click()]);
  assert.equal(file.suggestedFilename(), 'meme.jpg');
  assert.deepEqual([...(await readFile(await file.path())).subarray(0, 2)], [0xff, 0xd8]);
  assert.equal(await page.evaluate(() => localStorage.getItem('mememaker:format')), 'jpg');
});

test('a file that is no picture is turned down in words', DESK, async (page) => {
  await page.goto(base);
  await page.locator('.own input').setInputFiles({ name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('not a picture') });
  await page.getByText('can’t open that file', { exact: false }).first().waitFor();
  assert.equal(new URL(page.url()).pathname, '/');
});

test('a meme deleted from the pile comes back with Undo', DESK, async (page) => {
  await page.goto(`${base}/t/drake-hotline-bling`);
  await field(page, 0).fill('Keep me');
  await button(page, 'Back').click();
  await button(page, 'Yours 1').click();
  assert.equal(await who(page), 'Keep me');
  await button(page, 'Delete this meme').click();
  // The last one gone, the templates are back on top.
  await page.waitForFunction(() => !document.querySelector('.yours'));
  assert.notEqual(await who(page), 'Keep me');
  await button(page, 'Undo').click();
  await button(page, 'Yours 1').waitFor();
});

test('a finished meme sends the stickers flying', DESK, async (page) => {
  await page.goto(`${base}/t/drake-hotline-bling`);
  await field(page, 0).fill('Done');
  assert.equal(await page.locator('.burst').count(), 0);
  await button(page, 'Save').click();
  await page.locator('.shot img').waitFor();
  await Promise.all([page.waitForEvent('download'), button(page, 'Save the picture').click()]);
  await page.locator('.burst img').first().waitFor({ state: 'attached' });
});

// ---- the frame around it ----------------------------------------------------------
test('German by the browser’s language, and by the setting', { ...PHONE, locale: 'de-DE', lang: null }, async (page) => {
  await page.goto(base);
  await page.getByRole('link', { name: 'Alle 213 Memes' }).waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'de');
  await page.locator('ewo-settings-button').click();
  await page.getByRole('radio', { name: 'English' }).click();
  await page.getByRole('link', { name: 'All 213 memes' }).waitFor();
  await noSideways(page);
});

// In thirds, side by side: two hundred pages take a while.
for (const part of [0, 1, 2]) test(`every template opens with its picture and all its fields (${part + 1} of 3)`, DESK, async (page) => {
  await page.goto(`${base}/all`);
  await page.locator('.tile').first().waitFor();
  const ids = await page.locator('.tile').evaluateAll((all) => all.map((a) => a.getAttribute('href')));
  for (const href of ids.filter((_, i) => i % 3 === part)) {
    await page.goto(base + href);
    await field(page, 0).waitFor();
    // Drawn, not the empty ground: the picture brings more than a handful of colours.
    await page.waitForFunction(() => {
      const c = document.querySelector('.stage canvas');
      if (!c || c.width < 200) return false;
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, seen = new Set();
      for (let i = 0; i < d.length; i += 4 * 97) seen.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
      return seen.size > 8;
    }, null, { timeout: 4000 }).catch(() => assert.fail(`${href} stays empty`));
  }
});

test('on a wide monitor the bar ends where the content does: the deck, all of them, the editor', DESK, async (page) => {
  const at = (sel) => page.evaluate((q) => { const b = document.querySelector(q).getBoundingClientRect(); return [Math.round(b.left), Math.round(innerWidth - b.right)]; }, sel);
  const flat = async (width) => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `${width}: no sideways scroll`);
  for (const width of [1440, 2560, 3440]) {
    await page.setViewportSize({ width, height: 1300 });
    await page.goto(base);
    await page.waitForSelector('.cd');
    const left = Math.max(16, (width - 1600) / 2);
    assert.equal((await at('.home h1'))[0], left, `${width}: the name starts with the dock's content`);
    assert.equal((await at('.home .all'))[0], left);
    assert.equal((await at('.home ewo-settings-button'))[1], left, `${width}: Settings ends with it`);
    assert.equal((await at('.home .strip'))[1], left);
    await flat(width);

    await page.goto(`${base}/all`);
    await page.waitForSelector('.tile');
    await page.waitForTimeout(400);
    assert.equal((await at('.page .back'))[0], (await at('.page .grid'))[0], `${width}: Back starts with the grid`);
    await flat(width);

    await page.goto(`${base}/t/drake-hotline-bling`);
    await page.waitForSelector('.shell .stage');
    const side = Math.max(0, (width - 1640) / 2);
    assert.ok(Math.abs((await at('.shell header ewo-settings-button'))[1] - side - 24) <= 1, `${width}: Settings ends with the panel`);
    const [l, r] = await at('.shell .steps');
    assert.ok(Math.abs(l - r) <= 1, `${width}: undo, redo and Save in the middle`);
    assert.ok(Math.abs((await at('.shell aside'))[1] - side - 24) <= 1, `${width}: and the panel there`);
    assert.ok(Math.abs((await at('.shell header .ring'))[0] - side - 24) <= 1, `${width}: Back starts with the meme`);
    await flat(width);
  }
});

test('the splash plays its move and lifts', PHONE, async (page) => {
  await page.addInitScript(() => {
    window.seen = new Set();
    new MutationObserver(() => document.documentElement.classList.forEach((c) => window.seen.add(c))).observe(document, { attributes: true, subtree: true, attributeFilter: ['class'] });
  });
  await page.goto(`${base}/?splash`);
  await page.waitForFunction(() => !document.getElementById('splash'));
  assert.ok(await page.evaluate(() => ['splash', 'splash-go', 'splash-out'].every((c) => window.seen.has(c))));
});

test('after one visit it works without a signal: the stickers, and the templates seen', { ...DESK, only: 'chromium', worker: true }, async (page) => {
  await page.goto(base);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(async () => (await (await caches.open('mememaker-shell-v1')).keys()).filter((r) => r.url.includes('/stickers/')).length >= 20);
  await page.reload();
  await top(page).waitFor();
  // The neighbours were on the table, so their pictures are here.
  await page.waitForFunction(async () => (await (await caches.open('mememaker-originals')).keys()).length > 3);
  await page.context().setOffline(true);
  await page.goto(`${base}/t/chuck-norris`);
  await field(page, 0).fill('Offline');
  await button(page, 'Back').click();
  await button(page, 'Blank canvas').click();
  await field(page, 0).fill('Offline');
  await tool(page, 'Sticker').click();
  await button(page, 'Crown').click();
  await button(page, 'Save').click();
  await page.locator('.shot img').waitFor();
  await page.context().setOffline(false);
});

/** What imgflip answers with here: a blue corner and a gradient, so a canvas shows it arrived. */
const STAND_IN = '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><defs><linearGradient id="g"><stop stop-color="#ec3f7d"/><stop offset="1" stop-color="#ffd21f"/></linearGradient></defs><rect width="600" height="600" fill="url(#g)"/><rect width="60" height="60" fill="#2b6fe0"/></svg>';

// ---- the run ----------------------------------------------------------------------
const engines = Object.entries({ chromium, webkit }).filter(([name]) => option('--browser', name) === name);
let failed = 0;
await Promise.all(engines.map(async ([engine, type]) => {
  const browser = await type.launch({ headless: !args.includes('--headed') });
  const queue = tests.filter(({ name, opts }) => (!opts.only || opts.only === engine) && name.includes(grep));
  const next = async () => {
    const one = queue.shift();
    if (!one) return;
    const { name, opts, run } = one;
    const { only: _, lang = 'en', worker = false, ...context } = opts;
    // A service worker's own requests pass by the stand-in, so only the test that needs it gets one.
    const ctx = await browser.newContext({ locale: 'en-GB', serviceWorkers: worker ? 'allow' : 'block', ...context });
    await ctx.route('https://i.imgflip.com/**', (r) => r.fulfill({ contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: STAND_IN }));
    if (lang) await ctx.addInitScript((l) => localStorage.getItem('ewo:lang') ?? localStorage.setItem('ewo:lang', l), lang);
    const page = await ctx.newPage();
    page.setDefaultTimeout(6000);
    const wrong = [];
    page.on('pageerror', (e) => wrong.push(`page error: ${e.message}`));
    // The feedback button's script comes from Dashboard, which isn't there locally.
    page.on('console', (m) => m.type() === 'error' && !/\/_f|\/_e/.test(m.location().url) && !/ERR_INTERNET_DISCONNECTED/.test(m.text()) && !(/imgflip/.test(m.location().url) && /404/.test(m.text())) && wrong.push(`console: ${m.text()} ${m.location().url}`));
    page.on('request', (r) => !r.url().startsWith(base) && !/^(blob|data):|^https:\/\/i\.imgflip\.com\/[a-z0-9]+\.(jpg|png)$/.test(r.url()) && wrong.push(`asked elsewhere: ${r.url()}`));
    const began = performance.now();
    try {
      await run(page);
      assert.deepEqual(wrong, []);
      console.log(`ok   ${engine.padEnd(8)} ${name} (${Math.round(performance.now() - began)} ms)`);
    } catch (e) {
      failed++;
      console.log(`FAIL ${engine.padEnd(8)} ${name}\n     ${String(e.message).split('\n').slice(0, 6).join('\n     ')}${wrong.length ? `\n     ${wrong.join('\n     ')}` : ''}`);
      if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, `fail-${engine}-${tests.findIndex((t) => t.name === name)}.png`) }).catch(() => {});
    }
    await ctx.close();
    return next();
  };
  await Promise.all([next(), next(), next()]);
  await browser.close();
}));
child.kill();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
