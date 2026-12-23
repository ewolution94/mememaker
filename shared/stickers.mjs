// The stickers in the tray, in order: their drawing's size (public/stickers/<id>.svg, tools/art.mjs) and
// how wide one lands on a meme (of 1000).
export const STICKERS = [
  ['shades', 400, 150, 380, 'Pixel shades', 'Pixelbrille'],
  ['glasses', 400, 170, 340, 'Glasses', 'Brille'],
  ['laser', 400, 400, 260, 'Laser eye', 'Laserauge'],
  ['moustache', 400, 170, 300, 'Moustache', 'Schnurrbart'],
  ['crown', 400, 280, 300, 'Crown', 'Krone'],
  ['tophat', 400, 300, 340, 'Top hat', 'Zylinder'],
  ['party', 300, 400, 220, 'Party hat', 'Partyhut'],
  ['sweat', 220, 300, 110, 'Sweat', 'Schweiß'],
  ['tears', 400, 260, 280, 'Tears', 'Tränen'],
  ['anger', 300, 300, 160, 'Anger', 'Wut'],
  ['steam', 300, 240, 200, 'Steam', 'Dampf'],
  ['heart', 400, 370, 220, 'Heart', 'Herz'],
  ['sparkle', 400, 400, 200, 'Sparkle', 'Funkeln'],
  ['speech', 500, 380, 420, 'Speech bubble', 'Sprechblase'],
  ['thought', 500, 400, 420, 'Thought bubble', 'Denkblase'],
  ['arrow', 400, 260, 320, 'Arrow', 'Pfeil'],
  ['circle', 440, 340, 380, 'Red circle', 'Roter Kreis'],
  ['goose-head', 320, 320, 300, 'Goose', 'Gans'],
  ['cat-head', 360, 340, 300, 'Cat', 'Katze'],
  ['capy-head', 340, 330, 300, 'Capybara', 'Capybara'],
].map(([id, w, h, wide, en, de]) => ({ id, w, h, wide, name: { en, de } }));

export const EMOJI = ['😂', '😭', '😎', '🤔', '🙃', '😳', '🥲', '💀', '🔥', '💯', '👀', '👉', '👍', '🙏', '🤝', '🎉', '☕', '🍕', '🐟', '🚨', '📈', '📉', '⏰', '✅'];
