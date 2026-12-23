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
    const say = (text, side) => `<div style="position:absolute;left:0;right:0;${side}:14px;text-align:center;font:400 44px/1.08 Anton;text-transform:uppercase;color:#fff;-webkit-text-stroke:7px #000;paint-order:stroke fill">${text}</div>`;
    const card = (ground, place, inside) => `<div style="position:absolute;top:142px;width:346px;height:346px;overflow:hidden;border:6px solid #141414;border-radius:30px;background:${ground};${place}">${inside}</div>`;
    document.body.innerHTML = `<div style="position:fixed;inset:0;overflow:hidden;background:#ff6b3d;color:#141414">
      <div style="position:absolute;left:64px;top:0;bottom:0;width:560px;display:grid;align-content:center;justify-items:start;gap:20px">
        <img src="/cat.svg" width="196" height="196" style="margin-left:-22px">
        <div style="font:400 68px/1 'Bowlby One'">Mememaker</div>
        <div style="font:600 33px/1.3 'Archivo',sans-serif;max-width:440px">A meme maker that runs on your device.</div>
      </div>
      ${card('#3ddc97', 'left:826px;transform:rotate(11deg)', pic('capy-head', 'left:80px;top:80px;width:200px'))}
      ${card('#ffc81f', 'left:676px;transform:rotate(-10deg)', pic('cat-head', 'left:80px;top:80px;width:200px'))}
      ${card('#5cc3ff', 'left:752px;transform:rotate(2deg)', pic('goose-head', 'left:66px;top:68px;width:202px') + pic('shades', 'left:78px;top:116px;width:178px') + say('Made a meme', 'top') + say('told nobody', 'bottom'))}
    </div>`;
    await document.fonts.load("400 40px 'Bowlby One'");
    await document.fonts.load("600 40px 'Archivo'");
    await document.fonts.load('400 40px Anton');
    await Promise.all([...document.images].map((i) => i.decode()));
  });
  await page.screenshot({ path: 'public/og.png' });
} finally {
  await browser.close();
  server.kill();
}
