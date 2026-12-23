<!--
  Making one meme. On a phone, from top to bottom: the bar, the meme, the texts, and the tools at the
  thumb; the whole page is as tall as what the keyboard leaves (visualViewport), and the meme gives way to
  the fields while somebody types. From 900 px the panel stands beside the meme.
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
  import Save from './Save.svelte';
  import Stage from './Stage.svelte';
  import Stickers from './Stickers.svelte';
  import { frame, newId, textLayer, W } from '../lib/doc.ts';
  import { ed, type Tool } from '../lib/editor.svelte.ts';
  import { importPicture, pictureIn, thumbOf } from '../lib/files.ts';
  import { t } from '../lib/i18n.svelte.ts';
  import { router } from '../lib/router.svelte.ts';
  import { say } from '../lib/say.ts';
  import { putDraft } from '../lib/store.ts';

  let { onsettings }: { onsettings: () => void } = $props();
  let saving = $state(false);
  let sticking = $state(false);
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
    router.home();
  }

  // ---- adding ---------------------------------------------------------------------
  function addText() {
    const f = frame(ed.doc);
    const l = textLayer('classic', { x: 150, y: f.y + f.h / 2 - 70, w: 700, h: 140 });
    ed.add(l);
    ed.focus = l.id;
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
    if (ed.tool !== 'select') ed.selected = null;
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
      ed.focus = ed.box.id;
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
    <ewo-button icon size="lg" variant="quiet" label={t('edit.back')} title={t('edit.back')} onclick={leave}><ArrowLeft size={21} /></ewo-button>
    <div class="steps">
      <ewo-button icon size="lg" variant="quiet" label={t('edit.undo')} title={t('edit.undo')} disabled={!ed.past.length} onclick={() => ed.undo()}><Undo size={20} /></ewo-button>
      <ewo-button icon size="lg" variant="quiet" label={t('edit.redo')} title={t('edit.redo')} disabled={!ed.future.length} onclick={() => ed.redo()}><Redo size={20} /></ewo-button>
    </div>
    <ewo-settings-button onclick={onsettings}></ewo-settings-button>
    <button type="button" class="done" onclick={() => (saving = true)}>{t('edit.save')}</button>
  </header>

  <main><Stage /></main>

  <aside><Panel /></aside>

  <nav>
    <button type="button" onclick={addText}><Type size={21} aria-hidden="true" />{t('add.text')}</button>
    <button type="button" onclick={() => (sticking = true)}><Sticker size={21} aria-hidden="true" />{t('add.sticker')}</button>
    <label><ImagePlus size={21} aria-hidden="true" />{t('add.picture')}<input type="file" accept="image/*,.heic,.heif" aria-label={t('add.picture')} onchange={(e) => { void addPicture(e.currentTarget.files?.[0]); e.currentTarget.value = ''; }} /></label>
    <button type="button" aria-pressed={ed.tool === 'draw'} onclick={() => toggle('draw')}><Pencil size={21} aria-hidden="true" />{t('add.draw')}</button>
    <button type="button" aria-pressed={ed.tool === 'space'} onclick={() => toggle('space')}><Space size={21} aria-hidden="true" />{t('add.space')}</button>
  </nav>
</div>

<Stickers bind:open={sticking} />
<Save bind:open={saving} />

<style>
  :global(html.editing) { overflow: hidden; overscroll-behavior: none; }
  .shell {
    position: fixed; left: 0; right: 0; display: grid; background: var(--ewo-bg);
    grid-template: 'bar' var(--ewo-bar-h) 'stage' minmax(0, 52fr) 'panel' minmax(0, 48fr) 'tools' auto / minmax(0, 1fr);
  }
  .shell.keyboard { grid-template-rows: var(--ewo-bar-h) minmax(0, 50fr) minmax(0, 50fr) 0; }
  header {
    grid-area: bar; display: flex; align-items: center; gap: 0.35rem;
    padding: 0 var(--gutter) 0 calc(var(--gutter) - 0.6rem);
    background: var(--ewo-bg); border-bottom: 1px solid var(--ewo-line);
  }
  .steps { display: flex; margin-right: auto; }
  .done { height: 2.5rem; margin-left: 0.4rem; padding: 0 1.15rem; border: 0; border-radius: var(--ewo-r-pill); background: var(--ewo-accent); color: light-dark(#fff, #2a0413); font-weight: 650; }
  main { grid-area: stage; min-height: 0; padding: 22px 24px; background: var(--ewo-bg-sunk); overflow: clip; }
  aside { grid-area: panel; min-height: 0; overflow-y: auto; overscroll-behavior: contain; border-top: 1px solid var(--ewo-line); }
  nav {
    grid-area: tools; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); overflow: hidden;
    padding: 0 max(0.4rem, env(safe-area-inset-left)) env(safe-area-inset-bottom);
    border-top: 1px solid var(--ewo-line); background: var(--ewo-bg);
  }
  nav > * {
    position: relative; overflow: hidden; display: grid; justify-items: center; align-content: center; gap: 0.2rem; height: 3.6rem; padding: 0; border: 0;
    background: none; color: var(--ewo-fg-2); font-size: var(--ewo-text-xs); font-weight: 500; cursor: pointer;
  }
  nav [aria-pressed='true'] { color: var(--ewo-accent); }
  nav input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; font-size: 0; opacity: 0; cursor: pointer; }
  nav label:focus-within { outline: var(--ewo-focus); outline-offset: -3px; }
  nav button:focus-visible { outline-offset: -3px; }

  /* On a wide monitor the bar's buttons, the meme and the panel keep together in the middle: --edit-w is
     the meme at its largest (1100px), its padding and the panel. The grounds and lines run edge to edge. */
  @media (min-width: 900px) {
    .shell, .shell.keyboard {
      --edit-w: 1572px;
      --side: max(0px, (100vw - var(--edit-w)) / 2);
      grid-template: 'bar bar' var(--ewo-bar-h) 'stage tools' auto 'stage panel' minmax(0, 1fr) / minmax(0, 1fr) calc(400px + var(--side));
    }
    header { padding: 0 calc(var(--gutter) + var(--side)) 0 calc(var(--gutter) - 0.6rem + var(--side)); }
    main { padding: 36px 36px 36px calc(36px + var(--side)); }
    aside { padding-right: var(--side); border-top: 0; border-left: 1px solid var(--ewo-line); }
    nav { border-top: 0; border-left: 1px solid var(--ewo-line); border-bottom: 1px solid var(--ewo-line); padding: 0.3rem calc(0.6rem + var(--side)) 0.3rem 0.6rem; }
    @media (hover: hover) and (pointer: fine) { nav > :hover { color: var(--ewo-fg); } }
  }
  /* A phone on its side: the meme beside its texts, with the height it needs. */
  @media (min-width: 560px) and (max-width: 899.98px) and (max-height: 500px) {
    .shell { grid-template: 'bar bar' var(--ewo-bar-h) 'stage panel' minmax(0, 1fr) 'stage tools' auto / minmax(0, 1fr) minmax(0, 1fr); }
    .shell.keyboard { grid-template: 'bar bar' 0 'stage panel' minmax(0, 1fr) 'stage tools' 0 / minmax(0, 1fr) minmax(0, 1fr); }
    .shell.keyboard header { visibility: hidden; }
    main { padding: 20px 24px; }
    aside { border-top: 0; border-left: 1px solid var(--ewo-line); }
    nav { border-left: 1px solid var(--ewo-line); }
  }
  @media (min-width: 640px) and (max-width: 899.98px) { nav, aside { justify-content: center; } aside > :global(*) { max-width: 640px; margin-inline: auto; } }
</style>
