// The theme picked on this device, and the card's colour on the page. public/boot.js does the same for the
// first card before first paint; keep them in step (tests/looks.test.mjs compares the two).
import { themeShift } from '../../vendor/ewo/elements/theme-shift.js';
import { dress, lookFor, type LookId } from './looks.ts';
import { theme } from './theme.svelte.ts';

const KEY = 'mememaker:look';

class LookState {
  id = $state<LookId>(lookFor(document.documentElement.dataset.look).id);
  look = $derived(lookFor(this.id));

  set(next: LookId) {
    if (next === this.id) return;
    try {
      localStorage.setItem(KEY, next);
    } catch {}
    themeShift(() => {
      this.id = next;
      document.documentElement.dataset.look = next;
    });
  }

  /** Puts the nth card's colour on the page, and its ground on the phone's status bar. */
  wear(n: number, bar?: string) {
    const { colour, ground } = dress(this.look, n, theme.resolved === 'dark');
    const root = document.documentElement.style;
    root.setProperty('--c', colour);
    root.setProperty('--g', ground);
    for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) meta.content = bar ?? ground;
  }
}
export const look = new LookState();
