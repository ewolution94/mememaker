// The pictures a meme draws with, loaded once and kept: the drawn templates and the stickers from our own
// server, the original ones from imgflip, and the user's own pictures from this device's store.

import { template } from '../../shared/templates.mjs';
import type { Doc, PicLayer } from './doc.ts';
import type { Pictures } from './draw.ts';
import { getImage } from './store.ts';

const loaded = new Map<string, HTMLImageElement>();
const loading = new Map<string, Promise<HTMLImageElement | undefined>>();

const sourceKey = (doc: Doc) => ('template' in doc.source ? `t:${doc.source.template}` : 'image' in doc.source ? `i:${doc.source.image}` : null);
const layerKey = (l: PicLayer) => (l.sticker ? `s:${l.sticker}` : `i:${l.image}`);

export function imageFrom(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    // Another origin's picture may only be saved from a canvas when it was asked for this way.
    if (src.startsWith('https:')) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('unreadable'));
    img.src = src;
  });
}

function load(key: string): Promise<HTMLImageElement | undefined> {
  let job = loading.get(key);
  if (job) return job;
  const id = key.slice(2);
  job = (async () => {
    try {
      let src = key[0] === 't' ? (template(id)?.src ?? `/templates/${id}.svg`) : `/stickers/${id}.svg`;
      if (key[0] === 'i') {
        const kept = await getImage(id);
        if (!kept) return undefined;
        // The address lives as long as the picture does: a canvas may draw it at any time.
        src = URL.createObjectURL(kept);
      }
      const img = await imageFrom(src);
      loaded.set(key, img);
      return img;
    } catch {
      loading.delete(key); // offline, or a refused read: the next draw asks again
      return undefined;
    }
  })();
  loading.set(key, job);
  return job;
}

const keysOf = (doc: Doc) => [sourceKey(doc), ...doc.layers.map((l) => (l.kind === 'pic' ? layerKey(l) : null))].filter((k): k is string => !!k);

/** Loads all a doc needs; true when every one is there. */
export const loadPictures = async (doc: Doc) => (await Promise.all(keysOf(doc).map(load))).every(Boolean);
export const allLoaded = (doc: Doc) => keysOf(doc).every((k) => loaded.has(k));

export const picturesOf = (doc: Doc): Pictures => (l) => {
  const key = l === 'ground' ? sourceKey(doc) : layerKey(l);
  return key ? loaded.get(key) : undefined;
};
