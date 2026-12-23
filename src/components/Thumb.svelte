<!-- A template among all of them: the plain picture, which everybody knows without an example. -->
<script lang="ts">
  import type { Template } from '../../shared/templates.mjs';

  let { template }: { template: Template } = $props();
  let there = $state(false);
</script>

<img src={template.src} crossorigin="anonymous" loading="lazy" decoding="async" alt="" class="pic" class:there style:aspect-ratio="{template.w} / {template.h}" onload={() => (there = true)} />

<style>
  .pic { display: block; width: 100%; background: var(--dock-2); opacity: 0.6; transition: opacity 0.2s; }
  .there { opacity: 1; }
</style>
