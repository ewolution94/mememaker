// Draws the templates and the stickers: `npm run art` writes public/templates/*.svg and
// public/stickers/*.svg from the kit (tools/kit.mjs). Sizes come from shared/templates.mjs.
import { mkdirSync, writeFileSync } from 'node:fs';
import { TEMPLATES } from '../shared/templates.mjs';
import { INK, C, g, rect, ell, shape, ink, stroke, limb, rays, halftone, sweat, cat, capy, goose, pigeon, bean, at, cloud, mug, tophat, svg } from './kit.mjs';

const panel = (id, x, y, w, h, fill, inner) =>
  `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#${id})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>${inner}</g>`;
const rule = (d) => ink(d, 9);
const plant = (x, y, s, state) =>
  at(x, y, s, () => {
    const pot = shape('M-62 0 L62 0 L46 96 L-46 96 Z', '#d9693f') + shape('M-72 -20 L72 -20 L72 8 L-72 8 Z', '#e88355');
    if (state === 'lush') return limb('M0 -20 L0 -170', C.leaf, 14) + shape('M0 -70 C-90 -60 -120 -130 -110 -170 C-50 -170 -10 -130 0 -70 Z', C.green) + shape('M0 -90 C90 -80 120 -150 110 -190 C50 -190 10 -150 0 -90 Z', C.green) + ell(0, -200, 40, 40, C.pink) + ell(-46, -226, 28, 28, C.pink) + ell(46, -226, 28, 28, C.pink) + ell(-30, -268, 28, 28, C.pink) + ell(30, -268, 28, 28, C.pink) + ell(0, -238, 25, 25, C.mustard) + pot;
    const k = state === 'dead' ? '#8d7a55' : '#a8a34b';
    return limb(state === 'dead' ? 'M0 -20 C4 -90 40 -110 66 -40' : 'M0 -20 C0 -110 30 -140 70 -104', k, 11) + shape(state === 'dead' ? 'M66 -44 C100 -40 104 -4 92 16 C66 6 58 -20 66 -44 Z' : 'M70 -106 C112 -108 122 -62 108 -40 C78 -50 64 -76 70 -106 Z', k) + shape('M8 -82 C-30 -88 -48 -50 -44 -28 C-14 -32 4 -52 8 -82 Z', k) + pot;
  });
const brow = (x, y, s) => sweat(x, y, s);
const table = (x, y, w, h, fill = C.wood) => rect(x, y, w, h, fill, { r: 8 });
const bird = (x, y, s) => ink(`M${x - 22 * s} ${y - 8 * s} Q${x - 10 * s} ${y - 20 * s} ${x} ${y} Q${x + 10 * s} ${y - 20 * s} ${x + 22 * s} ${y - 8 * s}`, 6);

const ART = {
  'no-yes': () =>
    panel('a', 0, 0, 500, 500, C.lilac, halftone(0, 0, 500, 260, INK, { opacity: 0.12 }) +
      goose(250, 210, { s: 1.12, nod: -9, eyes: 'closed', brows: 'sad', mouth: 'frown', back: ['M-100 230 C-150 250 -190 300 -200 380'], arms: ['M92 236 C170 230 190 130 128 40'] })) +
    panel('b', 0, 500, 500, 500, C.mustard, rays(250, 730, 620, 14, C.butter) +
      goose(230, 720, { s: 1.12, nod: 6, eyes: 'happy', mouth: 'grin', back: ['M-100 230 C-150 250 -190 300 -200 380'], arms: ['M92 246 C150 260 190 200 214 130'] })) +
    `<rect x="500" width="500" height="1000" fill="#fffdf8"/>` + rule('M500 0 V1000 M0 500 H1000'),

  'two-buttons': () =>
    `<rect width="1000" height="560" fill="${C.sky}"/>` + halftone(0, 0, 1000, 240, C.blue, { opacity: 0.25 }) +
    shape('M-20 330 L1020 330 L1060 580 L-60 580 Z', '#dcd5c8') + shape('M0 330 H1000', 'none') +
    [270, 730].map((x) => rect(x - 185, 48, 370, 172, C.paper, { r: 14, extra: `transform="rotate(${x < 500 ? -4 : 4} ${x} 130)"` }) + ell(x, 440, 132, 60, '#8d8577') + shape(`M${x - 104} 418 L${x - 104} 372 A104 44 0 0 1 ${x + 104} 372 L${x + 104} 418 A104 44 0 0 1 ${x - 104} 418 Z`, C.tomato) + ell(x, 372, 104, 44, '#ff8064')).join('') +
    limb('M500 700 C520 560 470 470 500 330', C.mustard, 74) + shape('M462 330 C452 270 466 236 500 232 C534 236 548 270 538 330 Z', C.mustard) +
    panel('a', 0, 560, 1000, 680, C.pink, halftone(0, 960, 1000, 280, INK, { from: 'bottom', opacity: 0.14 }) +
      bean(500, 830, { s: 1.45, eyes: 'wide', look: [0.1, -0.5], brows: 'sad', mouth: 'wobble', shirt: C.teal, arms: ['M-104 220 C-190 250 -170 80 -92 60'] }) + brow(690, 740, 1.3) + brow(748, 850, 1) + brow(300, 730, 1.1) + brow(250, 850, 0.9) + brow(660, 940, 0.8)) + rule('M0 560 H1000'),

  'looking-back': () =>
    `<rect width="1000" height="700" fill="${C.mint}"/>` +
    [40, 250, 610, 820].map((x, i) => rect(x, [90, 40, 70, 30][i], 170, 460, [C.cream, C.butter, C.rose, C.cream][i]) + [0, 1, 2].map((j) => rect(x + 32, 90 + j * 90, 40, 50, C.sky) + rect(x + 98, 90 + j * 90, 40, 50, C.sky)).join('')).join('') +
    `<rect y="430" width="1000" height="270" fill="#d8cdb8"/>` + rule('M0 430 H1000') +
    bean(790, 300, { s: 1.02, turn: 2, colour: C.sky, hair: 'bob', hairColour: '#7a3b1e', shirt: C.blue, eyes: 'angry', look: [-0.8, 0], mouth: 'frown' }) +
    bean(505, 285, { s: 1.08, turn: -4, colour: C.mustard, hair: 'tuft', shirt: '#6f8fd8', eyes: 'open', look: [-0.95, 0.2], brows: 'up', mouth: 'o', backArms: ['M96 190 C150 230 170 250 210 240'] }) +
    bean(190, 310, { s: 1, turn: 3, colour: C.pink, hair: 'bun', hairColour: C.navy, shirt: C.tomato, eyes: 'closed', mouth: 'smile', arms: ['M-100 180 C-160 220 -150 280 -110 300'] }) +
    [[330, 170], [366, 130]].map(([x, y], i) => at(x, y, 0.5 - i * 0.12, () => shape('M0 40 C-60 -6 -40 -52 0 -20 C40 -52 60 -6 0 40 Z', C.tomato))).join(''),

  'convince-me': () =>
    `<rect width="1000" height="720" fill="${C.sky}"/>` + cloud(170, 120, 1) + cloud(790, 90, 0.8) + ell(880, 330, 150, 170, C.green) + rect(864, 440, 32, 120, C.wood) + ell(60, 360, 130, 140, C.green) + `<rect y="520" width="1000" height="200" fill="#9ed07f"/>` + rule('M0 520 H1000') +
    capy(230, 270, { s: 1.12, eyes: 'half', mouth: 'smirk', brows: 'one', back: ['M-110 170 C-170 230 -150 320 -90 330'] }) +
    table(40, 560, 920, 56) + rect(80, 616, 44, 120, '#a8733f') + rect(876, 616, 44, 120, '#a8733f') +
    limb('M340 480 C380 540 400 540 420 540', C.brown, 50) +
    `<g transform="rotate(-2 620 545)">` + rect(360, 430, 520, 236, C.white, { r: 8 }) + halftone(372, 442, 496, 40, INK, { opacity: 0.08 }) + `</g>` + mug(130, 512, 1),

  levels: () => {
    const row = (i, ground, inner) => panel(`r${i}`, 500, i * 350, 500, 350, ground, inner);
    const head = (i, o) => capy(750, i * 350 + 215, { s: 1.05, body: false, ...o });
    const bulb = (x, y, s, on) => at(x, y, s, () => shape('M-34 24 C-84 -20 -56 -92 0 -92 C56 -92 84 -20 34 24 L30 52 L-30 52 Z', on ? C.mustard : '#ddd6ca') + rect(-28, 52, 56, 30, C.slate, { r: 8 }) + ink('M-16 24 L-10 -20 L0 4 L10 -20 L16 24', 5));
    return `<rect width="500" height="1400" fill="#fffdf8"/>` +
      row(0, '#cfc7ba', head(0, { eyes: 'half', mouth: 'flat' }) + bulb(920, 90, 0.62, false)) +
      row(1, C.sky, rays(750, 560, 420, 12, '#a9dcf8') + head(1, { eyes: 'open', mouth: 'smile', brows: 'up' }) + bulb(918, 444, 0.72, true)) +
      row(2, C.blue, rays(750, 900, 460, 18, C.lilac) + rays(750, 900, 300, 18, C.mustard, 0.5) + head(2, { eyes: 'star', mouth: 'grin' })) +
      row(3, '#2a1d5c', [[540, 1100], [600, 1330], [930, 1120], [960, 1290], [560, 1210], [890, 1360], [690, 1080]].map(([x, y], i) => ell(x, y, 5 + (i % 3) * 3, 5 + (i % 3) * 3, C.butter, { o: false })).join('') + ell(750, 1255, 235, 235, '#4b2f97', { o: false }) + ell(750, 1255, 190, 190, '#7d4fd1', { o: false }) + ell(750, 1255, 150, 150, C.pink, { o: false }) +
        capy(750, 1265, { s: 1.05, body: false, eyes: 'closed', mouth: 'smile', colour: '#ffd76b', over: () => ell(0, -164, 78, 18, 'none') + `<ellipse cx="0" cy="-164" rx="78" ry="18" fill="none" stroke="${C.butter}" stroke-width="9"/>` }) + ell(560, 1130, 30, 30, C.teal) + ell(935, 1200, 22, 22, C.tomato)) +
      rule('M500 0 V1400 M0 350 H1000 M0 700 H1000 M0 1050 H1000');
  },

  'all-good': () =>
    `<rect width="1000" height="760" fill="${C.butter}"/>` + halftone(0, 0, 1000, 300, C.orange, { opacity: 0.3 }) +
    rect(90, 170, 190, 190, C.navy) + rule('M185 170 V360 M90 265 H280') + shape('M94 300 Q140 280 185 300 T276 300 L276 356 L94 356 Z', C.teal, { o: false }) + rect(90, 170, 190, 190, 'none') +
    `<g transform="rotate(9 800 230)">` + rect(720, 160, 170, 130, C.white) + shape('M740 270 L790 200 L820 240 L840 220 L870 270 Z', C.green) + `</g>` +
    stroke('M420 0 V120 M560 0 V80 M640 0 V150', C.sky, 14) + brow(420, 160, 0.7) + brow(560, 118, 0.7) + brow(640, 196, 0.7) +
    rect(400, 300, 30, 330, '#a8733f') + pigeon(500, 300, { s: 1, eyes: 'half', mouth: 'smile', back: ['M-90 170 C-150 220 -150 270 -100 290'] }) + table(600, 440, 260, 40) + rect(700, 480, 40, 200, '#a8733f') +
    limb('M590 470 C640 470 650 420 664 400', '#9fa9bd', 40) + mug(700, 390, 0.95, C.tomato) +
    shape('M-20 540 Q60 505 140 540 T300 540 T460 540 T620 540 T780 540 T940 540 T1100 540 L1100 800 L-20 800 Z', C.sky, { extra: 'fill-opacity="0.94"' }) + stroke('M60 600 q40 -18 80 0 M380 610 q40 -18 80 0 M720 596 q40 -18 80 0', C.white, 8) +
    at(230, 540, 0.8, () => shape('M-40 0 C-40 -50 40 -50 40 0 C70 10 70 34 0 34 C-70 34 -70 10 -40 0 Z', C.mustard) + ell(28, -50, 30, 28, C.mustard) + shape('M52 -52 L84 -44 L52 -34 Z', C.orange) + ell(34, -58, 5, 5, INK, { o: false })),

  meeting: () =>
    panel('a', 0, 0, 1000, 680, C.sky, rect(600, 150, 330, 190, C.white) + ink('M640 300 L720 250 L780 280 L890 180', 9) + `<rect y="430" width="1000" height="260" fill="#cfe2ee"/>` + rule('M0 430 H1000') +
      goose(500, 250, { s: 0.95, eyes: 'angry', mouth: 'o', under: () => shape('M-14 200 L14 200 L24 300 L0 330 L-24 300 Z', C.tomato), arms: ['M98 230 C160 220 190 190 206 150'] }) +
      shape('M120 470 L880 470 L1040 700 L-40 700 Z', C.wood) +
      cat(180, 420, { s: 0.72, eyes: 'happy', mouth: 'smile', tail: false }) + bean(495, 440, { s: 0.72, colour: C.pink, hair: 'bob', hairColour: C.navy, shirt: C.mustard, eyes: 'open', mouth: 'smile' }) + pigeon(825, 430, { s: 0.74, eyes: 'half', mouth: 'flat' })) +
    `<rect x="24" y="16" width="692" height="138" rx="20" fill="#fffdf8" stroke="${INK}" stroke-width="9"/>` + shape('M400 150 L440 200 L470 150 Z', '#fffdf8', { o: false }) + ink('M400 154 L440 200 L470 154') +
    panel('b', 0, 680, 1000, 620, C.butter, rect(-20, 690, 560, 640, '#c97a5b') + [0, 1, 2, 3, 4, 5, 6].map((i) => ink(`M-20 ${760 + i * 84} H540 M${i % 2 ? 90 : 180} ${760 + i * 84} v84 M${i % 2 ? 360 : 450} ${760 + i * 84} v84`, 4)).join('') + rect(110, 800, 330, 290, C.navy) + shape('M110 800 L210 800 L180 860 L230 920 L160 960 L200 1040 L110 1090 Z', C.sky) + shape('M440 800 L380 800 L400 880 L350 940 L410 1000 L380 1090 L440 1090 Z', C.sky) + rect(90, 1088, 370, 34, C.cream) +
      cloud(860, 780, 0.8) + stroke('M430 900 H560 M440 960 H590 M430 1020 H550', INK, 8) + [[520, 820], [600, 1090], [560, 760], [480, 1060]].map(([x, y], i) => at(x, y, 0.6, () => shape('M0 -30 L24 10 L-16 26 Z', C.sky), i * 70)).join('') +
      pigeon(760, 960, { s: 0.92, turn: 68, eyes: 'wide', mouth: 'shout', brows: 'sad', back: ['M-80 160 C-160 130 -190 60 -180 10', 'M80 160 C160 130 190 60 180 10'], under: () => limb('M-50 370 L-70 450', C.orange, 14) + limb('M50 370 L70 450', C.orange, 14) })) + rule('M0 680 H1000'),

  'shout-calm': () =>
    `<rect width="1000" height="150" fill="#fffdf8"/>` +
    panel('a', 0, 150, 500, 510, C.tomato, rays(260, 400, 520, 16, '#ff7d5f') + goose(250, 370, { s: 1.12, turn: -4, eyes: 'angry', look: [0.7, 0.1], mouth: 'shout', back: ['M-100 230 C-190 220 -220 130 -200 60'], arms: ['M92 236 C180 240 210 200 262 170'] }) + [[418, 270], [452, 330], [424, 400]].map(([x, y]) => sweat(x, y, 0.45, C.white)).join('')) +
    panel('b', 500, 150, 500, 510, C.mint, [0, 1, 2, 3].map((i) => stroke(`M500 ${220 + i * 80} H1000`, '#8fd3c0', 5)).join('') + capy(760, 390, { s: 1.08, eyes: 'closed', mouth: 'smile', over: () => ell(0, -122, 34, 32, C.orange) + ink('M0 -152 q4 -12 14 -14', 7) + shape('M12 -158 q26 -14 38 4 q-24 14 -38 -4 Z', C.leaf) }) +
      shape('M530 520 L990 520 Q990 690 930 700 L590 700 Q530 690 530 520 Z', C.wood) + ink('M640 524 L655 690 M760 524 V690 M880 524 L865 690', 6) + rect(516, 500, 488, 34, '#a8733f', { r: 12 }) + [[590, 492, 26], [630, 480, 34], [680, 492, 24], [880, 488, 30], [926, 494, 22]].map(([x, y, r]) => ell(x, y, r, r, C.white)).join('')) + rule('M500 0 V660 M0 150 H1000'),

  handshake: () =>
    `<rect width="1000" height="720" fill="${C.tomato}"/>` + rays(500, 360, 760, 22, '#ff8a5c') + halftone(0, 480, 1000, 240, INK, { from: 'bottom', opacity: 0.16 }) +
    limb('M-60 720 C120 560 260 460 440 390', C.ginger, 170) + stroke('M60 590 L120 660 M150 520 L210 594 M240 462 L296 536', '#d9772a', 22) + limb('M1060 720 C880 560 740 460 560 390', C.pink, 170) + shape('M760 440 L1010 640 L1010 760 L900 760 L664 556 Z', C.navy) +
    shape('M390 300 C440 250 560 250 620 310 C660 352 640 440 590 470 C540 500 440 500 400 470 C350 430 350 346 390 300 Z', C.pink) + shape('M372 340 C400 280 470 262 520 290 L604 344 C634 366 612 404 578 392 L520 372 L560 420 C578 446 548 470 524 452 L500 432 C506 466 474 480 454 460 L430 440 C420 470 384 462 372 436 C356 406 358 370 372 340 Z', C.ginger) + ink('M520 372 L470 344 M500 432 L456 392 M430 440 L412 412', 8) +
    ink('M410 226 L380 190 M590 226 L620 190 M500 216 V186', 12),

  'last-exit': () =>
    `<rect width="1000" height="1000" fill="${C.sky}"/>` + cloud(110, 400, 0.7) + cloud(900, 380, 0.6) + `<rect y="480" width="1000" height="520" fill="#8fca74"/>` + rule('M0 480 H1000') +
    shape('M420 1010 L470 480 L530 480 L700 1010 Z', '#6f7480') + shape('M560 730 C640 640 800 640 1010 700 L1010 850 C860 760 760 790 690 1000 L610 930 Z', '#6f7480') + stroke('M560 990 L528 780 M518 720 L510 640 M506 600 L502 540', C.white, 11) +
    rect(130, 300, 34, 320, C.slate) + rect(836, 300, 34, 320, C.slate) + rect(100, 60, 800, 290, '#2f8f5b', { r: 26 }) + `<rect x="118" y="78" width="764" height="254" rx="16" fill="none" stroke="#fff" stroke-width="7"/>` + stroke('M500 80 V330', C.white, 7) + stroke('M309 318 V282 M293 297 L309 281 L325 297', C.white, 9) + stroke('M668 318 V306 Q668 294 684 294 H708 M694 279 L710 294 L694 309', C.white, 9) +
    stroke('M350 900 C430 960 520 960 590 900 M380 960 C450 1000 540 1000 620 950', '#3c3f48', 16) +
    at(660, 780, 1, () => g(shape('M-150 20 C-150 -20 -120 -34 -90 -36 C-66 -96 60 -100 92 -36 C130 -32 156 -14 156 26 L150 56 L-146 56 Z', C.mustard) + shape('M-66 -40 C-50 -78 -6 -80 -6 -80 L-6 -40 Z', C.white) + shape('M16 -80 C50 -78 62 -56 70 -40 L16 -40 Z', C.white) + ell(-84, 58, 34, 34, '#2c2a36') + ell(-84, 58, 13, 13, C.grey) + ell(88, 58, 34, 34, '#2c2a36') + ell(88, 58, 13, 13, C.grey) + ell(144, 6, 12, 14, C.white), 'rotate(-13)')) +
    [[470, 850, 30], [428, 822, 22], [446, 884, 20]].map(([x, y, r]) => ell(x, y, r, r, C.white)).join(''),

  watering: () =>
    `<rect width="1000" height="760" fill="${C.cream}"/>` + ell(860, 130, 66, 66, C.mustard) + `<rect y="560" width="1000" height="200" fill="#9ed07f"/>` + rule('M0 560 H1000') + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => rect(20 + i * 100, 420, 64, 150, C.white, { r: 10 })).join('') + rect(-10, 460, 1020, 26, C.white) +
    cat(420, 270, { s: 0.92, eyes: 'happy', look: [-1, 0], mouth: 'smile', under: () => shape('M-60 190 L60 190 L90 376 L-90 376 Z', C.blue), over: () => shape('M-150 -80 Q0 -120 150 -80 Q0 -56 -150 -80 Z', C.butter) + shape('M-74 -86 Q-60 -168 0 -168 Q60 -168 74 -86 Q0 -66 -74 -86 Z', C.butter) }) +
    plant(180, 570, 1.12, 'lush') + plant(660, 580, 0.95, 'sad') + plant(860, 580, 0.95, 'dead') +
    limb('M346 420 C320 400 318 380 306 356', C.ginger, 42) + at(286, 330, 0.86, () => shape('M-50 -40 L56 -40 L64 56 L-44 56 Z', C.teal) + shape('M-46 20 L-124 -44 L-108 -60 L-46 -16 Z', C.teal) + limb('M50 -30 C110 -30 110 40 62 40', C.teal, 12), -24) + [[168, 330], [150, 366], [186, 372]].map(([x, y]) => sweat(x, y, 0.5)).join(''),

  'plain-fancy': () =>
    panel('a', 0, 0, 450, 500, C.sky, cat(225, 220, { s: 1.2, eyes: 'half', mouth: 'flat', tail: false })) +
    panel('b', 0, 500, 450, 500, C.lilac, halftone(0, 500, 450, 500, INK, { from: 'bottom', opacity: 0.14 }) + cat(225, 790, { s: 1.08, nod: -4, tail: false, eyes: 'closed', brows: 'up', mouth: 'smirk',
      under: () => shape('M-88 90 L0 230 L88 90 L128 378 L-128 378 Z', '#2c2a36') + shape('M-50 96 L0 230 L50 96 Q0 128 -50 96 Z', C.white) + shape('M0 128 L-50 100 L-50 156 Z', C.tomato) + shape('M0 128 L50 100 L50 156 Z', C.tomato),
      over: () => tophat(0, -88, 0.92) + `<circle cx="48" cy="-10" r="40" fill="#fff" fill-opacity="0.35" stroke="${C.mustard}" stroke-width="10"/>` + stroke('M84 8 Q104 70 90 120', C.mustard, 6) })) +
    `<rect x="450" width="550" height="1000" fill="#fffdf8"/>` + rule('M450 0 V1000 M0 500 H1000'),

  'then-now': () =>
    `<rect width="1000" height="800" fill="#fffdf8"/>` + ell(270, 630, 220, 26, '#e6dcc8', { o: false }) + ell(760, 630, 130, 20, '#e6dcc8', { o: false }) +
    at(270, 230, 1, () => limb('M-70 380 L-76 400', C.brown, 70) + limb('M70 380 L76 400', C.brown, 70) +
        shape('M-70 70 C-190 70 -226 130 -214 190 C-196 240 -150 240 -132 230 C-126 300 -112 340 -100 392 L100 392 C112 340 126 300 132 230 C150 240 196 240 214 190 C226 130 190 70 70 70 Z', C.brown) + ink('M-120 176 Q-60 220 0 186 Q60 220 120 176 M0 186 V340 M-54 256 H54 M-50 306 H50', 8) +
        limb('M-190 180 C-236 240 -210 300 -96 296', C.brown, 74) + limb('M190 180 C236 240 210 300 96 296', C.brown, 74)) + capy(270, 230, { eyes: 'half', brows: 'angry', mouth: 'smirk', body: false }) +
    capy(760, 470, { s: 0.5, eyes: 'open', look: [-0.3, -0.5], brows: 'sad', mouth: 'wobble', back: ['M-110 190 C-140 240 -120 300 -90 310', 'M110 190 C140 240 120 300 90 310'] }) + sweat(842, 420, 0.7) + stroke('M530 40 V760', '#d9ceb9', 6, 'stroke-dasharray="2 22"'),

  'side-eye': () =>
    `<rect width="1000" height="860" fill="${C.teal}"/>` + halftone(0, 0, 1000, 420, INK, { opacity: 0.16, step: 32, max: 11 }) + cat(500, 440, { s: 2.35, eyes: 'open', look: [-1, 0.05], brows: 'up', mouth: 'flat', tail: false }) + sweat(815, 330, 1.7),

  'still-waiting': () =>
    `<rect width="1000" height="800" fill="#bfcbd9"/>` + shape('M170 -10 L170 640 L120 700 L240 700 L200 640 L200 -10 Z', '#7b6650') + limb('M186 260 C260 210 270 150 340 130', '#7b6650', 16) + `<rect y="610" width="1000" height="200" fill="#a9b77f"/>` + rule('M0 610 H1000') + [[80, 650], [330, 700], [850, 660], [930, 720]].map(([x, y]) => at(x, y, 0.6, () => shape('M-40 0 C-10 -40 30 -30 44 0 C10 24 -20 20 -40 0 Z', C.orange))).join('') +
    rect(270, 420, 580, 40, C.wood) + rect(270, 360, 580, 34, C.wood) + pigeon(560, 280, { s: 0.98, eyes: 'half', look: [0.6, 0], mouth: 'frown', under: () => '', front: () => shape('M-46 50 C-66 150 -30 260 0 300 C30 260 66 150 46 50 Q0 92 -46 50 Z', C.white) + ink('M-16 104 Q-20 170 -4 230 M18 104 Q20 160 10 206', 6) }) + rect(250, 560, 620, 44, C.wood) + rect(300, 604, 34, 90, '#8b5d33') + rect(790, 604, 34, 90, '#8b5d33') + limb('M520 600 L516 660 L490 668', C.orange, 14) + limb('M600 600 L604 660 L630 668', C.orange, 14) +
    `<g stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"><path d="M850 394 L700 394 M850 394 L720 480 M850 394 L790 540 M850 394 L850 560 M806 394 Q800 440 850 446 M764 394 Q760 480 850 500 M724 394 Q716 520 850 550"/></g>` + at(770, 520, 0.5, () => ink('M0 -120 V-30', 5) + ell(0, 0, 30, 30, INK) + ink('M-26 -8 L-64 -26 M-28 8 L-66 14 M26 -8 L64 -26 M28 8 L66 14', 7)),

  shocked: () =>
    `<rect width="1000" height="300" fill="#fffdf8"/>` + panel('a', 0, 300, 1000, 800, C.mustard, rays(500, 680, 900, 18, C.butter) + goose(500, 640, { s: 2.2, eyes: 'wide', mouth: 'o' })) + rule('M0 300 H1000'),

  fork: () =>
    `<rect width="500" height="900" fill="${C.sky}"/><rect x="500" width="500" height="900" fill="#4b4468"/>` + ell(150, 130, 62, 62, C.mustard) + cloud(350, 120, 0.6) + cloud(620, 110, 0.9, '#7d769c') + cloud(860, 150, 1, '#6a6389') + shape('M770 200 L730 280 L764 280 L738 350 L812 258 L776 258 L800 200 Z', C.mustard) +
    `<rect y="500" width="500" height="400" fill="#8fca74"/><rect x="500" y="500" width="500" height="400" fill="#5b5a4a"/>` + rule('M0 500 H1000') +
    at(190, 400, 1, () => rect(-80, -30, 160, 130, C.rose) + rect(-110, -90, 56, 190, C.pink) + rect(54, -90, 56, 190, C.pink) + shape('M-122 -90 L-82 -160 L-42 -90 Z', C.blue) + shape('M42 -90 L82 -160 L122 -90 Z', C.blue) + shape('M-24 100 V56 A24 24 0 0 1 24 56 V100 Z', '#8b5d33')) +
    at(840, 420, 0.95, () => limb('M0 90 C-6 20 6 -20 0 -80', '#3a352f', 26) + limb('M0 0 C-40 -20 -50 -60 -80 -80', '#3a352f', 13) + limb('M0 -30 C40 -50 40 -90 74 -110', '#3a352f', 13)) + at(700, 470, 0.6, () => shape('M-40 60 V-20 A40 40 0 0 1 40 -20 V60 Z', C.slate) + ink('M0 -30 V20 M-18 -10 H18', 9)) +
    shape('M400 910 C410 760 330 640 210 505 L290 505 C400 610 470 660 500 700 C540 650 620 600 710 505 L800 505 C680 640 600 760 610 910 Z', '#e8d3a2') +
    shape('M438 772 Q504 800 570 772 L574 910 L434 910 Z', C.tomato) + at(505, 700, 0.62, () => shape('M-98 -6 C-98 -72 -56 -104 0 -104 C56 -104 98 -72 98 -6 L100 60 Q0 100 -100 60 Z', C.mustard) + shape('M-98 -10 C-104 -124 104 -124 98 -10 Q0 50 -98 -10 Z', '#7a3b1e') + shape('M-60 130 L60 130 L66 280 L-66 280 Z', C.leaf) + rect(-34, 190, 68, 50, C.green, { r: 8 })),

  dominoes: () =>
    `<rect width="1000" height="660" fill="${C.rose}"/>` + halftone(0, 0, 1000, 260, C.pink, { opacity: 0.5 }) + `<rect y="560" width="1000" height="100" fill="${C.wood}"/>` + rule('M0 560 H1000') +
    [[150, 52], [222, 78], [312, 118], [430, 176], [580, 254]].map(([x, h], i) => `<g transform="rotate(${[24, 16, 9, 4, 0][i]} ${x + h * 0.36} 560)">` + rect(x, 560 - h, h * 0.36, h, C.white, { r: 8 }) + ink(`M${x + 6} ${560 - h / 2} h${h * 0.36 - 12}`, 5) + ell(x + h * 0.18, 560 - h * 0.75, h * 0.055, h * 0.055, INK, { o: false }) + ell(x + h * 0.18, 560 - h * 0.25, h * 0.055, h * 0.055, INK, { o: false }) + `</g>`).join('') +
    rect(780, 230, 150, 330, C.white, { r: 14 }) + ink('M796 395 H914', 8) + [[820, 280], [890, 280], [855, 312], [820, 345], [890, 345], [820, 445], [890, 445], [820, 515], [890, 515]].map(([x, y]) => ell(x, y, 13, 13, INK, { o: false })).join('') +
    limb('M-20 560 C40 540 70 520 100 520', C.mustard, 34) + ink('M118 480 l-14 -22 M140 476 l4 -26', 8),

  iceberg: () =>
    `<rect width="1000" height="1300" fill="${C.sky}"/>` + ell(850, 120, 60, 60, C.butter) + cloud(150, 130, 0.8) + bird(720, 150, 1.2) + bird(780, 200, 0.9) +
    `<rect y="410" width="1000" height="890" fill="#2f77b8"/><rect y="700" width="1000" height="600" fill="#26629d"/><rect y="960" width="1000" height="340" fill="#1d4a7c"/>` +
    shape('M270 420 L330 250 L420 200 L490 80 L590 190 L660 230 L740 420 Z', C.white) + shape('M490 80 L590 190 L660 230 L740 420 L600 420 L560 260 Z', '#d3e9f7', { o: false }) + ink('M270 420 L330 250 L420 200 L490 80 L590 190 L660 230 L740 420') +
    shape('M190 420 L830 420 L890 560 L800 760 L760 930 L620 1130 L500 1240 L390 1120 L250 940 L210 740 L120 570 Z', '#9fd0ee') + shape('M600 420 L830 420 L890 560 L800 760 L760 930 L620 1130 L500 1240 L570 940 L540 700 Z', '#7fbbe0', { o: false }) + ink('M190 420 L830 420 L890 560 L800 760 L760 930 L620 1130 L500 1240 L390 1120 L250 940 L210 740 L120 570 Z') +
    shape('M-20 412 Q40 392 100 412 T220 412 T340 412 T460 412 T580 412 T700 412 T820 412 T940 412 T1060 412 L1060 432 L-20 432 Z', C.white) + pigeon(395, 170, { s: 0.24, eyes: 'open', mouth: 'smile' }) +
    at(110, 860, 0.7, () => shape('M-60 0 C-20 -46 40 -40 60 0 C40 40 -20 46 -60 0 Z M56 0 L100 -34 L96 34 Z', C.orange) + ell(-28, -8, 7, 7, INK, { o: false })) + at(890, 1090, 0.6, () => shape('M60 0 C20 -46 -40 -40 -60 0 C-40 40 20 46 60 0 Z M-56 0 L-100 -34 L-96 34 Z', C.pink) + ell(28, -8, 7, 7, INK, { o: false })),

  'same-same': () =>
    `<rect width="1000" height="720" fill="${C.mustard}"/>` + rays(500, 330, 800, 20, C.butter) + `<rect y="520" width="1000" height="200" fill="#d8a83a"/>` + rule('M0 520 H1000') +
    pigeon(500, 220, { s: 0.92, eyes: 'wide', look: [0, 0.3], mouth: 'o', arms: ['M-96 200 C-150 200 -170 190 -200 170', 'M96 200 C150 200 170 190 200 170'] }) + pigeon(170, 260, { s: 0.95, turn: -3, eyes: 'wide', look: [1, 0], mouth: 'o', arms: ['M90 190 C130 200 160 160 196 120'] }) + pigeon(830, 260, { s: 0.95, turn: 3, eyes: 'wide', look: [-1, 0], mouth: 'o', arms: ['M-90 190 C-130 200 -160 160 -196 120'] }),

  'the-plan': () => {
    const one = (i, x, y, ground, o) => panel(`p${i}`, x, y, 500, 500, ground, ink(`M${x + 270} ${y + 330} L${x + 240} ${y + 520} M${x + 470} ${y + 330} L${x + 500} ${y + 520}`, 14) + rect(x + 246, y + 60, 246, 280, '#fffdf8', { r: 6 }) + rect(x + 236, y + 44, 266, 30, C.wood, { r: 8 }) + goose(x + 128, y + 220, { s: 0.92, ...o }));
    return one(0, 0, 0, C.sky, { eyes: 'half', mouth: 'smirk', arms: ['M90 230 C140 240 150 200 152 170'] }) + one(1, 500, 0, C.mint, { eyes: 'happy', mouth: 'grin', arms: ['M90 230 C140 240 150 200 152 170'] }) +
      one(2, 0, 500, C.butter, { eyes: 'closed', mouth: 'smile', arms: ['M90 230 C140 240 150 200 152 170'] }) + one(3, 500, 500, C.pink, { eyes: 'wide', look: [0.9, 0], brows: 'sad', mouth: 'o', nod: 5 }) + rule('M500 0 V1000 M0 500 H1000');
  },

  'small-win': () =>
    `<rect width="1000" height="900" fill="${C.blue}"/>` + rays(500, 470, 900, 20, C.sky) + cat(500, 400, { s: 1.35, eyes: 'happy', brows: '', mouth: 'grin', tail: false, back: ['M-88 180 C-150 230 -150 290 -96 306'], arms: ['M90 190 C170 190 190 110 176 40'], under: () => stroke('M-60 96 L0 210 L60 96', C.tomato, 22) + ell(0, 236, 42, 42, C.mustard) + ink('M-10 226 L4 216 V258', 9) }) + ell(738, 440, 48, 46, C.ginger) + ink('M712 424 v26 M734 420 v28 M756 424 v26', 7) +
    [[150, 260, C.tomato], [220, 520, C.mustard], [830, 250, C.pink], [880, 560, C.green], [300, 210, C.teal], [700, 200, C.mustard], [120, 660, C.pink], [840, 690, C.tomato]].map(([x, y, c], i) => rect(x, y, 34, 18, c, { r: 4, extra: `transform="rotate(${i * 47} ${x} ${y})"` })).join(''),

  'wasnt-me': () =>
    `<rect width="1000" height="800" fill="${C.lilac}"/>` + rect(600, 150, 270, 210, C.butter, { extra: 'transform="rotate(12 735 255)"' }) + `<g transform="rotate(12 735 255)">` + ell(735, 255, 60, 60, C.tomato) + `</g>` + `<rect y="560" width="1000" height="240" fill="#e3b67d"/>` + rule('M0 560 H1000') +
    rect(630, 420, 280, 34, C.wood) + rect(650, 454, 30, 180, '#a8733f') + rect(860, 454, 30, 180, '#a8733f') + shape('M520 640 Q560 612 700 622 Q900 610 960 650 Q900 690 720 680 Q560 690 520 640 Z', C.sky) +
    shape('M620 640 L650 570 L690 600 L720 560 L760 640 Q690 664 620 640 Z', C.teal) + shape('M800 650 L812 600 L860 616 L872 650 Z', C.teal) + shape('M560 660 L584 630 L604 662 Z', C.teal) + limb('M700 610 C760 590 800 600 850 580', C.leaf, 10) + ell(866, 574, 26, 26, C.pink) + ell(866, 574, 9, 9, C.mustard) + limb('M660 640 C620 600 590 610 560 600', C.leaf, 10) + ell(548, 596, 22, 22, C.tomato) +
    cat(290, 330, { s: 1.22, eyes: 'half', look: [0.9, 0], mouth: 'smirk', brows: 'one' }),

  'bell-curve': () =>
    `<rect width="1000" height="740" fill="${C.paper}"/>` + [0, 1, 2, 3].map((i) => stroke(`M0 ${200 + i * 120} H1000`, '#eadfc6', 5)).join('') + shape('M-10 680 C260 676 330 600 390 420 C430 290 460 220 500 220 C540 220 570 290 610 420 C670 600 740 676 1010 680 Z', C.sky) + shape('M390 420 C430 290 460 220 500 220 C540 220 570 290 610 420 L650 530 L350 530 Z', '#6cb6ea', { o: false }) + ink('M-10 680 C260 676 330 600 390 420 C430 290 460 220 500 220 C540 220 570 290 610 420 C670 600 740 676 1010 680') + rule('M0 682 H1000') +
    capy(150, 560, { s: 0.72, body: false, eyes: 'open', look: [0.3, -0.2], mouth: 'smile' }) + bean(500, 240, { s: 0.72, body: false, colour: C.pink, hair: 'tuft', eyes: 'open', brows: 'angry', mouth: 'frown', over: () => `<circle cx="-38" cy="0" r="32" fill="none" stroke="${INK}" stroke-width="10"/><circle cx="38" cy="0" r="32" fill="none" stroke="${INK}" stroke-width="10"/>` }) + sweat(604, 190, 0.7) +
    capy(850, 560, { s: 0.72, body: false, eyes: 'closed', mouth: 'smile', over: () => shape('M-120 -20 C-140 -150 140 -150 120 -20 C90 -80 40 -92 0 -92 C-40 -92 -90 -80 -120 -20 Z', C.navy) }),

  'panic-calm': () => {
    const row = (i, ground, inner) => panel(`q${i}`, 540, i * 430, 460, 430, ground, inner);
    return `<rect width="540" height="1290" fill="#fffdf8"/>` +
      row(0, C.tomato, rays(770, 220, 420, 14, '#ff7d5f') + capy(770, 220, { s: 1.2, eyes: 'wide', look: [0, 0], brows: 'sad', mouth: 'shout', arms: [] }) + sweat(935, 90, 0.9) + sweat(600, 80, 0.8)) +
      row(1, C.mint, capy(770, 650, { s: 1.2, eyes: 'closed', mouth: 'smile' })) +
      row(2, C.tomato, rays(770, 1080, 420, 14, '#ff7d5f') + capy(770, 1080, { s: 1.32, turn: -5, eyes: 'wide', look: [0, 0], brows: 'sad', mouth: 'shout', arms: ['M-110 200 C-190 160 -180 60 -124 10', 'M110 200 C190 160 180 60 124 10'] }) + sweat(955, 930, 0.9) + sweat(590, 920, 0.8) + sweat(960, 1040, 0.6)) + rule('M540 0 V1290 M0 430 H1000 M0 860 H1000');
  },
};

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
mkdirSync(out('templates/'), { recursive: true });
mkdirSync(out('stickers/'), { recursive: true });
for (const { id, w, h } of TEMPLATES) {
  if (!ART[id]) throw new Error(`no drawing for ${id}`);
  writeFileSync(out(`templates/${id}.svg`), svg(w, h, null, ART[id]()));
}
// These three reach their own edge; a little room keeps the outline whole.
const SNUG = new Set(['anger', 'crown', 'sparkle']);
for (const [id, [w, h, draw]] of Object.entries(STICKERS)) writeFileSync(out(`stickers/${id}.svg`), svg(w, h, null, SNUG.has(id) ? `<g transform="translate(${w * 0.04} ${h * 0.04}) scale(0.92)">${draw()}</g>` : draw()));
// What the service worker keeps for offline (public/sw.js).
writeFileSync(out('art.json'), `${JSON.stringify([...TEMPLATES.map((t) => `/templates/${t.id}.svg`), ...Object.keys(STICKERS).map((id) => `/stickers/${id}.svg`)])}\n`);
console.log(`${TEMPLATES.length} templates, ${Object.keys(STICKERS).length} stickers`);
