// Finding a template by its name or by what people call the format, in either language, accents or not.
import type { Template } from '../../shared/templates.mjs';

export const plain = (s: string) => s.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Every word typed has to begin a word of the template's; names count before synonyms. */
export function find(all: Template[], query: string): Template[] {
  const words = plain(query).split(' ').filter(Boolean);
  if (!words.length) return all;
  const has = (text: string) => words.every((w) => ` ${text}`.includes(` ${w}`));
  const byName: Template[] = [], byWord: Template[] = [];
  for (const t of all) {
    const name = plain(`${t.name.en} ${t.name.de}`);
    if (has(name)) byName.push(t);
    else if (has(`${name} ${plain(t.words)}`)) byWord.push(t);
  }
  return [...byName, ...byWord];
}
