// Which card is on top, and of which pile. Kept while the page is open, so the way back from a meme leads to
// the card it started from.
import { TEMPLATES } from '../../shared/templates.mjs';

export type Pile = 'templates' | 'mine';

class Deck {
  pile = $state<Pile>('templates');
  at = $state(0);
  /** What was typed on the page with all of them. */
  query = $state('');
  #bag: number[] = [];
  /** The cards that were on top before this one, the latest last. */
  #past: number[] = [];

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
  }

  /** Puts a template on top. */
  show(id: string) {
    const i = TEMPLATES.findIndex((x) => x.id === id);
    if (i < 0) return;
    if (this.pile !== 'templates') this.forget();
    this.pile = 'templates';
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
