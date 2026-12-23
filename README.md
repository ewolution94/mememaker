# Pointe

A meme maker that runs on the device: pick one of the well-known templates or bring a picture, write the punch line
(in German: the *Pointe*), save it. No account, no watermark, nothing uploaded. Phone first, good on a
desktop; English and German; light and dark; installable, and it works offline with every template seen once.

## How it works

**97 originals, loaded from imgflip** (`shared/originals.mjs`): their usual names, and where the text goes on
each. The pictures belong to their owners and are never in this repo or on our server: the browser asks
`i.imgflip.com` for them, which its public list allows, and the gallery and the editor link back, which its
terms ask for. imgflip sees the visitor's IP address and which pictures were loaded; the settings say so. The
service worker keeps each picture once it has been seen. `npm run check:originals` asks whether all are still
there.

**25 templates of our own**, after the originals: the same well-known formats, drawn for Pointe, with a cast of their own: a goose, a cat, a capybara, a pigeon and the bean people. `tools/kit.mjs` is
the drawing kit, `tools/art.mjs` writes every template and sticker as SVG (`npm run art`), and
`shared/templates.mjs` holds each one's text slots, names, search words and example joke.

**A meme is data** (`src/lib/doc.ts`): a picture that is always 1000 units wide, white space above or below
it, and layers (text, pictures and stickers, ink). A doc is never changed in place, so undo is a list of
docs (`src/lib/editor.svelte.ts`).

**What you see is the file.** One function (`src/lib/draw.ts`) draws the editor, the gallery's thumbnails and
the export. Text is as large as its box allows, in whole words (`src/lib/fit.ts`). The export is a PNG or a
JPG, 1000 to 2400 px wide and at most 4096 px tall. On a phone it goes to the share sheet.

**Kept on the device** (`src/lib/store.ts`): each meme saves itself to IndexedDB as it's made. Pictures are
stored as plain bytes, because WebKit refuses a `Blob` there in a private window. Imported pictures are
re-encoded, which also drops a photo's location. A kept meme's address is `/edit#<id>`; the part behind the
`#` never reaches a server.

**The server** (`server/server.mjs`) is Folio's shared one and only hands out the page. It also forwards the
visit counts to Census and the feedback button to Dashboard. The pre-paint script (`public/boot.js`) is
written into the page by the build and allowed by its hash.

## Run it

```bash
npm install
npm run dev        # http://localhost:8310
npm run check      # types
npm run build && npm test
npm run test:e2e   # Chromium and WebKit against the production server; local only, before a push
npm run art        # after changing tools/art.mjs or tools/kit.mjs
npm run check:originals   # asks imgflip whether every original is still there
npm run og         # after `npm run build`, when the link preview should change
```

A new original: its line in `shared/originals.mjs`, the slots in per cent of the picture.
A new drawn template: draw it in `tools/art.mjs`, add its slots and jokes to `shared/templates.mjs`, `npm run art`.
The tests check that the two agree.

## Deploy (NAS)

A push to `release` builds `ghcr.io/ewolution94/pointe:latest` (CI first), and Watchtower pulls it into the
stack from `deploy/portainer-stack.yml`.

| Variable | Default | |
|---|---|---|
| `PORT` | `8080` | The NAS stack sets its own from the port registry |
| `HOST` | `0.0.0.0` | |
| `POINTE_CENSUS` | – | Census's ingest address; without it nothing is counted |
| `DASHBOARD_URL` | – | Dashboard's port for the apps: the family's defaults and the feedback button |

## Layout

```
shared/      templates and stickers as data
tools/       the drawing kit, the drawings, the link preview
src/lib/     the model, drawing, storage, export, texts
src/components/  gallery, editor, stage, panels, sheets
server/      the production server (on vendor/ewo/server)
vendor/ewo/  Folio's tokens, elements, fonts and server: change them in Folio, then vendor again
tests/       unit tests; tests/e2e in real browsers
```
