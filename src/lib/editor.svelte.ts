// The meme being made: the doc, what's selected, the tool in hand, and the way back through its changes.
// A doc is never changed in place, so the history is a list of docs that share what didn't change.

import { blank, isBox, isText, newId, scaled, texts, type BoxLayer, type Doc, type InkLayer, type Layer, type TextLayer, type TextStyle } from './doc.ts';

/** 'select' is the resting state: the texts are written. 'look' is a phone's own, a wide screen always shows it. */
export type Tool = 'select' | 'look' | 'sticker' | 'draw' | 'space';

class Editor {
  doc = $state.raw<Doc>(blank());
  selected = $state<string | null>(null);
  tool = $state<Tool>('select');
  pen = $state({ colour: '#e8321f', width: 14 });
  past = $state.raw<Doc[]>([]);
  future = $state.raw<Doc[]>([]);
  /** Set by `write` to put the cursor in a text's field; the field clears it. */
  focus = $state<string | null>(null);
  /** Goes up each time a meme is saved, shared or copied: the stickers fly. */
  party = $state(0);
  #key = '';
  #at = 0;

  layer = $derived(this.doc.layers.find((l) => l.id === this.selected));
  box = $derived(isBox(this.layer) ? this.layer : undefined);
  /** The text last held, for the phone's one field while nothing is selected. */
  #held = $state<string | null>(null);
  texts = $derived(texts(this.doc));
  /** Whose look the panel shows and changes: the selected text's, or all of them when nothing is selected. */
  looked = $derived<TextLayer[]>(isText(this.box) ? [this.box] : this.box ? [] : this.texts);
  /** The text the phone's field writes: the selected one, else the last one, else the first. */
  writing = $derived<TextLayer | undefined>(isText(this.box) ? this.box : (this.texts.find((l) => l.id === this.#held) ?? this.texts[0]));
  hasInk = $derived(this.doc.layers.some((l) => l.kind === 'ink'));

  /** Holds a text without putting the cursor anywhere. */
  hold(id: string) {
    this.selected = this.#held = id;
  }
  /** Puts the cursor in a text's field. */
  write(id: string) {
    this.hold(id);
    this.tool = 'select';
    this.focus = id;
  }

  open(doc: Doc) {
    this.doc = doc;
    this.selected = this.#held = null;
    this.tool = 'select';
    this.past = [];
    this.future = [];
    this.#key = '';
  }

  /**
   * One change. Changes with the same key in quick succession are one step back: typing in a field, a
   * slider being dragged. A gesture's key starts with "g" and holds however long the finger rests.
   */
  set(next: Doc, key = '') {
    const now = performance.now();
    const same = !!key && key === this.#key && (key[0] === 'g' || now - this.#at < 1000);
    if (!same) this.past = [...this.past.slice(-119), this.doc];
    this.#key = key;
    this.#at = now;
    this.future = [];
    this.doc = { ...next, updated: Date.now() };
  }

  patch(id: string, part: Partial<Layer>, key = '') {
    this.set({ ...this.doc, layers: this.doc.layers.map((l) => (l.id === id ? ({ ...l, ...part } as Layer) : l)) }, key && `${key}:${id}`);
  }

  /** Changes the look of every text in `looked`. */
  restyle(part: Partial<TextStyle>, key = '') {
    this.each((l) => ({ style: { ...l.style, ...part } }), key);
  }
  each(change: (l: TextLayer) => Partial<TextLayer>, key = '') {
    const ids = new Set(this.looked.map((l) => l.id));
    this.set({ ...this.doc, layers: this.doc.layers.map((l) => (isText(l) && ids.has(l.id) ? { ...l, ...change(l) } : l)) }, key && `${key}:${this.selected ?? 'all'}`);
  }

  add(layer: Layer, select = true) {
    this.set({ ...this.doc, layers: [...this.doc.layers, layer] });
    if (select) {
      this.tool = 'select';
      this.selected = layer.id;
    }
  }

  remove(id: string) {
    this.set({ ...this.doc, layers: this.doc.layers.filter((l) => l.id !== id) });
    if (this.selected === id) this.selected = null;
  }

  duplicate(id: string) {
    const l = this.doc.layers.find((x) => x.id === id);
    if (!isBox(l)) return;
    this.add({ ...l, id: newId(), x: l.x + 30, y: l.y + 30 } as BoxLayer);
  }

  /** To the front or the back of everything. */
  stack(id: string, front: boolean) {
    const l = this.doc.layers.find((x) => x.id === id);
    if (!l) return;
    const rest = this.doc.layers.filter((x) => x.id !== id);
    this.set({ ...this.doc, layers: front ? [...rest, l] : [l, ...rest] });
  }

  nudge(dx: number, dy: number) {
    const l = this.box;
    if (l) this.patch(l.id, { x: l.x + dx, y: l.y + dy }, 'nudge');
  }

  pinch(base: BoxLayer, k: number, turn: number, key: string) {
    this.patch(base.id, { ...scaled(base, k), turn } as Partial<Layer>, key);
  }

  startInk(x: number, y: number): string {
    const ink: InkLayer = { id: newId(), kind: 'ink', colour: this.pen.colour, width: this.pen.width, points: [x, y] };
    this.set({ ...this.doc, layers: [...this.doc.layers, ink] }, `g-ink:${ink.id}`);
    return ink.id;
  }
  moveInk(id: string, more: number[]) {
    const l = this.doc.layers.find((x) => x.id === id);
    if (l?.kind === 'ink') this.patch(id, { points: [...l.points, ...more] }, 'g-ink');
  }
  clearInk() {
    this.set({ ...this.doc, layers: this.doc.layers.filter((l) => l.kind !== 'ink') });
  }

  undo() {
    const prev = this.past.at(-1);
    if (!prev) return;
    this.past = this.past.slice(0, -1);
    this.future = [this.doc, ...this.future];
    this.#show(prev);
  }
  redo() {
    const next = this.future[0];
    if (!next) return;
    this.future = this.future.slice(1);
    this.past = [...this.past, this.doc];
    this.#show(next);
  }
  #show(doc: Doc) {
    this.#key = '';
    // A new time, so the step back is kept on the device too.
    this.doc = { ...doc, updated: Date.now() };
    if (this.selected && !doc.layers.some((l) => l.id === this.selected)) this.selected = null;
  }

  /** What's been written, for "is there anything to fill in". */
  get written() {
    return this.doc.layers.some((l) => isText(l) && l.text.trim());
  }
}
export const ed = new Editor();
