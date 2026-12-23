// A meme as data: a picture, white space above and below it, and layers on top. No DOM here, so the
// tests load it as it is.
//
// Lengths are in units of a thousandth of the picture's width: every picture is 1000 wide, whatever its
// pixels, and y = 0 is the picture's top edge. The white space lies outside it (y < 0 and y > h), so
// switching it on or off moves nothing.

import type { SlotKind, Template } from '../../shared/templates.mjs';

export const W = 1000;

export type Font = 'classic' | 'caption' | 'comic' | 'loud' | 'hand' | 'typed';
export type Align = 'left' | 'center' | 'right';
export type Lang = 'en' | 'de';

export interface TextStyle {
  font: Font;
  colour: string;
  /** The outline's colour, or null for none. */
  outline: string | null;
  /** A plate behind the text, or null for none. */
  plate: string | null;
  /** The plate fills the box, to hide what the picture says there. Otherwise it goes round the words. */
  cover?: boolean;
  caps: boolean;
  align: Align;
  /** The largest the letters get; the text shrinks below it to fit its box. */
  max: number;
}

interface Box { id: string; x: number; y: number; w: number; h: number; turn: number }
export interface TextLayer extends Box { kind: 'text'; text: string; style: TextStyle }
export interface PicLayer extends Box { kind: 'pic'; sticker?: string; image?: string; flip: boolean }
export interface InkLayer { id: string; kind: 'ink'; colour: string; width: number; points: number[] }
export type BoxLayer = TextLayer | PicLayer;
export type Layer = BoxLayer | InkLayer;

export interface Space { top: number; bottom: number; colour: string }
export interface Doc {
  id: string;
  v: 1;
  /** What lies underneath: a template's id, a picture of the user's own (an id in the store), or nothing. */
  source: { template: string } | { image: string } | { blank: true };
  h: number;
  /** The picture's own width in pixels, for the export's size (a blank one: any size). */
  px: number;
  space: Space;
  layers: Layer[];
  updated: number;
}

/** An id for a doc, a layer or a picture. Not a secret, so no need for more than uniqueness. */
export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => (b % 36).toString(36)).join('');

const PAPER = '#ffffff';
const INK = '#000000';

const STYLES: Record<SlotKind, TextStyle> = {
  classic: { font: 'classic', colour: PAPER, outline: INK, plate: null, caps: true, align: 'center', max: 104 },
  caption: { font: 'caption', colour: INK, outline: null, plate: null, caps: false, align: 'center', max: 76 },
  label: { font: 'caption', colour: PAPER, outline: INK, plate: null, caps: false, align: 'center', max: 54 },
  note: { font: 'hand', colour: '#1d1815', outline: null, plate: null, caps: false, align: 'center', max: 72 },
  sign: { font: 'caption', colour: PAPER, outline: null, plate: null, caps: false, align: 'center', max: 56 },
  patch: { font: 'caption', colour: INK, outline: null, plate: PAPER, cover: true, caps: false, align: 'center', max: 64 },
};
export const styleFor = (kind: SlotKind): TextStyle => ({ ...STYLES[kind] });

export const textLayer = (kind: SlotKind, box: { x: number; y: number; w: number; h: number; turn?: number }, text = ''): TextLayer => ({
  id: newId(), kind: 'text', turn: 0, ...box, text, style: styleFor(kind),
});

const NO_SPACE: Space = { top: 0, bottom: 0, colour: PAPER };

export function fromTemplate(t: Template, texts: string[] = []): Doc {
  return {
    id: newId(), v: 1, source: { template: t.id }, h: t.h, px: t.px, space: { ...NO_SPACE }, updated: 0,
    layers: t.slots.map(({ kind, ...box }, i) => textLayer(kind, box, texts[i] ?? '')),
  };
}

/** Top and bottom text over a picture, the way most memes start. */
const topAndBottom = (h: number): TextLayer[] => {
  const tall = Math.min(190, h * 0.24);
  const pad = Math.min(24, h * 0.03);
  return [textLayer('classic', { x: 40, y: pad, w: 920, h: tall }), textLayer('classic', { x: 40, y: h - tall - pad, w: 920, h: tall })];
};

export function fromPicture(image: string, width: number, height: number): Doc {
  const h = Math.round((W * height) / width);
  return { id: newId(), v: 1, source: { image }, h, px: width, space: { ...NO_SPACE }, layers: topAndBottom(h), updated: 0 };
}

export function blank(): Doc {
  return { id: newId(), v: 1, source: { blank: true }, h: W, px: 1600, space: { ...NO_SPACE }, layers: [textLayer('caption', { x: 80, y: 80, w: 840, h: 840 })], updated: 0 };
}

export const isBox = (l: Layer | undefined): l is BoxLayer => !!l && l.kind !== 'ink';
export const isText = (l: Layer | undefined): l is TextLayer => !!l && l.kind === 'text';
export const texts = (doc: Doc) => doc.layers.filter(isText);

/** The whole canvas in units: the picture and its white space. */
export const frame = (doc: Doc) => ({ x: 0, y: -doc.space.top, w: W, h: doc.h + doc.space.top + doc.space.bottom });

/** The export's size in pixels: the picture's own, at least 1000 and at most 2400 wide, at most 4096 tall. */
export function exportScale(doc: Doc): number {
  const wide = Math.min(2400, Math.max(1000, doc.px)) / W;
  return Math.min(wide, 4096 / frame(doc).h);
}

/** Whether a point (in units) is on a layer's box, with `slack` around it. */
export function hits(l: BoxLayer, px: number, py: number, slack = 0): boolean {
  const [x, y] = toLocal(l, px, py);
  return Math.abs(x) <= l.w / 2 + slack && Math.abs(y) <= l.h / 2 + slack;
}

/** A point in a layer's own axes, from its centre. */
export function toLocal(l: { x: number; y: number; w: number; h: number; turn: number }, px: number, py: number): [number, number] {
  const a = (-l.turn * Math.PI) / 180;
  const dx = px - (l.x + l.w / 2), dy = py - (l.y + l.h / 2);
  return [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)];
}

/** The topmost box under a point. An empty text counts too: that's how it gets filled. */
export function layerAt(doc: Doc, px: number, py: number, slack = 0): BoxLayer | undefined {
  for (const s of slack ? [0, slack] : [0]) {
    const hit = doc.layers.findLast((l) => isBox(l) && hits(l, px, py, s));
    if (hit) return hit as BoxLayer;
  }
}

export const MIN_BOX = 40;

/**
 * Drags one corner to a point; the opposite one stays where it is, turned or not. `sx` and `sy` say which:
 * 1, 1 is the bottom right. A text's letters may grow with its box, but a box pulled wide only rewraps them.
 */
export function resizeTo(l: BoxLayer, px: number, py: number, sx: 1 | -1 = 1, sy: 1 | -1 = 1): Partial<BoxLayer> {
  const a = (l.turn * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
  const cx = l.x + l.w / 2, cy = l.y + l.h / 2;
  // the fixed corner on the canvas
  const ox = (-sx * l.w) / 2, oy = (-sy * l.h) / 2;
  const fx = cx + ox * cos - oy * sin, fy = cy + ox * sin + oy * cos;
  const dx = px - fx, dy = py - fy;
  let w = Math.max(MIN_BOX, sx * (dx * cos + dy * sin)), h = Math.max(MIN_BOX, sy * (-dx * sin + dy * cos));
  if (l.kind === 'pic') {
    // A picture keeps its shape: the drag's length along its own diagonal.
    const ratio = l.w / l.h;
    const k = Math.max(MIN_BOX / Math.min(l.w, l.h), (w * l.w + h * l.h) / (l.w * l.w + l.h * l.h));
    w = l.w * k;
    h = w / ratio;
  }
  const mx = (sx * w) / 2, my = (sy * h) / 2;
  const nx = fx + mx * cos - my * sin, ny = fy + mx * sin + my * cos;
  const box = { x: nx - w / 2, y: ny - h / 2, w, h };
  const grown = Math.min(w / l.w, h / l.h);
  return l.kind === 'text' && grown > 1 ? { ...box, style: { ...l.style, max: l.style.max * grown } } : box;
}

/** A text at a chosen letter size: its box grows around its middle to hold `need`, and stays on the canvas. */
export function sized(doc: Doc, l: TextLayer, max: number, need: { w: number; h: number }): Partial<TextLayer> {
  const w = Math.max(l.w, Math.min(need.w, W)), h = Math.max(l.h, need.h), f = frame(doc);
  const within = (v: number, size: number, from: number, room: number) => (size >= room ? from + (room - size) / 2 : Math.min(Math.max(v, from), from + room - size));
  const x = w > l.w ? within(l.x - (w - l.w) / 2, w, f.x, f.w) : l.x, y = h > l.h ? within(l.y - (h - l.h) / 2, h, f.y, f.h) : l.y;
  return { x, y, w, h, style: { ...l.style, max } };
}

/** Resized around its centre (the pinch). A text's letters follow its box, so their cap grows too. */
export function scaled(l: BoxLayer, k: number): Partial<BoxLayer> {
  const q = Math.min(Math.max(k, MIN_BOX / Math.min(l.w, l.h)), 3000 / Math.max(l.w, l.h));
  const box = { x: l.x + (l.w * (1 - q)) / 2, y: l.y + (l.h * (1 - q)) / 2, w: l.w * q, h: l.h * q };
  return l.kind === 'text' ? { ...box, style: { ...l.style, max: l.style.max * q } } : box;
}

/** An angle held at the straight ones when it's near one. */
export function snapTurn(deg: number, reach = 4): number {
  const a = ((((deg + 180) % 360) + 360) % 360) - 180;
  const near = Math.round(a / 90) * 90;
  const out = Math.abs(a - near) <= reach ? near : Math.round(a);
  return out === -180 ? 180 : out + 0;
}

/** Where a dragged box lands: its centre holds on to the picture's middle lines when it's near them. */
export function snapMove(doc: Doc, l: BoxLayer, x: number, y: number, reach: number): { x: number; y: number; vertical: boolean; horizontal: boolean } {
  const f = frame(doc);
  const cx = f.x + f.w / 2, cy = f.y + f.h / 2;
  const vertical = Math.abs(x + l.w / 2 - cx) <= reach, horizontal = Math.abs(y + l.h / 2 - cy) <= reach;
  // A box never leaves the canvas entirely: its centre stays on it.
  const clampX = Math.min(Math.max(x, f.x - l.w / 2), f.x + f.w - l.w / 2);
  const clampY = Math.min(Math.max(y, f.y - l.h / 2), f.y + f.h - l.h / 2);
  return { x: vertical ? cx - l.w / 2 : clampX, y: horizontal ? cy - l.h / 2 : clampY, vertical, horizontal };
}

/** Whether a stored doc is one of ours, whole enough to open. */
export function isDoc(v: unknown): v is Doc {
  const d = v as Doc;
  return !!d && d.v === 1 && typeof d.id === 'string' && !!d.source && d.h > 0 && !!d.space && Array.isArray(d.layers);
}
