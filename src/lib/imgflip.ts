// A link to imgflip, read without asking anyone: which picture it means. imgflip numbers its templates, and a
// picture's file name is that number in base 36, so the link alone names the file.

/** The file's name without its ending, or the template's name when the link carries no number; null for any other text. */
export type Linked = { file: string } | { name: string };

export function linked(text: string): Linked | null {
  const m = /^(?:https?:\/\/)?(?:(?:www|i)\.)?imgflip\.com\/([^?#\s]+)/i.exec(text.trim());
  if (!m) return null;
  const path = m[1].split('/').filter(Boolean);
  const picture = /^([a-z0-9]+)\.(?:jpe?g|png)$/i.exec(path.at(-1) ?? '');
  if (picture) return { file: picture[1].toLowerCase() };
  const [kind, which] = path;
  if (/^i$/i.test(kind) && /^[a-z0-9]+$/i.test(which ?? '')) return { file: which.toLowerCase() };
  if (!/^(meme|memetemplate|memegenerator)$/i.test(kind) || !which) return null;
  if (/^\d{1,15}$/.test(which)) return { file: Number(which).toString(36) };
  return { name: decodeURIComponent(which.replace(/%(?![0-9a-f]{2})/gi, '')).replaceAll('-', ' ') };
}
