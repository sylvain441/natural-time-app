// description: Photographs the images of shared links into public/social/, one per page and per language, from the real components (src/views/SocialCard.vue). With the dev server on: npm run social, or npm run social 13moons fr en. Needs Chrome, and sips (macOS) for the JPEG.
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { AVAILABLE_LANGUAGES } from '../src/i18n/config.js';

const run = promisify(execFile);
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', SITE = process.env.SITE || 'http://localhost:5173';
const PAGES = ['natural-clock', '13moons'], AT_ONCE = 5;

const asked = process.argv.slice(2), only = (all, names = all.filter(name => asked.includes(name))) => names.length ? names : all;
const jobs = only(PAGES).flatMap(page => only(AVAILABLE_LANGUAGES).map(language => [page, language])), count = jobs.length;
const folder = new URL('../public/social/', import.meta.url).pathname;
await mkdir(folder, { recursive: true });

async function shoot(page, language) {
	const own = await mkdtemp(join(tmpdir(), 'social-')), png = join(own, 'card.png');
	try {
		await run(CHROME, ['--headless=new', `--user-data-dir=${own}`, '--window-size=1200,630', '--hide-scrollbars', '--force-prefers-reduced-motion', '--use-angle=metal', '--no-first-run',
			'--virtual-time-budget=8000', `--screenshot=${png}`, `${SITE}/${language}/lab/social/${page}`], { timeout: 40000 });
		await run('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '72', png, '--out', join(folder, `${page}-${language}.jpg`)]);
	} finally { await rm(own, { recursive: true, force: true, maxRetries: 5 }); }
}
await Promise.all(Array.from({ length: AT_ONCE }, async () => { while (jobs.length) await shoot(...jobs.shift()); }));
console.log(`${count} images in public/social/`);
