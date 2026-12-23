// Draws the stickers: `npm run art` writes public/stickers/*.svg from the kit (tools/kit.mjs).
import { mkdirSync, writeFileSync } from 'node:fs';
import { INK, C, g, ell, shape, ink, stroke, rays, sweat, cat, capy, goose, at, tophat, svg } from './kit.mjs';

// The stickers, each about 400 wide on nothing.
export const STICKERS = {
  shades: [400, 150, () => shape('M10 20 H390 V50 H370 V90 H350 V110 H330 V130 H250 V110 H230 V90 H210 V60 H190 V90 H170 V110 H150 V130 H70 V110 H50 V90 H30 V50 H10 Z', INK, { o: false }) + `<path d="M70 50 h20 v20 h-20 Z M90 70 h20 v20 h-20 Z M110 50 h20 v20 h-20 Z M250 50 h20 v20 h-20 Z M270 70 h20 v20 h-20 Z M290 50 h20 v20 h-20 Z" fill="#fff"/>`],
  glasses: [400, 170, () => `<g fill="#fff" fill-opacity="0.35" stroke="${INK}" stroke-width="18"><circle cx="100" cy="90" r="68"/><circle cx="300" cy="90" r="68"/></g>` + ink('M168 80 Q200 56 232 80 M32 76 L12 60 M368 76 L388 60', 18)],
  laser: [400, 400, () => rays(200, 200, 190, 9, '#ff3b30') + ell(200, 200, 84, 84, '#ff3b30', { o: false }) + ell(200, 200, 58, 58, '#ffb199', { o: false }) + ell(200, 200, 34, 34, C.white, { o: false })],
  moustache: [400, 170, () => shape('M200 60 C160 10 90 20 70 70 C56 104 30 104 12 84 C20 150 130 170 200 104 C270 170 380 150 388 84 C370 104 344 104 330 70 C310 20 240 10 200 60 Z', '#4a2c1a')],
  crown: [400, 280, () => shape('M30 260 L12 70 L110 150 L200 20 L290 150 L388 70 L370 260 Z', C.mustard) + ell(200, 200, 24, 24, C.tomato) + ell(104, 212, 17, 17, C.teal) + ell(296, 212, 17, 17, C.teal) + ell(200, 24, 17, 17, C.pink) + ell(16, 70, 14, 14, C.pink) + ell(384, 70, 14, 14, C.pink)],
  tophat: [400, 300, () => at(200, 250, 1.8, () => shape('M-62 0 L-56 -112 Q0 -126 56 -112 L62 0 Z', '#2c2a36') + shape('M-61 -34 Q0 -18 61 -34 L62 0 L-62 0 Z', C.tomato) + ell(0, 0, 104, 18, '#2c2a36'))],
  party: [300, 400, () => shape('M150 50 L280 370 Q150 410 20 370 Z', C.pink) + stroke('M112 156 Q150 172 186 146 M84 226 Q150 254 216 216 M54 300 Q150 334 246 292', C.mustard, 18) + ink('M150 50 L280 370 Q150 410 20 370 Z') + ell(150, 46, 36, 36, C.mustard)],
  sweat: [220, 300, () => shape('M110 16 C170 100 196 150 196 196 A86 86 0 0 1 24 196 C24 150 50 100 110 16 Z', C.sky) + stroke('M60 200 Q64 236 96 246', C.white, 14)],
  tears: [400, 260, () => [0, 1].map((i) => shape(i ? 'M260 10 Q300 40 340 10 L380 240 Q320 262 262 240 Z' : 'M60 10 Q100 40 140 10 L138 240 Q80 262 20 240 Z', C.sky)).join('')],
  anger: [300, 300, () => stroke('M120 20 C120 90 90 120 20 120 M180 20 C180 90 210 120 280 120 M120 280 C120 210 90 180 20 180 M180 280 C180 210 210 180 280 180', INK, 46) + stroke('M120 20 C120 90 90 120 20 120 M180 20 C180 90 210 120 280 120 M120 280 C120 210 90 180 20 180 M180 280 C180 210 210 180 280 180', C.tomato, 28)],
  heart: [400, 370, () => shape('M200 350 C20 220 -10 120 40 60 C90 0 170 20 200 90 C230 20 310 0 360 60 C410 120 380 220 200 350 Z', C.tomato) + stroke('M84 96 Q100 66 130 70', C.white, 16)],
  sparkle: [400, 400, () => shape('M200 20 C212 140 260 188 380 200 C260 212 212 260 200 380 C188 260 140 212 20 200 C140 188 188 140 200 20 Z', C.mustard) + at(340, 70, 0.32, () => shape('M0 -180 C12 -60 60 -12 180 0 C60 12 12 60 0 180 C-12 60 -60 12 -180 0 C-60 -12 -12 -60 0 -180 Z', C.white))],
  speech: [500, 380, () => shape('M250 16 C400 16 484 70 484 156 C484 242 400 296 250 296 C226 296 204 295 184 292 L96 364 L112 268 C50 244 16 206 16 156 C16 70 100 16 250 16 Z', C.white)],
  thought: [500, 400, () => shape('M130 250 A84 84 0 0 1 96 96 A100 100 0 0 1 270 50 A92 92 0 0 1 430 110 A76 76 0 0 1 400 250 A80 80 0 0 1 270 270 A80 80 0 0 1 130 250 Z', C.white) + ell(120, 316, 30, 26, C.white) + ell(64, 368, 17, 15, C.white)],
  arrow: [400, 260, () => shape('M20 90 C120 40 200 50 260 96 L290 50 L384 196 L212 214 L240 166 C180 126 110 130 44 160 Z', C.tomato)],
  circle: [440, 340, () => stroke('M80 90 C170 10 370 20 410 140 C440 260 280 330 160 310 C40 290 -10 180 60 100 C100 50 180 30 260 34', '#e8321f', 20)],
  steam: [300, 240, () => [60, 150, 240].map((x) => ink(`M${x} 220 q-36 -34 0 -68 t0 -68 t0 -64`, 16)).join('')],
  'goose-head': [320, 320, () => goose(160, 190, { s: 1.35, body: false, eyes: 'half', mouth: 'smirk' })],
  'cat-head': [360, 340, () => cat(180, 200, { s: 1.32, body: false, eyes: 'open', mouth: 'smile' })],
  'capy-head': [340, 330, () => capy(170, 168, { s: 1.25, body: false })],
};

const out = (p) => new URL(`../public/${p}`, import.meta.url);
mkdirSync(out('stickers/'), { recursive: true });
// These three reach their own edge; a little room keeps the outline whole.
const SNUG = new Set(['anger', 'crown', 'sparkle']);
for (const [id, [w, h, draw]] of Object.entries(STICKERS)) writeFileSync(out(`stickers/${id}.svg`), svg(w, h, null, SNUG.has(id) ? `<g transform="translate(${w * 0.04} ${h * 0.04}) scale(0.92)">${draw()}</g>` : draw()));
// What the service worker keeps for offline (public/sw.js).
writeFileSync(out('art.json'), `${JSON.stringify(Object.keys(STICKERS).map((id) => `/stickers/${id}.svg`))}\n`);
console.log(`${Object.keys(STICKERS).length} stickers`);
