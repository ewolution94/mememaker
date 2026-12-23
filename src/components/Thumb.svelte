<!-- A template in the gallery: its drawing with the example joke on it, drawn once it's near the screen. -->
<script lang="ts">
  import type { Template } from '../../shared/templates.mjs';
  import { fromTemplate } from '../lib/doc.ts';
  import { render } from '../lib/files.ts';
  import { locale } from '../lib/i18n.svelte.ts';

  let { template }: { template: Template } = $props();
  let canvas: HTMLCanvasElement;
  let near = $state(false);
  let drawn = $state(false);

  $effect(() => {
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
    if (!near) return;
    const texts = template.example[locale()];
    let stale = false;
    const width = Math.min(720, Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2)));
    if (!width) return;
    void render(fromTemplate(template, texts), width).then((done) => {
      if (stale) return;
      canvas.width = done.width;
      canvas.height = done.height;
      canvas.getContext('2d')!.drawImage(done, 0, 0);
      drawn = true;
    });
    return () => (stale = true);
  });
</script>

<canvas bind:this={canvas} class:drawn style:aspect-ratio="{template.w} / {template.h}" aria-hidden="true"></canvas>

<style>
  canvas { display: block; width: 100%; background: var(--ewo-fill-2); opacity: 0.6; transition: opacity 200ms ease; }
  .drawn { opacity: 1; }
</style>
