<!--
  Mememaker: a meme maker that runs on the device. The deck (Home), all the templates to search (All), and the
  editor for a template opened fresh or a meme kept here. The settings open from the deck and the editor.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import { template } from '../shared/templates.mjs';
  import All from './components/All.svelte';
  import Editor from './components/Editor.svelte';
  import Home from './components/Home.svelte';
  import Settings from './components/Settings.svelte';
  import { deck } from './lib/deck.svelte.ts';
  import { fromTemplate, type Doc } from './lib/doc.ts';
  import { ed } from './lib/editor.svelte.ts';
  import { t } from './lib/i18n.svelte.ts';
  import { look } from './lib/look.svelte.ts';
  import { router } from './lib/router.svelte.ts';
  import { say } from './lib/say.ts';
  import { getDraft, sweepImages } from './lib/store.ts';

  void sweepImages();

  let settings = $state(false);
  let ready = $state.raw<Doc | null>(null);

  // The page wears the colour of the card on top; /all sees to its own.
  $effect(() => {
    if (router.route.page !== 'all') look.wear(deck.at);
  });

  // The address decides what's open: a template makes a new doc, /edit# reads one from the device.
  $effect(() => {
    const route = router.route;
    ready = null;
    if (route.page === 'home' || route.page === 'all') return;
    if (route.page === 'template') {
      const doc = fromTemplate(template(route.id)!);
      // Back leads to the deck with this card on top.
      untrack(() => deck.show(route.id));
      ed.open(doc);
      ready = doc;
      return;
    }
    let gone = false;
    void getDraft(route.id).then((draft) => {
      if (gone) return;
      if (draft) {
        ed.open(draft.doc);
        ready = draft.doc;
      } else {
        say(t('edit.gone'), { tone: 'bad' });
        router.leave();
      }
    });
    return () => (gone = true);
  });
</script>

{#if router.route.page === 'home'}
  <Home onsettings={() => (settings = true)} />
{:else if router.route.page === 'all'}
  <All />
{:else if ready}
  {#key ready.id}
    <Editor onsettings={() => (settings = true)} />
  {/key}
{/if}

<Settings bind:open={settings} />
