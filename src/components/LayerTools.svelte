<!-- What can be done with the selected part besides moving it. -->
<script lang="ts">
  import Copy from '@lucide/svelte/icons/copy';
  import Down from '@lucide/svelte/icons/send-to-back';
  import Flip from '@lucide/svelte/icons/flip-horizontal-2';
  import Trash from '@lucide/svelte/icons/trash-2';
  import Up from '@lucide/svelte/icons/bring-to-front';
  import type { BoxLayer } from '../lib/doc.ts';
  import { ed } from '../lib/editor.svelte.ts';
  import { t } from '../lib/i18n.svelte.ts';

  let { layer }: { layer: BoxLayer } = $props();
</script>

<div class="tools">
  {#if layer.kind === 'pic'}
    {@const flip = layer.flip}
    <ewo-button icon label={t('layer.flip')} title={t('layer.flip')} onclick={() => ed.patch(layer.id, { flip: !flip })}><Flip size={17} /></ewo-button>
  {/if}
  <ewo-button icon label={t('layer.copy')} title={t('layer.copy')} onclick={() => ed.duplicate(layer.id)}><Copy size={16} /></ewo-button>
  <ewo-button icon label={t('layer.front')} title={t('layer.front')} onclick={() => ed.stack(layer.id, true)}><Up size={17} /></ewo-button>
  <ewo-button icon label={t('layer.back')} title={t('layer.back')} onclick={() => ed.stack(layer.id, false)}><Down size={17} /></ewo-button>
  <ewo-button icon variant="danger" label={t('edit.remove')} title={t('edit.remove')} onclick={() => ed.remove(layer.id)}><Trash size={16} /></ewo-button>
</div>

<style>
  .tools { display: flex; gap: 8px; }
</style>
