// Fitting text into a box: the largest letters at which the wrapped lines fit, never breaking a word
// unless even the smallest size can't hold it. `width` measures a string at 100 px, so the tests need
// no canvas.

export interface Fit { size: number; lines: string[]; step: number }

/** Words onto lines no wider than `max`. Line breaks in the text stay. */
export function wrap(text: string, max: number, width: (s: string) => number): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(/[ \t]+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (!line || width(next) <= max) line = next;
      else {
        out.push(line);
        line = word;
      }
    }
    out.push(line);
  }
  return out;
}

/** A line cut into pieces that fit, for the word that's too long at any size. */
function chop(line: string, max: number, width: (s: string) => number): string[] {
  if (width(line) <= max) return [line];
  const out: string[] = [];
  let part = '';
  for (const ch of line) {
    if (part && width(part + ch) > max) {
      out.push(part);
      part = '';
    }
    part += ch;
  }
  return [...out, part];
}

export function fit(text: string, box: { w: number; h: number }, opts: { max: number; min?: number; lead: number; width: (s: string) => number }): Fit {
  const { lead, width } = opts;
  const min = Math.min(opts.min ?? 14, opts.max);
  const at = (size: number) => wrap(text, (box.w * 100) / size, width);
  const ok = (size: number, lines: string[]) => lines.length * size * lead <= box.h && lines.every((l) => (width(l) * size) / 100 <= box.w);
  let lo = min, hi = opts.max;
  let lines = at(hi);
  if (ok(hi, lines)) return { size: hi, lines, step: hi * lead };
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    if (ok(mid, at(mid))) lo = mid;
    else hi = mid;
  }
  lines = at(lo);
  if (!ok(lo, lines)) lines = lines.flatMap((l) => chop(l, (box.w * 100) / lo, width));
  return { size: lo, lines, step: lo * lead };
}
