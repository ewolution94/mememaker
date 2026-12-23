// Which card is on top, and of which pile. Kept while the page is open, so the way back from a meme leads to
// the card it started from.
import { TEMPLATES } from '../../shared/templates.mjs';
import { favourites } from './favourites.svelte.ts';

export type Pile = 'templates' | 'favourites' | 'mine';

const BOXES = 'mememaker:boxes';
/** Kept only when they're off, so the default can change for everybody else. */
function boxesOn(): boolean {
  try {
    return localStorage.getItem(BOXES) !== 'off';
  } catch {
    return true;
  }
}

class Deck {
  /** Whether the card on top shows where its texts go (a setting). */
  boxes = $state(boxesOn());
  pile = $state<Pile>('templates');
  at = $state(0);
  /** What was typed on the page with all of them. */
  query = $state('');
  #bag: number[] = [];
  /** The cards that were on top before this one, the latest last. */
  #past: number[] = [];
  /** Where each of the other piles was left. */
  #left: Record<Pile, number> = { templates: 0, favourites: 0, mine: 0 };

  showBoxes(on: boolean) {
    this.boxes = on;
    try {
      if (on) localStorage.removeItem(BOXES);
      else localStorage.setItem(BOXES, 'off');
    } catch {}
  }

  /** Puts the nth card on top; back() finds the way to the one it covers. */
  go(i: number) {
    if (i === this.at) return;
    this.#past.push(this.at);
    if (this.#past.length > 500) this.#past.shift();
    this.at = i;
  }

  /** The card that was on top before, however it was left; at the start, the one before it in the pile. */
  back(count: number) {
    this.at = this.#past.pop() ?? (this.at - 1 + count) % count;
  }

  /** Another pile, or one with a card less: what was on top before no longer counts. */
  forget() {
    this.#past = [];
    this.#bag = [];
  }

  /** Turns to another pile, to the card it was left at. */
  turn(pile: Pile, count: number) {
    if (pile === this.pile) return;
    this.#left[this.pile] = this.at;
    this.forget();
    this.pile = pile;
    this.at = Math.max(0, Math.min(this.#left[pile], count - 1));
  }

  /** Puts a template on top: of the favourites, if that's where it was picked, else of them all. */
  show(id: string) {
    const liked = this.pile === 'favourites' ? favourites.list.indexOf(id) : -1;
    if (liked >= 0) return this.go(liked);
    const i = TEMPLATES.findIndex((x) => x.id === id);
    if (i < 0) return;
    this.turn('templates', TEMPLATES.length);
    this.go(i);
  }

  /** A card nobody expects. Every one comes up once before any comes back. */
  surprise(count: number) {
    if (count < 2) return;
    if (!this.#bag.length || this.#bag.some((i) => i >= count)) {
      this.#bag = Array.from({ length: count }, (_, i) => i);
      for (let i = count - 1; i > 0; i--) {
        const j = below(i + 1);
        [this.#bag[i], this.#bag[j]] = [this.#bag[j], this.#bag[i]];
      }
    }
    const next = this.#bag.pop()!;
    if (next === this.at) this.surprise(count);
    else this.go(next);
  }
}

/** A whole number from 0 up to, not including, n; every one as likely (no modulo bias). */
function below(n: number): number {
  const top = Math.floor(2 ** 32 / n) * n;
  for (;;) {
    const [v] = crypto.getRandomValues(new Uint32Array(1));
    if (v < top) return v % n;
  }
}
export const deck = new Deck();
