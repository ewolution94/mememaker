// The themes: what a look is made of in code. The colours, faces and shapes are in src/looks.css under the
// same names. No DOM here, so the tests load it as it is.

export type LookId = 'candy' | 'stickers' | 'marshmallow' | 'newspaper' | 'computer';

export interface Look {
  id: LookId;
  name: { en: string; de: string };
  /** The colours that take turns as the cards go by. One means it stays. */
  colours: string[];
  /** The page behind the deck: the card's own colour, or one that stays. */
  ground: { light: string | null; dark: string | null };
}

/** The first one is what everybody starts with. */
export const LOOKS: Look[] = [
  { id: 'candy', name: { en: 'Candy', de: 'Bonbon' }, colours: ['#ff6b3d', '#5cc3ff', '#ffc81f', '#ff7eb6', '#3ddc97', '#b79bff'], ground: { light: null, dark: null } },
  { id: 'stickers', name: { en: 'Stickers', de: 'Sticker' }, colours: ['#dd1f66', '#1f66d6', '#0b7f55', '#7a45e0', '#bf4600'], ground: { light: '#ffd02e', dark: '#241130' } },
  { id: 'marshmallow', name: { en: 'Marshmallow', de: 'Marshmallow' }, colours: ['#ffc9de', '#c6e4ff', '#ffe9a8', '#c4f0d8', '#dccfff'], ground: { light: null, dark: null } },
  { id: 'newspaper', name: { en: 'Newspaper', de: 'Zeitung' }, colours: ['#cc2217'], ground: { light: '#f3eee2', dark: '#1b1814' } },
  { id: 'computer', name: { en: 'Old computer', de: 'Alter Rechner' }, colours: ['#d01b62'], ground: { light: '#0a7571', dark: '#073937' } },
];
export const lookFor = (id: unknown): Look => LOOKS.find((l) => l.id === id) ?? LOOKS[0];

/** A colour sunk into near-black: the ground a coloured card stands on in the dark. */
export function sunk(hex: string, share = 0.17): string {
  const under = [0x10, 0x0e, 0x12];
  return `#${under.map((u, i) => Math.round(u + (parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) - u) * share).toString(16).padStart(2, '0')).join('')}`;
}

/** What the page wears while the nth card is on top. */
export function dress(look: Look, n: number, dark: boolean): { colour: string; ground: string } {
  const count = look.colours.length;
  const colour = look.colours[((n % count) + count) % count];
  return { colour, ground: (dark ? look.ground.dark : look.ground.light) ?? (dark ? sunk(colour) : colour) };
}
