// The templates: the well-known pictures (originals.mjs), each with its text slots.
//
// A slot has a place in the picture and a kind:
//   classic   white with a black outline, upper case, Anton     caption   black on a light ground
//   label     a small white outlined name on somebody           note      handwriting on a sign or a board
//   sign      white on a dark or coloured ground                patch     black on white, over what the picture says

import { ORIGINALS } from './originals.mjs';

export const TEMPLATES = ORIGINALS;
export const template = (id) => TEMPLATES.find((x) => x.id === id);
