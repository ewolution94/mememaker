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

  /** Puts a template on top. */
  show(id: string) {
    const i = TEMPLATES.findIndex((x) => x.id === id);
    if (i < 0) return;
    this.pile = 'templates';
    this.at = i;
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
    else this.at = next;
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
