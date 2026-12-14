// Draws the party's name in white on black. The shader reads it as "where the letters are".
const FONT = '800 expanded 200px Archivo';

export const fontReady = () => document.fonts.load(FONT, 'VOTALE');

export function drawLetters(canvas, { w, h, scale, top, bottom, side, name, edition }) {
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const c = canvas.getContext('2d');
  c.scale(scale, scale);
  c.fillStyle = '#000';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#fff';

  const room = { w: w - side * 2, h: h - top - bottom };
  const word = name.toUpperCase();
  const half = Math.ceil(word.length / 2);
  // Tall screens stack the name; wide ones run it across.
  const tall = room.w / room.h < 1.05;
  const lines = tall ? [word.slice(0, half), word.slice(half), edition.toUpperCase()] : [word];

  c.font = FONT;
  const box = lines.map((t) => c.measureText(t));
  const width = (m) => m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const cap = c.measureText('E').actualBoundingBoxAscent;
  const small = tall ? 0 : 0.26; // the edition sits beside the name like a superscript
  const extra = tall ? 0 : cap * 0.1 + c.measureText(edition.toUpperCase()).width * small;
  const lead = cap * 1.16;
  const fit = Math.min(room.w / (Math.max(...box.map(width)) + extra), room.h / (cap + lead * (lines.length - 1)));

  const tallness = (cap + lead * (lines.length - 1)) * fit;
  c.translate(side, top + (room.h - tallness) * (tall ? 0.5 : 0.56) + cap * fit);
  c.scale(fit, fit);
  lines.forEach((t, i) => c.fillText(t, box[i].actualBoundingBoxLeft, i * lead));
  if (!tall) {
    c.translate(width(box[0]) + cap * 0.1, -cap * (1 - small));
    c.scale(small, small);
    c.fillText(edition.toUpperCase(), 0, 0);
  }
}
