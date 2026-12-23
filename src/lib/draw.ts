// Draws a meme on a canvas: the same function for the editor, the kept memes' thumbnails and the file
// that's saved, so what you see is what you get.

import { fit, wrap } from './fit.ts';
import { frame, isBox, isText, W, type Doc, type Font, type InkLayer, type Layer, type PicLayer, type TextLayer } from './doc.ts';

/** lead: line height. inset: how much of the box stays free at the sides, as a share of its width. */
export const FONTS: Record<Font, { family: string; weight: number; lead: number; name: { en: string; de: string } }> = {
  classic: { family: 'Anton', weight: 400, lead: 1.2, name: { en: 'Classic', de: 'Klassisch' } },
  caption: { family: 'Geist', weight: 700, lead: 1.18, name: { en: 'Caption', de: 'Schlicht' } },
  comic: { family: 'Comic Neue', weight: 700, lead: 1.14, name: { en: 'Comic', de: 'Comic' } },
  loud: { family: 'Bangers', weight: 400, lead: 1.1, name: { en: 'Loud', de: 'Laut' } },
  hand: { family: 'Patrick Hand', weight: 400, lead: 1.1, name: { en: 'Handwritten', de: 'Handschrift' } },
  typed: { family: 'Courier Prime', weight: 700, lead: 1.1, name: { en: 'Typed', de: 'Getippt' } },
};
export const cssFont = (f: Font, size: number) => `${FONTS[f].weight} ${size}px "${FONTS[f].family}", system-ui, sans-serif`;

/** Waits for the faces a canvas needs: unlike the page, it draws with a fallback and never again. */
export const loadFonts = (fonts: Iterable<Font>) => Promise.all([...fonts].map((f) => document.fonts.load(cssFont(f, 40), 'Aä').catch(() => undefined)));

export type Pictures = (layer: PicLayer | 'ground') => CanvasImageSource | undefined;
type Ctx = CanvasRenderingContext2D;

const PAD = 0.03;

export function layoutText(ctx: Ctx, l: Pick<TextLayer, 'w' | 'h' | 'style'>, text: string) {
  const { font, caps, max, outline } = l.style;
  const shown = caps ? text.toLocaleUpperCase() : text;
  ctx.font = cssFont(font, 100);
  const cache = new Map<string, number>();
  const width = (s: string) => {
    let v = cache.get(s);
    if (v === undefined) cache.set(s, (v = ctx.measureText(s).width + (outline ? 14 : 0)));
    return v;
  };
  const cap = ctx.measureText('H').actualBoundingBoxAscent / 100;
  return { ...fit(shown, { w: l.w * (1 - PAD * 2), h: l.h }, { max, lead: FONTS[font].lead, width }), cap };
}

let ruler: Ctx | undefined;
const measure = () => (ruler ??= document.createElement('canvas').getContext('2d')!);

/** How large a text's letters are right now: what its box lets them be. */
export const sizeOf = (l: TextLayer) => (l.text.trim() ? layoutText(measure(), l, l.text).size : l.style.max);

/** The box a text needs for letters of a size: as wide as it is, unless a word is wider. */
export function roomFor(l: TextLayer, size: number): { w: number; h: number } {
  if (!l.text.trim()) return { w: 0, h: 0 };
  const { font, caps, outline } = l.style;
  const ctx = measure();
  ctx.font = cssFont(font, 100);
  const width = (s: string) => ctx.measureText(s).width + (outline ? 14 : 0);
  const text = caps ? l.text.toLocaleUpperCase() : l.text;
  const share = 1 - PAD * 2;
  const word = (Math.max(...text.split(/\s+/).map(width)) * size) / 100 + 1;
  const inner = Math.max(l.w * share, Math.min(word, W * share));
  const lines = wrap(text, (inner * 100) / size, width);
  return { w: inner / share, h: lines.length * size * FONTS[font].lead + 1 };
}

function plate(ctx: Ctx, colour: string, x: number, y: number, w: number, h: number, round: number) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, round);
  ctx.fill();
}

function drawText(ctx: Ctx, l: TextLayer, text: string) {
  const { style } = l;
  const cover = style.plate && style.cover;
  if (cover) plate(ctx, style.plate!, -l.w / 2, -l.h / 2, l.w, l.h, 12);
  if (!text.trim()) return;
  const { size, lines, step, cap } = layoutText(ctx, l, text);
  ctx.font = cssFont(style.font, size);
  if (style.plate && !cover) {
    // Round the words: half a letter of air beside them, a little less above and below.
    const wide = Math.max(...lines.map((s) => ctx.measureText(s).width)), w = wide + size * 0.8, h = lines.length * step + size * 0.24;
    const mid = style.align === 'left' ? -l.w / 2 + l.w * PAD + wide / 2 : style.align === 'right' ? l.w / 2 - l.w * PAD - wide / 2 : 0;
    plate(ctx, style.plate, mid - w / 2, -h / 2, w, h, size * 0.22);
  }
  ctx.textAlign = style.align;
  ctx.textBaseline = 'alphabetic';
  const x = style.align === 'left' ? -l.w / 2 + l.w * PAD : style.align === 'right' ? l.w / 2 - l.w * PAD : 0;
  // The capitals are what the eye centres, so the block is measured from them.
  const y = -((lines.length - 1) * step) / 2 + (cap * size) / 2;
  if (style.outline) {
    ctx.strokeStyle = style.outline;
    ctx.lineWidth = Math.max(3, size * 0.15);
    ctx.lineJoin = 'round';
    lines.forEach((line, i) => ctx.strokeText(line, x, y + i * step));
  }
  ctx.fillStyle = style.colour;
  lines.forEach((line, i) => ctx.fillText(line, x, y + i * step));
}

function drawInk(ctx: Ctx, l: InkLayer) {
  const p = l.points;
  if (p.length < 2) return;
  ctx.strokeStyle = l.colour;
  ctx.lineWidth = l.width;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(p[0], p[1]);
  // Through the midpoints, so a quick stroke is a curve and not a row of corners.
  for (let i = 2; i < p.length - 2; i += 2) ctx.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
  ctx.lineTo(p[p.length - 2], p[p.length - 1] + (p.length === 2 ? 0.01 : 0));
  ctx.stroke();
}

/** Draws the doc at `scale` pixels a unit. `hint` gives an empty text something faint to show. */
export function draw(ctx: Ctx, doc: Doc, pictures: Pictures, scale: number, hint?: (l: TextLayer) => string) {
  const f = frame(doc);
  ctx.setTransform(scale, 0, 0, scale, 0, -f.y * scale);
  ctx.fillStyle = doc.space.colour;
  ctx.fillRect(f.x, f.y, f.w, f.h);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, doc.h);
  ctx.imageSmoothingQuality = 'high';
  const ground = pictures('ground');
  if (ground) ctx.drawImage(ground, 0, 0, W, doc.h);
  for (const l of doc.layers) drawLayer(ctx, l, pictures, hint);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function drawLayer(ctx: Ctx, l: Layer, pictures: Pictures, hint?: (l: TextLayer) => string) {
  if (!isBox(l)) return drawInk(ctx, l);
  ctx.save();
  ctx.translate(l.x + l.w / 2, l.y + l.h / 2);
  ctx.rotate((l.turn * Math.PI) / 180);
  if (isText(l)) {
    const empty = !l.text.trim();
    if (!empty) drawText(ctx, l, l.text);
    else if (hint) {
      ctx.globalAlpha = 0.5;
      drawText(ctx, { ...l, style: { ...l.style, max: Math.min(l.style.max, 54) } }, hint(l));
    } else if (l.style.cover) drawText(ctx, l, '');
  } else {
    const pic = pictures(l);
    if (l.flip) ctx.scale(-1, 1);
    if (pic) ctx.drawImage(pic, -l.w / 2, -l.h / 2, l.w, l.h);
  }
  ctx.restore();
}
