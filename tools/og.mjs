// The link preview, public/og.png (1200 × 630): three memes made of Mememaker's own stickers beside the name,
// never one of the templates, which aren't ours to print. Run it after `npm run build`, when the look
// changes, and raise og.png's ?v= in index.html: `npm run og`.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';

const port = 8315;
const server = spawn(process.execPath, ['server/server.mjs', '--port', String(port)], { env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
const base = `http://localhost:${port}`;
for (let i = 0; i < 50 && !(await fetch(`${base}/healthz`).then((r) => r.ok, () => false)); i++) await new Promise((r) => setTimeout(r, 100));

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, locale: 'en-GB', colorScheme: 'light' });
  await page.goto(base);
  await page.evaluate(async () => {
    const pic = (id, style) => `<img src="/stickers/${id}.svg" style="position:absolute;${style}">`;
    const say = (text, side) => `<div style="position:absolute;left:0;right:0;${side}:12px;text-align:center;font:400 42px/1.08 Anton;text-transform:uppercase;color:#fff;-webkit-text-stroke:7px #000;paint-order:stroke fill">${text}</div>`;
    const card = (ground, place, inside) => `<div style="position:absolute;width:330px;height:330px;overflow:hidden;border-radius:16px;background:${ground};box-shadow:0 24px 50px -18px rgb(60 0 25 / .65);${place}">${inside}</div>`;
    document.body.innerHTML = `<div style="position:fixed;inset:0;overflow:hidden;background:linear-gradient(160deg,#ec3f7d,#a5144b);color:#fff">
      <div style="position:absolute;left:72px;top:0;bottom:0;width:470px;display:grid;align-content:center;gap:22px">
        <img src="/icon.svg" width="104" height="104" style="border-radius:24px;box-shadow:0 10px 30px rgb(60 0 25 / .45)">
        <div style="font:400 108px/1 Anton;text-transform:uppercase">Mememaker</div>
        <div style="font:500 34px/1.35 Geist,sans-serif;max-width:440px">A meme maker that runs on your device.</div>
      </div>
      ${card('#8fd0f5', 'left:560px;top:16px;transform:rotate(-5deg)', pic('goose-head', 'left:65px;top:68px;width:200px') + pic('shades', 'left:78px;top:118px;width:176px') + say('Made a meme', 'top') + say('told nobody', 'bottom'))}
      ${card('#ffc83d', 'left:896px;top:48px;transform:rotate(4deg)', pic('cat-head', 'left:62px;top:88px;width:206px') + pic('crown', 'left:104px;top:36px;width:126px') + say('just one more', 'bottom'))}
      ${card('#a9e3d2', 'left:580px;top:374px;transform:rotate(3deg)', pic('capy-head', 'left:65px;top:76px;width:200px') + pic('sweat', 'left:262px;top:96px;width:36px') + say('It’s 2 am', 'top'))}
    </div>`;
    await document.fonts.load('400 40px Anton');
    await Promise.all([...document.images].map((i) => i.decode()));
  });
  await page.screenshot({ path: 'public/og.png' });
} finally {
  await browser.close();
  server.kill();
}
