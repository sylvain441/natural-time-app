// description: What the spirals share, on the home page and on the page of the 13 moons: the colours, the light, the geometry of the plate and its outline.
export const TAU = 2 * Math.PI;
export const clamp = v => Math.max(0, Math.min(1, v)), lerp = (a, b, t) => a + (b - a) * t;
const channels = c => Array.isArray(c) ? c : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const to = channels(b); return channels(a).map((v, i) => lerp(v, to[i], t)); };
export const css = (color, alpha = 1) => { const [r, g, b] = channels(color); return `rgba(${r | 0}, ${g | 0}, ${b | 0}, ${alpha})`; };

export const SHADE = '#0D3442', WALL = '#86CAD8', PLATE = '#F4F2E9', FACE = '#FBF9F1', WHITE = '#FFFFFF', INK = '#14262E';
export const RAINBOW = ['#DB5145', '#E88B3C', '#F0C043', '#69AE68', '#3F97C4', '#4B5BA6', '#8860A6'];

export function disc(ctx, x, y, r, fill) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = fill; ctx.fill(); }
// One small lamp, up on the right as on the clock: what it lights slopes from there, and every shadow falls the other way
export const FALL_X = -0.6, FALL_Y = 0.8;
// strong: of the shadows, against those of the lamp. lip: how much the edge of a hole shines. night: 0 by day, 1 when the wall is dark
export const LAMP = { x: FALL_X, y: FALL_Y, strong: 1, lip: 1, night: 0 };
export function slope(ctx, x, y, r, from, to, { x: fx, y: fy } = LAMP) {
  const g = ctx.createLinearGradient(x - r * fx, y - r * fy, x + r * fx, y + r * fy);
  g.addColorStop(0, from); g.addColorStop(1, to); return g;
}
export function cast(ctx, x, y, r, long, strength, light = LAMP) { // what a button of radius r throws on the plate: sharp, a little less so on its rim
  ctx.lineCap = 'round';
  for (const [grow, part] of [[0.05, 0.3], [0, 0.4], [-0.05, 0.3]]) {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + light.x * long * r, y + light.y * long * r + 0.01);
    ctx.lineWidth = 2 * r * (1 + grow); ctx.strokeStyle = css(SHADE, strength * light.strong * part); ctx.stroke();
  }
}

// THE PLATE. One unit is the distance between two days. A moon is 7 by 4, with a little air around it, and above it a row for its name if it has one.
// The slit pushes the end of the spiral down: the 13th moon keeps the same air all around, the 11th shares what is left.
export const AIR = 0.42, SLIT = 0.42, MOON_WIDTH = 7 + 2 * AIR, WIDTH = 4 * MOON_WIDTH;
export const X0 = 2.5 * MOON_WIDTH, R0 = 1.34; // the Rainbow Day: a circle hollowed in the wall, tied to nothing
export function shape(name = 0) {
  const W = MOON_WIDTH, H = 4 + 2 * AIR + name, S = H + SLIT;
  const moons = [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [1, 1]]
    .map(([column, row]) => ({ x: column * W, y: row * H + (column < 2 && row === 1 ? SLIT : column === 0 && row === 2 ? SLIT / 2 : 0) }));
  return {
    name, moons, moonHeight: H, height: 4 * H, y0: S + H / 2,
    outline: [[0, 0], [4 * W, 0], [4 * W, 4 * H], [0, 4 * H], [0, S], [2 * W, S], [2 * W, S + H], [W, S + H], [W, 3 * H], [3 * W, 3 * H], [3 * W, H], [0, H]],
    days: moons.flatMap(moon => Array.from({ length: 28 }, (_, i) => ({ x: moon.x + AIR + i % 7 + 0.5, y: moon.y + AIR + name + Math.floor(i / 7) + 0.5, color: i % 7 }))),
    hole: { x: W, y: S + H, width: 2 * W, height: 3 * H - S - H }, // free, under the 13th moon: the page writes the date there
  };
}
export function trace(outline, at, radius) { // the outline as a path with round corners
  const line = new Path2D(), n = outline.length;
  outline.forEach(([x, y], i) => {
    const [ax, ay] = outline[(i + n - 1) % n], [bx, by] = outline[(i + 1) % n];
    if (!i) line.moveTo(...at((x + ax) / 2, (y + ay) / 2));
    line.arcTo(...at(x, y), ...at((x + bx) / 2, (y + by) / 2), radius);
  });
  line.closePath(); return line;
}
