<!-- Beside the meme (under it on a phone): the texts to fill in, or the tool in hand. -->
<script lang="ts">
  import Sliders from '@lucide/svelte/icons/a-large-small';
  import LayerTools from './LayerTools.svelte';
  import Swatches from './Swatches.svelte';
  import TextStyle from './TextStyle.svelte';
  import { template } from '../../shared/templates.mjs';
  import { isText, styleFor, textLayer, type Doc } from '../lib/doc.ts';
  import { ed } from '../lib/editor.svelte.ts';
  import { locale, t } from '../lib/i18n.svelte.ts';

  let host: HTMLDivElement;
  /** The text whose look is folded out. */
  let look = $state<string | null>(null);

  const from = $derived('template' in ed.doc.source ? template(ed.doc.source.template) : undefined);
  const example = $derived(from?.example?.[locale()]);

  // Something else picked up: the open look folds away.
  $effect(() => {
    if (ed.selected && ed.selected !== look) look = null;
  });

  // A second tap on a text in the picture: its field takes the cursor.
  $effect(() => {
    const id = ed.focus;
    if (!id) return;
    ed.focus = null;
    const field = host.querySelector<HTMLElement>(`[data-text="${id}"] ewo-field`);
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: 'nearest' });
  });

  function useExample() {
    if (!example) return;
    let i = 0;
    ed.set({ ...ed.doc, layers: ed.doc.layers.map((l) => (isText(l) ? { ...l, text: example[i++] ?? l.text } : l)) });
  }

  // ---- white space ---------------------------------------------------------------
  const SIZES = { off: 0, s: 130, m: 210, l: 320 } as const;
  const nameOf = (v: number) => (Object.entries(SIZES).find(([, s]) => s === v)?.[0] ?? 'off') as keyof typeof SIZES;
  function space(side: 'top' | 'bottom', size: number) {
    const doc = ed.doc;
    const was = doc.space[side];
    let layers = doc.layers;
    const inside = (l: Doc['layers'][number]) => isText(l) && (side === 'top' ? l.y + l.h / 2 < 0 : l.y + l.h / 2 > doc.h);
    if (!size) layers = layers.filter((l) => !(inside(l) && isText(l) && !l.text.trim()));
    else {
      const box = { x: 30, y: side === 'top' ? -size + 12 : doc.h + 12, w: 940, h: size - 24 };
      if (was && layers.some(inside)) layers = layers.map((l) => (inside(l) ? { ...l, ...box } : l));
      else {
        const l = textLayer('caption', box);
        l.style = { ...styleFor('caption'), align: 'left', colour: doc.space.colour === '#000000' ? '#ffffff' : '#000000' };
        layers = side === 'top' ? [l, ...layers] : [...layers, l];
      }
    }
    ed.set({ ...doc, layers, space: { ...doc.space, [side]: size } });
  }
</script>

<div class="panel" bind:this={host}>
  {#if ed.tool === 'draw'}
    <section>
      <div class="head"><h3 class="label">{t('draw.title')}</h3><ewo-button size="sm" onclick={() => (ed.tool = 'select')}>{t('draw.done')}</ewo-button></div>
      <Swatches label={t('style.colour')} value={ed.pen.colour} onpick={(c) => c && (ed.pen.colour = c)} />
      <div class="line"><span>{t('draw.width')}</span><ewo-slider label={t('draw.width')} min={4} max={80} step={2} nobubble value={ed.pen.width} oninput={(e: CustomEvent<{ value: number }>) => e.detail?.value && (ed.pen.width = e.detail.value)}></ewo-slider></div>
      <div><ewo-button disabled={!ed.hasInk} onclick={() => ed.clearInk()}>{t('draw.clear')}</ewo-button></div>
    </section>
  {:else if ed.tool === 'space'}
    <section>
      <div class="head"><h3 class="label">{t('space.title')}</h3><ewo-button size="sm" onclick={() => (ed.tool = 'select')}>{t('draw.done')}</ewo-button></div>
      <p>{t('space.hint')}</p>
      {#each ['top', 'bottom'] as const as side (side)}
        <div class="line">
          <span>{t(`space.${side}`)}</span>
          <ewo-segmented label={t(`space.${side}`)} value={nameOf(ed.doc.space[side])} onchange={(e: CustomEvent<{ value: string }>) => e.detail?.value && space(side, SIZES[e.detail.value as keyof typeof SIZES])}>
            <option value="off">{t('space.off')}</option><option value="s">{t('space.s')}</option><option value="m">{t('space.m')}</option><option value="l">{t('space.l')}</option>
          </ewo-segmented>
        </div>
      {/each}
      <div class="pick"><span>{t('style.colour')}</span><Swatches label={t('style.colour')} value={ed.doc.space.colour} onpick={(c, live) => c && ed.set({ ...ed.doc, space: { ...ed.doc.space, colour: c } }, live ? 'space' : '')} /></div>
    </section>
  {:else}
    {#if ed.box?.kind === 'pic'}
      <section class="card">
        <div class="head"><h3 class="label">{ed.box.sticker ? t('add.sticker') : t('layer.picture')}</h3><LayerTools layer={ed.box} /></div>
      </section>
    {/if}
    {#each ed.texts as layer, i (layer.id)}
      <section class="text" class:on={layer.id === ed.selected} data-text={layer.id}>
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div class="write" onfocusin={() => (ed.selected = layer.id)}>
          <ewo-field
            multiline autogrow rows={1} nolabel
            label={t('text.n', { n: i + 1 })}
            placeholder={example?.[i] ? t('text.eg', { text: example[i] }) : t('text.write')}
            value={layer.text}
            oninput={(e: CustomEvent<{ value: string }>) => typeof e.detail?.value === 'string' && ed.patch(layer.id, { text: e.detail.value }, 'type')}
          ></ewo-field>
          <ewo-button icon size="lg" variant="quiet" label={t('text.look', { n: i + 1 })} title={t('text.look', { n: i + 1 })} aria-expanded={look === layer.id} onclick={() => { look = look === layer.id ? null : layer.id; ed.selected = layer.id; }}><Sliders size={20} /></ewo-button>
        </div>
        {#if look === layer.id}
          <TextStyle {layer} />
          <LayerTools {layer} />
        {/if}
      </section>
    {:else}
      <p>{t('text.none')}</p>
    {/each}
    {#if example && !ed.written && ed.texts.length}
      <div><ewo-button size="sm" onclick={useExample}>{t('text.example')}</ewo-button></div>
    {/if}
    {#if from?.src}<p class="credit"><a href="https://imgflip.com" target="_blank" rel="noopener">{t('edit.credit')}</a></p>{/if}
  {/if}
</div>

<style>
  .panel { display: grid; gap: 0.7rem; align-content: start; padding: 0.9rem var(--gutter) 1.2rem; }
  section { display: grid; gap: 0.8rem; min-width: 0; }
  .text { padding-left: 0.7rem; margin-left: -0.7rem; border-left: 3px solid transparent; }
  .text.on { border-color: var(--ewo-accent); }
  .write { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0.25rem; align-items: start; }
  /* One line until there's more to say (Folio's multiline field starts at two). */
  .write ewo-field::part(control) { min-height: 44px; }
  .head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
  .line { display: grid; grid-template-columns: 5.6rem minmax(0, 1fr); align-items: center; gap: 0.6rem; font-size: var(--ewo-text-sm); color: var(--ewo-fg-2); }
  .pick { display: grid; gap: 0.45rem; font-size: var(--ewo-text-sm); color: var(--ewo-fg-2); }
  .line ewo-segmented { justify-self: start; }
  p { color: var(--ewo-fg-2); }
  .credit { font-size: var(--ewo-text-sm); color: var(--ewo-fg-3); }
  .credit a { text-decoration: underline; text-underline-offset: 0.2em; }
</style>
