<!-- The stickers: Mememaker's own, then a row of emoji. One tap puts it on the meme. -->
<script lang="ts">
  import { EMOJI, STICKERS, type Sticker } from '../../shared/stickers.mjs';
  import { frame, newId, textLayer, W } from '../lib/doc.ts';
  import { ed } from '../lib/editor.svelte.ts';
  import { locale, t } from '../lib/i18n.svelte.ts';

  const middle = () => {
    const f = frame(ed.doc);
    return f.y + f.h / 2;
  };
  function stick(s: Sticker) {
    const h = (s.wide * s.h) / s.w;
    ed.add({ id: newId(), kind: 'pic', sticker: s.id, flip: false, turn: 0, x: (W - s.wide) / 2, y: middle() - h / 2, w: s.wide, h });
  }
  function emoji(e: string) {
    const l = textLayer('caption', { x: W / 2 - 110, y: middle() - 110, w: 220, h: 220 }, e);
    l.style.max = 170;
    ed.add(l);
  }
</script>

<div class="grid">
  {#each STICKERS as s (s.id)}
    <button type="button" aria-label={s.name[locale()]} title={s.name[locale()]} onclick={() => stick(s)}><img src="/stickers/{s.id}.svg" alt="" loading="lazy" /></button>
  {/each}
</div>
<h3 class="label">{t('sticker.emoji')}</h3>
<div class="grid emoji">
  {#each EMOJI as e (e)}<button type="button" onclick={() => emoji(e)}>{e}</button>{/each}
</div>

<style>
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(64px, 1fr)); gap: 8px; }
  .emoji { grid-template-columns: repeat(auto-fill, minmax(46px, 1fr)); }
  .label { margin: 1rem 0 0.6rem; }
  /* A light plate in every theme: the drawings' ink outline needs it. */
  button { position: relative; display: grid; place-items: center; aspect-ratio: 1.1; min-height: 0; padding: 0; border: 0; border-radius: var(--r-s); background: #f4f1ea; transition: transform 0.2s var(--spring); }
  button:active { transform: scale(0.9); }
  .emoji button { aspect-ratio: 1; font-size: 1.6rem; line-height: 1; background: var(--dock-2); }
  img { position: absolute; inset: 9px; width: calc(100% - 18px); height: calc(100% - 18px); object-fit: contain; }
  @media (hover: hover) and (pointer: fine) { button:hover { transform: scale(1.08) rotate(-3deg); } }
</style>
