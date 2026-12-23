<!-- A picture dropped or pasted anywhere on the page starts a meme, and so does a pasted link to one on imgflip. -->
<script lang="ts">
  import { pictureIn } from '../lib/files.ts';
  import { t } from '../lib/i18n.svelte.ts';
  import { follow, takeFile } from '../lib/start.svelte.ts';

  let over = $state(false);
  const typing = (e: Event) => e.composedPath()[0] instanceof HTMLInputElement;
</script>

<svelte:window
  onpaste={(e) => {
    const file = pictureIn(e.clipboardData);
    if (file) {
      e.preventDefault();
      void takeFile(file);
    } else if (!typing(e) && follow(e.clipboardData?.getData('text') ?? '')) e.preventDefault();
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

{#if over}<div class="over" role="status"><span class="display">{t('home.dropHere')}</span></div>{/if}

<style>
  .over { position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; background: color-mix(in srgb, var(--g) 82%, transparent); pointer-events: none; }
  .over::before { content: ''; position: absolute; inset: 14px; border: var(--bw) dashed var(--ink); border-radius: var(--r); }
  span { padding: 0 2rem; font-size: calc(2rem * var(--size)); text-align: center; text-wrap: balance; }
</style>
