<!--
  The gallery: your own picture first, the memes kept on this device, then the templates. A picture dropped
  or pasted anywhere starts a meme, and so does a link to a picture on imgflip.
-->
<script lang="ts">
  import ImageUp from '@lucide/svelte/icons/image-up';
  import Out from '@lucide/svelte/icons/arrow-up-right';
  import Search from '@lucide/svelte/icons/search';
  import SquareDashed from '@lucide/svelte/icons/square-dashed';
  import Trash from '@lucide/svelte/icons/trash-2';
  import { onMount } from 'svelte';
  import { TEMPLATES, type Template } from '../../shared/templates.mjs';
  import Thumb from './Thumb.svelte';
  import { blank, fromPicture, type Doc } from '../lib/doc.ts';
  import { importLinked, importPicture, pictureIn, thumbOf, type Imported } from '../lib/files.ts';
  import { linked } from '../lib/imgflip.ts';
  import { locale, t } from '../lib/i18n.svelte.ts';
  import { router } from '../lib/router.svelte.ts';
  import { say } from '../lib/say.ts';
  import { find } from '../lib/search.ts';
  import type { Key } from '../lib/strings.ts';
  import { dropDraft, listDrafts, putDraft, type Draft } from '../lib/store.ts';

  let { onsettings }: { onsettings: () => void } = $props();

  let query = $state('');
  let width = $state(innerWidth);
  let over = $state(false);
  let busy = $state(false);
  let mine = $state.raw<{ draft: Draft; src: string | null }[]>([]);

  const found = $derived(find(TEMPLATES, query));
  const columns = $derived(width >= 1240 ? 5 : width >= 960 ? 4 : width >= 640 ? 3 : 2);
  // Each template goes under the shortest column so far, so the rows stay close to the list's order.
  const lay = (items: Template[]) => {
    const cols = Array.from({ length: columns }, () => ({ tall: 0, items: [] as Template[] }));
    for (const item of items) {
      const col = cols.reduce((a, b) => (b.tall < a.tall - 1e-6 ? b : a));
      col.items.push(item);
      col.tall += item.h / item.w + 0.18;
    }
    return cols;
  };

  async function refresh() {
    const drafts = await listDrafts();
    for (const m of mine) if (m.src) URL.revokeObjectURL(m.src);
    mine = drafts.map((draft) => ({ draft, src: draft.thumb ? URL.createObjectURL(draft.thumb) : null }));
  }
  onMount(() => {
    void refresh().then(() => requestAnimationFrame(() => scrollTo(0, router.homeAt)));
    return () => mine.forEach((m) => m.src && URL.revokeObjectURL(m.src));
  });

  async function start(doc: Doc) {
    const kept = { ...doc, updated: Date.now() };
    try {
      await putDraft({ id: kept.id, doc: kept, thumb: await thumbOf(kept).catch(() => null), updated: kept.updated });
    } catch {
      say(t('say.full'), { tone: 'bad', duration: 6000 });
    }
    router.go(`/edit#${kept.id}`);
  }

  async function take(read: () => Promise<Imported>, unreadable: Key) {
    if (busy) return;
    busy = true;
    try {
      const pic = await read();
      if (pic.gif) say(t('say.still'));
      await start(fromPicture(pic.id, pic.w, pic.h));
    } catch {
      say(t(unreadable), { tone: 'bad', duration: 5000 });
    } finally {
      busy = false;
    }
  }
  const takeFile = (file: File | undefined) => file && take(() => importPicture(file), 'say.unreadable');

  /** A link to imgflip opens what it means: one of our templates with its text places, or the bare picture. */
  function follow(text: string): boolean {
    const link = linked(text);
    if (!link) return false;
    const known = 'file' in link ? TEMPLATES.find((x) => x.src.split('/').pop()!.split('.')[0] === link.file) : find(TEMPLATES, link.name)[0];
    query = '';
    if (known) router.go(`/t/${known.id}`);
    else if ('file' in link) void take(() => importLinked(link.file), 'say.noLink');
    else say(t('say.noLink'), { tone: 'bad', duration: 6000 });
    return true;
  }

  async function remove(draft: Draft) {
    await dropDraft(draft.id);
    await refresh();
    say(t('say.deleted'), { duration: 6000, action: { label: t('say.undo'), run: () => void putDraft(draft).then(refresh) } });
  }

  const when = (ms: number) => new Date(ms).toLocaleDateString(locale(), { day: 'numeric', month: 'long' });
</script>

<svelte:window
  bind:innerWidth={width}
  onpaste={(e) => {
    const file = pictureIn(e.clipboardData);
    if (file) {
      e.preventDefault();
      void takeFile(file);
    } else if (follow(e.clipboardData?.getData('text') ?? '')) e.preventDefault();
  }}
  ondragover={(e) => {
    e.preventDefault();
    over = !!e.dataTransfer?.types.includes('Files');
  }}
  ondragleave={(e) => {
    if (!e.relatedTarget) over = false;
  }}
  ondrop={(e) => {
    e.preventDefault();
    over = false;
    void takeFile(pictureIn(e.dataTransfer));
  }}
/>

<header>
  <h1><img src="/icon.svg" alt="" width="30" height="30" />Mememaker</h1>
  <ewo-settings-button onclick={onsettings}></ewo-settings-button>
</header>

<main>
  <div class="top">
  <p class="what">{t('app.what')}</p>

  <div class="start">
    <label class="own" class:busy>
      <ImageUp size={26} aria-hidden="true" />
      <span class="big">{over ? t('home.dropHere') : t('home.own')}</span>
      <span class="small">{t('home.ownHint')}</span>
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
    <button type="button" class="blank" onclick={() => start(blank())}>
      <SquareDashed size={22} aria-hidden="true" />
      <span class="big">{t('home.blank')}</span>
    </button>
  </div>
  </div>

  {#if mine.length}
    <h2>{t('home.yours')}</h2>
    <ul class="mine">
      {#each mine as { draft, src } (draft.id)}
        <li>
          <a
            href="/edit#{draft.id}"
            aria-label={t('home.open', { when: when(draft.updated) })}
            onclick={(e) => {
              if (e.metaKey || e.ctrlKey) return;
              e.preventDefault();
              router.go(`/edit#${draft.id}`);
            }}
          >
            {#if src}<img {src} alt="" />{/if}
          </a>
          <button type="button" class="bin" aria-label={t('home.delete')} title={t('home.delete')} onclick={() => remove(draft)}><Trash size={15} aria-hidden="true" /></button>
        </li>
      {/each}
    </ul>
  {/if}

  <div class="bar">
    <h2>{t('home.templates')}</h2>
    <ewo-field class="search" type="search" label={t('home.search')} nolabel placeholder={t('home.search')} value={query} oninput={(e: CustomEvent<{ value: string }>) => e.detail && typeof e.detail === 'object' && !follow(e.detail.value) && (query = e.detail.value)}>
      <Search slot="start" size={16} aria-hidden="true" />
    </ewo-field>
  </div>

  {#if found.length}
    <div class="grid" style:--cols={columns}>
      {#each lay(found) as col, i (i)}
        <ul>
          {#each col.items as item (item.id)}
            <li>
              <a
                class="tile"
                href="/t/{item.id}"
                onclick={(e) => {
                  if (e.metaKey || e.ctrlKey) return;
                  e.preventDefault();
                  router.go(`/t/${item.id}`);
                }}
              >
                <Thumb template={item} />
                <span class="name">{item.name[locale()]}</span>
              </a>
            </li>
          {/each}
        </ul>
      {/each}
    </div>
  {:else}
    <p class="none">{t('home.none', { q: query })}</p>
  {/if}
  <div class="more">
    <p>{t('home.more')}</p>
    <ewo-button href="https://imgflip.com/{query ? `memesearch?q=${encodeURIComponent(query)}` : 'memetemplates'}" target="_blank">{query ? t('home.lookFor', { q: query }) : t('home.look')}<Out slot="end" size={15} /></ewo-button>
    <p class="credit"><a href="https://imgflip.com" target="_blank" rel="noopener">{t('home.credit')}</a></p>
  </div>
</main>

{#if over}<div class="over" aria-hidden="true"></div>{/if}

<style>
  header {
    position: sticky; top: 0; z-index: 10;
    display: flex; align-items: center; justify-content: space-between;
    height: var(--ewo-bar-h);
    padding-inline: max(var(--gutter), (100% - var(--page-w)) / 2);
    background: var(--ewo-bg);
    border-bottom: 1px solid var(--ewo-line);
  }
  h1 { display: flex; align-items: center; gap: 0.6rem; font-size: 1.5rem; text-transform: uppercase; }
  main { max-width: calc(var(--page-w) + 2 * var(--gutter)); margin: 0 auto; padding: 1.25rem var(--gutter) calc(5rem + env(safe-area-inset-bottom)); }
  .what { max-width: 62ch; color: var(--ewo-fg-2); font-size: var(--ewo-text-lg); line-height: 1.5; text-wrap: pretty; }
  h2 { font-size: 1.35rem; }

  .start { display: grid; grid-template-columns: 1fr auto; gap: 0.75rem; margin: 1.1rem 0 2rem; }
  .own, .blank {
    display: grid; justify-items: start; align-content: center; gap: 0.15rem;
    min-height: 6.5rem; padding: 1rem 1.2rem; border-radius: var(--ewo-r-lg); text-align: left;
  }
  .own { position: relative; overflow: hidden; background: var(--ewo-accent); color: light-dark(#fff, #2a0413); cursor: pointer; }
  .own.busy { opacity: 0.6; }
  .own:focus-within { outline: var(--ewo-focus); outline-offset: 3px; }
  .own input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; font-size: 0; opacity: 0; cursor: pointer; }
  .blank { border: 1px solid var(--ewo-line-strong); background: var(--ewo-bg-raised); }
  .big { margin-top: 0.35rem; font-weight: 650; font-size: var(--ewo-text-lg); }
  .small { font-size: var(--ewo-text-sm); }
  @media (hover: hover) and (pointer: fine) {
    .blank:hover { background: var(--ewo-fill-2); }
    .tile:hover { transform: translateY(-3px); }
    .bin { opacity: 0; }
    li:hover > .bin, .bin:focus-visible { opacity: 1; }
  }

  ul { list-style: none; margin: 0; padding: 0; }
  .mine { display: flex; gap: 0.75rem; margin: 0.75rem calc(-1 * var(--gutter)) 2rem; padding: 0 var(--gutter) 0.25rem; overflow-x: auto; contain: paint; scroll-padding-inline: var(--gutter); }
  .mine li { position: relative; flex: none; }
  .mine a { display: block; height: 9.5rem; min-width: 5rem; border-radius: var(--ewo-r-sm); overflow: hidden; border: 1px solid var(--ewo-line); background: var(--ewo-fill-2); }
  .mine img { display: block; height: 100%; width: auto; }
  .bin {
    position: absolute; right: 0; bottom: 0; display: grid; place-items: center; width: 2.75rem; height: 2.75rem;
    border: 0; background: none; color: #fff; transition: opacity 120ms ease;
  }
  .bin::before { content: ''; position: absolute; inset: 7px; border-radius: 50%; background: rgb(0 0 0 / 0.72); }
  .bin :global(svg) { position: relative; }

  .bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem 1.5rem; margin-bottom: 0.9rem; }
  .search { flex: 0 1 20rem; }
  .grid { display: grid; grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); gap: 0.9rem; align-items: start; }
  .grid ul { display: grid; gap: 1rem; }
  .tile { display: grid; gap: 0.4rem; border-radius: var(--ewo-r-sm); transition: transform 160ms var(--ewo-ease); }
  .tile :global(.pic) { border-radius: var(--ewo-r-sm); box-shadow: 0 0 0 1px var(--ewo-line); }
  .name { font-size: var(--ewo-text-sm); font-weight: 500; color: var(--ewo-fg-2); }
  .none { padding-bottom: 0.5rem; }
  .more { display: grid; justify-items: start; gap: 0.9rem; max-width: 60ch; margin-top: 2rem; color: var(--ewo-fg-2); line-height: 1.5; }
  .none + .more { margin-top: 0.5rem; }
  .credit { font-size: var(--ewo-text-sm); color: var(--ewo-fg-3); }
  .credit a { text-decoration: underline; text-underline-offset: 0.2em; }
  .over { position: fixed; inset: 8px; z-index: 50; border: 3px dashed var(--ewo-accent); border-radius: var(--ewo-r-lg); pointer-events: none; }

  @media (min-width: 900px) {
    .top { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: center; gap: 3rem; margin: 0.75rem 0 2.25rem; }
    .what { max-width: 30ch; font-family: var(--display); font-size: 2.3rem; line-height: 1.22; color: var(--ewo-fg); text-wrap: balance; }
    .start { margin: 0; }
  }
  @media (max-width: 639.98px) {
    .search { flex: 1 1 100%; }
    .start { grid-template-columns: 1fr 8rem; }
    .own, .blank { padding: 0.9rem 1rem; }
  }
  @media (prefers-reduced-motion: reduce) {
    .tile { transition: none; }
    .tile:hover { transform: none; }
  }
</style>
