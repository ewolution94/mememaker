<!--
  The home: the deck fills the screen, dealt from the templates or from the memes kept on this device. Under
  it the card's name, the one big button, and a strip of what else is in the pile.
-->
<script lang="ts">
  import Back from '@lucide/svelte/icons/undo-2';
  import Dice from '@lucide/svelte/icons/dices';
  import HeartIcon from '@lucide/svelte/icons/heart';
  import ImageUp from '@lucide/svelte/icons/image-up';
  import Search from '@lucide/svelte/icons/search';
  import SquareDashed from '@lucide/svelte/icons/square-dashed';
  import Trash from '@lucide/svelte/icons/trash';
  import { onMount } from 'svelte';
  import { TEMPLATES, template } from '../../shared/templates.mjs';
  import Deck, { type Card } from './Deck.svelte';
  import Drop from './Drop.svelte';
  import Heart from './Heart.svelte';
  import Mark from './Mark.svelte';
  import { deck } from '../lib/deck.svelte.ts';
  import { blank, frame, isText } from '../lib/doc.ts';
  import { favourites } from '../lib/favourites.svelte.ts';
  import { locale, t } from '../lib/i18n.svelte.ts';
  import { say } from '../lib/say.ts';
  import { isBusy, open, start, takeFile } from '../lib/start.svelte.ts';
  import { dropDraft, listDrafts, putDraft, type Draft } from '../lib/store.ts';

  let { onsettings }: { onsettings: () => void } = $props();

  let mine = $state.raw<{ draft: Draft; src: string | null }[]>([]);
  async function refresh() {
    const drafts = await listDrafts();
    for (const m of mine) if (m.src) URL.revokeObjectURL(m.src);
    if (drafts.length !== mine.length && deck.pile === 'mine') deck.forget();
    mine = drafts.map((draft) => ({ draft, src: draft.thumb ? URL.createObjectURL(draft.thumb) : null }));
    if (!mine.length && deck.pile === 'mine') turnTo('templates');
    if (deck.pile === 'mine') deck.at = Math.min(deck.at, mine.length - 1);
  }
  onMount(() => {
    // The memes are read from the device first; until then their pile would be empty.
    void refresh();
    return () => mine.forEach((m) => m.src && URL.revokeObjectURL(m.src));
  });

  const when = (ms: number) => new Date(ms).toLocaleDateString(locale(), { day: 'numeric', month: 'long' });
  /** What a meme is called: its first words, else the template it's made on, else the day. */
  const named = ({ doc, updated }: Draft) =>
    doc.layers.filter(isText).find((l) => l.text.trim())?.text.trim().replace(/\s+/g, ' ') ??
    ('template' in doc.source ? template(doc.source.template)?.name[locale()] : undefined) ?? when(updated);

  const cards = $derived<Card[]>(
    deck.pile === 'mine'
      ? mine.map(({ draft, src }) => {
          const f = frame(draft.doc);
          return { key: draft.id, src, w: f.w, h: f.h, name: named(draft), label: t('home.open', { when: when(draft.updated) }), href: `/edit#${draft.id}` };
        })
      : (deck.pile === 'favourites' ? favourites.list.map((id) => template(id)!) : TEMPLATES).map((x) => ({ key: x.id, src: x.src, w: x.w, h: x.h, name: x.name[locale()], label: x.name[locale()], href: `/t/${x.id}`, slots: deck.boxes ? x.slots : undefined })),
  );
  const top = $derived<Card | undefined>(cards[deck.at]);

  const sizes = $derived({ templates: TEMPLATES.length, favourites: favourites.list.length, mine: mine.length });
  /** Anything beside the templates to turn to? */
  const several = $derived(sizes.favourites + sizes.mine > 0);
  const turnTo = (pile: typeof deck.pile) => deck.turn(pile, sizes[pile]);
  // The last heart may have gone in another tab.
  $effect(() => {
    if (deck.pile !== 'favourites') return;
    if (!favourites.list.length) turnTo('templates');
    else if (deck.at >= favourites.list.length) deck.at = favourites.list.length - 1;
  });

  function heart() {
    const id = top!.key;
    if (!favourites.has(id)) return favourites.add(id);
    const at = favourites.list.indexOf(id);
    favourites.drop(id);
    if (deck.pile !== 'favourites') return;
    // It left the pile it was lying on, so there is a way back.
    if (favourites.list.length) {
      deck.forget();
      deck.at = Math.min(at, favourites.list.length - 1);
    } else deck.show(id);
    say(t('say.unhearted'), {
      duration: 6000,
      action: {
        label: t('say.undo'),
        run: () => {
          favourites.add(id, at);
          if (deck.pile === 'favourites') deck.at = favourites.list.indexOf(id);
        },
      },
    });
  }
  const by = (d: number) => deck.go((deck.at + d + cards.length) % cards.length);

  let rolling = $state(0);
  function surprise() {
    rolling++;
    deck.surprise(cards.length);
  }
  async function remove() {
    const { draft } = mine[deck.at];
    await dropDraft(draft.id);
    await refresh();
    say(t('say.deleted'), { duration: 6000, action: { label: t('say.undo'), run: () => void putDraft(draft).then(refresh) } });
  }

  // The strip follows the deck.
  let strip: HTMLElement;
  let settled = false;
  $effect(() => {
    const el = strip.children[deck.at] as HTMLElement | undefined;
    if (!el || !cards.length) return;
    const left = el.offsetLeft - (strip.clientWidth - el.offsetWidth) / 2;
    strip.scrollTo({ left, behavior: settled && Math.abs(left - strip.scrollLeft) < 900 && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' });
    settled = true;
  });

  // Words that wrap leave their box as wide as it can be, and the heart far from them: the box takes the
  // width of its longest line.
  let words: HTMLElement;
  function hug() {
    words.style.width = '';
    const range = document.createRange();
    range.selectNodeContents(words);
    const lines = [...range.getClientRects()];
    if (lines.length) words.style.width = `${Math.ceil(Math.max(...lines.map((r) => r.right)) - Math.min(...lines.map((r) => r.left))) + 1}px`;
  }
  // An effect runs once the new name is on the page.
  $effect(() => {
    void top?.name;
    hug();
  });
  // A turned phone, another theme with its own typeface, or one that has only now arrived.
  $effect(() => {
    addEventListener('resize', hug);
    const dressed = new MutationObserver(hug);
    dressed.observe(document.documentElement, { attributeFilter: ['data-look'] });
    document.fonts.addEventListener('loadingdone', hug);
    void document.fonts.ready.then(hug);
    return () => {
      removeEventListener('resize', hug);
      dressed.disconnect();
      document.fonts.removeEventListener('loadingdone', hug);
    };
  });

  function key(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('ewo-sheet[open]') || !top) return;
    if (e.key === 'ArrowRight') by(1);
    else if (e.key === 'ArrowLeft') by(-1);
    else return;
    e.preventDefault();
  }
</script>

<svelte:window onkeydown={key} />
<Drop />

<div class="home">
  <header>
    <h1><Mark />Mememaker</h1>
    <label class="ring small own" class:busy={isBusy()} title={t('home.own')}>
      <ImageUp size={22} aria-hidden="true" /><span class="word">{t('home.own')}</span>
      <input
        type="file"
        accept="image/*,.heic,.heif"
        aria-label={t('home.own')}
        onchange={(e) => {
          void takeFile(e.currentTarget.files?.[0]);
          e.currentTarget.value = '';
        }}
      />
    </label>
    <button type="button" class="ring small" title={t('home.blank')} aria-label={t('home.blank')} onclick={() => start(blank())}><SquareDashed size={22} aria-hidden="true" /><span class="word">{t('home.blank')}</span></button>
    <ewo-settings-button class="round" onclick={onsettings}></ewo-settings-button>
  </header>

  <main>
    <Deck {cards} at={deck.at} onturn={(i) => deck.go(i)} />
    <div class="below">
      <div class="title">
        <h2 class="who" class:long={(top?.name.length ?? 0) > 24} class:longer={(top?.name.length ?? 0) > 42} aria-live="polite"><span bind:this={words}>{top?.name ?? ''}</span></h2>
        {#if top && deck.pile !== 'mine'}{#key top.key}<Heart on={favourites.has(top.key)} name={top.name} onclick={heart} />{/key}{/if}
      </div>
      <div class="go">
        <button type="button" class="ring" title={t('home.last')} aria-label={t('home.last')} onclick={() => deck.back(cards.length)}><Back size={26} strokeWidth={2.4} aria-hidden="true" /></button>
        {#if top}<a class="pill" href={top.href} onclick={(e) => open(e, top.href)}>{deck.pile === 'mine' ? t('home.goOn') : t('home.write')}</a>{/if}
        {#if deck.pile === 'mine'}
          <button type="button" class="ring" title={t('home.delete')} aria-label={t('home.delete')} onclick={remove}><Trash size={25} strokeWidth={2.4} aria-hidden="true" /></button>
        {:else}
          <button type="button" class="ring" title={t('home.surprise')} aria-label={t('home.surprise')} onclick={surprise}>{#key rolling}<span class="die" class:roll={rolling > 0}><Dice size={27} strokeWidth={2.2} aria-hidden="true" /></span>{/key}</button>
        {/if}
      </div>
    </div>
  </main>

  <div class="dock">
    <div class="piles" class:two={several}>
      <a class="all" href="/all" title={t('home.all', { n: TEMPLATES.length })} aria-label={t('home.all', { n: TEMPLATES.length })} onclick={(e) => open(e, '/all')}><Search size={19} strokeWidth={2.6} aria-hidden="true" /><span>{t('home.all', { n: TEMPLATES.length })}</span></a>
      <!-- The piles by name, so the way back is always in sight. Not Folio's segmented control: that one
           takes the arrow keys, which turn the deck here. -->
      {#if several}
        <div class="which" role="group" aria-label={t('home.piles')}>
          <button type="button" aria-pressed={deck.pile === 'templates'} onclick={() => turnTo('templates')}>{t('home.templates')}</button>
          {#if sizes.favourites}<button type="button" class="hearts" title={t('home.favourites')} aria-label="{t('home.favourites')} {sizes.favourites}" aria-pressed={deck.pile === 'favourites'} onclick={() => turnTo('favourites')}><HeartIcon size={19} fill="currentColor" aria-hidden="true" /><b>{sizes.favourites}</b></button>{/if}
          {#if mine.length}<button type="button" class="yours" aria-pressed={deck.pile === 'mine'} onclick={() => turnTo('mine')}>{t('home.yours')}<b>{mine.length}</b></button>{/if}
        </div>
      {/if}
    </div>
    <!-- The same cards again, for a thumb or a mouse; the keyboard has the arrows and /all. -->
    <div class="strip" bind:this={strip} aria-hidden="true">
      {#each cards as card, i (card.key)}
        <button type="button" tabindex="-1" class:on={i === deck.at} onclick={() => deck.go(i)}>{#if card.src}<img src={card.src} crossorigin={card.src.startsWith('http') ? 'anonymous' : null} loading="lazy" decoding="async" alt="" />{/if}</button>
      {/each}
    </div>
  </div>
</div>

<style>
  .home { --side: max(var(--gutter), (100% - var(--deck-w)) / 2); display: grid; grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr); height: 100dvh; overflow: hidden; }
  header { display: flex; align-items: center; gap: 8px; padding: 10px var(--side); }
  h1 { display: flex; align-items: center; gap: 8px; margin: 0 auto 0 0; font-size: calc(1.16rem * var(--size)); }
  h1 :global(.mark) { width: 40px; height: 40px; }
  .own { cursor: pointer; }
  .own.busy { opacity: 0.55; }
  .own:focus-within { outline: var(--ewo-focus); outline-offset: 3px; }
  .own input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; font-size: 0; opacity: 0; overflow: hidden; border-radius: inherit; cursor: pointer; }
  .word { display: none; }

  main { display: grid; grid-template: minmax(0, 1fr) auto / minmax(0, 1fr); min-height: 0; }
  /* The name and right after it the heart, together in the middle. */
  .title { display: flex; align-items: center; justify-content: center; padding: 12px 8px 0 18px; }
  .title > :global(.heart) { flex: none; }
  .who { min-width: 0; display: grid; place-content: center; min-height: 2.35em; text-align: center; font-size: calc(clamp(1.45rem, 7vw, 2.4rem) * var(--size)); }
  .who.long { font-size: calc(clamp(1.05rem, 5.2vw, 2.4rem) * var(--size)); }
  .who.longer { font-size: calc(clamp(0.8rem, 4.3vw, 2.4rem) * var(--size)); }
  .who span { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; text-wrap: balance; overflow-wrap: anywhere; }
  .go { display: flex; align-items: center; justify-content: center; gap: 14px; padding: 8px 16px 18px; }
  .die { display: grid; }
  .roll { animation: roll 0.5s cubic-bezier(0.3, 1.3, 0.6, 1); }
  @keyframes roll { from { transform: rotate(-360deg) scale(0.7); } }

  .dock { display: grid; gap: 12px; min-width: 0; padding: 14px var(--side) calc(14px + env(safe-area-inset-bottom)); border-radius: min(26px, var(--r) * 1.3) min(26px, var(--r) * 1.3) 0 0; box-shadow: var(--bevel); }
  .piles { display: flex; gap: 8px; }
  .all, .which button { display: flex; align-items: center; justify-content: center; gap: 9px; height: 44px; padding: 0 16px; border: 0; border-radius: var(--r-p); background: var(--dock-2); font: 400 calc(0.9rem * var(--size)) / 1 var(--display); text-transform: var(--case); white-space: nowrap; }
  .all { flex: 1; justify-content: flex-start; }
  .which { flex: 1; display: flex; min-width: 0; border-radius: var(--r-p); background: var(--dock-2); }
  .which button { flex: 1 1 auto; padding: 0 12px; background: none; color: var(--dock-ink-2); cursor: pointer; transition: background-color 0.2s; }
  .which [aria-pressed='true'] { background: var(--c); color: var(--on-c); }
  .which b { font: inherit; }
  .which .hearts { gap: 6px; }
  .strip { display: flex; gap: 8px; min-width: 0; margin-inline: calc(-1 * var(--gutter)); padding: 3px var(--gutter); overflow-x: auto; scrollbar-width: none; overscroll-behavior-x: contain; position: relative; }
  .strip button { flex: none; width: 54px; height: 54px; padding: 0; overflow: hidden; border: 3px solid transparent; border-radius: min(12px, var(--r)); background: var(--dock-2); transition: transform 0.2s; }
  .strip .on { border-color: var(--c); transform: scale(1.05); }
  .strip img { display: block; width: 100%; height: 100%; object-fit: cover; border-radius: min(8px, var(--r)); }

  /* With two piles to name, a phone has room for the search's glass only. */
  @media (max-width: 899.98px) {
    .two .all { flex: none; justify-content: center; width: 44px; padding: 0; }
    .two .all span { display: none; }
  }
  @media (min-width: 900px) {
    header { gap: 10px; padding-block: 16px 8px; }
    h1 { gap: 11px; font-size: calc(1.55rem * var(--size)); }
    h1 :global(.mark) { width: 50px; height: 50px; }
    .ring.small { display: flex; align-items: center; justify-content: center; gap: 9px; width: auto; min-width: 46px; padding: 0 14px; font-weight: 700; }
    .word { display: inline; }
    .title { gap: 6px; padding-top: 20px; }
    .title > :global(.heart svg) { width: 36px; height: 36px; }
    .who { min-height: 0; font-size: calc(2.8rem * var(--size)); }
    .who span { -webkit-line-clamp: 1; line-clamp: 1; }
    .go { padding-block: 14px 22px; }
    .dock { grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 18px; }
    .strip { margin: 0; padding: 4px 3px; }
    .strip button { width: 66px; height: 66px; }
    .all, .which { flex: none; }
    .all, .which button { height: 50px; padding: 0 20px; }
    @media (hover: hover) and (pointer: fine) { .which button:hover { color: var(--dock-ink); } .which [aria-pressed='true']:hover { color: var(--on-c); } }
  }
  @media (max-height: 640px) and (min-width: 900px) { .title { padding-top: 12px; } .who { font-size: calc(2rem * var(--size)); } }
  /* A phone on its side: the deck on the left, everything else beside it. */
  @media (max-width: 899.98px) and (max-height: 520px) and (orientation: landscape) {
    .home { grid-template: 'deck head' auto 'deck below' minmax(0, 1fr) 'deck dock' auto / minmax(0, 1fr) minmax(0, 24rem); }
    header { grid-area: head; padding-left: 0; }
    main { display: contents; }
    main > :global(.deck) { grid-area: deck; }
    .below { grid-area: below; align-self: center; }
    .title { padding-top: 0; }
    .who { min-height: 0; font-size: calc(1.5rem * var(--size)); }
    .go { gap: 8px; padding: 8px 12px 8px 0; }
    .go .pill { min-height: 54px; padding: 0 1.1rem; font-size: calc(1rem * var(--size)); }
    .go .ring { width: 54px; height: 54px; }
    .dock { grid-area: dock; padding: 10px 14px calc(10px + env(safe-area-inset-bottom)); border-radius: min(20px, var(--r)) 0 0 0; }
    .strip { display: none; }
  }
  @media (max-width: 379.98px) {
    header { gap: 6px; }
    h1 { gap: 6px; font-size: calc(0.98rem * var(--size)); }
    .go { gap: 8px; }
    .go .pill { padding: 0 1.2rem; font-size: calc(1rem * var(--size)); }
    .go .ring { width: 54px; height: 54px; }
  }
  @media (max-width: 351.98px) {
    h1 { font-size: 0; }
    .which button { padding: 0 8px; gap: 6px; font-size: calc(0.8rem * var(--size)); }
  }
</style>
