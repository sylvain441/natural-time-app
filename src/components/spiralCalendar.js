// description: Draws the plate of the 13 moons page on a canvas: the whole year, or one moon alone with its numbers. Still by itself: ask it for a day.
import { smoothstep as smooth } from '@/utils/color';
import { TAU, clamp, lerp, mix, css, SHADE, WALL, PLATE, FACE, WHITE, INK, RAINBOW, LAMP, disc, slope, cast, AIR, MOON_WIDTH as W, WIDTH, X0, R0, trace } from '@/components/spiralPlate';

export const MARGIN = 1.6; // holds the shadow of the plate
export const PAIR = 1.72; // half the way between the two Rainbow Days of a year of 366
const DEEP = ['#DB5145', '#E07E2B', '#E2AB22', '#57A057', ...RAINBOW.slice(4)]; // where white numbers are read on them
const STEPS = 24; // images of a button between level and raised
const GLOW = '#A9DDE8'; // what the plate gives to the wall at night
const LARGER = 1.18; // today, and the day shown

/** @param {boolean} alone one moon, with its numbers and its arrows, instead of the year */
export function createCalendar(canvas, form, alone = false) {
  const ctx = canvas.getContext('2d'), { moons, moonHeight: H, name } = form, days = alone ? form.days.slice(0, 28) : form.days, tones = alone ? DEEP : RAINBOW;
  const CX = alone ? W / 2 : X0, CY = alone ? H / 2 + 0.36 : form.y0, CR = alone ? 1.62 : R0, numbers = new Map();
  let wall = WALL, light = LAMP, u = 0, o = 0, r = 0, cell = 0, sprites = null, plate = null;
  const at = (x, y) => [o + x * u, o + y * u];
  const layer = (width, height, draw) => { const c = document.createElement('canvas'); c.width = width; c.height = height; draw(c.getContext('2d')); return c; };
  const strip = (n, draw) => layer(cell * n, cell, k => { for (let i = 0; i < n; i += 1) draw(k, (i + 0.5) * cell, cell / 2, i); });

  // Raised, a day to come; sunk, a day lived; raised in its colour, the day shown. Today alone is a little clock, wherever we look from
  const paintSprites = () => ({
    raised: strip(STEPS + 1, (k, x, y, step) => {
      const up = step / STEPS;
      if (up > 0.02) cast(k, x, y, r, 0.36 * up, 0.24, light);
      disc(k, x, y, r, css(mix(PLATE, SHADE, lerp(0.20, 0.14, up)))); // the edge of the button, or the slit around it when it is level
      disc(k, x - light.x * 0.035 * r * up, y - light.y * 0.035 * r * up, r * 0.965, slope(k, x, y, r, css(mix(PLATE, WHITE, up)), css(mix(PLATE, mix(FACE, SHADE, 0.04), up)), light));
      disc(k, x, y, r * 0.76, slope(k, x, y, r * 0.76, css(mix(PLATE, mix(FACE, SHADE, 0.075), up)), css(mix(PLATE, WHITE, up)), light));
    }),
    sunk: strip(8, (k, x, y, i) => { // seven colours, then the wall
      const tone = tones[i] || wall;
      disc(k, x + light.x * 0.06 * r, y + light.y * 0.06 * r, r, css(WHITE, 0.85 * light.lip));
      k.save(); k.beginPath(); k.arc(x, y, r, 0, TAU); k.clip();
      disc(k, x, y, r + 1, css(mix(tone, mix(SHADE, '#000000', light.night), 0.34 + 0.3 * light.night))); { const deep = 0.17 * r; disc(k, x + light.x * deep, y + light.y * deep, r, css(tone)); }
      k.restore();
    }),
    chosen: strip(7, (k, x, y, i) => {
      const size = r * LARGER;
      cast(k, x, y, size, 0.30, 0.26, light);
      disc(k, x, y, size, css(mix(tones[i], SHADE, 0.16)));
      disc(k, x - light.x * 0.035 * size, y - light.y * 0.035 * size, size * 0.965, slope(k, x, y, size, css(mix(tones[i], WHITE, 0.22)), tones[i], light));
      disc(k, x, y, size * 0.76, slope(k, x, y, size * 0.76, css(mix(tones[i], SHADE, 0.08)), css(mix(tones[i], WHITE, 0.10)), light));
    }),
  });
  const paintPlate = () => layer(canvas.width, canvas.height, k => {
    const line = trace(alone ? [[0, 0], [W, 0], [W, H], [0, H]] : form.outline, at, 0.5 * u), far = alone ? 0.6 : 1; // alone it is larger, not thicker
    const side = 0.06 * u * far, thrown = 0.3 * u * far;
    // A dark shadow by day. A dark wall cannot show it: at night a light one takes over, on the same side
    for (const [tone, strength, blur] of [[SHADE, 0.28 * light.strong * (1 - light.night), 0.14], [GLOW, 0.34 * light.night, 0.3]]) {
      if (strength < 0.01) continue;
      k.save(); k.shadowColor = css(tone, strength); k.shadowBlur = blur * u * far; k.shadowOffsetX = thrown * light.x; k.shadowOffsetY = thrown * light.y;
      k.fillStyle = PLATE; k.fill(line); k.restore();
    }
    // Its thickness: the side away from the light in the shade, the side of the light on its edge
    k.save(); k.translate(light.x * side, light.y * side); k.fillStyle = css(mix(PLATE, SHADE, 0.34)); k.fill(line); k.restore();
    k.fillStyle = PLATE; k.fill(line);
    k.save(); k.clip(line); k.translate(light.x * side * 0.55, light.y * side * 0.55); k.lineWidth = side; k.strokeStyle = css(WHITE, 0.9); k.stroke(line); k.restore();
  });

  function put(sprite, column, day, alpha) {
    if (alpha < 0.01) return;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(sprite, column * cell, 0, cell, cell, o + day.x * u - cell / 2, o + day.y * u - cell / 2, cell, cell);
  }
  function number(text, color, day, size = 1) {
    if (!numbers.has(text + color)) numbers.set(text + color, layer(cell, cell, k => {
      k.font = `${color === '#fff' ? 600 : 500} ${0.33 * u}px Poppins, sans-serif`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillStyle = color;
      k.fillText(text, cell / 2, cell / 2 + 0.02 * u);
    }));
    const edge = cell * size; ctx.drawImage(numbers.get(text + color), o + day.x * u - edge / 2, o + day.y * u - edge / 2, edge, edge);
  }

  // Today is a dial, and has no number: the part of it already gone in its colour, from 0° at the bottom, the way the hand turns
  function clock(day, time, way) {
    const [x, y] = at(day.x, day.y), tone = tones[day.color], size = r * LARGER, end = TAU / 4 + way * time / 360 * TAU, gone = new Path2D();
    gone.moveTo(x, y); gone.arc(x, y, size, TAU / 4, end, way < 0); gone.closePath();
    ctx.save(); ctx.globalAlpha = 1;
    cast(ctx, x, y, size, 0.30, 0.26, light);
    disc(ctx, x, y, size, css(mix(tone, WHITE, 0.74)));
    ctx.fillStyle = css(tone); ctx.fill(gone);
    ctx.beginPath(); ctx.arc(x, y, size * 0.95, 0, TAU); ctx.lineWidth = size * 0.1; ctx.strokeStyle = css(tone); ctx.stroke();
    ctx.lineCap = 'round'; ctx.lineWidth = size * 0.17; ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(end) * size * 0.66, y + Math.sin(end) * size * 0.66); ctx.stroke();
    disc(ctx, x, y, size * 0.16, INK);
    ctx.restore();
  }

  function rainbow(shift, lit) { // a circle hollowed in the wall. On its day, the seven colours, the red outside
    const [x, y] = at(CX + shift, CY), size = CR * u, hollow = new Path2D(), outside = new Path2D();
    disc(ctx, x + light.x * u * 0.06, y + light.y * u * 0.06, size, css(WHITE, 0.5 * light.lip + 0.1 * light.night)); // its lit lip. Faint at night: around a dark circle it would be a moon
    hollow.arc(x, y, size, 0, TAU); outside.rect(0, 0, canvas.width, canvas.height); outside.addPath(hollow);
    ctx.save(); ctx.clip(hollow);
    // By day its bottom is in the shade; at night it is a little lighter than the wall, or it would be lost in it
    if (lit) RAINBOW.forEach((tone, i) => disc(ctx, x, y, size * (1 - i / 7), tone)); else { ctx.fillStyle = css(mix(mix(wall, SHADE, 0.16), mix(wall, WHITE, 0.07), light.night)); ctx.fill(hollow); }
    ctx.translate(light.x * 0.22 * u, light.y * 0.22 * u); ctx.fillStyle = css(mix(SHADE, '#000000', 0.9 * light.night), (lit ? 0.2 : 0.34) * light.strong + 0.55 * light.night); ctx.fill(outside, 'evenodd');
    ctx.restore();
  }
  function mark({ x, y }) { // in the small year, the moon shown stands on a paper a little darker
    const edge = 0.14; ctx.fillStyle = css(mix(PLATE, SHADE, 0.2));
    ctx.beginPath(); ctx.roundRect(...at(x + edge, y + edge), (W - 2 * edge) * u, (H - 2 * edge) * u, 0.45 * u); ctx.fill();
  }

  function label(text, { x, y }, strength) {
    const room = (W - 2 * AIR - (alone ? 2.1 : 0.2)) * u;
    ctx.font = `700 ${(alone ? 0.52 : 0.5) * u}px "Playfair Display", Georgia, serif`; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = css(INK, strength);
    ctx.fillText(text, ...at(x + AIR + 0.11, y + AIR + (alone ? 0.5 : 0.46)), room);
  }
  function arrows() { // the way to the moons beside. Drawn on the plate, they go with it
    ctx.lineWidth = 0.055 * u; ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = '#2A4B57';
    for (const [x, way] of [[W - 1.62, -1], [W - 0.68, 1]]) { ctx.beginPath(); ctx.moveTo(...at(x - 0.075 * way, 0.57)); ctx.lineTo(...at(x + 0.075 * way, 0.73)); ctx.lineTo(...at(x - 0.075 * way, 0.89)); ctx.stroke(); }
  }

  return {
    /** @param {string} behind the colour of the wall, seen through the holes @param {object} from the light, as LAMP */
    resize(unit, behind = WALL, from = LAMP) {
      wall = behind; light = from;
      u = unit; r = 0.395 * u; o = Math.round(MARGIN * u); cell = Math.ceil(1.7 * u);
      canvas.width = Math.round(((alone ? W : WIDTH) + 2 * MARGIN) * u); canvas.height = Math.round(((alone ? H : form.height) + 2 * MARGIN) * u);
      canvas.style.fontVariantNumeric = 'lining-nums'; // the canvas takes its figures from its style
      numbers.clear(); sprites = paintSprites(); plate = paintPlate();
    },
    /**
     * @param {number} cursor the day shown, from 0 to 365, with a fraction while it moves
     * @param {object} options duration of the year, moon shown (13 is out of the moons), 
     * now: today's index if it is in this year, time: of today in degrees, way the hand turns, names of the moons, title, small: the year without colours, hover and give: the button that gives way and how much
     */
    draw(cursor, { duration = 365, moon = 0, time = 180, way = 1, now = -1, names = null, title = '', small = false, isStepped = true, hover = -1, give = 0 } = {}) {
      if (!sprites) return;
      const first = alone ? moon * 28 : 0;
      ctx.globalAlpha = 1; ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!alone || moon === 13) {
        const half = duration === 366 ? (alone ? 1.77 : PAIR) : 0;
        for (let j = 0; j < duration - 364; j += 1) rainbow(j ? half : -half, cursor - (364 + j) > -0.5 || now === 364 + j);
      }
      if (alone && moon < 13 || !alone) ctx.drawImage(plate, 0, 0);
      if (alone) { if (title) label(title, moons[0], 1); if (isStepped) arrows(); if (moon === 13) return; }
      else if (name && names) moons.forEach((place, m) => label(names[m], place, m === moon ? 1 : 0.62));
      if (small && moon < 13) mark(moons[moon]);
      let shown = null, today = null;
      days.forEach((day, i) => {
        const index = first + i, age = cursor - index, here = small ? 0 : clamp(1 - Math.abs(age)), sunk = small ? clamp(age + 1) : smooth(0, 1, age);
        const up = smooth(0, 1, small ? -age : 1 - clamp(age + 1) + here * 0.6) * (index === hover ? 1 - give : 1); // under the mouse a button gives, under the finger it goes level
        const colour = small ? 0 : 1 - clamp(cursor - (Math.floor(index / 28) * 28 + 27)); // the lived days keep their colour until the moon is over
        if (sunk < 1) put(sprites.raised, Math.round(up * STEPS), day, 1);
        put(sprites.sunk, 7, day, sunk); put(sprites.sunk, day.color, day, sunk * colour);
        const text = alone ? String(i + 1).padStart(2, '0') : '';
        if (text) { ctx.globalAlpha = 1; number(text, sunk > 0.5 ? '#fff' : css(mix(FACE, SHADE, 0.72)), day); }
        if (index === now && !small) today = day;
        else if (here > 0 && (!shown || here > shown[1])) shown = [day, here, text];
      });
      if (shown) { const [day, here, text] = shown; put(sprites.chosen, day.color, day, here); if (text) number(text, '#fff', day, lerp(1, LARGER, here)); }
      if (today) clock(today, time, way);
      ctx.globalAlpha = 1;
    },
  };
}
