export type SlotKind = 'classic' | 'caption' | 'label' | 'note' | 'sign' | 'patch';
export interface Slot { kind: SlotKind; x: number; y: number; w: number; h: number; turn: number }
export interface Template {
  id: string;
  w: number;
  h: number;
  name: { en: string; de: string };
  words: string;
  slots: Slot[];
  /** A joke per slot, on the drawn ones. */
  example?: { en: string[]; de: string[] };
  /** An original: where its picture is, and how wide that is in pixels. */
  src?: string;
  px?: number;
}
export const TEMPLATES: Template[];
export const ORIGINALS: Template[];
export function template(id: string): Template | undefined;
