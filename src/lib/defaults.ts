// The order a family setting is decided in (Dashboard, plans/dashboard.md in the workspace): this
// device's own choice, then Dashboard's default, then the built-in one. public/boot.js does the same
// before first paint. No Svelte and no DOM here, so the tests load it as it is.

export type Theme = 'system' | 'light' | 'dark';
export type Language = 'system' | 'de' | 'en';
export type Locale = 'de' | 'en';

export const themeFor = (own: Theme, dashboard: unknown): Theme =>
  own !== 'system' ? own : dashboard === 'light' || dashboard === 'dark' ? dashboard : 'system';

export const languageFor = (own: Language, dashboard: unknown, detected: Locale): Locale =>
  own !== 'system' ? own : dashboard === 'de' || dashboard === 'en' ? dashboard : detected;
