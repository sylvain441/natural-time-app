// description: Draws the year of the second home hero on two canvases: the plate and its buttons, and the waves on the wall behind. No clock of its own: ask it for a day.
import { smoothstep as smooth } from '@/utils/color';

import { TAU, clamp, lerp, mix, css, SHADE, WALL, PLATE, FACE, WHITE, RAINBOW, FALL_X as X, FALL_Y as Y, disc, slope, cast, SLIT, MOON_WIDTH as W, WIDTH, X0, R0, shape, trace } from '@/components/spiralPlate';

const FORM = shape(), { moons: MOONS, moonHeight: H, outline: OUTLINE } = FORM;
export { WIDTH, X0 };
export const HEIGHT = FORM.height, Y0 = FORM.y0, MARGIN = 1.6; // the margin holds the shadow of the plate; the CSS knows these figures
const DROP = 0.52, OFF = 2 * W + 0.95; // the drop, and where it lets go
const DAYS = FORM.days.map(d => ({ ...d, far: Math.hypot(d.x - X0, d.y - Y0) - R0 }));

// THE YEAR, in days. A day starts whether or not the button before it is down: they overlap.
export const PACE = 11.5; // days in a second
const PRESS = 16, TRAIL = 46; // for a button to go in, for its colour to go out
// After the 364th: the drop swells, leaves the plate, lands, has filled the circle and sends a white wave; then the rainbow opens and crosses the page
const SWELL = 12, FALL = 19, LAND = 27, WAVE = 42, OPEN = 59, CROSSING = 27;
export const CYCLE = 364 + OPEN + CROSSING;
const OUTWARD = 1, LEAP = 9; // out of the hole, then one jump. No bounce: it would read as a second wave
const SPEED = 1 / (0.8 * CROSSING); // of a wave: it is off the page before it is over

function halo(ctx, x, y, from, to, strength) {
  const g = ctx.createRadialGradient(x, y, from, x, y, to);
  g.addColorStop(0, css(SHADE, strength)); g.addColorStop(1, css(SHADE, 0)); disc(ctx, x, y, to, g);
}

// WAVES. `x, y` is the centre of the circle, `u` a unit in pixels, `reach` how far the wave goes, in units.
function whiteWave(ctx, age, x, y, u, reach) {
  const p = (age - WAVE) / CROSSING;
  if (p <= 0 || p >= 1) return null;
  const far = reach * u, front = far * Math.min(1, (age - WAVE) * SPEED), wide = Math.min(front, 20 * u) + 1, strength = 0.6 * (1 - smooth(0.4, 1, p));
  const g = ctx.createRadialGradient(x, y, 0, x, y, far), N = 90;
  for (let i = 0; i <= N; i += 1) { // bright at its crest, and it fades slowly behind
    const back = (front - i / N * far) / wide;
    g.addColorStop(i / N, css(WHITE, strength * (back < 0 ? 1 - smooth(0, 0.45, -back) : back < 1 ? (1 - back) ** 1.9 : 0)));
  }
  return g;
}
function rainbowWave(ctx, age, x, y, u, reach) { // the rings of the circle go away from its centre, wider and softer
  const p = (age - OPEN) / CROSSING;
  if (p < 0 || p >= 1) return null;
  const far = (reach + 3) * u, front = (R0 + reach * (age - OPEN) * SPEED) * u, wide = u * lerp(R0 / 7, 1.15, smooth(0, 0.3, p));
  const soft = smooth(0, 0.16, p), strength = 1 - smooth(0.3, 0.8, p), inner = front - 7 * wide, at = r => clamp(r / far);
  const g = ctx.createRadialGradient(x, y, 0, x, y, far);
  g.addColorStop(at(inner - 2.2 * wide * soft), css(RAINBOW[6], inner > 1 ? 0 : strength));
  for (let j = 6; j >= 0; j -= 1) {
    g.addColorStop(at(front - (j + 1 - 0.5 * soft) * wide), css(RAINBOW[j], strength));
    g.addColorStop(at(front - (j + 0.5 * soft) * wide), css(RAINBOW[j], strength));
  }
  g.addColorStop(at(front + 0.7 * wide * soft), css(RAINBOW[0], 0));
  return g;
}
// On the wall the same rainbow is a haze: pale, very wide, and no colour has an edge. Its front stays that of the rings, which throws the buttons.
function rainbowHaze(ctx, age, x, y, u, reach) {
  const p = (age - OPEN) / CROSSING;
  if (p < 0 || p >= 1) return null;
  const wide = u * lerp(1, 5.6, smooth(0, 0.55, p)), front = (R0 + reach * (age - OPEN) * SPEED) * u + 1.5 * wide, far = (reach + 14) * u, N = 80;
  const strength = 0.78 * smooth(0, 0.12, p) * (1 - smooth(0.35, 1, p));
  const g = ctx.createRadialGradient(x, y, 0, x, y, far);
  for (let i = 0; i <= N; i += 1) {
    const band = clamp((front - i / N * far) / (8.5 * wide)) * 8.5 - 0.75, j = Math.max(0, Math.min(6, band)), k = Math.min(5, Math.floor(j)); // from the red, outside, to the violet
    const tone = mix(mix(RAINBOW[k], RAINBOW[k + 1], smooth(0, 1, j - k)), WHITE, 0.5);
    g.addColorStop(i / N, css(tone, strength * smooth(-0.75, 1.6, band) * (1 - smooth(4.6, 7.75, band))));
  }
  return g;
}
// How far a wave goes, for a wall of this size around this centre
export const reachOf = (x, y, width, height, u) => 1.35 / u * Math.max(Math.hypot(x, y), Math.hypot(x, height - y), Math.hypot(width - x, y), Math.hypot(width - x, height - y));

export function createWall(canvas) {
  const ctx = canvas.getContext('2d');
  let place = null, blank = true;
  return {
    resize(width, height, x, y, u) { canvas.width = width; canvas.height = height; place = [x, y, u, reachOf(x, y, width, height, u)]; blank = true; },
    draw(day) {
      if (!place) return;
      const fills = [whiteWave(ctx, day - 364, ...place), rainbowHaze(ctx, day - 364, ...place)].filter(Boolean);
      if (!fills.length && blank) return; // almost all the year
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const fill of fills) { ctx.fillStyle = fill; ctx.fillRect(0, 0, canvas.width, canvas.height); }
      blank = !fills.length;
    },
  };
}

const STEPS = 36; // images of a button between out and in

export function createPlate(canvas) {
  const ctx = canvas.getContext('2d');
  let u = 0, o = 0, cell = 0, reach = 1, sprites = null, plate = null, still = null, hollow = null, edge = null;
  const at = (x, y) => [o + x * u, o + y * u];
  const layer = (width, height, draw) => { const c = document.createElement('canvas'); c.width = width; c.height = height; draw(c.getContext('2d')); return c; };
  const strip = (n, draw) => layer(cell * n, cell, k => { for (let i = 0; i < n; i += 1) draw(k, (i + 0.5) * cell, cell / 2, i); });

  // Every state of a button is drawn once. Afterwards the images are only stamped.
  // The button itself is soft. What it throws is not: one small lamp, up on the right, so every shadow has an edge.
  function paintSprites() {
    const r = 0.395 * u;
    const face = (k, x, y, tone, light, low, up) => { // a button and its soft hollow
      disc(k, x - r * 0.07 * up, y + r * 0.11 * up, r, css(mix(tone, SHADE, 0.30)));
      disc(k, x, y, r, slope(k, x, y, r, light, css(mix(tone, SHADE, 0.08))));
      disc(k, x, y, r * 0.8, slope(k, x, y, r * 0.8, css(mix(tone, SHADE, 0.17)), low));
    };
    const hole = (k, x, y, tone, deep) => {
      disc(k, x + X * 0.09 * r, y + Y * 0.09 * r, r * 1.01, css(WHITE, 0.95)); // its lit lip
      k.save(); k.beginPath(); k.arc(x, y, r, 0, TAU); k.clip();
      disc(k, x, y, r + 1, css(mix(tone, SHADE, 0.55))); disc(k, x + X * deep * r, y + Y * deep * r, r, css(tone)); // the side of the lamp stays in the dark
      k.restore();
    };
    sprites = {
      depths: strip(STEPS + 1, (k, x, y, step) => { // a button goes in: its shadow shortens, then the hole takes its place
        const down = step / STEPS, open = smooth(0.45, 1, down), up = 1 - smooth(0, 0.7, down), tone = mix(FACE, SHADE, 0.25 * down);
        if (up > 0.02) cast(k, x, y, r, 0.50 * up, 0.38);
        if (open < 1) face(k, x, y, tone, css(mix(WHITE, SHADE, 0.25 * down)), css(mix(WHITE, SHADE, 0.25 * down)), up);
        if (open > 0) { k.globalAlpha = open; hole(k, x, y, WALL, 0.27 * open); k.globalAlpha = 1; }
      }),
      holes: strip(8, (k, x, y, i) => hole(k, x, y, RAINBOW[i] || '#D9EEF0', 0.27)), // the colour of a day in its hole; the last one is the pale tint it goes out through
      caps: strip(7, (k, x, y, i) => {
        disc(k, x, y, r, slope(k, x, y, r, css(mix(RAINBOW[i], WHITE, 0.30)), css(mix(RAINBOW[i], SHADE, 0.10))));
        disc(k, x, y, r * 0.8, slope(k, x, y, r * 0.8, css(mix(RAINBOW[i], SHADE, 0.16)), css(mix(RAINBOW[i], WHITE, 0.16))));
      }),
      body: strip(1, (k, x, y) => face(k, x, y, FACE, WHITE, WHITE, 1)),
    };
  }

  function paintPlate() {
    const [x, y] = at(X0, Y0), { width, height } = canvas;
    hollow = new Path2D(); hollow.arc(x, y, R0 * u, 0, TAU);
    plate = layer(width, height, k => {
      const line = trace(OUTLINE, at, 0.5 * u);
      k.save();
      k.shadowColor = css(SHADE, 0.38); k.shadowBlur = 0.12 * u; k.shadowOffsetX = -0.18 * u; k.shadowOffsetY = 0.24 * u;
      k.fillStyle = PLATE; k.fill(line);
      k.restore();
      k.strokeStyle = css(WHITE, 0.7); k.lineWidth = Math.max(1, u * 0.04); k.stroke(line);
    });
    edge = layer(width, height, k => { // the shadow the edge of the circle throws inside it
      const outside = new Path2D(); outside.rect(0, 0, width, height); outside.addPath(hollow);
      k.clip(hollow); k.translate(-u * 0.17, u * 0.23); k.fillStyle = css(SHADE, 0.46); k.fill(outside, 'evenodd');
    });
    still = layer(width, height, k => { circle(k, 0); k.drawImage(plate, 0, 0); });
  }

  // The drop has landed: it spreads, white at first, and the seven colours open from its heart until they take the whole circle
  function spread(k, age) {
    const [x, y] = at(X0, Y0), since = age - LAND, long = WAVE - 1 - LAND;
    if (since < 0) return;
    const lobe = a => Math.sin(2 * a + 0.6 + since * 0.10) + 0.6 * Math.sin(3 * a - 1.1 - since * 0.08); // barely out of round
    for (let j = -1; j < 7; j += 1) {
      const white = j < 0, late = white ? 0 : 1.2 + j * 0.55, t = clamp((since - late) / (long - late));
      if (!white && t <= 0) break;
      const size = lerp(white ? DROP / R0 * 0.9 : 0, white ? 1.08 : 1 - j / 7, 1 - (1 - t) ** 2.2), alive = 0.035 * Math.sin(Math.PI * clamp(t * 1.02) ** 0.7);
      k.beginPath();
      for (let i = 0; i <= 90; i += 1) {
        const a = i / 90 * TAU, r = R0 * u * size * (1 + alive * lobe(a));
        k[i ? 'lineTo' : 'moveTo'](x + r * Math.cos(a), y + r * Math.sin(a));
      }
      k.closePath(); k.fillStyle = white ? WHITE : RAINBOW[j]; k.fill();
    }
  }
  function circle(k, age) {
    const [x, y] = at(X0, Y0);
    disc(k, x - u * 0.035, y + u * 0.05, R0 * u, css(WHITE, 0.5)); // its lit lip
    k.fillStyle = css(mix('#93D0DD', SHADE, 0.2)); k.fill(hollow);
    if (age >= LAND) {
      k.save(); k.clip(hollow);
      if (age < OPEN) spread(k, Math.min(age, WAVE));
      else { const wave = rainbowWave(k, age, x, y, u, reach); if (wave) { k.fillStyle = wave; k.fill(hollow); } }
      k.restore();
    }
    k.globalAlpha = 1 - 0.55 * smooth(LAND, LAND + 8, age) * (1 - smooth(OPEN, OPEN + 5, age)); // lighter on the colours, or the red turns brown
    k.drawImage(edge, 0, 0);
    k.globalAlpha = 1;
  }

  // The plate swells at the end of the 13th moon, its neck gets thinner, and the drop lets go
  const heldAt = t => lerp(2 * W - DROP - 0.05, OFF, smooth(0, 1, t));
  function neck(age) {
    const t = clamp((age - SWELL) / (FALL - SWELL)), back = clamp((age - FALL) / 2.5);
    if (t <= 0 || back >= 1) return null;
    const q = new Path2D(), x = 2 * W - 0.04, p = (a, b) => at(a, Y0 + b);
    if (t < 1) {
      const go = smooth(0, 1, t), bx = heldAt(t), foot = lerp(0.95, 0.62, go), thin = DROP * 0.98 * (1 - smooth(0.45, 1, t)) + 0.02, middle = lerp(x, bx, 0.5);
      q.moveTo(...p(x, -foot));
      q.bezierCurveTo(...p(x + 0.04, -foot * 0.6), ...p(middle - 0.16, -thin), ...p(middle, -thin));
      q.bezierCurveTo(...p(middle + 0.16, -thin), ...p(bx - DROP * 0.5, -DROP * 0.99), ...p(bx, -DROP));
      q.arc(...p(bx, 0), DROP * u, -Math.PI / 2, Math.PI / 2);
      q.bezierCurveTo(...p(bx - DROP * 0.5, DROP * 0.99), ...p(middle + 0.16, thin), ...p(middle, thin));
      q.bezierCurveTo(...p(middle - 0.16, thin), ...p(x + 0.04, foot * 0.6), ...p(x, foot));
    } else {
      const bump = 0.66 * (1 - back) ** 2 * Math.cos(back * 5);
      if (bump <= 0) return null;
      q.moveTo(...p(x, -0.62));
      q.bezierCurveTo(...p(x + 0.03, -0.3), ...p(x + bump, -0.1), ...p(x + bump, 0));
      q.bezierCurveTo(...p(x + bump, 0.1), ...p(x + 0.03, 0.3), ...p(x, 0.62));
    }
    q.closePath(); return q;
  }
  function drop(age) {
    const held = clamp((age - SWELL) / (FALL - SWELL));
    if (held < 0.4 || age >= LAND) return;
    const t = clamp((age - FALL) / (LAND - FALL)), z = 4 * t * (1 - t), wobble = 0.12 * Math.sin(t * 16) * (1 - t) ** 2;
    const [x, y] = at(held < 1 ? heldAt(held) : lerp(OFF, X0, t), Y0 - 0.10 * z), r = DROP * u * (1 + 0.45 * z);
    if (held === 1) halo(ctx, x - u * (0.12 + 0.5 * z), y + u * (0.16 + 0.75 * z), r * 0.92, r * 1.08, 0.40 - 0.10 * z);
    ctx.save();
    ctx.globalAlpha = smooth(0.4, 1, held); // its own light comes while it is still held
    ctx.translate(x, y); ctx.scale(1 + wobble, 1 - wobble);
    disc(ctx, 0, 0, r, slope(ctx, 0, 0, r, WHITE, css(mix(FACE, SHADE, 0.17))));
    disc(ctx, r * 0.10, -r * 0.12, r * 0.72, slope(ctx, 0, 0, r, WHITE, css(mix(FACE, SHADE, 0.06))));
    ctx.restore();
  }

  function put(sprite, column, day, alpha, size = 1, dx = 0, dy = 0) {
    if (alpha < 0.01) return;
    const edge = cell * size;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(sprite, column * cell, 0, cell, cell, o + (day.x + dx) * u - edge / 2, o + (day.y + dy) * u - edge / 2, edge, edge);
  }
  function button(i, day, out) { // on the plate, or in it. `out` is how far the wave has thrown it, 0 to 1
    const { depths, holes } = sprites, age = day - i, d = DAYS[i], down = smooth(0, PRESS, age) * (1 - out);
    const color = smooth(PRESS * 0.35, PRESS * 0.95, age) * (1 - clamp((age - PRESS) / TRAIL)) ** 1.8 * down;
    put(depths, Math.round(down * STEPS), d, 1);
    put(holes, 7, d, 2.6 * color * (1 - color)); // through a pale tint rather than through grey
    put(holes, d.color, d, color);
  }
  function restore(x, y, width, height) { // a part of the plate without its buttons
    const [left, top] = at(x, y).map(Math.round), [right, bottom] = at(x + width, y + height).map(Math.round);
    ctx.clearRect(left, top, right - left, bottom - top);
    ctx.drawImage(still, left, top, right - left, bottom - top, left, top, right - left, bottom - top);
  }

  function drawYear(day) { // only the moons where something moves
    MOONS.forEach((moon, m) => {
      const first = m * 28;
      if (day < first || day > first + 28 + PRESS + TRAIL + 6) return;
      restore(moon.x, moon.y, W, H);
      for (let i = first; i < first + 28; i += 1) button(i, day, 0);
      ctx.globalAlpha = 1;
    });
    const age = day - 364;
    if (age < SWELL || age > WAVE + 6) return;
    const [left, top] = at(2 * W - 0.2, H), goo = neck(age);
    ctx.save();
    ctx.beginPath(); ctx.rect(Math.round(left), Math.round(top), Math.round((W + 0.2) * u), Math.round((H + SLIT) * u)); ctx.clip();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    circle(ctx, age);
    if (goo) {
      ctx.save();
      ctx.shadowColor = css(SHADE, 0.38); ctx.shadowBlur = 0.12 * u; ctx.shadowOffsetX = -0.18 * u; ctx.shadowOffsetY = 0.24 * u;
      ctx.fillStyle = PLATE; ctx.fill(goo);
      ctx.restore();
    }
    ctx.drawImage(plate, 0, 0);
    if (goo) { ctx.fillStyle = PLATE; ctx.fill(goo); }
    drop(age);
    ctx.restore();
  }

  function drawAll(day) {
    const age = day - 364, flying = [];
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    circle(ctx, age); ctx.drawImage(plate, 0, 0);
    DAYS.forEach((d, i) => { // each button goes when the edge of the rainbow gets to it
      const since = age - OPEN - d.far / (reach * SPEED), t = (since - OUTWARD) / LEAP, z = t > 0 && t < 1 ? 4 * t * (1 - t) : 0;
      if (z > 0.004) flying.push([z, d, t]); else button(i, day, clamp(since / OUTWARD));
    });
    flying.sort((a, b) => a[0] - b[0]); // towards us: it grows, takes its colour, and its shadow goes away from it
    for (const [z, d] of flying) put(sprites.depths, STEPS, d, smooth(0, 0.12, z));
    const thrown = new Path2D(); // one shadow for all of them: sharp shadows laid over one another would draw dark stripes
    for (const [z, d, t] of flying) {
      const foot = smooth(0, 0.5, t), [x, y] = at(d.x - 0.12 * foot - 0.34 * z, d.y + 0.16 * foot + 0.50 * z), r = 0.395 * u * (1 + 0.42 * z);
      thrown.moveTo(x + r, y); thrown.arc(x, y, r, 0, TAU);
    }
    ctx.globalAlpha = 1; ctx.fillStyle = css(SHADE, 0.32); ctx.fill(thrown);
    for (const [z, d] of flying) {
      put(sprites.body, 0, d, 1, 1 + 0.42 * z, 0, -0.12 * z);
      put(sprites.caps, d.color, d, smooth(0, 0.62, z), 1 + 0.42 * z, 0, -0.12 * z);
    }
    ctx.globalAlpha = 1;
  }

  return {
    resize(unit, howFar) {
      u = unit; o = Math.round(MARGIN * u); cell = Math.ceil(1.7 * u); reach = howFar;
      canvas.width = Math.round((WIDTH + 2 * MARGIN) * u); canvas.height = Math.round((HEIGHT + 2 * MARGIN) * u);
      paintSprites(); paintPlate();
    },
    draw(day, whole) {
      if (!sprites) return;
      if (day >= 364 && day < 364 + OPEN && whole) { drawAll(day); drawYear(day); } else if (whole || day >= 364 + OPEN) drawAll(day); else drawYear(day);
    },
  };
}
