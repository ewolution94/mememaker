<!--
  The deck: one card on top, the next two peeking out behind it. On a phone it's a pile: a swipe to either side
  throws the top card off that way, and the next one is there. From 900 px it's a row, the neighbours on either
  side, and a swipe goes the way it's pulled. A tap on the top card opens it, on another brings it forward. Only the cards near the top are on the page, so two hundred of them cost nothing.
-->
<script lang="ts" module>
  import type { Slot } from '../../shared/templates.mjs';
  export interface Card { key: string; src: string | null; w: number; h: number; name: string; label: string; href: string; slots?: Slot[] }
</script>

<script lang="ts">
  import { t } from '../lib/i18n.svelte.ts';
  import { open } from '../lib/start.svelte.ts';

  import { isWide } from '../lib/wide.svelte.ts';

  let { cards, at, onturn }: { cards: Card[]; at: number; onturn: (i: number) => void } = $props();
  const NEAR = 3;

  /** How far a card is from the top one: the deck has no end. */
  const away = (i: number) => {
    const n = cards.length;
    if (!isWide()) {
      // The pile: everything lies under the top card, but the one just thrown off waits beside it. Of two,
      // the other one is always underneath.
      const under = (i - at + n) % n;
      return n > 2 && under === n - 1 ? -1 : under;
    }
    let o = i - at;
    if (o > n / 2) o -= n;
    if (o < -n / 2) o += n;
    return o;
  };
  const shown = $derived(cards.map((card, i) => ({ card, o: away(i) })).filter(({ o }) => Math.abs(o) <= NEAR));
  const by = (d: number) => onturn((at + d + cards.length) % cards.length);

  /** The side each card was thrown to, which is where it comes back from. */
  const sides: Record<string, number> = $state({});
  /** A pull to the left (-1) or right (1), carried through. */
  function off(way: number) {
    if (isWide()) return by(-way);
    sides[cards[at].key] = way;
    by(1);
  }

  // ---- the finger --------------------------------------------------------------
  let pull = $state<number | null>(null);
  let from = 0, began = 0, pointer = -1;
  let dragged = false;
  function press(e: PointerEvent) {
    if (e.button || pointer !== -1) return;
    pointer = e.pointerId;
    from = e.clientX;
    began = e.timeStamp;
    dragged = false;
  }
  function move(e: PointerEvent) {
    if (e.pointerId !== pointer) return;
    const dx = e.clientX - from;
    if (!dragged) {
      if (Math.abs(dx) < 7) return;
      dragged = true;
      // Only now: a plain tap stays the link's own.
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    pull = cards.length > 1 ? dx : dx / 4;
  }
  function lift(e: PointerEvent) {
    if (e.pointerId !== pointer) return;
    pointer = -1;
    const dx = pull ?? 0;
    pull = null;
    if (e.type === 'pointerup' && cards.length > 1 && (Math.abs(dx) > 70 || (Math.abs(dx) > 24 && e.timeStamp - began < 250))) off(Math.sign(dx));
  }
  function tap(e: MouseEvent, card: Card, o: number) {
    if (dragged) e.preventDefault();
    else if (o) {
      e.preventDefault();
      by(o);
    } else open(e, card.href);
    dragged = false;
  }

  // ---- a trackpad's sideways scroll: one card per push ----------------------------
  let table: HTMLElement;
  $effect(() => {
    let sum = 0, quiet: ReturnType<typeof setTimeout> | undefined, spent = false;
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      clearTimeout(quiet);
      quiet = setTimeout(() => ((sum = 0), (spent = false)), 120);
      sum += e.deltaX;
      if (spent || Math.abs(sum) < 60 || cards.length < 2) return;
      spent = true;
      off(-Math.sign(sum));
    };
    table.addEventListener('wheel', wheel, { passive: false });
    return () => table.removeEventListener('wheel', wheel);
  });
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="deck" class:pulling={pull !== null} bind:this={table} onpointerdown={press} onpointermove={move} onpointerup={lift} onpointercancel={lift} ondragstart={(e) => e.preventDefault()}>
  {#each shown as { card, o } (card.key)}
    <a
      class="cd"
      href={card.href}
      data-o={o}
      style:--ar={card.h / card.w}
      style:--side={sides[card.key] ?? null}
      style:--x={o === 0 && pull !== null ? `${pull}px` : null}
      style:--t={o === 0 && pull !== null ? `${pull / 22}deg` : null}
      aria-label={card.label}
      aria-hidden={o !== 0}
      tabindex={o ? -1 : 0}
      onclick={(e) => tap(e, card, o)}
    >
      <span class="pic">
        {#if card.src}<img src={card.src} crossorigin={card.src.startsWith('http') ? 'anonymous' : null} alt="" width={card.w} height={card.h} />{/if}
        {#if o === 0 && card.slots}
          {#each card.slots as s, i (i)}
            <i style:left="{s.x / 10}%" style:top="{(s.y / card.h) * 100}%" style:width="{s.w / 10}%" style:height="{(s.h / card.h) * 100}%" style:rotate="{s.turn}deg">{t('text.n', { n: i + 1 })}</i>
          {/each}
        {/if}
      </span>
    </a>
  {/each}
</div>

<style>
  .deck { position: relative; min-height: 0; touch-action: pan-y; cursor: grab; container-type: size; user-select: none; -webkit-user-select: none; }
  .pulling { cursor: grabbing; }
  .cd {
    position: absolute; inset: 0; margin: auto; display: block; height: fit-content; z-index: var(--z); -webkit-touch-callout: none;
    width: min(80cqw, calc((92cqh - var(--bar, 0px)) / var(--ar))); border: var(--bw) solid var(--line); border-radius: var(--r); background: #fff;
    box-shadow: var(--lift); transform: translate(var(--x, 0), var(--y, 0)) rotate(var(--t, 0)) scale(var(--s, 1));
    transition: transform 0.5s cubic-bezier(0.25, 1.35, 0.45, 1), opacity 0.3s, width 0.4s, border-color 0.45s; animation: deal 0.45s cubic-bezier(0.25, 1.35, 0.45, 1);
  }
  @keyframes deal { from { translate: 0 30cqh; rotate: 9deg; } }
  /* In the hand it stays solid: the pressed look of a link would let the next card shine through. */
  .pulling [data-o='0'] { transition: none; opacity: 1 !important; }
  .cd:focus-visible { outline: 4px solid var(--ink); outline-offset: 5px; }
  .pic { position: relative; display: block; overflow: hidden; border-radius: max(0px, calc(var(--r) - var(--bw))); container-type: inline-size; aspect-ratio: 1 / var(--ar); background: color-mix(in srgb, var(--c) 24%, #fff); }
  img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .cd:not([data-o='0']) img { filter: var(--aside); }
  i {
    position: absolute; display: grid; place-items: center; overflow: hidden; color: #141414; font: 700 clamp(0.7rem, 4.4cqw, 1.3rem) / 1 var(--body);
    border: 2px dashed #141414; border-radius: min(10px, var(--r)); background: rgb(255 255 255 / 0.74); animation: show 0.3s 0.15s both;
  }
  @keyframes show { from { opacity: 0; } }

  [data-o='0'] { --z: 5; }
  [data-o='1'] { --x: 3.4cqw; --y: 1cqh; --t: 5deg; --s: 0.95; --z: 4; }
  [data-o='2'] { --x: -3cqw; --y: 1.6cqh; --t: -6deg; --s: 0.92; --z: 3; }
  [data-o='3'] { --s: 0.8; --z: 2; opacity: 0; }
  /* Thrown off, to the side it was pulled. On its side the phone has the buttons there, so it fades on the way. */
  [data-o='-1'] { --x: calc(var(--side, -1) * 125cqw); --t: calc(var(--side, -1) * 24deg); --z: 6; }
  @media (max-width: 899.98px) {
    [data-o='-1'] { opacity: 0; pointer-events: none; transition: transform 0.55s cubic-bezier(0.3, 0.55, 0.6, 1), opacity 0.22s 0.2s; }
  }

  @media (min-width: 900px) {
    .cd { width: min(44cqw, calc((95cqh - var(--bar, 0px)) / var(--ar))); }
    :is([data-o='1'], [data-o='2'], [data-o='-1'], [data-o='-2']) { opacity: 1; width: min(25cqw, calc(70cqh / var(--ar))); cursor: pointer; }
    [data-o='1'] { --x: 33cqw; --y: 2cqh; --t: 5deg; --s: 1; }
    [data-o='-1'] { --x: -33cqw; --y: 2cqh; --t: -5deg; --s: 1; --z: 4; }
    [data-o='2'] { --x: 52cqw; --y: 9cqh; --t: 11deg; --s: 0.86; }
    [data-o='-2'] { --x: -52cqw; --y: 9cqh; --t: -11deg; --s: 0.86; --z: 3; }
    [data-o='3'] { --x: 74cqw; }
    [data-o='-3'] { --x: -74cqw; }
  }
  /* The old computer keeps every picture in a window. */
  :global([data-look='computer']) .cd { --bar: 28px; padding: 3px; background: var(--dock); box-shadow: var(--bevel), var(--lift); }
  :global([data-look='computer']) .cd::before { content: ''; display: block; height: 22px; margin-bottom: 3px; background: linear-gradient(90deg, #d01b62, #f2762e); }
  :global([data-look='computer']) .cd:not([data-o='0'])::before { background: var(--lo); }
</style>
