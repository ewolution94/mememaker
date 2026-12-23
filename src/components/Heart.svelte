<!-- The heart on a template: on or off, with a small pop when it goes on. -->
<script lang="ts">
  import Heart from '@lucide/svelte/icons/heart';
  import { t } from '../lib/i18n.svelte.ts';

  let { on, name, size = 28, onclick }: { on: boolean; name: string; size?: number; onclick: () => void } = $props();
  // Only when it was just pressed, not whenever a card with a heart comes up.
  let fresh = $state(false);
</script>

<button type="button" class="heart" class:fresh aria-pressed={on} aria-label={t('home.favourite', { name })} title={t(on ? 'home.unheart' : 'home.heart')} onclick={() => {
  fresh = !on;
  onclick();
}}><Heart {size} strokeWidth={2.4} aria-hidden="true" /></button>

<style>
  .heart { display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; border-radius: var(--r-p); background: none; color: inherit; cursor: pointer; }
  .heart :global(svg) { transition: transform 0.2s var(--spring), fill 0.15s; fill: transparent; }
  .heart[aria-pressed='true'] :global(svg) { fill: #ff2d55; }
  .fresh :global(svg) { animation: pop 0.4s var(--spring); }
  @media (hover: hover) and (pointer: fine) { .heart:hover :global(svg) { transform: scale(1.14); } }
  .heart:active :global(svg) { transform: scale(0.82); }
  @keyframes pop { from { transform: scale(0.5); } }
</style>
