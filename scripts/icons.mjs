// description: Draws every icon of the site into public/, from one drawing told at five sizes: the clock on its wall on the 20th of April, the sun behind it at the tip of the hand. What is far is drawn thicker and with less in it. npm run icons. Needs Chrome.
import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const folder = process.env.OUT || new URL('../public/', import.meta.url).pathname;

// 1024 a side. 0 degrees at the bottom, clockwise, as on the clock
const RADIANS = Math.PI / 180, C = 512;
const SUNRISE = 76.9, MOUSTACHE = 25.7; // at 45 degrees north, from natural-time-js: the 20th of April, and the solstices
const TIME = 214;
const DAY = '#48BCE6', NIGHT = '#19222C', GOLD = '#FFD21F', INK = '#1A1917', DIAL = '#FDFCF9', SHADE = '#4A3516';

const at = (angle, r) => [C - r * Math.sin(angle * RADIANS), C + r * Math.cos(angle * RADIANS)].map(v => v.toFixed(1)).join(' ');
const arc = (from, to, r, color, width) => `<path d="M${at(from, r)}A${r} ${r} 0 ${+(to - from > 180)} 1 ${at(to, r)}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const disc = (r, fill, x = C, y = C, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${more}/>`;

/**
 * @param {object} size radius of the clock; ring: its width; gold: half the width of a golden mark, in degrees; holes: [how many, from, to, radius] of a moustache, or strokes: [from, to, width, opacity] where a hole would be less than a pixel; axis: [half its length, width] of the equinoxes;
 * hand: [length, width, hub]; sun: [how far its centre is, radius]; drop: how far the clock is from the wall, 0 without a shadow
 * @param {string} tile 'round': its own round corners. 'full': to the edges, for the systems that cut it themselves
 */
function icon({ radius, ring, gold, holes, strokes, axis, hand, sun, drop }, tile = 'round') {
	const middle = radius - ring / 2, shadow = (r, x, y, strength, blur) => disc(r, SHADE, x, y, ` opacity="${strength}" filter="url(#${blur})"`);
	const [sunX, sunY] = sun ? at(TIME, sun[0]).split(' ').map(Number) : [];
	const rows = holes ? [1, -1].flatMap(sx => [1, -1].flatMap(sy => Array.from({ length: holes[0] }, (_, i) => {
		const r = holes[1] + (holes[2] - holes[1]) * i / (holes[0] - 1);
		return disc(holes[3], INK, (C + sx * r * Math.cos(MOUSTACHE * RADIANS)).toFixed(1), (C + sy * r * Math.sin(MOUSTACHE * RADIANS)).toFixed(1));
	}))).join('') : '';
	const whiskers = strokes ? `<path class="whiskers" d="${[MOUSTACHE, -MOUSTACHE, 180 - MOUSTACHE, 180 + MOUSTACHE].map(angle => `M${at(angle + 90, strokes[0])}L${at(angle + 90, strokes[1])}`).join('')}" stroke="${INK}" stroke-width="${strokes[2]}" opacity="${strokes[3]}" stroke-linecap="round"/>` : '';
	const [length, width, hub] = hand, needle = color => `<path d="M${C} ${C}L${at(TIME, length)}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>${disc(hub, color)}`;
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><defs>
<radialGradient id="wall" cx=".78" cy=".12" r="1.1"><stop offset="0" stop-color="#FFFCF3"/><stop offset=".6" stop-color="#F1EADC"/><stop offset="1" stop-color="#E0D5C1"/></radialGradient>
<radialGradient id="sun" cx=".7" cy=".25" r="1"><stop offset="0" stop-color="#FFDF4A"/><stop offset="1" stop-color="#FBC615"/></radialGradient>
<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${drop * 0.75}"/></filter><filter id="near" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${drop * 0.28}"/></filter>
<clipPath id="tile"><rect width="1024" height="1024" rx="${tile === 'round' ? 230 : 0}"/></clipPath></defs>
<g clip-path="url(#tile)"><rect width="1024" height="1024" fill="url(#wall)"/>
${sun ? `${drop ? shadow(sun[1], sunX - drop * 0.45, sunY + drop * 0.57, 0.36, 'soft') : ''}${disc(sun[1], 'url(#sun)', sunX, sunY)}` : ''}
${drop ? shadow(radius, C - drop * 0.86, C + drop * 1.08, 0.42, 'soft') : ''}
${arc(-SUNRISE + gold - 0.4, SUNRISE - gold + 0.4, middle, NIGHT, ring)}${arc(SUNRISE + gold, 360 - SUNRISE - gold, middle, DAY, ring)}${arc(SUNRISE - gold, SUNRISE + gold, middle, GOLD, ring)}${arc(360 - SUNRISE - gold, 360 - SUNRISE + gold, middle, GOLD, ring)}
${disc(radius - ring + 1, DIAL)}${rows}${whiskers}${axis ? `<path d="M${C - axis[0]} ${C}H${C + axis[0]}" stroke="${INK}" stroke-width="${axis[1]}" stroke-linecap="round"/>` : ''}
${drop ? `<g transform="translate(${-drop * 0.4} ${drop * 0.52})" opacity=".28" filter="url(#near)">${needle('#2A1A08')}</g>` : ''}${needle(INK)}</g></svg>`;
}

const MEDIUM = { radius: 442, ring: 94, gold: 7, holes: [5, 95, 234, 12], axis: [136, 11], hand: [321, 50, 52], sun: [464, 86], drop: 35 };
// For the systems that cut the icon to their own shape: the clock stays in the part that none of them touches, 40% of the width around the centre, and the sun in the largest circle
const scaled = (size, k) => Object.fromEntries(Object.entries(size).map(([name, v]) => [name, name === 'gold' ? v : Array.isArray(v) ? v.map((n, i) => name === 'holes' && !i ? n : n * k) : v * k]));
const DRAWINGS = {
	large: { radius: 430, ring: 72, gold: 6, holes: [6, 92, 236, 10], axis: [136, 9.5], hand: [330, 44, 47], sun: [452, 92], drop: 38 }, // read from close: finer, and more air
	medium: MEDIUM, // the home screen of a phone
	small: { radius: 462, ring: 108, gold: 9, holes: [3, 140, 256, 20], hand: [326, 68, 68], sun: [476, 100], drop: 20 }, // a task bar
	tab: { radius: 496, ring: 152, gold: 13, hand: [392, 98, 80], strokes: [160, 288, 34, 0.7], drop: 0 }, // a pixel is 32 of these
	speck: { radius: 496, ring: 172, gold: 13, hand: [384, 116, 100], drop: 0 }, // and here 64: the moustaches would be dust
	cut: { ...scaled(MEDIUM, 0.86), sun: [392, 72] },
};
const FILES = [ // name, drawing, side, tile
	['naturaltime-pwa-512x512.png', 'large', 512], ['naturaltime-pwa-192x192.png', 'medium', 192], ['naturaltime-pwa-64x64.png', 'small', 64],
	['naturaltime-maskable-512x512.png', 'cut', 512, 'full'], ['naturaltime-maskable-192x192.png', 'cut', 192, 'full'],
	['naturaltime-mac-512x512.png', 'medium', 512, 'full'], // the Mac cuts it as an iPhone does, and would take the smaller clock drawn for Android (vite.config.js)
	['apple-touch-icon.png', 'medium', 180, 'full'], // iOS rounds it, and fills with black what is transparent
];
const TAB = [['speck', 16], ['tab', 32], ['small', 48]]; // favicon.ico, for what does not read favicon.svg

/** Each image is painted at its own size, not reduced from a larger one. */
async function paint(jobs) {
	const own = await mkdtemp(join(tmpdir(), 'icons-')), page = join(own, 'page.html');
	const list = jobs.map(([drawing, side, tile]) => [icon(DRAWINGS[drawing], tile), side]);
	await writeFile(page, `<meta charset="utf-8"><body><script>(async () => { const out = []; for (const [svg, side] of ${JSON.stringify(list).replaceAll('</', '<\\/')}) {
		const image = new Image(); image.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg ', '<svg width="' + side + '" height="' + side + '" ')); await image.decode();
		const canvas = document.createElement('canvas'); canvas.width = canvas.height = side; canvas.getContext('2d').drawImage(image, 0, 0, side, side); out.push(canvas.toDataURL('image/png').split(',')[1]); }
		document.body.innerHTML = '<pre>' + out.join('|') + '</pre>'; })()</script>`);
	try {
		const { stdout } = await promisify(execFile)(CHROME, ['--headless=new', `--user-data-dir=${own}`, '--no-first-run', '--virtual-time-budget=10000', '--dump-dom', `file://${page}`], { maxBuffer: 1e8, timeout: 40000 });
		return stdout.match(/<pre>(.*?)<\/pre>/s)[1].split('|').map(data => Buffer.from(data, 'base64'));
	} finally { await rm(own, { recursive: true, force: true, maxRetries: 5 }); }
}
function ico(images) { // [side, png]
	const head = Buffer.alloc(6 + 16 * images.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(images.length, 4);
	let place = head.length;
	images.forEach(([side, png], i) => { const e = 6 + 16 * i; head[e] = head[e + 1] = side; head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6); head.writeUInt32LE(png.length, e + 8); head.writeUInt32LE(place, e + 12); place += png.length; });
	return Buffer.concat([head, ...images.map(([, png]) => png)]);
}

const painted = await paint([...FILES.map(([, ...job]) => job), ...TAB]);
await Promise.all([
	...FILES.map(([name], i) => writeFile(join(folder, name), painted[i])),
	writeFile(join(folder, 'favicon.ico'), ico(TAB.map(([, side], i) => [side, painted[FILES.length + i]]))),
	writeFile(join(folder, 'favicon.svg'), icon(DRAWINGS.tab).replace('<defs>', '<style>@media (max-width: 24px) { .whiskers { display: none } }</style><defs>').replace(/\n/g, '')),
]);
if (process.env.SVG) for (const name in DRAWINGS) await writeFile(join(folder, `drawing-${name}.svg`), icon(DRAWINGS[name], name === 'cut' ? 'full' : 'round'));
console.log(`${FILES.length + 2} icons in ${folder}`);
