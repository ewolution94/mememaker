// Production server: the built page on Folio's shared server (vendor/ewo/server), which brings the
// headers, the Census and feedback forwarders and Dashboard's defaults (public/ewo.config.json). Mememaker has
// no routes of its own: every meme is made and kept in the browser. No dependencies.
//
//   PORT=8080 HOST=0.0.0.0 node server/server.mjs
//
// The environment variables are in the README.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { serve } from '../vendor/ewo/server/serve.mjs';

// The original templates come straight from imgflip; the worker (public/sw.js) fetches them, hence connect-src.
const IMGFLIP = 'https://i.imgflip.com';

// The build writes the pre-paint script (public/boot.js) into the page; the policy names it by its hash.
const page = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
const inline = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([, code]) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`);

await serve({
  name: 'Mememaker',
  slug: 'mememaker',
  root: new URL('..', import.meta.url),
  census: process.env.MEMEMAKER_CENSUS,
  // A picture somebody picks is shown from the browser's own memory.
  csp: { 'img-src': ['blob:', IMGFLIP], 'connect-src': [IMGFLIP], 'script-src': inline },
});
