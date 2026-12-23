<!--
  A template in the gallery. A drawn one shows its example joke, drawn once it's near the screen. An original is
  known without one, so it's the plain picture: a hundred canvases would be too much for a phone.
-->
<script lang="ts">
  import type { Template } from '../../shared/templates.mjs';
  import { fromTemplate } from '../lib/doc.ts';
  import { render } from '../lib/files.ts';
  import { locale } from '../lib/i18n.svelte.ts';

  let { template }: { template: Template } = $props();
  let canvas = $state<HTMLCanvasElement>();
  let near = $state(false);
  let drawn = $state(false);

  $effect(() => {
    if (!canvas) return;
    const watch = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        near = true;
        watch.disconnect();
      }
    }, { rootMargin: '400px' });
    watch.observe(canvas);
    return () => watch.disconnect();
  });

  $effect(() => {
    if (!near || !canvas || !template.example) return;
    const texts = template.example[locale()], on = canvas;
    let stale = false;
    const width = Math.min(720, Math.round(on.clientWidth * Math.min(devicePixelRatio, 2)));
    if (!width) return;
    void render(fromTemplate(template, texts), width).then((done) => {
      if (stale) return;
      on.width = done.width;
      on.height = done.height;
      on.getContext('2d')!.drawImage(done, 0, 0);
      drawn = true;
    });
    return () => (stale = true);
  });
</script>

{#if template.src}
  <img src={template.src} crossorigin="anonymous" loading="lazy" decoding="async" alt="" class="pic" class:drawn style:aspect-ratio="{template.w} / {template.h}" onload={() => (drawn = true)} />
{:else}
  <canvas bind:this={canvas} class="pic" class:drawn style:aspect-ratio="{template.w} / {template.h}" aria-hidden="true"></canvas>
{/if}

<style>
  .pic { display: block; width: 100%; background: var(--ewo-fill-2); opacity: 0.6; transition: opacity 200ms ease; }
  .drawn { opacity: 1; }
</style>
