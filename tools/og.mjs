// The link preview, public/og.png (1200 × 630): four templates with their jokes, drawn by the built app
// itself, beside the name. Run it after `npm run build`, when the look changes, and raise og.png's ?v= in
// index.html: `npm run og`.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';

const port = 8315;
const server = spawn(process.execPath, ['server/server.mjs', '--port', String(port)], { env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
const base = `http://localhost:${port}`;
for (let i = 0; i < 50 && !(await fetch(`${base}/healthz`).then((r) => r.ok, () => false)); i++) await new Promise((r) => setTimeout(r, 100));

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, locale: 'en-GB', colorScheme: 'light', deviceScaleFactor: 2 });
  await page.goto(base);
  await page.waitForTimeout(1200);
  const shots = await page.evaluate(async () => {
    const out = [];
    for (const id of ['two-buttons', 'shocked', 'no-yes', 'side-eye']) {
      const tile = document.querySelector(`.tile[href="/t/${id}"]`);
      tile.scrollIntoView({ block: 'center' });
      await new Promise((r) => setTimeout(r, 500));
      out.push(tile.querySelector('canvas').toDataURL());
    }
    return out;
  });
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.evaluate((shots) => {
    const card = (src, style) => `<img src="${src}" style="position:absolute;border-radius:14px;box-shadow:0 24px 50px -18px rgb(60 0 25 / .65);${style}">`;
    document.body.innerHTML = `<div style="position:fixed;inset:0;overflow:hidden;background:linear-gradient(160deg,#ec3f7d,#a5144b);color:#fff">
      <div style="position:absolute;left:72px;top:0;bottom:0;width:470px;display:grid;align-content:center;gap:22px">
        <img src="/icon.svg" width="104" height="104" style="border-radius:24px;box-shadow:0 10px 30px rgb(60 0 25 / .45)">
        <div style="font:400 128px/1 Anton;text-transform:uppercase">Pointe</div>
        <div style="font:500 34px/1.35 Geist,sans-serif;max-width:440px">A meme maker that runs on your device.</div>
      </div>
      ${card(shots[0], 'left:575px;top:-36px;width:280px;transform:rotate(-5deg)')}
      ${card(shots[1], 'left:880px;top:-60px;width:290px;transform:rotate(4deg)')}
      ${card(shots[2], 'left:600px;top:345px;width:270px;transform:rotate(3deg)')}
      ${card(shots[3], 'left:895px;top:335px;width:310px;transform:rotate(-4deg)')}
    </div>`;
  }, shots);
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'public/og.png', scale: 'css' });
} finally {
  await browser.close();
  server.kill();
}
