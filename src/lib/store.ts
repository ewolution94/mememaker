// What stays on this device: the memes and the pictures they use, in IndexedDB. Nothing here ever goes
// anywhere else. Without IndexedDB (some private windows) the app works, it just keeps nothing past the tab.

import { isDoc, type Doc } from './doc.ts';

export interface Draft { id: string; doc: Doc; thumb: Blob | null; updated: number }

let opening: Promise<IDBDatabase | null> | undefined;
const memory = { drafts: new Map<string, Draft>(), images: new Map<string, Blob>() };

const db = () =>
  (opening ??= new Promise((resolve) => {
    try {
      const req = indexedDB.open('mememaker', 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore('drafts', { keyPath: 'id' });
        req.result.createObjectStore('images');
      };
      req.onsuccess = () => {
        // Another tab with a newer version must not wait for this one.
        req.result.onversionchange = () => req.result.close();
        resolve(req.result);
      };
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  }));

function run<T>(store: 'drafts' | 'images', mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  return db().then(
    (d) =>
      new Promise((resolve, reject) => {
        if (!d) return resolve(undefined);
        const tx = d.transaction(store, mode);
        const req = work(tx.objectStore(store));
        // A write counts once its transaction is through: a full disk fails there, not at the request.
        tx.oncomplete = () => resolve(req.result);
        tx.onabort = tx.onerror = () => reject(tx.error ?? new Error('storage'));
      }),
  );
}

// Pictures are kept as plain bytes: WebKit refuses a Blob in a private window's IndexedDB.
interface Bytes { type: string; data: ArrayBuffer }
type Kept = Omit<Draft, 'thumb'> & { thumb: Bytes | null };
const toBytes = async (b: Blob): Promise<Bytes> => ({ type: b.type, data: await b.arrayBuffer() });
const toBlob = (b: Bytes) => new Blob([b.data], { type: b.type });
const thaw = (k: Kept): Draft => ({ ...k, thumb: k.thumb && toBlob(k.thumb) });

export async function putImage(id: string, blob: Blob) {
  memory.images.set(id, blob);
  const bytes = await toBytes(blob);
  await run('images', 'readwrite', (s) => s.put(bytes, id));
}
export async function getImage(id: string): Promise<Blob | undefined> {
  const kept = memory.images.get(id);
  if (kept) return kept;
  const bytes = await run<Bytes>('images', 'readonly', (s) => s.get(id)).catch(() => undefined);
  return bytes && toBlob(bytes);
}

export async function putDraft(draft: Draft) {
  memory.drafts.set(draft.id, draft);
  const kept: Kept = { ...draft, thumb: draft.thumb && (await toBytes(draft.thumb)) };
  await run('drafts', 'readwrite', (s) => s.put(kept));
}
export async function getDraft(id: string): Promise<Draft | undefined> {
  const found = memory.drafts.get(id);
  if (found) return found;
  const kept = await run<Kept>('drafts', 'readonly', (s) => s.get(id)).catch(() => undefined);
  return kept && isDoc(kept.doc) ? thaw(kept) : undefined;
}
export async function listDrafts(): Promise<Draft[]> {
  const kept = (await run<Kept[]>('drafts', 'readonly', (s) => s.getAll()).catch(() => undefined)) ?? [];
  const all = new Map(kept.map((d) => [d.id, thaw(d)]));
  for (const [id, d] of memory.drafts) all.set(id, d);
  return [...all.values()].filter((d) => isDoc(d.doc)).sort((a, b) => b.updated - a.updated);
}
export async function dropDraft(id: string) {
  memory.drafts.delete(id);
  await run('drafts', 'readwrite', (s) => s.delete(id)).catch(() => undefined);
}

/** The pictures a set of memes uses. */
export const imagesIn = (docs: Doc[]) =>
  new Set(docs.flatMap((d) => ['image' in d.source ? d.source.image : null, ...d.layers.map((l) => (l.kind === 'pic' ? (l.image ?? null) : null))]).filter((x): x is string => !!x));

/** Deletes the pictures no meme uses any more. Run when the app opens, before anything new is made. */
export async function sweepImages() {
  try {
    const used = imagesIn((await listDrafts()).map((d) => d.doc));
    const keys = (await run<IDBValidKey[]>('images', 'readonly', (s) => s.getAllKeys())) ?? [];
    for (const key of keys) if (!used.has(String(key)) && !memory.images.has(String(key))) await run('images', 'readwrite', (s) => s.delete(key));
  } catch {}
}
