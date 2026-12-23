export type SlotKind = 'classic' | 'caption' | 'label' | 'note' | 'sign';
export interface Slot { kind: SlotKind; x: number; y: number; w: number; h: number; turn: number }
export interface Template {
  id: string;
  w: number;
  h: number;
  name: { en: string; de: string };
  words: string;
  slots: Slot[];
  example: { en: string[]; de: string[] };
}
export const TEMPLATES: Template[];
export function template(id: string): Template | undefined;
