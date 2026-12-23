<!-- How one text looks. Every change lands on the meme at once. -->
<script lang="ts">
  import Swatches from './Swatches.svelte';
  import type { Align, Font, TextLayer, TextStyle } from '../lib/doc.ts';
  import { FONTS, cssFont } from '../lib/draw.ts';
  import { ed } from '../lib/editor.svelte.ts';
  import { locale, t } from '../lib/i18n.svelte.ts';

  let { layer }: { layer: TextLayer } = $props();
  const change = (part: Partial<TextStyle>, key = '') => ed.patch(layer.id, { style: { ...layer.style, ...part } }, key);
  const fonts = Object.keys(FONTS) as Font[];

  function keys(e: KeyboardEvent) {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    e.stopPropagation();
    const next = fonts[(fonts.indexOf(layer.style.font) + by + fonts.length) % fonts.length];
    change({ font: next });
    (e.currentTarget as HTMLElement).querySelector<HTMLElement>(`[data-font="${next}"]`)?.focus();
  }
</script>

<div class="style">
  <!-- svelte-ignore a11y_interactive_supports_focus -->
  <div class="fonts" role="radiogroup" aria-label={t('style.font')} onkeydown={keys}>
    {#each fonts as font (font)}
      <button type="button" role="radio" data-font={font} aria-checked={layer.style.font === font} tabindex={layer.style.font === font ? 0 : -1} style:font={cssFont(font, 17)} onclick={() => change({ font })}>{FONTS[font].name[locale()]}</button>
    {/each}
  </div>
  <div class="line">
    <span>{t('style.size')}</span>
    <ewo-slider label={t('style.size')} min={20} max={260} step={2} nobubble value={Math.min(260, Math.round(layer.style.max / 2) * 2)} oninput={(e: CustomEvent<{ value: number }>) => e.detail?.value && change({ max: e.detail.value }, 'max')}></ewo-slider>
  </div>
  <div class="pick"><span>{t('style.colour')}</span><Swatches label={t('style.colour')} value={layer.style.colour} onpick={(c, live) => c && change({ colour: c }, live ? 'colour' : '')} /></div>
  <div class="pick"><span>{t('style.outline')}</span><Swatches none label={t('style.outline')} value={layer.style.outline} onpick={(c, live) => change({ outline: c }, live ? 'outline' : '')} /></div>
  <div class="pick"><span>{t('style.plate')}</span><Swatches none label={t('style.plate')} value={layer.style.plate} onpick={(c, live) => change({ plate: c }, live ? 'plate' : '')} /></div>
  <div class="line">
    <span>{t('style.align')}</span>
    <ewo-segmented label={t('style.align')} value={layer.style.align} onchange={(e: CustomEvent<{ value: string }>) => e.detail?.value && change({ align: e.detail.value as Align })}>
      <option value="left">{t('align.left')}</option>
      <option value="center">{t('align.center')}</option>
      <option value="right">{t('align.right')}</option>
    </ewo-segmented>
  </div>
  <ewo-switch row checked={layer.style.caps} onchange={(e: CustomEvent<{ checked: boolean }>) => e.detail && change({ caps: e.detail.checked })}>{t('style.caps')}</ewo-switch>
</div>

<style>
  .style { display: grid; gap: 0.7rem; }
  .fonts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
  .fonts button { min-height: 42px; padding: 0 0.3rem; border: 1px solid var(--ewo-line-strong); border-radius: var(--ewo-r-sm); background: none; white-space: nowrap; overflow: hidden; }
  .fonts [aria-checked='true'] { background: var(--ewo-invert); color: var(--ewo-invert-ink); border-color: transparent; }
  .line { display: grid; grid-template-columns: 5.6rem minmax(0, 1fr); align-items: center; gap: 0.6rem; font-size: var(--ewo-text-sm); color: var(--ewo-fg-2); }
  .pick { display: grid; gap: 0.45rem; font-size: var(--ewo-text-sm); color: var(--ewo-fg-2); }
  ewo-segmented { justify-self: start; }
</style>
