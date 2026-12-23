<!--
  The composer: what the texts say and how they look, or the tool in hand. On a phone one text at a time, in
  one field that stays put while the numbered dots and the arrow change what it writes, so the keyboard stays
  up; from 900 px every field at once, with the look under them.
-->
<script lang="ts">
  import Back from '@lucide/svelte/icons/send-to-back';
  import Check from '@lucide/svelte/icons/check';
  import Copy from '@lucide/svelte/icons/copy';
  import Flip from '@lucide/svelte/icons/flip-vertical-2';
  import Front from '@lucide/svelte/icons/bring-to-front';
  import Next from '@lucide/svelte/icons/arrow-right';
  import Plus from '@lucide/svelte/icons/plus';
  import Trash from '@lucide/svelte/icons/trash';
  import Swatches from './Swatches.svelte';
  import TextStyle from './TextStyle.svelte';
  import Tray from './Tray.svelte';
  import { isText, styleFor, textLayer, type BoxLayer, type Doc } from '../lib/doc.ts';
  import { ed } from '../lib/editor.svelte.ts';
  import { t } from '../lib/i18n.svelte.ts';
  import { isWide } from '../lib/wide.svelte.ts';

  let { ontext, ondone }: { ontext: () => void; ondone: () => void } = $props();
  let host: HTMLDivElement;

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
    const field = host.querySelector<HTMLElement>(`[data-text="${id}"] ewo-field`);
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: 'nearest' });
  });

  // ---- one text after the other ----------------------------------------------------
  const turn = $derived(ed.writing ? ed.texts.indexOf(ed.writing) : -1);
  const toGo = $derived(ed.texts.length - 1 - turn);
  function next() {
    if (toGo > 0) ed.write(ed.texts[turn + 1].id);
    else ondone();
  }
  /** A tap here must not take the cursor out of the field: on a phone the keyboard would go with it. */
  const stay = (e: Event) => e.preventDefault();
  /** While the cursor is in the field, the dots move it along; otherwise they only pick. */
  const pick = (id: string) => (host.querySelector('ewo-field:focus-within') || document.activeElement?.localName === 'ewo-field' ? ed.write(id) : ed.hold(id));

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
    <ewo-button icon size="lg" variant="quiet" label={t('layer.copy')} title={t('layer.copy')} onclick={() => ed.duplicate(layer.id)}><Copy size={19} /></ewo-button>
    <ewo-button icon size="lg" variant="quiet" label={t('edit.remove')} title={t('edit.remove')} onclick={() => ed.remove(layer.id)}><Trash size={19} /></ewo-button>
  </div>
{/snippet}

{#snippet picture()}
  {#if ed.box?.kind === 'pic'}
    {@const pic = ed.box}
    <div class="acts">
      <ewo-button size="lg" stretch onclick={() => ed.patch(pic.id, { flip: !pic.flip })}><Flip slot="start" size={18} />{t('layer.flip')}</ewo-button>
      <ewo-button size="lg" stretch onclick={() => ed.stack(pic.id, true)}><Front slot="start" size={18} />{t('layer.front')}</ewo-button>
      <ewo-button size="lg" stretch onclick={() => ed.stack(pic.id, false)}><Back slot="start" size={18} />{t('layer.back')}</ewo-button>
    </div>
  {/if}
{/snippet}

{#snippet head(words: string)}
  <div class="head"><h3 class="label">{words}</h3><ewo-button size="lg" onclick={() => (ed.tool = 'select')}>{t('draw.done')}</ewo-button></div>
{/snippet}

<div class="panel" bind:this={host}>
  {#if ed.tool === 'draw'}
    <section>
      {@render head(t('draw.title'))}
      <Swatches label={t('style.colour')} value={ed.pen.colour} onpick={(c) => c && (ed.pen.colour = c)} />
      <div class="line"><span>{t('draw.width')}</span><ewo-slider label={t('draw.width')} min={4} max={80} step={2} nobubble value={ed.pen.width} oninput={(e: CustomEvent<{ value: number }>) => e.detail?.value && (ed.pen.width = e.detail.value)}></ewo-slider></div>
      {#if ed.hasInk}<div><ewo-button size="lg" onclick={() => ed.clearInk()}>{t('draw.clear')}</ewo-button></div>{/if}
    </section>
  {:else if ed.tool === 'space'}
    <section>
      {@render head(t('space.title'))}
      {#each ['top', 'bottom'] as const as side (side)}
        <div class="line">
          <span>{t(`space.${side}`)}</span>
          <ewo-segmented tone="invert" stretch label={t(`space.${side}`)} value={nameOf(ed.doc.space[side])} onchange={(e: CustomEvent<{ value: string }>) => e.detail?.value && space(side, SIZES[e.detail.value as keyof typeof SIZES])}>
            <option value="off">{t('space.off')}</option><option value="s">{t('space.s')}</option><option value="m">{t('space.m')}</option><option value="l">{t('space.l')}</option>
          </ewo-segmented>
        </div>
      {/each}
      <Swatches label={t('style.colour')} value={ed.doc.space.colour} onpick={(c, live) => c && ed.set({ ...ed.doc, space: { ...ed.doc.space, colour: c } }, live ? 'space' : '')} />
    </section>
  {:else if ed.tool === 'sticker'}
    <section class="tray">{@render head(t('sticker.title'))}<div><Tray /></div></section>
  {:else if isWide()}
    <section class="fields">
      {#each ed.texts as layer, i (layer.id)}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div class="text" class:on={layer.id === ed.selected} data-text={layer.id} onfocusin={() => ed.hold(layer.id)}>
          <b class="display" aria-hidden="true">{i + 1}</b>
          <ewo-field
            multiline autogrow rows={1} nolabel
            label={t('text.n', { n: i + 1 })}
            placeholder={t('text.write', { n: i + 1 })}
            value={layer.text}
            oninput={(e: CustomEvent<{ value: string }>) => typeof e.detail?.value === 'string' && ed.patch(layer.id, { text: e.detail.value }, 'type')}
          ></ewo-field>
        </div>
      {:else}
        <p>{t('text.none')}</p>
      {/each}
      <div><ewo-button size="lg" onclick={ontext}><Plus slot="start" size={18} />{t('text.add')}</ewo-button></div>
    </section>
    <section class="look">
      <div class="head"><h3 class="label">{name}</h3>{#if ed.box}{@render tools(ed.box)}{/if}</div>
      {#if ed.looked.length}<TextStyle layers={ed.looked} />{:else}{@render picture()}{/if}
    </section>
  {:else if ed.box?.kind === 'pic'}
    <section>
      <div class="head"><h3 class="label">{name}</h3>{@render tools(ed.box)}</div>
      {@render picture()}
    </section>
  {:else}
    <section class="one">
      <div class="row">
        <div class="dots" role="group" aria-label={t('text.which')}>
          {#if ed.tool === 'look' && ed.texts.length > 1}<button type="button" class="dot" aria-pressed={!ed.selected} onclick={() => (ed.selected = null)}>{t('text.all')}</button>{/if}
          {#each ed.texts as layer, i (layer.id)}
            {@const on = ed.tool === 'look' ? layer.id === ed.selected : layer.id === ed.writing?.id}
            <button type="button" class="dot" class:full={!!layer.text.trim()} aria-pressed={on} aria-label={t('text.n', { n: i + 1 })} onmousedown={stay} onclick={() => pick(layer.id)}>{i + 1}</button>
          {/each}
          <button type="button" class="dot" aria-label={t('text.add')} title={t('text.add')} onmousedown={stay} onclick={ontext}><Plus size={18} strokeWidth={3} aria-hidden="true" /></button>
        </div>
        {#if ed.tool === 'look'}{#if ed.box}{@render tools(ed.box)}{/if}
        {:else if ed.texts.length > 1}<span class="togo">{toGo > 0 ? t('text.toGo', { n: toGo }) : t('text.last')}</span>{/if}
      </div>
      {#if ed.tool === 'look'}
        {#if ed.looked.length}<TextStyle layers={ed.looked} />{:else}<p>{t('text.none')}</p>{/if}
      {:else if ed.writing}
        {@const layer = ed.writing}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div class="say" data-text={layer.id} onfocusin={() => ed.hold(ed.writing!.id)}>
          <ewo-field
            multiline autogrow rows={1} nolabel
            label={t('text.n', { n: turn + 1 })}
            placeholder={t('text.write', { n: turn + 1 })}
            value={layer.text}
            oninput={(e: CustomEvent<{ value: string }>) => typeof e.detail?.value === 'string' && ed.writing && ed.patch(ed.writing.id, { text: e.detail.value }, 'type')}
          ></ewo-field>
          <button type="button" class="next" aria-label={toGo > 0 ? t('text.next') : t('text.done')} onmousedown={stay} onclick={next}>{#if toGo > 0}<Next size={26} strokeWidth={2.8} aria-hidden="true" />{:else}<Check size={26} strokeWidth={3} aria-hidden="true" />{/if}</button>
        </div>
      {:else}
        <p>{t('text.none')}</p>
      {/if}
    </section>
  {/if}
  {#if 'template' in ed.doc.source && (isWide() || ed.tool === 'look')}<p class="credit"><a href="https://imgflip.com" target="_blank" rel="noopener">{t('edit.credit')}</a></p>{/if}
</div>

<style>
  .panel, section { display: grid; gap: 0.85rem; min-width: 0; align-content: start; }
  .panel { max-width: 640px; margin-inline: auto; }
  .head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-height: 44px; }
  .tools { display: flex; gap: 2px; margin-right: -0.4rem; }
  .acts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.5rem; }
  .line { display: grid; grid-template-columns: 5.2rem minmax(0, 1fr); align-items: center; gap: 0.6rem; font-weight: 700; font-size: 0.9375rem; }
  p { color: var(--dock-ink-2); }
  .credit { font-size: 0.8125rem; }
  .credit a { text-decoration: underline; text-underline-offset: 0.2em; }

  /* ---- a phone: one text at a time ---- */
  .one { gap: 0.75rem; }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; min-height: 44px; }
  .dots { display: flex; gap: 8px; min-width: 0; margin-block: -4px; margin-left: -4px; padding: 4px; overflow-x: auto; scrollbar-width: none; }
  .dot { position: relative; flex: none; display: grid; place-items: center; min-width: 40px; height: 40px; padding: 0 0.6rem; border: 0; border-radius: var(--r-p); background: var(--dock-2); font: 400 calc(0.9rem * var(--size)) / 1 var(--display); text-transform: var(--case); transition: transform 0.2s var(--spring), background-color 0.2s; }
  .dot:active, .next:active { translate: 0 1px; }
  @media (hover: none) { .dot:active, .next:active { translate: none; transform: scale(0.88); } }
  .dot[aria-pressed='true'] { background: var(--c); color: var(--on-c); }
  .full:not([aria-pressed='true']) { box-shadow: inset 0 0 0 2.5px var(--c); }
  .togo { flex: none; font-weight: 700; font-size: 0.875rem; color: var(--dock-ink-2); }
  .say { display: flex; align-items: flex-end; gap: 8px; padding: 6px; border-radius: min(30px, var(--r) * 2); background: var(--field); color: #141414; box-shadow: var(--bevel); }
  .say ewo-field { flex: 1; --ewo-text-md: 1.125rem; --ewo-focus: 0 solid; }
  .say ewo-field::part(box) { border: 0; background: none; color: #141414; font-weight: 700; }
  .say ewo-field::part(control) { min-height: 50px; max-height: 6.4rem; padding: 12px 8px 12px 14px; overflow-y: auto; }
  .say, .text { --ewo-fg-3: #6b6560; }
  .next { flex: none; display: grid; place-items: center; width: 50px; height: 50px; padding: 0; border: 0; border-radius: var(--r-p); background: var(--c); color: var(--on-c); transition: transform 0.2s var(--spring), background-color 0.45s; }

  /* ---- a wide screen: every text at once ---- */
  .fields { gap: 0.6rem; }
  .text { display: flex; align-items: flex-start; gap: 4px; padding: 4px 6px 4px 14px; border: 4px solid transparent; border-radius: var(--r-s); background: var(--field); color: #141414; box-shadow: var(--bevel); transition: border-color 0.2s; }
  .text.on { border-color: var(--c); }
  .text b { width: 1.1rem; padding-top: 11px; font-weight: 400; font-size: calc(1rem * var(--size)); }
  .text ewo-field { flex: 1; --ewo-text-md: 1rem; --ewo-focus: 0 solid; }
  .text ewo-field::part(box) { border: 0; background: none; color: #141414; font-weight: 700; }
  /* One line until there's more to say (Folio's multiline field starts at two). */
  .text ewo-field::part(control) { min-height: 42px; }
  .look { margin-top: 0.4rem; }
</style>
