<!--
  How the selected text looks, or all of them when none is selected. Every change lands on the meme at
  once. Everything fits under the picture on a phone without scrolling, so the meme stays in sight.
-->
<script lang="ts">
  import Center from '@lucide/svelte/icons/text-align-center';
  import Left from '@lucide/svelte/icons/text-align-start';
  import Right from '@lucide/svelte/icons/text-align-end';
  import Letters from '@lucide/svelte/icons/a-large-small';
  import Upper from '@lucide/svelte/icons/case-upper';
  import Swatches from './Swatches.svelte';
  import { sized, type Align, type Font, type TextLayer, type TextStyle } from '../lib/doc.ts';
  import { FONTS, cssFont, roomFor, sizeOf } from '../lib/draw.ts';
  import { ed } from '../lib/editor.svelte.ts';
  import { locale, t } from '../lib/i18n.svelte.ts';

  let { layers }: { layers: TextLayer[] } = $props();
  const fonts = Object.keys(FONTS) as Font[];
  const aligns = [['left', Left], ['center', Center], ['right', Right]] as const;
  type Part = 'colour' | 'outline' | 'plate';
  let part = $state<Part>('colour');

  /** What all of them share, or undefined. */
  const shared = <K extends keyof TextStyle>(key: K): TextStyle[K] | undefined => (layers.every((l) => l.style[key] === layers[0].style[key]) ? layers[0].style[key] : undefined);
  const font = $derived(shared('font'));
  const align = $derived(shared('align'));
  const caps = $derived(shared('caps') ?? false);
  const colour = $derived(shared(part));
  const size = $derived(Math.max(20, Math.min(260, Math.round(sizeOf(layers[0]) / 2) * 2)));

  // While the slider is dragged, boxes grow from what they were when it started, so back is back.
  let base: Map<string, TextLayer> | null = null;
  function resize(v: number) {
    base ??= new Map(layers.map((l) => [l.id, l]));
    ed.each((l) => {
      const from = base!.get(l.id) ?? l;
      return sized(ed.doc, from, v, roomFor(from, v));
    }, 'g-size');
  }

  function keys(e: KeyboardEvent, list: readonly string[], now: string | undefined, pick: (v: string) => void) {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    e.stopPropagation();
    const next = list[((now ? list.indexOf(now) : 0) + by + list.length) % list.length];
    pick(next);
    (e.currentTarget as HTMLElement).querySelector<HTMLElement>(`[data-value="${next}"]`)?.focus();
  }
  const setFont = (v: string) => ed.restyle({ font: v as Font });
  const setAlign = (v: string) => ed.restyle({ align: v as Align });
</script>

<div class="style">
  <!-- svelte-ignore a11y_interactive_supports_focus -->
  <div class="fonts" role="radiogroup" aria-label={t('style.font')} onkeydown={(e) => keys(e, fonts, font, setFont)}>
    {#each fonts as f, i (f)}
      <button type="button" role="radio" data-value={f} aria-checked={font === f} tabindex={font === f || (!font && !i) ? 0 : -1} style:font={cssFont(f, 17)} onclick={() => setFont(f)}>{FONTS[f].name[locale()]}</button>
    {/each}
  </div>
  <div class="sizes">
    <Letters size={20} aria-hidden="true" />
    <ewo-slider label={t('style.size')} min={20} max={260} step={2} nobubble value={size} oninput={(e: CustomEvent<{ value: number }>) => e.detail?.value && resize(e.detail.value)} onchange={() => (base = null)}></ewo-slider>
    <!-- svelte-ignore a11y_interactive_supports_focus -->
    <div class="icons" role="radiogroup" aria-label={t('style.align')} onkeydown={(e) => keys(e, aligns.map(([v]) => v), align, setAlign)}>
      {#each aligns as [v, Icon], i (v)}
        <button type="button" role="radio" data-value={v} aria-checked={align === v} tabindex={align === v || (!align && !i) ? 0 : -1} aria-label={t(`align.${v}`)} title={t(`align.${v}`)} onclick={() => setAlign(v)}><Icon size={18} aria-hidden="true" /></button>
      {/each}
    </div>
    <div class="icons"><button type="button" aria-pressed={caps} aria-label={t('style.caps')} title={t('style.caps')} onclick={() => ed.restyle({ caps: !caps })}><Upper size={22} aria-hidden="true" /></button></div>
  </div>
  <div class="colours">
    <ewo-segmented stretch label={t('style.where')} value={part} onchange={(e: CustomEvent<{ value: string }>) => e.detail?.value && (part = e.detail.value as Part)}>
      <option value="colour">{t('style.letters')}</option>
      <option value="outline">{t('style.outline')}</option>
      <option value="plate">{t('style.plate')}</option>
    </ewo-segmented>
    {#key part}
      <Swatches none={part !== 'colour'} label={t(part === 'colour' ? 'style.letters' : `style.${part}`)} value={colour} onpick={(c, live) => (c || part !== 'colour') && ed.restyle({ [part]: c }, live ? part : '')} />
    {/key}
  </div>
</div>

<style>
  .style { display: grid; gap: 0.7rem; min-width: 0; }
  .fonts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
  .fonts button { min-height: 42px; padding: 0 0.3rem; border: 1px solid var(--ewo-line-strong); border-radius: var(--ewo-r-sm); background: none; white-space: nowrap; overflow: hidden; }
  .fonts [aria-checked='true'] { background: var(--ewo-invert); color: var(--ewo-invert-ink); border-color: transparent; }
  .sizes { display: grid; grid-template-columns: auto minmax(0, 1fr) auto auto; align-items: center; gap: 0.6rem; color: var(--ewo-fg-2); }
  .icons { display: flex; }
  .icons button { display: grid; place-items: center; width: 38px; height: 40px; padding: 0; border: 0; border-radius: var(--ewo-r-sm); background: none; color: var(--ewo-fg-2); }
  .icons :is([aria-checked='true'], [aria-pressed='true']) { background: var(--ewo-fill-3); color: var(--ewo-fg); }
  .colours { display: grid; gap: 0.35rem; }
  /* On a phone the six stand in one row to swipe, so the colours stay above the fold. */
  @media (max-width: 899.98px) {
    .fonts { grid-template-columns: none; grid-auto-flow: column; grid-auto-columns: max-content; margin-inline: calc(-1 * var(--gutter)); padding-inline: var(--gutter); overflow-x: auto; scrollbar-width: none; overscroll-behavior-x: contain; }
    .fonts button { padding: 0 0.85rem; }
  }
</style>
