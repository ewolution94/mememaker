<!--
  Making one meme. On a phone it lies on the card's own colour, over the composer: one text at a time, and the
  tools at the thumb. The whole page is as tall as what the keyboard leaves (visualViewport). From 900 px the
  composer is a panel beside the meme with everything in it.
-->
<script lang="ts">
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import ImagePlus from '@lucide/svelte/icons/image-plus';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Redo from '@lucide/svelte/icons/redo-2';
  import Space from '@lucide/svelte/icons/panel-top';
  import Sticker from '@lucide/svelte/icons/sticker';
  import Type from '@lucide/svelte/icons/type';
  import Undo from '@lucide/svelte/icons/undo-2';
  import { flushSync, onMount } from 'svelte';
  import Panel from './Panel.svelte';
  import Burst from './Burst.svelte';
  import Save from './Save.svelte';
  import Stage from './Stage.svelte';
  import { frame, newId, textLayer, W } from '../lib/doc.ts';
  import { ed, type Tool } from '../lib/editor.svelte.ts';
  import { importPicture, pictureIn, thumbOf } from '../lib/files.ts';
  import { t } from '../lib/i18n.svelte.ts';
  import { router } from '../lib/router.svelte.ts';
  import { say } from '../lib/say.ts';
  import { putDraft } from '../lib/store.ts';
  import { isWide } from '../lib/wide.svelte.ts';

  let { onsettings }: { onsettings: () => void } = $props();
  let saving = $state(false);
  let view = $state({ top: 0, h: innerHeight });
  let keyboard = $state(false);

  // ---- as tall as what's visible ---------------------------------------------------
  onMount(() => {
    const vv = visualViewport;
    const fit = () => {
      // Zoomed in by two fingers, the page stays as it is.
      if (!vv || vv.scale > 1.01) return;
      view = { top: vv.offsetTop, h: vv.height };
      keyboard = innerHeight - vv.height > 140;
    };
    fit();
    vv?.addEventListener('resize', fit);
    vv?.addEventListener('scroll', fit);
    addEventListener('resize', fit);
    const root = document.documentElement;
    root.classList.add('editing');
    scrollTo(0, 0);
    return () => {
      vv?.removeEventListener('resize', fit);
      vv?.removeEventListener('scroll', fit);
      removeEventListener('resize', fit);
      root.classList.remove('editing');
    };
  });

  // ---- kept on the device, by itself ----------------------------------------------
  const opened = ed.doc.updated;
  let keptAt = opened;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let full = false;
  async function keep() {
    clearTimeout(timer);
    const doc = ed.doc;
    if (doc.updated === keptAt) return;
    keptAt = doc.updated;
    try {
      await putDraft({ id: doc.id, doc, thumb: await thumbOf(doc).catch(() => null), updated: doc.updated });
    } catch {
      if (!full) say(t('say.full'), { tone: 'bad', duration: 6000 });
      full = true;
    }
  }
  $effect(() => {
    const doc = ed.doc;
    if (doc.updated === keptAt) return;
    if (router.route.page === 'template') router.settle(doc.id);
    clearTimeout(timer);
    timer = setTimeout(keep, 500);
  });
  onMount(() => {
    const hidden = () => document.visibilityState === 'hidden' && void keep();
    document.addEventListener('visibilitychange', hidden);
    return () => {
      document.removeEventListener('visibilitychange', hidden);
      void keep();
    };
  });
  async function leave() {
    await keep();
    router.leave();
  }

  // ---- adding ---------------------------------------------------------------------
  function addText() {
    const f = frame(ed.doc);
    const l = textLayer('classic', { x: 150, y: f.y + f.h / 2 - 70, w: 700, h: 140 });
    ed.add(l);
    ed.write(l.id);
  }
  async function addPicture(file: File | undefined) {
    if (!file) return;
    try {
      const pic = await importPicture(file);
      if (pic.gif) say(t('say.still'));
      const f = frame(ed.doc);
      const k = Math.min((W * 0.5) / pic.w, (f.h * 0.6) / pic.h);
      const w = pic.w * k, h = pic.h * k;
      ed.add({ id: newId(), kind: 'pic', image: pic.id, flip: false, turn: 0, x: (W - w) / 2, y: f.y + (f.h - h) / 2, w, h });
    } catch {
      say(t('say.unreadable'), { tone: 'bad', duration: 5000 });
    }
  }
  const toggle = (tool: Tool) => {
    ed.tool = ed.tool === tool ? 'select' : tool;
    if (ed.tool === 'draw' || ed.tool === 'space') ed.selected = null;
  };

  // ---- the keyboard -----------------------------------------------------------------
  // Folio's fields and sheets keep their insides in a shadow root, so ask where the key really went.
  const typing = (e: Event) => {
    const el = e.composedPath()[0];
    return el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
  };
  const covered = () => !!document.querySelector('ewo-sheet[open]');
  function key(e: KeyboardEvent) {
    if (covered()) return;
    const cmd = e.metaKey || e.ctrlKey;
    if (cmd && e.key.toLowerCase() === 's') {
      e.preventDefault();
      saving = true;
      return;
    }
    if (cmd && e.key.toLowerCase() === 'z') {
      // In a field too: the fields show the meme's own texts, so there's one history.
      e.preventDefault();
      if (e.shiftKey) ed.redo();
      else ed.undo();
      return;
    }
    if (typing(e)) return;
    if (cmd && e.key.toLowerCase() === 'd' && ed.box) {
      e.preventDefault();
      ed.duplicate(ed.box.id);
    } else if (cmd) return;
    else if (e.key.length === 1 && e.key !== ' ' && ed.box?.kind === 'text') {
      // Typed on a selected text: the letter lands in its field, which takes the cursor right now.
      ed.write(ed.box.id);
      flushSync();
    } else if (e.altKey) return;
    else if (e.key === 'Escape') {
      ed.selected = null;
      ed.tool = 'select';
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && ed.box) {
      e.preventDefault();
      ed.remove(ed.box.id);
    } else if (e.key.startsWith('Arrow') && ed.box && !e.defaultPrevented && (e.composedPath()[0] === document.body || (e.target as HTMLElement).closest?.('.stage'))) {
      e.preventDefault();
      const by = e.shiftKey ? 40 : 5;
      ed.nudge(e.key === 'ArrowLeft' ? -by : e.key === 'ArrowRight' ? by : 0, e.key === 'ArrowUp' ? -by : e.key === 'ArrowDown' ? by : 0);
    }
  }
</script>

<svelte:window
  onkeydown={key}
  onpaste={(e) => {
    const file = !covered() && pictureIn(e.clipboardData);
    if (file) {
      e.preventDefault();
      void addPicture(file);
    }
  }}
  ondragover={(e) => e.preventDefault()}
  ondrop={(e) => {
    e.preventDefault();
    void addPicture(pictureIn(e.dataTransfer));
  }}
/>

<div class="shell" class:keyboard style:top="{view.top}px" style:height="{view.h}px">
  <header>
    <button type="button" class="ring small" aria-label={t('edit.back')} title={t('edit.back')} onclick={leave}><ArrowLeft size={23} strokeWidth={2.6} aria-hidden="true" /></button>
    <div class="steps">
      <button type="button" class="ring small" aria-label={t('edit.undo')} title={t('edit.undo')} disabled={!ed.past.length} onclick={() => ed.undo()}><Undo size={21} strokeWidth={2.4} aria-hidden="true" /></button>
      <button type="button" class="ring small" aria-label={t('edit.redo')} title={t('edit.redo')} disabled={!ed.future.length} onclick={() => ed.redo()}><Redo size={21} strokeWidth={2.4} aria-hidden="true" /></button>
      <button type="button" class="pill small done" onclick={() => (saving = true)}>{t('edit.save')}</button>
    </div>
    <ewo-settings-button class="round" onclick={onsettings}></ewo-settings-button>
  </header>

  <main><Stage /><Burst /></main>

  <aside class="dock">
    <nav aria-label={t('edit.tools')}>
      {#if !isWide()}<button type="button" aria-pressed={ed.tool === 'look'} onclick={() => toggle('look')}><Type size={22} strokeWidth={2.2} aria-hidden="true" />{t('tab.look')}</button>{/if}
      <button type="button" aria-pressed={ed.tool === 'sticker'} onclick={() => toggle('sticker')}><Sticker size={22} strokeWidth={2.2} aria-hidden="true" />{t('add.sticker')}</button>
      <label><ImagePlus size={22} strokeWidth={2.2} aria-hidden="true" />{t('add.picture')}<input type="file" accept="image/*,.heic,.heif" aria-label={t('add.picture')} onchange={(e) => { void addPicture(e.currentTarget.files?.[0]); e.currentTarget.value = ''; }} /></label>
      <button type="button" aria-pressed={ed.tool === 'draw'} onclick={() => toggle('draw')}><Pencil size={22} strokeWidth={2.2} aria-hidden="true" />{t('add.draw')}</button>
      <button type="button" aria-pressed={ed.tool === 'space'} onclick={() => toggle('space')}><Space size={22} strokeWidth={2.2} aria-hidden="true" />{t('add.space')}</button>
    </nav>
    <div class="scroll"><Panel ontext={addText} ondone={() => (saving = true)} /></div>
  </aside>
</div>

<Save bind:open={saving} />

<style>
  :global(html.editing) { overflow: hidden; overscroll-behavior: none; }
  .shell { position: fixed; left: 0; right: 0; display: grid; background: var(--pattern), var(--g); grid-template: 'bar' auto 'stage' minmax(0, 1fr) 'panel' auto / minmax(0, 1fr); transition: background-color 0.45s; }
  /* The way back on the left, the settings on the right as in every app, and in the middle what's done to the meme. */
  header { grid-area: bar; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 8px; padding: 10px var(--gutter); }
  header > :last-child { justify-self: end; }
  .steps { display: flex; gap: 8px; }
  /* Small phones: "Speichern" has to fit between two times two round buttons. */
  @media (max-width: 385px) { header, .steps { gap: 6px; } .done { padding: 0 0.7rem; font-size: calc(0.84rem * var(--size)); } }
  @media (max-width: 345px) { header, .steps { gap: 4px; } .steps .ring { width: 40px; } .done { padding: 0 0.5rem; font-size: calc(0.76rem * var(--size)); } }
  .ring:disabled { opacity: 0.38; pointer-events: none; }
  main { grid-area: stage; position: relative; min-height: 0; padding: 14px 26px 24px; overflow: clip; }
  aside { grid-area: panel; display: flex; flex-direction: column-reverse; min-height: 0; max-height: 58vh; border-radius: min(28px, var(--r) * 1.4) min(28px, var(--r) * 1.4) 0 0; box-shadow: var(--bevel); }
  .scroll { min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 14px var(--gutter) 10px; border-radius: inherit; }
  nav { flex: none; display: flex; justify-content: space-between; gap: 2px; padding: 2px calc(var(--gutter) - 6px) calc(10px + env(safe-area-inset-bottom)); }
  nav > * {
    position: relative; overflow: hidden; flex: 1 1 0; max-width: 84px; display: grid; justify-items: center; align-content: center; gap: 3px; height: 56px; padding: 0; border: 0;
    border-radius: min(16px, var(--r)); background: none; font-size: 0.8125rem; font-weight: 700; cursor: pointer; transition: background-color 0.2s, transform 0.2s var(--spring);
  }
  nav > :active { translate: 0 1px; }
  @media (hover: none) { nav > :active { translate: none; transform: scale(0.93); } }
  nav [aria-pressed='true'] { background: var(--c); color: var(--on-c); }
  nav input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; font-size: 0; opacity: 0; cursor: pointer; }
  nav label:focus-within { outline: var(--ewo-focus); outline-offset: -3px; }
  nav button:focus-visible { outline-offset: -3px; }
  @media (max-width: 899.98px) {
    .keyboard aside { max-height: none; }
    .keyboard nav { display: none; }
    .keyboard main { padding-block: 8px 14px; }
  }

  /* On a wide monitor the bar's buttons, the meme and the panel keep together in the middle: --edit-w is
     the meme at its largest (1100px), its padding and the panel. */
  @media (min-width: 900px) {
    .shell {
      --edit-w: 1640px;
      --side: max(0px, (100vw - var(--edit-w)) / 2);
      grid-template: 'bar bar' auto 'stage panel' minmax(0, 1fr) / minmax(0, 1fr) calc(464px + var(--side));
    }
    header { padding: 16px calc(24px + var(--side)) 10px; }
    main { padding: 14px 40px 40px calc(40px + var(--side)); }
    aside { flex-direction: column; max-height: none; margin: 6px calc(24px + var(--side)) 24px 0; border-radius: min(28px, var(--r) * 1.4); }
    nav { padding: 14px 16px 6px; }
    nav > * { max-width: none; height: 60px; }
    .scroll { padding: 12px 22px 22px; }
    @media (hover: hover) and (pointer: fine) { nav > :hover:not([aria-pressed='true']) { background: var(--dock-2); } }
  }
  /* A phone on its side: the meme beside its texts, with the height it needs. */
  @media (min-width: 560px) and (max-width: 899.98px) and (max-height: 520px) {
    .shell { grid-template: 'stage bar' auto 'stage panel' minmax(0, 1fr) / minmax(0, 1fr) minmax(0, 1fr); }
    header { padding: 8px 12px 8px 0; }
    main { padding: 18px 22px; }
    aside { max-height: none; border-radius: min(20px, var(--r)) 0 0 0; }
    .keyboard header { display: none; }
  }
</style>
