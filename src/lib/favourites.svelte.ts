// The templates with a heart, the latest first. Kept on this device only.
import { TEMPLATES } from '../../shared/templates.mjs';

const KEY = 'mememaker:favourites';
const known = new Set(TEMPLATES.map((x) => x.id));

/** What was kept, without anything that isn't a template (any more). */
function read(): string[] {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(kept) ? [...new Set(kept.filter((id): id is string => known.has(id)))] : [];
  } catch {
    return [];
  }
}

class Favourites {
  list = $state.raw<string[]>(read());
  #set = $derived(new Set(this.list));

  constructor() {
    // Hearted in another tab.
    addEventListener('storage', (e) => {
      if (e.key === KEY || e.key === null) this.list = read();
    });
  }
  has(id: string) {
    return this.#set.has(id);
  }
  /** Puts a heart on it, at the given place in the pile, or on top. */
  add(id: string, at = 0) {
    if (this.has(id)) return;
    this.#keep([...this.list.slice(0, at), id, ...this.list.slice(at)]);
  }
  drop(id: string) {
    this.#keep(this.list.filter((x) => x !== id));
  }
  #keep(list: string[]) {
    this.list = list;
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch {}
  }
}
export const favourites = new Favourites();
