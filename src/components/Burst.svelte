<!-- A meme is done: a handful of stickers burst out from behind it. -->
<script lang="ts">
  import { STICKERS } from '../../shared/stickers.mjs';
  import { ed } from '../lib/editor.svelte.ts';

  const COUNT = 14;
  const from = ed.party;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Evenly round the circle, each a different sticker, far enough to leave the meme.
  const bits = (n: number) =>
    Array.from({ length: COUNT }, (_, i) => {
      const a = ((i + (n % 2) / 2) / COUNT) * 2 * Math.PI, far = 34 + ((i * 7 + n) % 5) * 6;
      return { id: STICKERS[(i * 3 + n) % STICKERS.length].id, x: Math.cos(a) * far, y: Math.sin(a) * far, turn: ((i * 47) % 120) - 60, wait: (i % 4) * 35 };
    });
</script>

{#if ed.party > from && !still}
  {#key ed.party}
    <div class="burst" aria-hidden="true">
      {#each bits(ed.party) as b, i (i)}<img src="/stickers/{b.id}.svg" alt="" style:--x="{b.x}vmax" style:--y="{b.y}vmax" style:--t="{b.turn}deg" style:animation-delay="{b.wait}ms" />{/each}
    </div>
  {/key}
{/if}

<style>
  .burst { position: fixed; inset: 0; z-index: 40; pointer-events: none; overflow: clip; }
  img { position: absolute; left: calc(50% - 42px); top: calc(42% - 42px); width: 84px; height: 84px; object-fit: contain; opacity: 0; animation: fly 1.15s cubic-bezier(0.15, 0.8, 0.4, 1); }
  @keyframes fly {
    0% { opacity: 0; transform: scale(0.2); }
    15% { opacity: 1; }
    65% { opacity: 1; }
    100% { opacity: 0; transform: translate(var(--x), calc(var(--y) + 8vh)) rotate(var(--t)) scale(1.15); }
  }
</style>
