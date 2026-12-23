// Asks imgflip whether every original is still there, at the size its slots are laid out on:
// `npm run check:originals`. Run it now and then; a picture that's gone leaves an empty tile.
import { ORIGINALS } from '../shared/originals.mjs';

const { data } = await (await fetch('https://api.imgflip.com/get_memes')).json();
const listed = new Map(data.memes.map((m) => [m.url, m]));
let wrong = 0, bytes = 0;
const queue = [...ORIGINALS];
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let o; (o = queue.shift()); ) {
    const res = await fetch(o.src, { method: 'HEAD', headers: { origin: 'https://mememaker.ewolution.cloud' } });
    const m = listed.get(o.src);
    const why = !res.ok ? `answers ${res.status}` : res.headers.get('access-control-allow-origin') !== '*' ? 'no longer allows a canvas' : m && (m.width !== o.px || Math.abs((1000 * m.height) / m.width - o.h) > 1) ? `is ${m.width}x${m.height} now` : '';
    bytes += Number(res.headers.get('content-length') ?? 0);
    if (why) wrong++, console.log(`${o.id}: ${why}`);
  }
}));
console.log(`${ORIGINALS.length - wrong} of ${ORIGINALS.length} fine, ${(bytes / 1e6).toFixed(1)} MB in all; ${ORIGINALS.filter((o) => !listed.has(o.src)).length} no longer among the 100 most used`);
process.exit(wrong ? 1 : 0);
