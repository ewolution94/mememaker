// From 900 px there is room for the deck's neighbours, and for every text field beside the meme.
const media = matchMedia('(min-width: 900px)');
let wide = $state(media.matches);
media.addEventListener('change', (e) => (wide = e.matches));
export const isWide = () => wide;
