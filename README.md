# Mememaker

A meme maker that runs on the device: pick one of the well-known templates or bring a picture, write the punch line, save
it. No account, no watermark, nothing uploaded. Phone first, good on a
desktop; English and German; light and dark; installable, and it works offline with every template seen once.

## How it works

**213 templates, loaded from imgflip** (`shared/originals.mjs`): their usual names, and where the text goes on
each. The first 97 are its most used of late 2026, the rest were on that list in earlier years. The pictures
belong to their owners and are never in this repo or on our server: the browser asks `i.imgflip.com` for them,
and the page with all of them and the editor link back, which its terms ask for. imgflip sees the visitor's IP address and
which pictures were loaded; the settings say so. The service worker keeps each picture once it has been seen.

**Any other template by its link** (`src/lib/imgflip.ts`): paste a link to imgflip into the search. The number in
it is the picture's file name in base 36, so nobody has to be asked for it. One of ours opens with its text
places, any other as a picture of your own, kept on the device.

**20 stickers of our own**: `tools/kit.mjs` is the drawing kit, `tools/art.mjs` writes them as SVG (`npm run art`).

**A meme is data** (`src/lib/doc.ts`): a picture that is always 1000 units wide, white space above or below
it, and layers (text, pictures and stickers, ink). A doc is never changed in place, so undo is a list of
docs (`src/lib/editor.svelte.ts`).

**The deck** (`src/components/Deck.svelte`): the home is one card on top of the pile, dealt from the templates
or from the memes kept here; only the cards near the top are on the page. `/all` shows and searches every
template. The page wears the top card's colour, and so does the tile behind the cat in the header
(`Mark.svelte`, `public/cat.svg`); on a home screen and in the tab the tile is cream. Below 900 px the deck is a
pile: a swipe to either side throws the card off, and the button brings back what was on top before. From 900 px
it's a row with neighbours, and a swipe or an arrow key goes that way.

**Favourites** (`src/lib/favourites.svelte.ts`): a heart beside the name and on `/all` puts a template on a pile of
its own, the latest first, kept in this browser. The text boxes on the cards can be switched off in the settings.

**Five themes** (`src/looks.css`, `src/lib/looks.ts`): Candy, Stickers, Marshmallow, Newspaper and Old computer,
each light and dark, picked in the settings and applied by `public/boot.js` before first paint. A theme is a set
of tokens; `tests/looks.test.mjs` keeps the three files in step and measures the contrast. A new one is a line
in `looks.ts`, a block in `looks.css` and its ground in `boot.js`.

**What you see is the file.** One function (`src/lib/draw.ts`) draws the editor, the kept memes' thumbnails and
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
node ../folio/e2e/run.mjs mememaker   # the checks every app shares (damaged saves, offline, widths …); local only
npm run art        # after changing tools/art.mjs or tools/kit.mjs
npm run check:originals   # asks imgflip whether every template is still there
npm run og         # after `npm run build`, when the link preview should change
```

A new template: its line in `shared/originals.mjs`, the slots in per cent of the picture.

## Deploy (NAS)

A push to `release` builds `ghcr.io/ewolution94/mememaker:latest` (CI first), and Watchtower pulls it into the
stack from `deploy/portainer-stack.yml`.

| Variable | Default | |
|---|---|---|
| `PORT` | `8080` | The NAS stack sets its own from the port registry |
| `HOST` | `0.0.0.0` | |
| `MEMEMAKER_CENSUS` | – | Census's ingest address; without it nothing is counted |
| `DASHBOARD_URL` | – | Dashboard's port for the apps: the family's defaults and the feedback button |

## Layout

```
shared/      templates and stickers as data
tools/       the drawing kit, the drawings, the link preview
src/lib/     the model, drawing, storage, export, texts
src/components/  the deck, all templates, the editor with its stage and composer, sheets
server/      the production server (on vendor/ewo/server)
vendor/ewo/  Folio's tokens, elements, fonts and server: change them in Folio, then vendor again
tests/       unit tests; tests/e2e in real browsers
```
