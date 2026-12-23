<!-- The sticker tray: Mememaker's own, then a row of emoji. One tap puts it on the meme and closes the tray. -->
<script lang="ts">
  import { EMOJI, STICKERS, type Sticker } from '../../shared/stickers.mjs';
  import { frame, newId, textLayer, W } from '../lib/doc.ts';
  import { ed } from '../lib/editor.svelte.ts';
  import { locale, t } from '../lib/i18n.svelte.ts';

  let { open = $bindable(false) }: { open?: boolean } = $props();
  let shown = $state(false);
  $effect(() => {
    if (open) shown = true;
  });
  const middle = () => {
    const f = frame(ed.doc);
    return f.y + f.h / 2;
  };
  function stick(s: Sticker) {
    const h = (s.wide * s.h) / s.w;
    ed.add({ id: newId(), kind: 'pic', sticker: s.id, flip: false, turn: 0, x: (W - s.wide) / 2, y: middle() - h / 2, w: s.wide, h });
    open = false;
  }
  function emoji(e: string) {
    const l = textLayer('caption', { x: W / 2 - 110, y: middle() - 110, w: 220, h: 220 }, e);
    l.style.max = 170;
    ed.add(l);
    open = false;
  }
</script>

<ewo-sheet {open} label={t('sticker.title')} oncancel={() => (open = false)} onclose={() => ((shown = false), (open = false))}>
  <span slot="heading">{t('sticker.title')}</span>
  {#if shown}
    <div class="grid">
      {#each STICKERS as s (s.id)}
        <button type="button" aria-label={s.name[locale()]} title={s.name[locale()]} onclick={() => stick(s)}><img src="/stickers/{s.id}.svg" alt="" loading="lazy" /></button>
      {/each}
    </div>
    <h3 class="label">{t('sticker.emoji')}</h3>
    <div class="grid emoji">
      {#each EMOJI as e (e)}<button type="button" onclick={() => emoji(e)}>{e}</button>{/each}
    </div>
  {/if}
</ewo-sheet>

<style>
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(76px, 1fr)); gap: 8px; }
  .emoji { grid-template-columns: repeat(auto-fill, minmax(48px, 1fr)); padding-bottom: 1rem; }
  .label { margin: 1.1rem 0 0.6rem; }
  /* A light plate in both themes: the drawings' ink outline needs it. */
  button { position: relative; display: grid; place-items: center; aspect-ratio: 1; min-height: 0; padding: 10px; border: 1px solid var(--ewo-line); border-radius: var(--ewo-r-sm); background: #f1eee7; }
  .emoji button { padding: 0; font-size: 1.6rem; line-height: 1; background: var(--ewo-fill-2); }
  img { position: absolute; inset: 10px; width: calc(100% - 20px); height: calc(100% - 20px); object-fit: contain; }
  @media (hover: hover) and (pointer: fine) { button:hover { border-color: var(--ewo-line-strong); } }
</style>
