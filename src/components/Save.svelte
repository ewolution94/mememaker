<!--
  The finished meme. The file is made as the sheet opens, so Share and Copy act within the tap itself
  (iOS asks for that), and what's shown is the very file that goes out.
-->
<script lang="ts">
  import Copy from '@lucide/svelte/icons/copy';
  import Down from '@lucide/svelte/icons/download';
  import Share from '@lucide/svelte/icons/share';
  import { ed } from '../lib/editor.svelte.ts';
  import { download, exportFile, type Format } from '../lib/files.ts';
  import { locale, t } from '../lib/i18n.svelte.ts';
  import { say } from '../lib/say.ts';

  let { open = $bindable(false) }: { open?: boolean } = $props();
  const KEY = 'mememaker:format';
  let format = $state<Format>((() => {
    try {
      return localStorage.getItem(KEY) === 'jpg' ? 'jpg' : 'png';
    } catch {
      return 'png';
    }
  })());
  let shown = $state(false);
  let made = $state.raw<{ file: File; src: string; w: number; h: number } | null>(null);

  const touch = matchMedia('(hover: none)').matches;
  const canShare = $derived(!!made && !!navigator.canShare?.({ files: [made.file] }));
  // Copying takes a PNG only, and not every browser writes pictures.
  const canCopy = $derived(format === 'png' && typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write);
  const someEmpty = $derived(ed.texts.some((l) => !l.text.trim()));

  $effect(() => {
    if (!open) return;
    shown = true;
    const doc = ed.doc, as = format;
    let stale = false, src = '';
    void exportFile(doc, as).then(
      (done) => {
        if (stale) return;
        src = URL.createObjectURL(done.file);
        made = { ...done, src };
      },
      () => {
        if (stale) return;
        say(t('say.failed'), { tone: 'bad' });
        open = false;
      },
    );
    return () => {
      stale = true;
      // Kept a little: the picture stays in view while the sheet slides away.
      if (src) setTimeout(() => URL.revokeObjectURL(src), 1000);
    };
  });

  function pick(next: Format) {
    if (next === format) return;
    made = null;
    format = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {}
  }
  function done() {
    open = false;
    ed.selected = null;
    ed.party++;
  }
  async function share() {
    if (!made) return;
    try {
      await navigator.share({ files: [made.file] });
      done();
    } catch (e) {
      if ((e as Error).name !== 'AbortError') save();
    }
  }
  function save() {
    if (!made) return;
    download(made.file);
    say(t('say.saved'), { tone: 'ok' });
    done();
  }
  async function copy() {
    if (!made) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': made.file })]);
      say(t('say.copied'), { tone: 'ok' });
      done();
    } catch {
      say(t('say.noCopy'), { tone: 'bad', duration: 5000 });
    }
  }
  const weight = (bytes: number) => (bytes < 1e6 ? `${Math.round(bytes / 1e3)} KB` : `${(bytes / 1e6).toLocaleString(locale(), { maximumFractionDigits: 1 })} MB`);
</script>

<ewo-sheet {open} label={t('save.title')} oncancel={() => (open = false)} onclose={() => ((shown = false), (made = null), (open = false))}>
  <span slot="heading">{t('save.title')}</span>
  {#if shown}
    <div class="save">
      <div class="shot">
        {#if made}<img src={made.src} alt={t('save.alt')} />{:else}<p role="status">{t('save.working')}</p>{/if}
      </div>
      {#if someEmpty}<p class="note">{t('save.empty')}</p>{/if}
      <div class="line">
        <ewo-segmented size="sm" label={t('save.format')} value={format} onchange={(e: CustomEvent<{ value: string }>) => e.detail?.value && pick(e.detail.value as Format)}><option value="png">PNG</option><option value="jpg">JPG</option></ewo-segmented>
        <span class="ewo-mono facts">{#if made}{made.w} × {made.h} · {weight(made.file.size)}{/if}</span>
      </div>
      <div class="acts">
        {#if touch && canShare}
          <ewo-button size="lg" variant="primary" stretch disabled={!made} onclick={share}><Share slot="start" size={18} />{t('save.share')}</ewo-button>
        {:else}
          <ewo-button size="lg" variant="primary" stretch disabled={!made} onclick={save}><Down slot="start" size={18} />{t('save.file')}</ewo-button>
        {/if}
        {#if canCopy}<ewo-button size="lg" disabled={!made} onclick={copy}><Copy slot="start" size={17} />{t('save.copy')}</ewo-button>{/if}
      </div>
    </div>
  {/if}
</ewo-sheet>

<style>
  .save { display: grid; gap: 0.9rem; padding-bottom: 0.5rem; }
  .shot { display: grid; place-items: center; height: min(46dvh, 420px); border-radius: var(--ewo-r-sm); background: var(--ewo-fill-2); padding: 10px; color: var(--ewo-fg-2); }
  img { display: block; max-width: 100%; max-height: calc(min(46dvh, 420px) - 20px); }
  .line { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
  .facts { font-size: var(--ewo-text-xs); color: var(--ewo-fg-2); }
  .note { color: var(--ewo-fg-2); font-size: var(--ewo-text-sm); }
  .acts { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0.6rem; }
</style>
