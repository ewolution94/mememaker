// The language: the one picked in Settings, else Dashboard's default, else the browser's. `t()` in a
// template updates when it changes. The words are in strings.ts.

import { readConfig } from '../../vendor/ewo/elements/config-client.js';
import { themeShift } from '../../vendor/ewo/elements/theme-shift.js';
import { languageFor, type Language, type Locale } from './defaults.ts';
import { translate, type Key } from './strings.ts';

const KEY = 'ewo:lang';

function detect(): Locale {
  for (const tag of navigator.languages?.length ? navigator.languages : [navigator.language]) {
    const base = tag?.toLowerCase().split('-')[0];
    if (base === 'de' || base === 'en') return base;
  }
  return 'en';
}
function load(): Language {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'de' || v === 'en' ? v : 'system';
  } catch {
    return 'system';
  }
}

let system = $state<Locale>(detect());
let picked = $state<Language>(load());
addEventListener('languagechange', () => (system = detect()));

const wanted = (pick: Language) => languageFor(pick, readConfig().lang, system);
export const locale = (): Locale => wanted(picked);
export const language = () => picked;

/** The page follows under Folio's veil, unless the words on screen stay the same. */
export function setLanguage(next: Language) {
  if (next === picked) return;
  try {
    if (next === 'system') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, next);
  } catch {}
  if (wanted(next) === locale()) picked = next;
  else themeShift(() => (picked = next));
}

$effect.root(() => {
  $effect(() => {
    document.documentElement.lang = locale();
  });
});

export const t = (key: Key, params?: Record<string, string | number>) => translate(locale(), key, params);
