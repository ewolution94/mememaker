<!-- Settings, the family's way: Folio's sheet, General first (language, theme), then the keys, privacy, feedback. -->
<script lang="ts">
  import type { Language, Theme } from '../lib/defaults.ts';
  import { language, setLanguage, t } from '../lib/i18n.svelte.ts';
  import { theme } from '../lib/theme.svelte.ts';

  let { open = $bindable(false) }: { open?: boolean } = $props();
  const touchOnly = matchMedia('(hover: none)').matches;
  const cmd = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl';

  // The content stays until the sheet's `close`, which fires after its exit animation.
  let shown = $state(false);
  $effect(() => {
    if (open) shown = true;
  });
</script>

<ewo-sheet {open} label={t('settings.title')} oncancel={() => (open = false)} onclose={() => ((shown = false), (open = false))}>
  <span slot="heading">{t('settings.title')}</span>
  {#if shown}
    <section>
      <h3 class="label">{t('settings.general')}</h3>
      <ewo-settings-basics
        language={language()}
        theme={theme.preference}
        onlanguage-change={(e) => setLanguage(e.detail.value as Language)}
        ontheme-change={(e) => theme.set(e.detail.value as Theme)}
      ></ewo-settings-basics>
    </section>
    {#if !touchOnly}
      <section>
        <h3 class="label">{t('settings.keys')}</h3>
        <dl>
          <div><dt><kbd>{cmd}</kbd><kbd>Z</kbd> <kbd>⇧</kbd><kbd>{cmd}</kbd><kbd>Z</kbd></dt><dd>{t('keys.undo')}</dd></div>
          <div><dt><kbd>←</kbd><kbd>→</kbd><kbd>↑</kbd><kbd>↓</kbd></dt><dd>{t('keys.move')}</dd></div>
          <div><dt><kbd>⌫</kbd></dt><dd>{t('keys.remove')}</dd></div>
          <div><dt><kbd>{cmd}</kbd><kbd>D</kbd></dt><dd>{t('keys.copy')}</dd></div>
          <div><dt><kbd>{cmd}</kbd><kbd>V</kbd></dt><dd>{t('keys.paste')}</dd></div>
          <div><dt><kbd>{cmd}</kbd><kbd>S</kbd></dt><dd>{t('keys.save')}</dd></div>
        </dl>
      </section>
    {/if}
    <section>
      <h3 class="label">{t('settings.privacy')}</h3>
      <p>{t('settings.privacyText')}</p>
      <p>{t('settings.art')}</p>
    </section>
    <!-- Bugs and ideas, to Dashboard; shows nothing until /_f has defined it. -->
    <section class="feedback"><ewo-feedback></ewo-feedback></section>
  {/if}
</ewo-sheet>

<style>
  section { display: grid; gap: 0.75rem; padding-block: 0.25rem 1.1rem; }
  section + section { padding-top: 1.1rem; border-top: 1px solid var(--ewo-line); }
  .feedback:has(ewo-feedback:not(:defined)) { display: none; }
  p { color: var(--ewo-fg-2); line-height: 1.55; }
  dl { display: grid; gap: 0.45rem; margin: 0; }
  dl > div { display: grid; grid-template-columns: 8.5rem 1fr; align-items: center; gap: 0.75rem; }
  dt { display: flex; gap: 0.2rem; }
  dd { margin: 0; color: var(--ewo-fg-2); }
  kbd {
    display: inline-grid; place-items: center; min-width: 1.5rem; height: 1.5rem; padding: 0 0.3rem;
    border: 1px solid var(--ewo-line-strong); border-radius: 6px;
    font-family: var(--ewo-mono); font-size: 0.72rem; color: var(--ewo-fg-2);
  }
</style>
