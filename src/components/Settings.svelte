<!-- Settings, the family's way: Folio's sheet, General first (language, light or dark), then the app's own themes, the keys, privacy, feedback. -->
<script lang="ts">
  import type { Language, Theme } from '../lib/defaults.ts';
  import { deck } from '../lib/deck.svelte.ts';
  import { language, locale, setLanguage, t } from '../lib/i18n.svelte.ts';
  import { look } from '../lib/look.svelte.ts';
  import { dress, LOOKS, type LookId } from '../lib/looks.ts';
  import { theme } from '../lib/theme.svelte.ts';

  let { open = $bindable(false) }: { open?: boolean } = $props();
  const touchOnly = matchMedia('(hover: none)').matches;
  const cmd = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl';

  // The content stays until the sheet's `close`, which fires after its exit animation.
  let shown = $state(false);
  $effect(() => {
    if (open) shown = true;
  });

  function keys(e: KeyboardEvent) {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    const next = LOOKS[(LOOKS.findIndex((l) => l.id === look.id) + by + LOOKS.length) % LOOKS.length].id;
    look.set(next);
    (e.currentTarget as HTMLElement).querySelector<HTMLElement>(`[data-look="${next}"]`)?.focus();
  }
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
    <section>
      <h3 class="label" id="looks">{t('settings.look')}</h3>
      <!-- Each option wears its own theme: the page's rules hang on [data-look], wherever it stands. -->
      <!-- svelte-ignore a11y_interactive_supports_focus -->
      <div class="looks" role="radiogroup" aria-labelledby="looks" onkeydown={keys}>
        {#each LOOKS as l (l.id)}
          {@const on = look.id === l.id}
          <button type="button" role="radio" aria-checked={on} tabindex={on ? 0 : -1} data-look={l.id} onclick={() => look.set(l.id as LookId)}>
            <span class="mini" style:--c={dress(l, 0, theme.resolved === 'dark').colour} style:--g={dress(l, 0, theme.resolved === 'dark').ground} aria-hidden="true">
              <i style:background={l.colours[2 % l.colours.length]}></i><i style:background={l.colours[1 % l.colours.length]}></i><i><b>Aa</b></i><u></u>
            </span>
            <span class="what">{l.name[locale()]}</span>
          </button>
        {/each}
      </div>
      <ewo-switch row class="boxes" checked={deck.boxes} onchange={(e: CustomEvent<{ checked: boolean }>) => deck.showBoxes(e.detail.checked)}>
        {t('settings.boxes')}<span slot="hint">{t('settings.boxesHint')}</span>
      </ewo-switch>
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
  .boxes { margin-top: 0.5rem; }
  .looks { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 10px; }
  .looks button { display: grid; gap: 7px; min-width: 0; padding: 0; border: 0; background: none; color: inherit; }
  .looks button:focus-visible { outline: none; }
  .mini { position: relative; display: grid; place-items: center; height: 92px; overflow: hidden; border-radius: 14px; background: var(--pattern), var(--g); outline: 3px solid transparent; outline-offset: 2px; box-shadow: inset 0 0 0 1px var(--ewo-line); }
  [aria-checked='true'] .mini { outline-color: var(--ewo-fg); }
  .looks button:focus-visible .mini { outline: 3px dashed var(--ewo-fg); }
  .mini i { position: absolute; top: 13px; width: 50px; height: 50px; border: min(3px, var(--bw)) solid var(--line); border-radius: min(9px, var(--r)); background: #fff; box-shadow: var(--bevel); }
  .mini i:nth-child(1) { rotate: 12deg; translate: 9px 2px; }
  .mini i:nth-child(2) { rotate: -10deg; translate: -9px 3px; }
  .mini i:nth-child(3) { display: grid; place-items: center; background: #fff; color: #141414; }
  .mini b { font: 400 calc(1.05rem * var(--size)) / 1 var(--display); text-transform: none; }
  .mini u { position: absolute; bottom: 9px; width: 44px; height: 13px; border: 2px solid var(--line); border-radius: var(--r-p); background: var(--btn); }
  .what { font-weight: 700; font-size: 0.875rem; text-align: center; }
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
