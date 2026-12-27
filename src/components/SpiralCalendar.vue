<!-- description: The 13 moons to use: a day is a button, a moon or a year is pulled by a finger. On a wide screen the whole year with the date in its hole; on a small one the year in a corner, one moon, and the date under it. The drawing is in spiralCalendar.js. -->
<template>
	<div class="calendar" :class="[kind, { travelling: Boolean(today) }]" ref="rootEl" :style="[place.root, inks && { '--ink-middle': inks.middle, '--ink-foot': inks.bottom, '--dim': dim }]">
		<canvas ref="yearEl" :style="place.yearCanvas" v-show="kind !== 'moon'" aria-hidden="true"></canvas>
		<canvas ref="moonEl" :style="place.moonCanvas" v-show="kind !== 'year'" aria-hidden="true"></canvas>
		<canvas ref="ghostEl" class="ghost" aria-hidden="true"></canvas>

		<!-- The canvases hold shadows that go over their neighbours: what is touched is a box of the size of the plate, no more -->
		<div v-for="part in quiet ? [] : ['year', 'moon']" :key="part" v-show="kind === part || kind === 'pocket'" class="hit" :class="{ aimed: hover >= 0 || (part === 'year' && kind === 'pocket') }" :style="place[part]"
			role="group" tabindex="0" :aria-label="spoken" @keydown="onKey"
			@pointerdown="grab($event, part)" @pointermove="slide($event, part)" @pointerup="drop($event, part)" @pointercancel="release(part)" @pointerleave="leave"></div>

		<template v-if="kind === 'pocket'">
			<div class="turn" :style="place.turn">
				<button v-for="way in [-1, 1]" :key="way" type="button" :aria-label="`${way < 0 ? '−1' : '+1'} ${$t('display.moon')}`" @click="toMoon(way)"></button>
			</div>
			<div class="which" :style="place.which">
				<button type="button" :aria-label="`−1 ${$t('display.year')}`" @click="toYear(-1)"><svg viewBox="0 0 10 16" aria-hidden="true"><path d="M8 2 2 8l6 6" /></svg></button>
				<b>{{ $t('display.year') }} {{ date.toYearString() }}</b>
				<button type="button" :aria-label="`+1 ${$t('display.year')}`" @click="toYear(1)"><svg viewBox="0 0 10 16" aria-hidden="true"><path d="M2 2l6 6-6 6" /></svg></button>
			</div>
		</template>

		<!-- The date is there to be read. Of its three numbers only the year has arrows -->
		<div v-if="kind === 'year' && hasDate" class="date" :class="{ rainbow: date.isRainbowDay }" :style="place.date">
			<template v-for="(part, i) in parts" :key="part.word">
				<span v-if="i" class="bracket" aria-hidden="true">)</span>
				<div>
					<b>{{ part.value }}</b>
					<small v-if="place.isReadable">
						<button v-if="!i && !quiet" type="button" :aria-label="`−1 ${$t('display.year')}`" @click="toYear(-1)"><svg viewBox="0 0 10 16" aria-hidden="true"><path d="M8 2 2 8l6 6" /></svg></button>{{ part.word }}<button v-if="!i && !quiet" type="button" :aria-label="`+1 ${$t('display.year')}`" @click="toYear(1)"><svg viewBox="0 0 10 16" aria-hidden="true"><path d="M2 2l6 6-6 6" /></svg></button>
						<!-- Out of the moons there is no button for the day before or after -->
						<span v-if="date.isRainbowDay && !quiet" class="days"><button type="button" :aria-label="`−1 ${$t('display.day')}`" @click="$emit('go', date.unixTime - DAY)"><svg viewBox="0 0 10 16" aria-hidden="true"><path d="M8 2 2 8l6 6" /></svg></button>{{ $t('display.day') }}<button type="button" :aria-label="`+1 ${$t('display.day')}`" @click="$emit('go', date.unixTime + DAY)"><svg viewBox="0 0 10 16" aria-hidden="true"><path d="M2 2l6 6-6 6" /></svg></button></span>
					</small>
				</div>
			</template>
		</div>

		<!-- Away from now, the yellow card of the clock -->
		<div v-if="!quiet && kind !== 'moon' && (today || kind === 'pocket')" class="foot" :style="place.foot">
			<template v-if="today">
				<p class="label">{{ $t('spiral.timeTravel.title') }}</p>
				<button type="button" class="quit" :aria-label="$t('clock.timeTravel.now')" :title="$t('clock.timeTravel.now')" @click="$emit('now')"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1.5 1.5l9 9m0-9l-9 9" /></svg></button>
			</template>
			<b v-if="kind === 'pocket'" :style="{ '--fit': fit }"><template v-for="(part, i) in parts" :key="part.word"><i v-if="i" aria-hidden="true">)</i>{{ part.value }}</template></b>
			<button v-if="today" type="button" class="gap" :title="$t('clock.timeTravel.now')" @click="$emit('now')">{{ gap }}<svg :class="{ forward: isPast }" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5" /></svg></button>
			<p v-else class="gap">{{ gap }}</p>
			<em v-if="today">{{ artificial }}</em>
		</div>

		<div v-if="tip" class="tip" :style="tip.style">{{ tip.text }}</div>
	</div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { NaturalDate } from 'natural-time-js';
import { createCalendar, MARGIN, PAIR } from '@/components/spiralCalendar';
import { MOON_WIDTH, WIDTH, X0, shape } from '@/components/spiralPlate';
import '@fontsource/playfair-display/400.css';
import '@fontsource/playfair-display/700.css';
import '@fontsource/playfair-display/900.css';
import '@fontsource/poppins/400-italic.css';
import '@fontsource/poppins/500.css';
import '@fontsource/poppins/600.css';

const props = defineProps({
	date: { type: Object, required: true }, // NaturalDate shown
	today: { type: Object, default: null }, // NaturalDate of the present, when another day is shown
	hemisphere: { type: Number, default: 1 }, // the way the hand turns
	view: { type: String, default: 'auto' }, // 'year' or 'moon' to force it, as the tutorial does
	quiet: { type: Boolean, default: false }, // to be looked at, not touched
	hasDate: { type: Boolean, default: true },
	wall: { type: String, default: undefined }, // hex, the colour of the wall in the middle, seen through the holes
	dim: { type: Number, default: 1 }, // the light on the plate
	light: { type: Object, default: undefined }, // where it comes from, as LAMP in spiralPlate.js. Without it, the lamp
	inks: { type: Object, default: null }, // { middle, bottom } for what is written on the wall, beside the plate
	room: { type: Number, default: 0 }, // px kept free for words, at the bottom
});
const emit = defineEmits(['go', 'now']); // go: ms since 1970
const { t, locale } = useI18n();

const DAY = 86400000, TOP = 72; // px, under the name of the place
const PULL = 36, HOLD = 6; // px: a finger pulls the next moon, or it is still a click
// The year with the names of its moons, the same without them, and one moon alone
const NAMED = shape(0.74), PLAIN = shape(), ALONE = shape(0.84);
const two = n => String(n).padStart(2, '0');

const names = computed(() => Array.from({ length: 13 }, (_, i) => `${t('display.moon')} ${two(i + 1)}`));
const moonOf = date => Math.min(13, Math.floor((date.dayOfYear - 1) / 28)); // 13 is out of the moons
const rainbow = computed(() => `${t('display.rainbow')}${props.date.yearDuration === 366 ? ` ${props.date.dayOfYear - 364}/2` : ''}`);
const parts = computed(() => {
	const { date } = props;
	if (!date.isRainbowDay) return [{ value: date.toYearString(), word: t('display.year') }, { value: date.toMoonString(), word: t('display.moon') }, { value: date.toDayOfMoonString(), word: t('display.day') }];
	return kind.value === 'year' ? [{ value: rainbow.value, word: `${t('display.year')} ${date.toYearString()}` }] : [{ value: rainbow.value, word: 'rainbow' }];
});
const fit = computed(() => props.date.isRainbowDay ? Math.min(1, 15 / rainbow.value.length) : 1); // the Rainbow Day has long names
const formats = computed(() => ({ gap: new Intl.RelativeTimeFormat(locale.value, { numeric: 'auto' }), artificial: new Intl.DateTimeFormat(t('display.dateFormat'), { dateStyle: 'full' }) }));
const gap = computed(() => {
	const { date, today } = props;
	if (!today) return formats.value.gap.format(0, 'day');
	return date.year !== today.year && date.dayOfYear === today.dayOfYear ? formats.value.gap.format(date.year - today.year, 'year') : formats.value.gap.format(date.day - today.day, 'day');
});
const isPast = computed(() => props.today && props.date.unixTime < props.today.unixTime); // the way back to now is then forward
const artificial = computed(() => t('clock.info.equivalent', { date: formats.value.artificial.format(props.date.unixTime) }));
const spoken = computed(() => props.date.isRainbowDay ? `${t('display.year')} ${props.date.year}, ${rainbow.value}` : `${t('display.year')} ${props.date.year}, ${t('display.moon')} ${props.date.moon}, ${t('display.day')} ${props.date.dayOfMoon}`);

// WHERE THINGS STAND
const rootEl = ref(null), yearEl = ref(null), moonEl = ref(null), ghostEl = ref(null);
const size = shallowRef({ width: 0, height: 0 }), isReady = ref(false);
const kind = computed(() => {
	const { width, height } = size.value;
	return props.view !== 'auto' ? props.view : !width || (height <= width && height >= 520) ? 'year' : 'pocket';
});
const box = computed(() => {
	const { width, height: h } = size.value;
	if (!width) return null;
	const beside = props.room && h < 520 && width > h; // a phone lying down: the words go to the right, not under
	const w = beside ? width * 0.52 : width, room = beside ? 14 : props.room, head = beside ? 14 : TOP;
	if (kind.value === 'year') {
		const free = h - head - (room || Math.max(116, h * 0.13)), form = Math.min(w * 0.82 / WIDTH, free / NAMED.height) < 18 ? PLAIN : NAMED; // too small, the names would not be read
		const u = Math.min((form === NAMED ? w * 0.82 : w - 24) / WIDTH, free / form.height);
		return { form, u, x: (w - WIDTH * u) / 2, y: head + (free - form.height * u) / 2 };
	}
	if (kind.value === 'moon') {
		const free = h - head - room, v = Math.min((w - 24) / MOON_WIDTH * 0.88, free / ALONE.moonHeight * (beside ? 0.9 : 0.74), 72); // shown, not used: with air around it
		return { form: PLAIN, u: 1, x: 0, y: 0, v, mx: (w - MOON_WIDTH * v) / 2, my: head + (free - ALONE.moonHeight * v) / 2 };
	}
	if (h > w) { // One column: the plate gives its width, its days give the margins of all the rest
		const part = 0.285, foot = 2.3; // part of the year in the column; units for the date
		const v = Math.min((w - 24) / MOON_WIDTH, (h - 148) / (ALONE.moonHeight + MOON_WIDTH * part * PLAIN.height / WIDTH + 1.7 + foot + 0.4), 76);
		const column = MOON_WIDTH * v, inside = 0.53 * v, u = column * part / WIDTH, top = PLAIN.height * u, between = 0.62 * v, moonHeight = ALONE.moonHeight * v;
		const y = 76 + Math.max(0, h - 100 - (top + between * 2 + moonHeight + foot * v)) * 0.36, left = (w - column) / 2, my = y + top + between;
		return { form: PLAIN, u, x: left + inside, y, v, s: v, column, inside, left, top, mx: left, my, foot: my + moonHeight + between + 0.42 * v };
	}
	// A phone lying down: the plate has the whole height. Beside it, under the name of the place, the year and the date
	const v = Math.min((h - 28) / ALONE.moonHeight, w * 0.56 / MOON_WIDTH), left = 16, mx = w - 10 - MOON_WIDTH * v, column = mx - left - 30, s = Math.min(v, column / MOON_WIDTH);
	const u = column * 0.34 / WIDTH, top = PLAIN.height * u, between = 1.25 * s, y = 46 + Math.max(0, h - 58 - (top + between + 2.3 * s)) / 2;
	return { form: PLAIN, u, x: left, y, v, s, column, inside: 0, left, top, mx, my: (h - ALONE.moonHeight * v) / 2, foot: y + top + between };
});
const px = values => Object.fromEntries(Object.entries(values).map(([key, value]) => [key, `${value}px`]));
const place = computed(() => {
	const b = box.value;
	if (!b) return { root: { visibility: 'hidden', opacity: 0 } };
	const { u, x, y, v, s, form } = b, pocket = kind.value === 'pocket', reach = pocket ? 6 : 0; // a finger is larger than the small year
	return {
		root: isReady.value ? {} : { visibility: 'hidden', opacity: 0 }, isReadable: u >= 18,
		yearCanvas: px({ left: x - MARGIN * u, top: y - MARGIN * u, width: (WIDTH + 2 * MARGIN) * u }),
		moonCanvas: v && px({ left: b.mx - MARGIN * v, top: b.my - MARGIN * v, width: (MOON_WIDTH + 2 * MARGIN) * v }),
		year: px({ left: x - reach, top: y - reach, width: WIDTH * u + 2 * reach, height: form.height * u + 2 * reach }),
		moon: v && px({ left: b.mx, top: b.my, width: MOON_WIDTH * v, height: ALONE.moonHeight * v }),
		turn: pocket && px({ left: b.mx + (MOON_WIDTH - 2.09) * v, top: b.my + 0.73 * v, '--w': 0.94 * v }),
		which: pocket && px({ left: x + WIDTH * u, top: y + b.top / 2, width: b.column - 2 * b.inside - WIDTH * u + 0.24 * s, '--w': 0.8 * s, fontSize: 0.52 * s }),
		date: px({ left: x + (form.hole.x + form.hole.width / 2) * u, top: y + (form.hole.y + form.hole.height / 2) * u, '--f': 2.1 * u * (props.date.isRainbowDay ? 0.7 * fit.value : 1), maxWidth: form.hole.width * u - 8 }),
		foot: pocket ? px({ left: b.left, top: b.foot, width: b.column, '--t': 0.52 * s, '--round': 0.5 * s, '--throw': s }) : px({ left: size.value.width / 2, top: y + form.height * u + 38, '--t': 25, '--round': 22, '--throw': 40 }),
	};
});

// DRAWING
let year = null, moon = null, shown = props.date, cursor = shown.dayOfYear - 1, lone = cursor, still = false, frame = 0, resizing = null; // the day of the year, and of the moon alone
let kept = shown.isRainbowDay ? 1 : shown.dayOfMoon; // the day of the moon to come back to after a Rainbow Day
const hover = ref(-1);
let give = 0, giving = 0, down = null, pulled = 0;

function draw() {
	if (!year || !box.value) return;
	const { today, date } = props, present = props.quiet ? null : today ?? date; // in the tutorial no day is today
	const options = { duration: shown.yearDuration, moon: moonOf(shown), time: Math.floor((today ?? date).time), way: props.hemisphere, hover: hover.value, give, now: present && present.year === shown.year ? present.dayOfYear - 1 : -1 };
	if (kind.value !== 'moon') year.draw(cursor, { ...options, names: names.value, small: kind.value === 'pocket' });
	if (kind.value !== 'year') moon.draw(lone, { ...options, title: moonOf(shown) === 13 ? rainbow.value : names.value[moonOf(shown)], isStepped: kind.value === 'pocket' });
}
function layout() {
	const b = box.value;
	if (!b || !yearEl.value) return;
	const ratio = Math.min(2, window.devicePixelRatio || 1);
	if (kind.value !== 'moon') { year = createCalendar(yearEl.value, b.form); year.resize(b.u * (kind.value === 'pocket' ? Math.max(2, Math.min(3, window.devicePixelRatio || 1)) : ratio), props.wall, props.light); } // the buttons of the small year are tiny
	else year ??= createCalendar(yearEl.value, b.form);
	moon ??= createCalendar(moonEl.value, ALONE, true);
	if (kind.value !== 'year') moon.resize(b.v * ratio, props.wall, props.light);
	draw(); isReady.value = true;
}

// One plate follows another, as if they stood in a row on the wall: a picture of the first goes, the next comes behind it
function follow(el, way) {
	const isMoon = el === moonEl.value, far = isMoon || kind.value === 'year' ? size.value.width : box.value.x + WIDTH * box.value.u + 40, from = pulled, ghost = ghostEl.value, x = d => `translateX(${d}px)`;
	pulled = 0; for (const animation of [...el.getAnimations(), ...ghost.getAnimations()]) animation.cancel();
	el.style.transform = '';
	if (still) return;
	ghost.width = el.width; ghost.height = el.height; ghost.getContext('2d').drawImage(el, 0, 0);
	Object.assign(ghost.style, { left: el.style.left, top: el.style.top, width: el.style.width, visibility: 'visible' });
	const how = { duration: 420, easing: 'cubic-bezier(.22,.8,.2,1)' }, faint = isMoon ? 1 : 0;
	ghost.animate([{ transform: x(from), opacity: 1 }, { transform: x(-way * far), opacity: faint }], how).onfinish = () => { ghost.style.visibility = ''; };
	el.animate([{ transform: x(from + way * far), opacity: faint }, { transform: 'none', opacity: 1 }], how);
}
watch(() => [props.date.year, props.date.dayOfYear], () => {
	const before = shown, date = props.date, way = Math.sign(date.unixTime - before.unixTime), to = date.dayOfYear - 1, from = cursor;
	const isOther = before.year !== date.year, turned = isOther || moonOf(before) !== moonOf(date);
	shown = date; if (!date.isRainbowDay) kept = date.dayOfMoon;
	leave();
	if (!year || !box.value) { cursor = lone = to; return; }
	cancelAnimationFrame(frame);
	if (kind.value === 'pocket' ? turned : isOther && kind.value === 'year' && !props.quiet) follow(kind.value === 'pocket' ? moonEl.value : yearEl.value, way);
	if (isOther) cursor = to;
	if (turned) lone = to;
	draw();
	if (cursor === to) return;
	const start = performance.now(), long = still ? 1 : Math.min(900, 220 + Math.abs(to - from) * 6);
	const step = time => {
		const p = Math.min(1, Math.max(0, (time - start) / long));
		cursor = from + (to - from) * (1 - (1 - p) ** 3); if (!turned) lone = cursor;
		draw(); if (p < 1) frame = requestAnimationFrame(step);
	};
	frame = requestAnimationFrame(step);
});
watch(() => [Math.floor(props.date.time), props.hemisphere, props.today?.dayOfYear, names.value], draw);
watch([box, () => props.wall, () => props.light], () => nextTick(layout));

// TRAVELLING
const at = ms => new NaturalDate(new Date(ms), props.date.longitude);
const toDay = index => emit('go', props.date.unixTime + (index + 1 - props.date.dayOfYear) * DAY);
function toMoon(way) { // the moons in a row, the Rainbow Day between the last one and the first. From there, one day at a time
	if (props.date.isRainbowDay) return emit('go', props.date.unixTime + way * DAY);
	const { date } = props, next = moonOf(date) + way;
	if (next === 13) toDay(364);
	else if (next < 0) emit('go', date.unixTime - date.dayOfYear * DAY);
	else toDay(next * 28 + kept - 1);
}
function toYear(way) { // the same day. The second Rainbow Day falls back on the first where there is only one
	const { date } = props, year = date.year + way;
	let ms = date.unixTime + way * 365 * DAY;
	for (let i = 0; i < 6; i += 1) {
		const d = at(ms), off = d.year === year ? Math.min(date.dayOfYear, d.yearDuration) - d.dayOfYear : (year - d.year) * 2;
		if (!off) break;
		ms += off * DAY;
	}
	emit('go', ms);
}
function onKey(event) {
	const move = { ArrowLeft: () => emit('go', props.date.unixTime - DAY), ArrowRight: () => emit('go', props.date.unixTime + DAY), ArrowUp: () => emit('go', props.date.unixTime - 7 * DAY), ArrowDown: () => emit('go', props.date.unixTime + 7 * DAY),
		PageUp: () => event.shiftKey ? toYear(-1) : toMoon(-1), PageDown: () => event.shiftKey ? toYear(1) : toMoon(1), Escape: () => emit('now'), Home: () => emit('now') }[event.key];
	if (move) { event.preventDefault(); move(); }
}

// UNDER THE FINGER
const tip = shallowRef(null);
function find(event, part) { // the day there, or -1
	const b = box.value, root = rootEl.value.getBoundingClientRect(), pair = shown.yearDuration === 366;
	const near = (days, x, y) => days.findIndex(day => Math.max(Math.abs(day.x - x), Math.abs(day.y - y)) <= 0.5);
	if (part === 'moon') {
		const x = (event.clientX - root.left - b.mx) / b.v, y = (event.clientY - root.top - b.my) / b.v;
		if (shown.isRainbowDay) return pair && x > MOON_WIDTH / 2 ? 365 : 364;
		const i = near(ALONE.days.slice(0, 28), x, y);
		return i < 0 ? -1 : i + 28 * moonOf(shown);
	}
	const x = (event.clientX - root.left - b.x) / b.u, y = (event.clientY - root.top - b.y) / b.u, pocket = kind.value === 'pocket';
	for (const j of pair ? [0, 1] : [0]) if (Math.hypot(x - X0 - (pair ? (j ? PAIR : -PAIR) : 0), y - b.form.y0) < (pocket ? 3 : 1.4)) return 364 + j;
	if (!pocket) return near(b.form.days, x, y);
	const m = b.form.moons.findIndex(place => x >= place.x && x < place.x + MOON_WIDTH && y >= place.y && y < place.y + b.form.moonHeight); // in the small year a finger touches a moon, not a day
	return m < 0 || m === moonOf(shown) ? -1 : m * 28 + kept - 1;
}
function press(to) { // a button gives way in a tenth of a second
	cancelAnimationFrame(giving); const from = give, start = performance.now();
	const step = time => { const p = Math.min(1, Math.max(0, (time - start) / 110)); give = from + (to - from) * p; draw(); if (p < 1) giving = requestAnimationFrame(step); };
	giving = requestAnimationFrame(step);
}
function leave() { cancelAnimationFrame(giving); give = 0; tip.value = null; if (hover.value >= 0) { hover.value = -1; draw(); } }
const canvasOf = part => part === 'moon' ? moonEl.value : yearEl.value;
function grab(event, part) {
	down = event.clientX; pulled = 0; event.currentTarget.setPointerCapture(event.pointerId);
	if (part === 'moon' || kind.value === 'year') { hover.value = find(event, part); press(1); }
}
function slide(event, part) {
	if (down !== null) { // the plate comes with the finger
		const way = event.clientX - down;
		if (!pulled && Math.abs(way) <= HOLD) return;
		if (!pulled) leave();
		pulled = way * (part === 'moon' ? 1 : 0.5); canvasOf(part).style.transform = `translateX(${pulled}px)`;
		return;
	}
	if (event.pointerType !== 'mouse') return;
	const i = find(event, part);
	if (i === hover.value) return;
	if (i < 0) return leave();
	hover.value = i; give = 0; press(0.6);
	if (kind.value !== 'year') return;
	const { form, x, y, u } = box.value, day = i < 364 ? form.days[i] : { x: X0, y: form.y0 - 1.1 };
	tip.value = { text: i < 364 ? `${names.value[Math.floor(i / 28)]}, ${t('display.day')} ${two(i % 28 + 1)}` : t('display.rainbow'), style: px({ left: x + day.x * u, top: y + (day.y - 0.62) * u }) };
}
function release(part) { // back to its place
	down = null; const canvas = canvasOf(part), from = pulled; pulled = 0; canvas.style.transform = '';
	if (from && !still) canvas.animate([{ transform: `translateX(${from}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
}
function drop(event, part) {
	if (down === null) return;
	const way = event.clientX - down;
	if (Math.abs(way) > PULL) {
		if (part === 'year' && kind.value === 'pocket') release(part); else down = null; // otherwise the next plate starts from the finger
		return part === 'moon' ? toMoon(way < 0 ? 1 : -1) : toYear(way < 0 ? 1 : -1);
	}
	release(part); if (Math.abs(way) > HOLD) return;
	const i = find(event, part); leave();
	if (i >= 0 && i !== shown.dayOfYear - 1) toDay(i);
}

onMounted(() => {
	still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const measure = () => { size.value = { width: rootEl.value.clientWidth, height: rootEl.value.clientHeight }; };
	resizing = new ResizeObserver(measure); resizing.observe(rootEl.value); measure();
	// The canvases take the fonts there are: they are drawn again when theirs come
	Promise.all([document.fonts.load('700 20px "Playfair Display"', names.value.join('')), document.fonts.load('500 20px Poppins'), document.fonts.load('600 20px Poppins')]).then(layout, () => {});
});
onBeforeUnmount(() => { resizing?.disconnect(); cancelAnimationFrame(frame); cancelAnimationFrame(giving); });
</script>

<style scoped>
.calendar {
	--ink: #14262e;
	position: absolute;
	inset: 0 var(--bar-right, 0px) 0 var(--bar-left, 0px); /* a plate that leaves goes further, out of the page */
	color: var(--ink);
	font-family: 'Poppins', system-ui, sans-serif;
	font-weight: 500;
	transition: opacity 0.5s;
	user-select: none;
	-webkit-user-select: none;
	-webkit-tap-highlight-color: transparent;
}

canvas { position: absolute; max-width: none; pointer-events: none; filter: brightness(var(--dim, 1)); }

/* Written on the wall, whose light changes with the hour. The yellow card has its own ink */
.date { color: var(--ink-middle, var(--ink)); }
.which { color: var(--ink-top, var(--ink)); }
.calendar:not(.travelling) .foot { color: var(--ink-foot, var(--ink)); }
.ghost { visibility: hidden; }

.hit { position: absolute; touch-action: none; border-radius: 1rem; outline-offset: 4px; }
.hit:not(:focus-visible) { outline: none; }
.aimed { cursor: pointer; }

svg { fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }

/* The titles, the numbers of the date: the serif says them */
.which b,
.foot b,
.date b { font-family: 'Playfair Display', Georgia, serif; font-variant-numeric: lining-nums tabular-nums; line-height: 1; white-space: nowrap; }

/* On a small screen the year is named beside its spiral, between its two arrows. Those of the moon are drawn on the plate: here is what a finger finds. */
.turn,
.which { position: absolute; display: flex; align-items: center; justify-content: flex-end; transform: translateY(-50%); }
.turn button,
.which button { flex: none; display: grid; place-items: center; width: var(--w); height: max(44px, var(--w)); }
.which button { opacity: 0.8; }
.which svg { width: 0.42em; }
.which b { min-width: 0; font-weight: 700; }

.date { position: absolute; display: flex; align-items: flex-start; justify-content: center; transform: translate(-50%, -50%); text-align: center; white-space: nowrap; }
.date b { display: block; font-size: var(--f); font-weight: 900; }
.date.rainbow small { font-size: 12px; }
.date .bracket { margin: 0 0.22em; font: 400 calc(var(--f) * 0.86) / 1.05 'Playfair Display', Georgia, serif; opacity: 0.55; }
.date small { display: flex; align-items: center; justify-content: center; height: 2em; margin-top: 0.5em; font-size: clamp(10px, calc(var(--f) * 0.19), 13px); letter-spacing: 0.07em; text-transform: uppercase; opacity: 0.85; }
.date small button { padding: 0.7em 0.6em; opacity: 0.5; }
.date small button:hover { opacity: 1; }
.date .days { display: flex; align-items: center; margin-left: 1.2em; }
.date small svg { width: 0.55em; }

.foot { position: absolute; z-index: 0; display: flex; flex-direction: column; align-items: center; text-align: center; white-space: nowrap; }
.year .foot { transform: translateX(-50%); padding: 0 calc(var(--t) * 2.2); }
.foot b { font-size: calc(var(--t) * 1.5 * var(--fit, 1)); line-height: calc(var(--t) * 1.5); font-weight: 700; }
.foot b i { margin: 0 0.14em; font-style: normal; font-weight: 400; opacity: 0.55; }
.foot .gap { margin-top: 0.12em; padding: 0.35em 0.8em; font-size: calc(var(--t) * 0.64); opacity: 0.85; }
.foot .gap svg { display: inline; width: 0.85em; margin-left: 0.45em; vertical-align: -0.08em; stroke-width: 2.4; }
.foot .gap .forward { transform: scaleX(-1); }
.foot em { font-size: calc(var(--t) * 0.52); font-weight: 400; opacity: 0.75; }

/* Yellow means the same on the clock: this is not now */
.travelling .foot::before { content: ''; position: absolute; z-index: -1; inset: calc(var(--t) * -0.78) 0 calc(var(--t) * -0.62); border-radius: var(--round); background: #f3c843; box-shadow: calc(var(--throw) * -0.1) calc(var(--throw) * 0.14) calc(var(--throw) * 0.1) rgb(13 52 66 / 0.28); }
.travelling .foot .gap { font-weight: 600; color: inherit; }
.year .foot::before { inset-block: calc(var(--t) * -0.62) calc(var(--t) * -0.45); }
.foot .label { position: absolute; top: calc(var(--t) * -0.78); left: 50%; padding: 0.35em 1.1em; border-radius: 99px; transform: translate(-50%, -55%); background: #1a1917; color: #f3c843; font-size: calc(var(--t) * 0.5); font-weight: 600; }
.foot .quit { position: absolute; top: calc(var(--t) * -0.78); right: 0; padding: calc(var(--t) * 0.6); opacity: 0.7; }
.foot .quit:hover { opacity: 1; }
.foot .quit svg { width: calc(var(--t) * 0.5); stroke-width: 1.8; }

.tip { position: absolute; padding: 0.25em 0.8em; border-radius: 99px; transform: translate(-50%, -100%); background: #14262e; color: #f4f2e9; font-size: 0.78rem; white-space: nowrap; pointer-events: none; }
</style>
