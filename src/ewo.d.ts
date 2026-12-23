// Svelte typings for the shared elements in vendor/ewo (Folio's @ewo/elements), and for the feedback
// button, which Dashboard's /_f defines at run time.
/// <reference path="../vendor/ewo/elements/svelte.d.ts" />
import 'svelte/elements';
declare module 'svelte/elements' {
  export interface SvelteHTMLElements {
    'ewo-feedback': HTMLAttributes<HTMLElement>;
  }
}
