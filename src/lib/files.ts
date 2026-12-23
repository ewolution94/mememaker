// The way in and the way out: a file into a picture the store can keep, and a meme into a file.

import { HOST } from '../../shared/originals.mjs';
import { exportScale, frame, isText, newId, texts, type Doc, type Font } from './doc.ts';
import { draw, loadFonts } from './draw.ts';
import { allLoaded, imageFrom, loadPictures, picturesOf } from './pictures.ts';
import { putImage } from './store.ts';

/** The longest side kept of a picture: sharp in any chat, and light enough for a phone's canvas. */
const LONGEST = 2400;

export interface Imported { id: string; w: number; h: number; gif: boolean }

const toBlob = (c: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob>((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('encode'))), type, quality));

const isPicture = (f: File) => f.type.startsWith('image/') || /\.(heic|heif|avif|jpe?g|png|webp|gif|svg|bmp)$/i.test(f.name);
/** The first picture in a drop or a paste. */
export const pictureIn = (data: DataTransfer | null) => [...(data?.files ?? [])].find(isPicture);

/** Reads a file, turns it upright, scales it down and keeps it. Throws when the browser can't read it. */
export async function importPicture(file: File): Promise<Imported> {
  const url = URL.createObjectURL(file);
  try {
    const img = await imageFrom(url);
    // An SVG may come without a size of its own.
    const iw = img.naturalWidth || 1200, ih = img.naturalHeight || 1200;
    const vector = /svg/.test(file.type) || /\.svg$/i.test(file.name);
    const k = vector ? 1600 / Math.max(iw, ih) : Math.min(1, LONGEST / Math.max(iw, ih));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(iw * k));
    canvas.height = Math.max(1, Math.round(ih * k));
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    // Re-encoded always, so a photo's place and camera are gone from what's kept.
    const clear = vector || /png|webp|gif|avif/.test(file.type);
    const blob = await toBlob(canvas, clear ? 'image/png' : 'image/jpeg', 0.92);
    const id = newId();
    await putImage(id, blob);
    return { id, w: canvas.width, h: canvas.height, gif: file.type === 'image/gif' };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** A picture of imgflip's by its file name: which ending it has, only asking tells. Throws when there is none. */
export async function importLinked(file: string): Promise<Imported> {
  for (const end of ['jpg', 'png']) {
    const res = await fetch(`${HOST}/${file}.${end}`).catch(() => null);
    if (res?.ok) {
      const blob = await res.blob();
      return importPicture(new File([blob], `${file}.${end}`, { type: blob.type }));
    }
  }
  throw new Error('no such picture');
}

const fontsOf = (doc: Doc) => new Set<Font>(texts(doc).map((l) => l.style.font));

/** The meme on a canvas `width` pixels wide (or at the export's size), fonts and pictures ready. */
export async function render(doc: Doc, width?: number): Promise<HTMLCanvasElement> {
  await Promise.all([loadFonts(fontsOf(doc)), loadPictures(doc)]);
  if (!width && !allLoaded(doc)) throw new Error('offline');
  const f = frame(doc);
  const scale = width ? width / f.w : exportScale(doc);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(f.w * scale);
  canvas.height = Math.round(f.h * scale);
  draw(canvas.getContext('2d')!, doc, picturesOf(doc), scale);
  return canvas;
}

export type Format = 'png' | 'jpg';

/** The finished file, named after its first words. */
export async function exportFile(doc: Doc, format: Format): Promise<{ file: File; w: number; h: number }> {
  const canvas = await render(doc);
  const type = format === 'png' ? 'image/png' : 'image/jpeg';
  const blob = await toBlob(canvas, type, 0.92);
  return { file: new File([blob], `${fileName(doc)}.${format}`, { type }), w: canvas.width, h: canvas.height };
}

export function fileName(doc: Doc): string {
  const words = (doc.layers.filter(isText).find((l) => l.text.trim())?.text ?? '')
    .toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
  return words ? `meme-${words}` : 'meme';
}

export const thumbOf = async (doc: Doc): Promise<Blob> => toBlob(await render(doc, 420), 'image/webp', 0.85);

export function download(file: File) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}
