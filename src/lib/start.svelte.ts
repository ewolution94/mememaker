// The ways a meme starts besides a template: a picture of one's own, a link to one on imgflip, or nothing.
import { TEMPLATES } from '../../shared/templates.mjs';
import { fromPicture, type Doc } from './doc.ts';
import { importLinked, importPicture, thumbOf, type Imported } from './files.ts';
import { linked } from './imgflip.ts';
import { t } from './i18n.svelte.ts';
import { router } from './router.svelte.ts';
import { say } from './say.ts';
import { find } from './search.ts';
import { putDraft } from './store.ts';
import type { Key } from './strings.ts';

let busy = $state(false);
export const isBusy = () => busy;

export async function start(doc: Doc) {
  const kept = { ...doc, updated: Date.now() };
  try {
    await putDraft({ id: kept.id, doc: kept, thumb: await thumbOf(kept).catch(() => null), updated: kept.updated });
  } catch {
    say(t('say.full'), { tone: 'bad', duration: 6000 });
  }
  router.go(`/edit#${kept.id}`);
}

async function take(read: () => Promise<Imported>, unreadable: Key) {
  if (busy) return;
  busy = true;
  try {
    const pic = await read();
    if (pic.gif) say(t('say.still'));
    await start(fromPicture(pic.id, pic.w, pic.h));
  } catch {
    say(t(unreadable), { tone: 'bad', duration: 5000 });
  } finally {
    busy = false;
  }
}
export const takeFile = (file: File | undefined) => file && take(() => importPicture(file), 'say.unreadable');

/** A link to imgflip opens what it means: one of our templates with its text places, or the bare picture. */
export function follow(text: string): boolean {
  const link = linked(text);
  if (!link) return false;
  const known = 'file' in link ? TEMPLATES.find((x) => x.src.split('/').pop()!.split('.')[0] === link.file) : find(TEMPLATES, link.name)[0];
  if (known) router.go(`/t/${known.id}`);
  else if ('file' in link) void take(() => importLinked(link.file), 'say.noLink');
  else say(t('say.noLink'), { tone: 'bad', duration: 6000 });
  return true;
}

/** A plain click opens inside the app; with ⌘ or Ctrl the browser does what it always does. */
export function open(e: MouseEvent, path: string) {
  if (e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  router.go(path);
}
