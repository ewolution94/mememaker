// The drawing kit behind Pointe's templates and stickers: flat colour, one ink outline, and a cast of
// five (a goose, a cat, a capybara, a pigeon and the bean people). Everything returns SVG as a string,
// so a template is a function of a few poses (tools/art.mjs) and the whole library redraws at once.

export const INK = '#1d1815';
export const C = {
  paper: '#fff6e2', cream: '#ffe9bf', white: '#ffffff', ink: INK,
  pink: '#ff7ba9', rose: '#ffc2d6', mustard: '#ffc83d', butter: '#ffe08a', tomato: '#f2583a',
  teal: '#35b8a8', mint: '#a9e3d2', sky: '#8fd0f5', blue: '#3f7fd6', navy: '#26355e',
  lilac: '#b9a1f2', green: '#74c365', leaf: '#3f8f4f', grey: '#c9c2b6', slate: '#8e97a8',
  ginger: '#f59a45', brown: '#b57a4a', wood: '#c98f5a', orange: '#ff9a2e',
};

const OL = 9; // the outline, in the picture's own pixels, whatever a figure's scale
let ol = OL;
const n = (v) => +v.toFixed(1);

export const g = (inner, t = '') => `<g${t ? ` transform="${t}"` : ''}>${inner}</g>`;
const line = (w = ol) => `stroke="${INK}" stroke-width="${n(w)}" stroke-linejoin="round" stroke-linecap="round"`;

export const rect = (x, y, w, h, fill, { r = 0, o = true, extra = '' } = {}) =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" fill="${fill}" ${o ? line() : ''} ${extra}/>`;
export const ell = (x, y, rx, ry, fill, { o = true, extra = '' } = {}) =>
  `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" ${o ? line() : ''} ${extra}/>`;
export const shape = (d, fill, { o = true, extra = '', w } = {}) => `<path d="${d}" fill="${fill}" ${o ? line(w) : ''} ${extra}/>`;
export const ink = (d, w = ol, extra = '') => `<path d="${d}" fill="none" ${line(w)} ${extra}/>`;
export const stroke = (d, colour, w, extra = '') =>
  `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${n(w)}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
/** An arm, a leg, a neck: a fat line with an outline. */
export const limb = (d, colour, w = 46) => stroke(d, INK, w + 2 * ol) + stroke(d, colour, w);

/** Rays from a point: a burst behind somebody. */
export function rays(cx, cy, r, count, fill, turn = 0) {
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = ((i + turn) / count) * Math.PI * 2, b = ((i + turn + 0.5) / count) * Math.PI * 2;
    d += `M${n(cx)} ${n(cy)} L${n(cx + r * Math.cos(a))} ${n(cy + r * Math.sin(a))} L${n(cx + r * Math.cos(b))} ${n(cy + r * Math.sin(b))} Z `;
  }
  return `<path d="${d}" fill="${fill}"/>`;
}

/** Halftone dots in a box, growing from one side to the other: the print's shadow. */
export function halftone(x, y, w, h, fill, { step = 26, max = 9, from = 'top', opacity = 0.35 } = {}) {
  let out = '';
  for (let j = 0; j * step < h; j++)
    for (let i = 0; i * step < w; i++) {
      const px = x + i * step + (j % 2 ? step / 2 : 0), py = y + j * step;
      const f = from === 'top' ? 1 - (j * step) / h : from === 'bottom' ? (j * step) / h : from === 'left' ? 1 - (i * step) / w : (i * step) / w;
      const r = max * f;
      if (r > 0.8 && px < x + w) out += `<circle cx="${n(px)}" cy="${n(py)}" r="${n(r)}"/>`;
    }
  return `<g fill="${fill}" opacity="${opacity}">${out}</g>`;
}

export const sweat = (x, y, s = 1, colour = C.sky) =>
  g(shape('M0 -26 C16 -4 20 6 20 14 A20 20 0 0 1 -20 14 C-20 6 -16 -4 0 -26 Z', colour), `translate(${x} ${y}) scale(${s})`);

// ---- faces -----------------------------------------------------------------
// eyes: open wide side happy closed half angry dead star · brows: '' flat angry sad up one
// mouth: smile grin flat frown shout wobble smirk o

function eye(kind, x, y, r, look, lid, side) {
  const [lx, ly] = look;
  const ball = (rx, ry, p) => ell(x, y, rx, ry, C.white) + `<circle cx="${n(x + lx * (rx - p))}" cy="${n(y + ly * (ry - p))}" r="${n(p)}" fill="${INK}"/>`;
  switch (kind) {
    case 'wide': return ball(r * 1.3, r * 1.45, r * 0.34);
    case 'happy': return ink(`M${x - r} ${y + r * 0.4} Q${x} ${y - r * 1.2} ${x + r} ${y + r * 0.4}`, ol * 1.25);
    case 'closed': return ink(`M${x - r} ${y - r * 0.1} Q${x} ${y + r * 0.8} ${x + r} ${y - r * 0.1}`, ol * 1.25);
    case 'dead': return ink(`M${x - r * 0.7} ${y - r * 0.7} L${x + r * 0.7} ${y + r * 0.7} M${x + r * 0.7} ${y - r * 0.7} L${x - r * 0.7} ${y + r * 0.7}`, ol * 1.25);
    case 'half':
      return ball(r, r * 1.1, r * 0.46) + shape(`M${x - r * 1.12} ${y - r * 0.05} L${x - r * 1.12} ${y - r * 1.35} L${x + r * 1.12} ${y - r * 1.35} L${x + r * 1.12} ${y - r * 0.05} Z`, lid, { o: false }) +
        ink(`M${x - r * 1.15} ${y - r * 0.05} L${x + r * 1.15} ${y - r * 0.05}`, ol * 1.2);
    case 'angry': {
      const a = side < 0 ? -1 : 1; // the inner end sits lower
      return ball(r, r * 1.1, r * 0.42) + shape(`M${x - r * 1.2} ${y + (a > 0 ? 0.05 : -0.75) * r} L${x - r * 1.2} ${y - r * 1.5} L${x + r * 1.2} ${y - r * 1.5} L${x + r * 1.2} ${y + (a > 0 ? -0.75 : 0.05) * r} Z`, lid, { o: false }) +
        ink(`M${x - r * 1.25} ${y + (a > 0 ? 0.08 : -0.78) * r} L${x + r * 1.25} ${y + (a > 0 ? -0.78 : 0.08) * r}`, ol * 1.4);
    }
    case 'star': {
      let d = '';
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, q = i % 2 ? r * 0.6 : r * 1.35; d += `${i ? 'L' : 'M'}${n(x + q * Math.cos(a))} ${n(y + q * Math.sin(a))} `; }
      return shape(d + 'Z', C.mustard);
    }
    default: return ball(r, r * 1.1, r * 0.5);
  }
}

function brows(kind, ex, y, r) {
  if (!kind) return '';
  const one = (s, dyIn, dyOut) => ink(`M${s * (ex - r * 0.9)} ${y + dyIn} L${s * (ex + r * 0.9)} ${y + dyOut}`, ol * 1.6);
  if (kind === 'angry') return one(-1, r * 0.5, -r * 0.4) + one(1, r * 0.5, -r * 0.4);
  if (kind === 'sad') return one(-1, -r * 0.5, r * 0.35) + one(1, -r * 0.5, r * 0.35);
  if (kind === 'up') return one(-1, -r * 0.5, -r * 0.4) + one(1, -r * 0.5, -r * 0.4);
  if (kind === 'one') return one(-1, r * 0.2, r * 0.2) + one(1, -r * 0.5, -r * 0.8);
  return one(-1, 0, 0) + one(1, 0, 0);
}

function mouth(kind, x, y, w) {
  const h = w * 0.5;
  switch (kind) {
    case 'grin': return shape(`M${x - w} ${y - h * 0.2} L${x + w} ${y - h * 0.2} Q${x + w * 0.9} ${y + h * 1.5} ${x} ${y + h * 1.5} Q${x - w * 0.9} ${y + h * 1.5} ${x - w} ${y - h * 0.2} Z`, C.white) + ink(`M${x - w * 0.86} ${y + h * 0.55} L${x + w * 0.86} ${y + h * 0.55}`, ol * 0.7);
    case 'flat': return ink(`M${x - w * 0.7} ${y} L${x + w * 0.7} ${y}`, ol * 1.25);
    case 'frown': return ink(`M${x - w * 0.8} ${y + h * 0.5} Q${x} ${y - h * 0.8} ${x + w * 0.8} ${y + h * 0.5}`, ol * 1.25);
    case 'shout': return shape(`M${x - w} ${y} Q${x} ${y - h * 1.1} ${x + w} ${y} Q${x + w * 1.05} ${y + h * 2.6} ${x} ${y + h * 2.7} Q${x - w * 1.05} ${y + h * 2.6} ${x - w} ${y} Z`, '#5c1520') + shape(`M${x - w * 0.62} ${y + h * 1.9} Q${x} ${y + h * 0.9} ${x + w * 0.62} ${y + h * 1.9} Q${x} ${y + h * 2.9} ${x - w * 0.62} ${y + h * 1.9} Z`, C.pink, { o: false });
    case 'wobble': return ink(`M${x - w} ${y} q${w * 0.25} ${-h * 0.6} ${w * 0.5} 0 t${w * 0.5} 0 t${w * 0.5} 0 t${w * 0.5} 0`, ol * 1.25);
    case 'smirk': return ink(`M${x - w * 0.7} ${y + h * 0.25} Q${x + w * 0.2} ${y + h * 0.7} ${x + w * 0.9} ${y - h * 0.45}`, ol * 1.25);
    case 'o': return ell(x, y + h * 0.4, w * 0.42, w * 0.55, '#5c1520');
    default: return ink(`M${x - w * 0.8} ${y - h * 0.2} Q${x} ${y + h * 1.1} ${x + w * 0.8} ${y - h * 0.2}`, ol * 1.25);
  }
}

/** A bill seen from the front: shut (with the mouth's mood) or open. */
function bill(kind, y, w, fill) {
  const h = w * 0.55;
  if (kind === 'shout' || kind === 'o') {
    const k = kind === 'o' ? 0.6 : 1;
    return shape(`M${-w * 0.8} ${y} Q0 ${y - h * 0.4} ${w * 0.8} ${y} L${w * 0.62 * k} ${y + h * 2.6 * k} Q0 ${y + h * 3.4 * k} ${-w * 0.62 * k} ${y + h * 2.6 * k} Z`, fill) +
      shape(`M${-w * 0.56} ${y + h * 0.35} L${w * 0.56} ${y + h * 0.35} L${w * 0.38 * k} ${y + h * 2.35 * k} Q0 ${y + h * 2.8 * k} ${-w * 0.38 * k} ${y + h * 2.35 * k} Z`, '#5c1520') +
      ell(0, y + h * 2.05 * k, w * 0.26 * k, h * 0.42 * k, C.pink, { o: false }) +
      shape(`M${-w} ${y + h * 0.1} Q0 ${y - h * 1.7} ${w} ${y + h * 0.1} Q0 ${y + h * 0.95} ${-w} ${y + h * 0.1} Z`, fill);
  }
  const bend = { smile: 0.55, grin: 0.8, smirk: 0.4, frown: -0.35, wobble: -0.1 }[kind] ?? 0.05;
  return shape(`M${-w} ${y + h * 0.2} Q${-w * 0.7} ${y - h} 0 ${y - h} Q${w * 0.7} ${y - h} ${w} ${y + h * 0.2} Q${w * 0.6} ${y + h * 1.15} 0 ${y + h * 1.15} Q${-w * 0.6} ${y + h * 1.15} ${-w} ${y + h * 0.2} Z`, fill) +
    ink(`M${-w * 0.86} ${y + h * (0.25 - bend * 0.35)} Q0 ${y + h * (0.25 + bend)} ${w * 0.86} ${y + h * (0.25 - bend * 0.35)}`, ol * 0.9) +
    `<circle cx="${-w * 0.22}" cy="${y - h * 0.5}" r="${ol * 0.5}" fill="${INK}"/><circle cx="${w * 0.22}" cy="${y - h * 0.5}" r="${ol * 0.5}" fill="${INK}"/>`;
}

// ---- the cast ----------------------------------------------------------------
// Local space: the head's centre is 0,0 and it is about 200 wide; bodies reach down to y ≈ 380.
// Options: s scale, turn degrees, flip, eyes, brows, mouth, look [-1..1, -1..1], arms (paths, drawn over
// the body), back (paths, drawn behind it), body (false for the head alone), over (drawn on the head),
// under (drawn between body and arms), colour.

function place(x, y, { s = 1, turn = 0, flip = false } = {}, draw) {
  ol = OL / s;
  const inner = draw();
  ol = OL;
  return g(inner, `translate(${x} ${y})${turn ? ` rotate(${turn})` : ''} scale(${flip ? -s : s} ${s})`);
}
const call = (v) => (typeof v === 'function' ? v() : v ?? '');
const limbs = (list, colour, w) => (list ?? []).map((d) => limb(d, colour, w)).join('');

export function cat(x, y, o = {}) {
  const { eyes = 'open', mouth: m = 'smile', look = [0, 0], colour = C.ginger, body = true, stripe = '#d9772a' } = o;
  return place(x, y, o, () => {
    const torso = !body ? '' :
      (o.tail === false ? '' : limb('M88 330 C190 340 200 250 168 206', colour, 34)) + limbs(o.back, colour, 44) +
      shape('M-78 60 C-120 150 -128 250 -112 378 L112 378 C128 250 120 150 78 60 Z', colour) +
      shape('M-46 150 C-70 230 -66 310 -54 374 L54 374 C66 310 70 230 46 150 C20 128 -20 128 -46 150 Z', C.cream, { o: false });
    const head =
      shape('M-96 -30 L-104 -134 Q-100 -146 -88 -138 L-30 -92 Z', colour) + shape('M96 -30 L104 -134 Q100 -146 88 -138 L30 -92 Z', colour) +
      shape('M-84 -64 L-88 -112 L-54 -86 Z', C.rose, { o: false }) + shape('M84 -64 L88 -112 L54 -86 Z', C.rose, { o: false }) +
      shape('M0 -100 C78 -100 122 -56 122 4 C122 66 70 98 0 98 C-70 98 -122 66 -122 4 C-122 -56 -78 -100 0 -100 Z', colour) +
      stroke('M-24 -92 L-20 -62 M0 -96 L0 -56 M24 -92 L20 -62 M-116 14 L-88 14 M116 14 L88 14 M-110 40 L-84 34 M110 40 L84 34', stripe, 11) +
      ell(0, 50, 48, 32, C.cream, { o: false }) +
      eye(eyes, -48, -12, 25, look, colour, -1) + eye(eyes, 48, -12, 25, look, colour, 1) + brows(o.brows, 48, -56, 25) +
      mouth(m, 0, 58, 32) + shape('M-13 26 L13 26 L0 41 Z', C.pink);
    return torso + call(o.under) + g(head + call(o.over), o.nod ? `rotate(${o.nod})` : '') + limbs(o.arms, colour, 44) + call(o.front);
  });
}

export function capy(x, y, o = {}) {
  const { eyes = 'half', mouth: m = 'flat', look = [0, 0.2], colour = C.brown, body = true } = o;
  return place(x, y, o, () => {
    const torso = !body ? '' : limbs(o.back, colour, 48) + shape('M-92 60 C-136 150 -144 260 -128 378 L128 378 C144 260 136 150 92 60 Z', colour);
    const head =
      ell(-82, -88, 24, 26, colour) + ell(82, -88, 24, 26, colour) + ell(-82, -86, 10, 12, '#7d4d2b', { o: false }) + ell(82, -86, 10, 12, '#7d4d2b', { o: false }) +
      shape('M-110 -30 C-110 -96 -60 -112 0 -112 C60 -112 110 -96 110 -30 L118 50 C118 104 70 118 0 118 C-70 118 -118 104 -118 50 Z', colour) +
      shape('M-84 34 C-84 -8 -46 -18 0 -18 C46 -18 84 -8 84 34 L86 62 C84 98 48 104 0 104 C-48 104 -84 98 -86 62 Z', '#8f5c36', { o: false }) +
      ell(-24, 12, 9, 12, INK, { o: false }) + ell(24, 12, 9, 12, INK, { o: false }) +
      eye(eyes, -66, -46, 20, look, colour, -1) + eye(eyes, 66, -46, 20, look, colour, 1) + brows(o.brows, 66, -82, 22) + mouth(m, 0, 62, 36);
    return torso + call(o.under) + g(head + call(o.over), o.nod ? `rotate(${o.nod})` : '') + limbs(o.arms, colour, 48) + call(o.front);
  });
}

export function goose(x, y, o = {}) {
  const { eyes = 'open', mouth: m = 'smile', look = [0, 0], colour = '#fffdf6', body = true } = o;
  return place(x, y, o, () => {
    const torso = !body ? '' : limbs(o.back, colour, 48) + 
      shape('M-46 40 L-46 150 C-52 196 -142 196 -138 378 L138 378 C142 196 52 196 46 150 L46 40 Z', colour);
    const head =
      ink('M-14 -90 Q-26 -118 -8 -130 M8 -92 Q8 -124 28 -128', ol) +
      shape('M0 -92 C62 -92 96 -50 96 4 C96 62 54 90 0 90 C-54 90 -96 62 -96 4 C-96 -50 -62 -92 0 -92 Z', colour) +
      eye(eyes, -40, -24, 23, look, colour, -1) + eye(eyes, 40, -24, 23, look, colour, 1) + brows(o.brows, 40, -66, 23) + bill(m, 34, 54, C.orange);
    return torso + call(o.under) + g(head + call(o.over), o.nod ? `rotate(${o.nod})` : '') + limbs(o.arms, colour, 48) + call(o.front);
  });
}

export function pigeon(x, y, o = {}) {
  const { eyes = 'open', mouth: m = 'flat', look = [0, 0], colour = '#9fa9bd', body = true } = o;
  return place(x, y, o, () => {
    const torso = !body ? '' : limbs(o.back, colour, 44) +
      shape('M-62 60 C-140 130 -152 260 -124 378 L124 378 C152 260 140 130 62 60 Z', colour) +
      shape('M-70 72 C-96 112 -100 138 -96 150 Q-48 176 0 176 Q48 176 96 150 C100 138 96 112 70 72 Z', '#5fae96', { o: false }) + stroke('M-86 122 Q0 160 86 122', '#a98bd6', 16) +
      ink('M-62 60 C-140 130 -152 260 -124 378 M62 60 C140 130 152 260 124 378');
    const head =
      shape('M0 -90 C58 -90 88 -50 88 2 C88 60 52 88 0 88 C-52 88 -88 60 -88 2 C-88 -50 -58 -90 0 -90 Z', colour) +
      eye(eyes, -44, -20, 25, look, colour, -1) + eye(eyes, 44, -20, 25, look, colour, 1) + brows(o.brows, 44, -62, 24) +
      ell(0, 12, 20, 11, C.white) + bill(m, 40, 30, '#4b4f5e');
    return torso + call(o.under) + g(head + call(o.over), o.nod ? `rotate(${o.nod})` : '') + limbs(o.arms, colour, 44) + call(o.front);
  });
}

/** A bean person: one capsule, hair on top. hair: tuft bob curls bun cap '' */
export function bean(x, y, o = {}) {
  const { eyes = 'open', mouth: m = 'smile', look = [0, 0], colour = C.mustard, body = true, hair = 'tuft', hairColour = INK, shirt } = o;
  return place(x, y, o, () => {
    const down = body ? 378 : 100;
    const back = hair === 'bob' ? shape('M-116 -20 C-124 -130 124 -130 116 -20 L122 96 Q90 118 74 92 L-74 92 Q-90 118 -122 96 Z', hairColour) : hair === 'bun' ? ell(0, -140, 40, 36, hairColour) : '';
    const trunk = body
      ? shape(`M-98 -6 C-98 -72 -56 -104 0 -104 C56 -104 98 -72 98 -6 L108 ${down} L-108 ${down} Z`, colour)
      : shape('M0 -104 C60 -104 98 -72 98 -4 C98 62 58 98 0 98 C-58 98 -98 62 -98 -4 C-98 -72 -60 -104 0 -104 Z', colour);
    const clothes = body && shirt ? shape(`M-101 120 Q0 156 101 120 L108 ${down} L-108 ${down} Z`, shirt) : '';
    const top = {
      tuft: ink('M-8 -104 Q-20 -138 6 -146 M10 -104 Q14 -130 36 -132', ol * 1.5, `style="stroke:${hairColour}"`),
      bob: shape('M-98 -10 C-104 -110 104 -110 98 -10 C70 -34 40 -62 24 -70 C-10 -40 -60 -20 -98 -10 Z', hairColour),
      bun: shape('M-96 -18 C-96 -112 96 -112 96 -18 C50 -58 -50 -58 -96 -18 Z', hairColour),
      curls: [-74, -38, 0, 38, 74].map((cx, i) => ell(cx, [-70, -98, -108, -98, -70][i], 30, 28, hairColour)).join(''),
      cap: shape('M-98 -36 C-94 -118 94 -118 98 -36 Z', hairColour) + shape('M-6 -40 L140 -40 Q150 -20 128 -18 L-6 -22 Z', hairColour),
    }[hair] ?? '';
    const face = eye(eyes, -38, 0, 22, look, colour, -1) + eye(eyes, 38, 0, 22, look, colour, 1) + brows(o.brows, 38, -40, 22) + mouth(m, 0, 52, 28);
    return limbs(o.backArms, shirt ?? colour, 42) + limbs(o.back, colour, 42) + g(back, o.nod ? `rotate(${o.nod})` : '') + trunk + clothes + call(o.under) + g(face + top + call(o.over), o.nod ? `rotate(${o.nod})` : '') + limbs(o.arms, colour, 42) + call(o.front);
  });
}

/** Something drawn in local space with the outline kept at its width: at(x, y, s, () => …). */
export const at = (x, y, s, draw, turn = 0) => place(x, y, { s, turn }, draw);

export const cloud = (x, y, s, fill = C.white) =>
  at(x, y, s, () => shape('M-90 30 A40 40 0 0 1 -80 -44 A56 56 0 0 1 20 -66 A46 46 0 0 1 90 -30 A34 34 0 0 1 84 30 Z', fill));
export const mug = (x, y, s, fill = C.tomato) =>
  at(x, y, s, () => ink('M40 -26 C84 -34 84 30 38 24', ol * 2.6) + stroke('M40 -26 C84 -34 84 30 38 24', fill, ol * 0.9) + shape('M-44 -46 L44 -46 L38 46 Q0 54 -38 46 Z', fill) + ell(0, -46, 44, 11, '#6b3e23') + ink('M-14 -72 q-12 -14 0 -28 t0 -28 M14 -72 q-12 -14 0 -28 t0 -28', ol * 0.8));
export const tophat = (x, y, s, turn = 0) => at(x, y, s, () => shape('M-62 0 L-56 -112 Q0 -126 56 -112 L62 0 Z', '#2c2a36') + shape('M-61 -34 Q0 -18 61 -34 L62 0 L-62 0 Z', C.tomato) + ell(0, 0, 104, 18, '#2c2a36'), turn);

export const svg = (w, h, ground, inner, defs = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${defs ? `<defs>${defs}</defs>` : ''}${ground ? `<rect width="${w}" height="${h}" fill="${ground}"/>` : ''}${inner}</svg>`;
