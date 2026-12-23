<!-- A colour: seven that work on pictures, one of your own (Folio's picker folds out), and none where that makes sense. -->
<script lang="ts">
  import Ban from '@lucide/svelte/icons/ban';
  import Pipette from '@lucide/svelte/icons/palette';
  import { t } from '../lib/i18n.svelte.ts';
  import type { Key } from '../lib/strings.ts';

  let { label, value, none = false, onpick }: { label: string; value: string | null | undefined; none?: boolean; onpick: (colour: string | null, live?: boolean) => void } = $props();

  const COLOURS: [string, Key][] = [
    ['#ffffff', 'colour.white'], ['#000000', 'colour.black'], ['#ff4d8d', 'colour.pink'], ['#e8321f', 'colour.red'],
    ['#ffd21f', 'colour.yellow'], ['#2fa84f', 'colour.green'], ['#2b6fe0', 'colour.blue'],
  ];
  let open = $state(false);
  const own = $derived(!!value && !COLOURS.some(([c]) => c === value));
</script>

<div class="row" role="group" aria-label={label}>
  {#if none}
    <button type="button" class="dot none" aria-pressed={value === null} aria-label={t('style.none')} title={t('style.none')} onclick={() => onpick(null)}><Ban size={18} aria-hidden="true" /></button>
  {/if}
  {#each COLOURS as [colour, name] (colour)}
    <button type="button" class="dot" style:--dot={colour} aria-pressed={value === colour} aria-label={t(name)} title={t(name)} onclick={() => onpick(colour)}></button>
  {/each}
  <button type="button" class="dot own" class:set={own} style:--dot={own ? value : null} aria-pressed={own} aria-expanded={open} aria-label={t('style.custom')} title={t('style.custom')} onclick={() => (open = !open)}><Pipette size={16} aria-hidden="true" /></button>
</div>
{#if open}
  <ewo-colour-picker label={label} value={value ?? '#ffffff'} oninput={(e: CustomEvent<{ value: string }>) => e.detail?.value && onpick(e.detail.value, true)}></ewo-colour-picker>
{/if}

<style>
  .row { display: flex; flex-wrap: wrap; margin-inline: -5px; }
  .dot { position: relative; display: grid; place-items: center; width: 38px; height: 40px; padding: 0; border: 0; background: none; color: var(--ewo-fg-2); }
  .dot::before { content: ''; position: absolute; inset: 6px 5px; border-radius: 50%; background: var(--dot, var(--ewo-fill-2)); box-shadow: inset 0 0 0 1px var(--ewo-line-strong); }
  .dot[aria-pressed='true']::after { content: ''; position: absolute; inset: 2px 1px; border-radius: 50%; border: 2px solid var(--ewo-fg); }
  .dot :global(svg) { position: relative; }
  .none::before { background: none; box-shadow: none; }
  .own.set :global(svg) { opacity: 0; }
</style>
