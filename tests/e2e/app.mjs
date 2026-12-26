// What Folio's runner needs to know about Mememaker (folio/e2e/README.md): the checks every app gets.
// From development/:  node folio/e2e/run.mjs mememaker [--grep words]
// The deck, the editor and saving are in run.mjs beside it, Mememaker's own from before.

/** What imgflip answers with here. */
const STAND_IN = '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="#ec3f7d"/></svg>';
const heart = (page) => page.locator('.grid li button').nth(8);

export default {
  others: [/^https:\/\/i\.imgflip\.com\//],
  context: (context) => context.route('https://i.imgflip.com/**', (r) => r.fulfill({ contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: STAND_IN })),
  align: ['header', 'main'],
  pages: [
    { name: 'deck', align: 'the deck runs over the whole screen', path: '/', ready: '.cd[data-o="0"]' },
    { name: 'all templates', path: '/all', ready: '.grid li' },
    { name: 'editor', align: 'the bar keeps the width of the meme and its panel together', path: '/t/drake-hotline-bling', ready: '.stage canvas' },
  ],
  storage: [
    {
      key: 'mememaker:favourites',
      value: ['two-buttons', 'distracted-boyfriend', 'drake-hotline-bling'],
      page: 'all templates',
      precious: true,
      save: (page) => heart(page).click(),
    },
    { key: 'mememaker:look', value: 'newspaper' },
    { key: 'ewo:theme', value: 'dark' },
  ],
  sheets: [{ name: 'settings', opener: (page) => page.locator('ewo-settings-button button').first() }],
};
