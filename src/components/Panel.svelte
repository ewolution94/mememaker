<!--
  Beside the meme (under it on a phone): what the texts say and how they look, or the tool in hand. On a
  phone the two are tabs of one panel, so nothing moves while somebody types; from 900 px both show.
-->
<script lang="ts">
  import Back from '@lucide/svelte/icons/send-to-back';
  import Copy from '@lucide/svelte/icons/copy';
  import Flip from '@lucide/svelte/icons/flip-vertical-2';
  import Front from '@lucide/svelte/icons/bring-to-front';
  import Trash from '@lucide/svelte/icons/trash-2';
  import Swatches from './Swatches.svelte';
  import TextStyle from './TextStyle.svelte';
  import { isText, styleFor, textLayer, type BoxLayer, type Doc } from '../lib/doc.ts';
  import { ed } from '../lib/editor.svelte.ts';
  import { t } from '../lib/i18n.svelte.ts';

  let host: HTMLDivElement;
  let tab = $state<'write' | 'look'>('write');

  const name = $derived.by(() => {
    const box = ed.box;
    if (!box) return t('look.all');
    if (isText(box)) return t('text.n', { n: ed.texts.indexOf(box) + 1 });
    return box.sticker ? t('add.sticker') : t('layer.picture');
  });

  // A second tap on a text in the picture, or a letter typed on it: its field takes the cursor.
  $effect(() => {
    const id = ed.focus;
    if (!id) return;
    ed.focus = null;
    tab = 'write';
    // The other tab hides the field until the class is gone.
    host.dataset.tab = 'write';
    const field = host.querySelector<HTMLElement>(`[data-text="${id}"] ewo-field`);
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: 'nearest' });
  });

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

{#snippet tools(layer: BoxLayer)}
  <div class="tools">
    <ewo-button icon variant="quiet" label={t('layer.copy')} title={t('layer.copy')} onclick={() => ed.duplicate(layer.id)}><Copy size={17} /></ewo-button>
    <ewo-button icon variant="quiet" label={t('edit.remove')} title={t('edit.remove')} onclick={() => ed.remove(layer.id)}><Trash size={17} /></ewo-button>
  </div>
{/snippet}

<div class="panel" bind:this={host} data-tab={tab}>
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
    <div class="tabs">
      <ewo-segmented label={t('tab.label')} value={tab} onchange={(e: CustomEvent<{ value: string }>) => e.detail?.value && (tab = e.detail.value as typeof tab)}>
        <option value="write">{t('tab.write')}</option><option value="look">{t('tab.look')}</option>
      </ewo-segmented>
      {#if ed.box}{@render tools(ed.box)}{/if}
    </div>
    <section class="fields">
      {#each ed.texts as layer, i (layer.id)}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div class="text" class:on={layer.id === ed.selected} data-text={layer.id} onfocusin={() => (ed.selected = layer.id)}>
          <ewo-field
            multiline autogrow rows={1} nolabel
            label={t('text.n', { n: i + 1 })}
            placeholder={t('text.n', { n: i + 1 })}
            value={layer.text}
            oninput={(e: CustomEvent<{ value: string }>) => typeof e.detail?.value === 'string' && ed.patch(layer.id, { text: e.detail.value }, 'type')}
          ></ewo-field>
        </div>
      {:else}
        <p>{t('text.none')}</p>
      {/each}
      {#if 'template' in ed.doc.source}<p class="credit"><a href="https://imgflip.com" target="_blank" rel="noopener">{t('edit.credit')}</a></p>{/if}
    </section>
    <section class="look">
      <div class="head"><h3 class="label">{name}</h3><div class="wide">{#if ed.box}{@render tools(ed.box)}{/if}</div></div>
      {#if ed.looked.length}
        <TextStyle layers={ed.looked} />
      {:else if ed.box?.kind === 'pic'}
        {@const pic = ed.box}
        <div class="acts">
          <ewo-button onclick={() => ed.patch(pic.id, { flip: !pic.flip })}><Flip slot="start" size={17} />{t('layer.flip')}</ewo-button>
          <ewo-button onclick={() => ed.stack(pic.id, true)}><Front slot="start" size={17} />{t('layer.front')}</ewo-button>
          <ewo-button onclick={() => ed.stack(pic.id, false)}><Back slot="start" size={17} />{t('layer.back')}</ewo-button>
        </div>
      {:else}
        <p>{t('text.none')}</p>
      {/if}
    </section>
  {/if}
</div>

<style>
  .panel { display: grid; gap: 0.7rem; align-content: start; padding: 0.9rem var(--gutter) 1.2rem; }
  section { display: grid; gap: 0.8rem; min-width: 0; }
  .fields { gap: 0.6rem; }
  .text { padding-left: 0.7rem; margin-left: calc(-0.7rem - 3px); border-left: 3px solid transparent; }
  .text.on { border-color: var(--ewo-accent); }
  /* One line until there's more to say (Folio's multiline field starts at two). */
  .text ewo-field::part(control) { min-height: 44px; }
  .tabs { display: flex; align-items: center; justify-content: space-between; min-height: 40px; }
  .tools { display: flex; gap: 2px; margin-right: -0.5rem; }
  .acts { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  .look { gap: 0.6rem; }
  .look .head { min-height: 36px; }
  @media (min-width: 900px) {
    .tabs { display: none; }
    .look { margin-top: 0.5rem; padding-top: 0.8rem; border-top: 1px solid var(--ewo-line); }
  }
  @media (max-width: 899.98px) {
    .wide { display: none; }
    .look .head { min-height: 0; }
    [data-tab='write'] .look, [data-tab='look'] .fields { display: none; }
  }
  .head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
  .line { display: grid; grid-template-columns: 5.6rem minmax(0, 1fr); align-items: center; gap: 0.6rem; font-size: var(--ewo-text-sm); color: var(--ewo-fg-2); }
  .pick { display: grid; gap: 0.45rem; font-size: var(--ewo-text-sm); color: var(--ewo-fg-2); }
  .line ewo-segmented { justify-self: start; }
  p { color: var(--ewo-fg-2); }
  .credit { font-size: var(--ewo-text-sm); color: var(--ewo-fg-3); }
  .credit a { text-decoration: underline; text-underline-offset: 0.2em; }
</style>
