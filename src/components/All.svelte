<!-- Every template at once, to search: by name, by what people call it, or with a link to any other on imgflip. -->
<script lang="ts">
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Out from '@lucide/svelte/icons/arrow-up-right';
  import Search from '@lucide/svelte/icons/search';
  import { onMount } from 'svelte';
  import { TEMPLATES, type Template } from '../../shared/templates.mjs';
  import Drop from './Drop.svelte';
  import Heart from './Heart.svelte';
  import Thumb from './Thumb.svelte';
  import { deck } from '../lib/deck.svelte.ts';
  import { favourites } from '../lib/favourites.svelte.ts';
  import { locale, t } from '../lib/i18n.svelte.ts';
  import { look } from '../lib/look.svelte.ts';
  import { router } from '../lib/router.svelte.ts';
  import { find } from '../lib/search.ts';
  import { follow, open } from '../lib/start.svelte.ts';
  import { theme } from '../lib/theme.svelte.ts';

  let width = $state(innerWidth);
  let page: HTMLElement;
  const query = $derived(deck.query);
  const found = $derived(find(TEMPLATES, query));
  const columns = $derived(width >= 1240 ? 5 : width >= 960 ? 4 : width >= 640 ? 3 : 2);
  // Each template goes under the shortest column so far, so the rows stay close to the list's order.
  const cols = $derived.by(() => {
    const all = Array.from({ length: columns }, () => ({ tall: 0, items: [] as Template[] }));
    for (const item of found) {
      const col = all.reduce((a, b) => (b.tall < a.tall - 1e-6 ? b : a));
      col.items.push(item);
      col.tall += item.h / item.w + 0.18;
    }
    return all;
  });

  function typed(e: CustomEvent<{ value: string }>) {
    if (typeof e.detail?.value !== 'string') return;
    deck.query = e.detail.value;
    if (follow(e.detail.value)) deck.query = '';
  }
  onMount(() => {
    requestAnimationFrame(() => scrollTo(0, router.allAt));
    document.documentElement.classList.add('dark-page');
    return () => document.documentElement.classList.remove('dark-page');
  });
  // The status bar wears this page's colour, not the card's.
  $effect(() => {
    void look.id;
    void theme.resolved;
    look.wear(deck.at, getComputedStyle(page).backgroundColor);
  });
</script>

<svelte:window bind:innerWidth={width} />
<Drop />

<div class="page dock" bind:this={page}>
  <header>
    <button type="button" class="back" aria-label={t('edit.back')} title={t('edit.back')} onclick={() => router.leave()}><ArrowLeft size={24} strokeWidth={2.6} aria-hidden="true" /></button>
    <h1 class="sr">{t('home.templates')}</h1>
    <ewo-field class="search" type="search" label={t('home.search')} nolabel placeholder={t('home.search')} value={query} oninput={typed}>
      <Search slot="start" size={18} aria-hidden="true" />
    </ewo-field>
  </header>
  <main>
    {#if found.length}
      <div class="grid" style:--cols={columns}>
        {#each cols as col, i (i)}
          <ul>
            {#each col.items as item (item.id)}
              <li><a class="tile" href="/t/{item.id}" onclick={(e) => open(e, `/t/${item.id}`)}><Thumb template={item} /><span class="name">{item.name[locale()]}</span></a><Heart on={favourites.has(item.id)} name={item.name[locale()]} size={21} onclick={() => (favourites.has(item.id) ? favourites.drop(item.id) : favourites.add(item.id))} /></li>
            {/each}
          </ul>
        {/each}
      </div>
    {:else}
      <p class="none display">{t('home.none', { q: query })}</p>
    {/if}
    <div class="more">
      <p>{t('home.more')}</p>
      <ewo-button size="lg" variant="primary" href="https://imgflip.com/{query ? `memesearch?q=${encodeURIComponent(query)}` : 'memetemplates'}" target="_blank">{query ? t('home.lookFor', { q: query }) : t('home.look')}<Out slot="end" size={16} /></ewo-button>
      <p class="credit"><a href="https://imgflip.com" target="_blank" rel="noopener">{t('home.credit')}</a></p>
    </div>
  </main>
</div>

<style>
  /* What takes the focus scrolls clear of the sticky header (tabbing backwards put it underneath). Not while
     the focus is in the header itself: the page would jump by the padding. */
  :global(html:has(.page > header)) { scroll-padding-top: 98px; }
  :global(html:has(.page > header:focus-within)) { scroll-padding-top: 0; }
  .page { min-height: 100dvh; animation: up 0.35s cubic-bezier(0.2, 1, 0.3, 1); }
  @keyframes up { from { translate: 0 60px; opacity: 0; } }
  :global(html.dark-page), :global(html.dark-page body) { background: var(--dock); transition: none; }
  header, main { padding-inline: max(var(--gutter), (100% - var(--page-w)) / 2); }
  header { position: sticky; top: 0; z-index: 10; display: flex; align-items: center; gap: 10px; padding-block: 12px; background: var(--dock); }
  .back { flex: none; display: grid; place-items: center; width: 50px; height: 50px; padding: 0; border: 0; border-radius: var(--r-p); background: var(--dock-2); box-shadow: var(--bevel); }
  .search { flex: 1; max-width: 34rem; }
  .search::part(box) { min-height: 50px; padding-inline: 18px; border-color: transparent; border-radius: var(--r-p); }
  main { padding-block: 8px calc(4rem + env(safe-area-inset-bottom)); }
  ul { display: grid; gap: 1.1rem; margin: 0; padding: 0; list-style: none; }
  .grid { display: grid; grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); gap: 0.9rem; align-items: start; }
  li { position: relative; }
  li > :global(.heart) { position: absolute; top: 4px; right: 4px; color: #fff; }
  /* A dark disc behind it, for white pictures. */
  li > :global(.heart)::before { content: ''; position: absolute; inset: 4px; z-index: -1; border-radius: inherit; background: rgb(20 20 20 / 0.62); }
  li > :global(.heart) { isolation: isolate; }
  /* With a mouse it waits until it's wanted, so two hundred of them don't stand on the pictures. */
  @media (hover: hover) and (pointer: fine) {
    li > :global(.heart[aria-pressed='false']) { opacity: 0; transition: opacity 0.15s; }
    li:is(:hover, :focus-within) > :global(.heart) { opacity: 1; }
  }
  .tile { display: grid; gap: 0.45rem; }
  .tile :global(.pic) { border-radius: var(--r-s); transition: transform 0.2s var(--spring); }
  .name { font-size: 0.875rem; font-weight: 700; line-height: 1.25; }
  @media (hover: hover) and (pointer: fine) { .tile:hover :global(.pic) { transform: scale(1.03) rotate(-0.8deg); } }
  .none { padding: 1.5rem 0 0.5rem; font-size: calc(1.4rem * var(--size)); }
  .more { display: grid; justify-items: start; gap: 1rem; max-width: 60ch; margin-top: 2.5rem; line-height: 1.5; }
  .none + .more { margin-top: 1rem; }
  .credit { font-size: 0.875rem; color: var(--dock-ink-2); }
  .credit a { text-decoration: underline; text-underline-offset: 0.2em; }
  @media (min-width: 900px) { .grid { gap: 1.2rem; } header { padding-block: 18px; } }
</style>
