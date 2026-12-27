<!-- description: What is written around the clock. Above, what stays: the place. Below, what moves: the degree, the day, the moon, the sun. The degree and the days are also the controls of time travel. -->
<template>
	<div class="info" :class="{ travelling: Boolean(now), alone: placeOnly }">
		<div class="place name"><slot name="place"></slot></div>

		<template v-if="!placeOnly">
			<!-- Travelling, the block becomes a card laid over the sky: this is not now. Its label names the mode, its cross leaves it.
			     Under the mouse, the same card in grey invites to it -->
			<div class="moment"><div class="card">
				<p class="label" :aria-hidden="!now">{{ $t('clock.timeTravel.title') }}</p>
				<button v-if="now" type="button" class="quit" :aria-label="$t('clock.timeTravel.now')" :title="$t('clock.timeTravel.now')" @click="$emit('now')"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1.5 1.5l9 9m0-9l-9 9" /></svg></button>
				<div class="dial">
					<button v-for="direction in [-1, 1]" :key="direction" type="button" class="arrow" :style="{ order: direction }" tabindex="-1" :aria-label="direction < 0 ? '−1°' : '+1°'"
						@pointerdown.prevent="$emit('run', direction)" @pointerup="$emit('release')" @pointerleave="$emit('release')" @pointercancel="$emit('release')" @contextmenu.prevent>
						<svg viewBox="0 0 10 16" aria-hidden="true"><path :d="direction < 0 ? 'M8 2 2 8l6 6' : 'M2 2l6 6-6 6'" /></svg>
					</button>
					<div class="degree font-title" role="slider" tabindex="0" :aria-label="$t('clock.timeTravel.title')" :title="$t('clock.timeTravel.title')"
						aria-valuemin="0" aria-valuemax="360" :aria-valuenow="degree"
						@pointerdown="grab" @pointermove="slide" @pointerup="drop" @pointercancel="cancel" @keydown="onKey">{{ degreeText }}<sup>°</sup></div>
				</div>
				<div class="about">
					<button v-if="now" type="button" class="gap" :title="$t('clock.timeTravel.now')" @click="$emit('now')">{{ gap }}<svg :class="{ forward: isPast }" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5" /></svg></button>
					<p v-else class="sun">{{ sunText }}</p>
				</div>
				<!-- As in the Mac menu bar: the 28 days of the moon, a week per line, beside the day and the moon on two lines -->
				<div class="calendar">
					<!-- Another moon comes in from its own side, and a finger can pull it in -->
					<div v-if="!naturalDate.isRainbowDay" class="moons" @pointerdown="press" @pointerup="swipe" @pointercancel="pressed = null">
						<Transition :name="moonward < 0 ? 'previous' : 'next'">
							<svg :key="moonIndex" class="days" viewBox="0 0 27 15" aria-hidden="true">
								<g v-for="day in 28" :key="day" :transform="`translate(${(day - 1) % 7 * 4 + 1.5} ${Math.floor((day - 1) / 7) * 4 + 1.5})`" :data-day="day">
									<rect x="-2" y="-2" width="4" height="4" fill="transparent" />
									<circle class="day" :class="{ today: isSameMoon && day === now.dayOfMoon }" r="1.5" :opacity="day <= naturalDate.dayOfMoon ? 1 : 0.28" />
								</g>
							</svg>
						</Transition>
					</div>
					<div class="steps" :class="{ rainbow: naturalDate.isRainbowDay }">
						<div v-for="step in steps" :key="step.event" class="step">
							<button type="button" class="arrow" :aria-label="`−1 ${step.word}`" @click="$emit(step.event, -1)"><svg viewBox="0 0 10 16" aria-hidden="true"><path d="M8 2 2 8l6 6" /></svg></button>
							<span>{{ step.word }}</span>
							<b v-if="step.value" class="font-title">{{ step.value }}</b>
							<button type="button" class="arrow" :aria-label="`+1 ${step.word}`" @click="$emit(step.event, 1)"><svg viewBox="0 0 10 16" aria-hidden="true"><path d="M2 2l6 6-6 6" /></svg></button>
						</div>
					</div>
				</div>
				<!-- Where we have travelled, in artificial time. Now needs no translation; its line is kept, so that nothing jumps -->
				<p class="artificial" :class="{ shown: now }" :aria-hidden="!now">{{ artificial }}</p>
			</div></div>
		</template>
	</div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import '@fontsource/playfair-display/700.css';
import '@fontsource/poppins/500.css';
import '@fontsource/poppins/500-italic.css';
import '@fontsource/poppins/600.css';

const props = defineProps({
	context: { type: Object, required: true },
	now: { type: Object, default: null }, // NaturalDate of the present, when the clock shows another moment
	placeOnly: { type: Boolean, default: false }, // before any place is known, there is nothing to tell
});
const emit = defineEmits(['turn', 'hold', 'run', 'release', 'day', 'moon', 'now', 'open']);
const { t, locale } = useI18n();

const naturalDate = computed(() => props.context.naturalDate);
const degree = computed(() => Math.floor(naturalDate.value.time));
const degreeText = computed(() => String(degree.value).padStart(3, '0')); // a time is always written with three digits: 026°
const sunText = computed(() => {
	const { sunrise, sunset } = props.context.sun, { time } = naturalDate.value;
	if (sunrise === sunset) return t('clock.info.polarNight');
	if (sunset - sunrise >= 360) return t('clock.info.midnightSun');
	const isDay = time >= sunrise && time < sunset;
	const angle = Math.round(((isDay ? sunset : sunrise) - time + 360) % 360);
	return t(isDay ? 'clock.info.sunset' : 'clock.info.sunrise', { angle });
});

const isSameMoon = computed(() => props.now && props.now.year === naturalDate.value.year && props.now.moon === naturalDate.value.moon);
// How far from now: in degrees within the day, then in days: tomorrow, in 3 days
const gap = computed(() => {
	const days = naturalDate.value.day - props.now.day;
	if (days) return formats.value.gap.format(days, 'day');
	const angle = Math.round(naturalDate.value.time - props.now.time);
	if (!angle) return formats.value.gap.format(0, 'second'); // now
	return t(angle > 0 ? 'clock.info.ahead' : 'clock.info.ago', { angle: Math.abs(angle) });
});
const isPast = computed(() => naturalDate.value.unixTime < props.now.unixTime); // the way back to now is then forward
// Kept between two frames: building a formatter costs far more than using it
const formats = computed(() => {
	return {
		gap: new Intl.RelativeTimeFormat(locale.value, { numeric: 'auto' }),
		artificial: new Intl.DateTimeFormat(t('display.dateFormat'), { dateStyle: 'long', timeStyle: 'short' }),
	};
});
const artificial = computed(() => t('clock.info.equivalent', { date: formats.value.artificial.format(naturalDate.value.unixTime) }));
const steps = computed(() => naturalDate.value.isRainbowDay ? [{ event: 'day', word: t('display.rainbow') }] : [ // out of the moons
	{ event: 'day', word: t('display.day'), value: naturalDate.value.toDayOfMoonString() },
	{ event: 'moon', word: t('display.moon'), value: naturalDate.value.toMoonString() },
]);

// The moons follow one another from left to right
const moonIndex = computed(() => naturalDate.value.year * 13 + naturalDate.value.moon);
const moonward = ref(1);
watch(moonIndex, (next, previous) => { moonward.value = next - previous; });
// On the grid: a click picks a day, a swipe turns to the next moon or the one before
const SWIPE = 20; // px
let pressed = null;
const press = event => { pressed = { x: event.clientX, day: event.target.closest('[data-day]')?.dataset.day }; event.currentTarget.setPointerCapture(event.pointerId); };
const swipe = event => {
	if (!pressed) return;
	const way = event.clientX - pressed.x;
	if (Math.abs(way) > SWIPE) emit('moon', way < 0 ? 1 : -1);
	else if (pressed.day) emit('day', pressed.day - naturalDate.value.dayOfMoon);
	pressed = null;
};

// Sliding the number: half a degree a pixel. Without moving, it is a click.
const SLIDE = 0.5;
let from = null, moved = false;
const grab = event => { from = event.clientX; moved = false; event.currentTarget.setPointerCapture(event.pointerId); };
const slide = event => {
	if (from === null || (!moved && Math.abs(event.clientX - from) < 4)) return;
	if (!moved) { moved = true; emit('hold'); }
	emit('turn', (event.clientX - from) * SLIDE); from = event.clientX;
};
const drop = () => { if (from === null) return; if (moved) emit('release'); else emit('open'); from = null; };
const cancel = () => { if (moved) emit('release'); from = null; }; // the system took the finger
const onKey = event => {
	const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -15, PageUp: 15 }[event.key];
	if (step) emit('turn', step * (event.shiftKey ? 10 : 1));
	else if (event.key === 'Enter' || event.key === ' ') emit('open');
	else if (event.key === 'Escape' || event.key === 'Home') emit('now');
	else return;
	event.preventDefault();
};
</script>

<style scoped>
/* The clock is the main character: what is written around it stays small.
   Two voices. The serif says the numbers: the degree, the day, the moon. Poppins, small, says the words around.
   The serif, the black and the yellow of the card are those of the home page, the serif a little lighter for the numbers. The brightest yellow is kept for the sun. */
.info {
	position: absolute;
	inset: 0;
	container-type: inline-size; /* its column narrows when the side panel opens */
	pointer-events: none;
	font-family: 'Poppins', system-ui, sans-serif;
	font-weight: 500;
	font-size: clamp(0.8rem, 1.65vh, 0.95rem);
	color: var(--ink-bottom);
}

.info :deep(button),
.degree,
.moons {
	pointer-events: auto;
	cursor: pointer;
}

.font-title {
	font-weight: 700;
	font-variant-numeric: lining-nums tabular-nums;
}

.place {
	position: absolute;
	top: 1.2rem; /* on the line of the bar, when it is at the top */
	left: 1.25rem;
	right: calc(var(--bar-corner, 1.25rem) + 1rem);
	color: var(--ink-top);
}

/* On a phone it begins the line that the buttons end. With more room it stands over the clock */
@media (min-width: 640px) { .place { left: var(--bar-sides, 7.6rem); right: var(--bar-sides, 7.6rem); text-align: center; } }

.name {
	font-size: clamp(1.05rem, 2.1vh, 1.25rem);
	font-weight: 600;
	line-height: 1.25;
	text-wrap: balance;
}

/* The natural time zone, behind a bar: there for who looks for it */
.name :deep(.zone) {
	margin-left: 0.35em;
	padding-left: 0.65em;
	border-left: 1px solid;
	font-size: 0.72em;
	font-weight: 400;
	white-space: nowrap;
	opacity: 0.55;
}

/* Under the mouse, the place becomes a button with its pencil: it can be changed. Nothing moves, all of it was there unseen. */
.name :deep(.change) { position: relative; text-align: inherit; }

.name :deep(.change)::before {
	content: '';
	position: absolute;
	inset: -0.3em -0.8em -0.3em -1.9em;
	border-radius: 99px;
	background: currentColor;
	opacity: 0;
	transition: opacity 0.2s;
}

.name :deep(.pencil) {
	position: absolute;
	left: -1.25em;
	top: 0.22em;
	width: 0.8em;
	height: 0.8em;
	opacity: 0;
	transition: opacity 0.2s;
}

.name :deep(.change:focus-visible)::before { opacity: 0.1; }
.name :deep(.change:focus-visible .pencil) { opacity: 0.8; }

@media (hover: hover) {
	.name :deep(.change:hover)::before { opacity: 0.1; }
	.name :deep(.change:hover .pencil) { opacity: 0.8; }
}

.about p {
	font-size: 0.92em;
	opacity: 0.75;
	transition: opacity 0.2s;
}

/* All that is left under the dial, whose centre is raised by --clock-rise. The block stands in the middle of it. */
.moment {
	--calendar: clamp(1.9rem, 4.3vh, 2.5rem); /* height of the two lines; the grid is a little smaller */
	position: absolute;
	top: calc(50% - var(--clock-rise) + var(--clock-size) * 0.54);
	bottom: 0;
	left: 0;
	right: 0;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	text-align: center;
	font-variant-numeric: tabular-nums;
}

/* The same box at rest, unseen: nothing moves when it appears */
.card {
	position: relative;
	z-index: 0;
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: clamp(0.25rem, 0.8vh, 0.5rem);
	padding: clamp(0.5rem, 1.3vh, 0.95rem) 2.6rem clamp(0.5rem, 1.2vh, 0.8rem);
	transition: color 0.25s;
}

.card::before {
	content: '';
	position: absolute;
	inset: 0;
	z-index: -1;
	border-radius: 1.4rem;
	background: #f3c843;
	/* The shadow of the clock, turning with the sun: the card is hung on the same wall, a little closer to it */
	--away: calc(var(--clock-size) * 0.03);
	box-shadow:
		calc(var(--shadow-x) * var(--away)) calc(var(--shadow-y) * var(--away)) calc(var(--away) * 0.5) rgb(var(--shade) / var(--wall-shadow)),
		calc(var(--shadow-x) * var(--away) * 1.4) calc(var(--shadow-y) * var(--away) * 1.4) calc(var(--away) * 1.6) rgb(var(--shade) / calc(var(--wall-shadow) * 0.5)),
		0 0 calc(var(--away) * 0.7) rgb(var(--shade) / 0.16);
	opacity: 0;
	transform: scale(0.94);
	transition: opacity 0.25s, transform 0.25s;
}

.travelling .card { color: #1a1917; }
.travelling .card::before { opacity: 1; transform: none; }

/* Under the mouse, the same box in grey, as for the place: all of this can be changed. It turns yellow as soon as something is. */
.card::after {
	content: '';
	position: absolute;
	inset: 0;
	z-index: -1;
	border-radius: 1.4rem;
	background: currentColor;
	opacity: 0;
	transition: opacity 0.2s;
}

/* A label pinned on the edge of the card */
.label {
	position: absolute;
	top: 0;
	left: 50%;
	transform: translate(-50%, -68%);
	padding: 0.4em 1.1em;
	border-radius: 99px;
	background: color-mix(in srgb, currentColor 14%, transparent);
	opacity: 0;
	transition: opacity 0.2s;
	font-size: 0.8em;
	font-weight: 600;
	line-height: 1.3;
	white-space: nowrap;
}

.travelling .label { background: #1a1917; color: #f3c843; opacity: 1; }

/* In the corner of the card, where a finger looks for it */
.quit {
	position: absolute;
	top: 0;
	right: 0;
	z-index: 1;
	padding: 0.95rem;
	opacity: 0.7;
	transition: opacity 0.2s;
}

.quit:hover { opacity: 1; }

.quit svg {
	width: 0.8rem;
	fill: none;
	stroke: currentColor;
	stroke-width: 1.8;
	stroke-linecap: round;
}

/* Higher in the sky than the words under it: at dawn the light reaches it later */
.dial {
	display: flex;
	align-items: center;
	justify-content: center;
	color: var(--ink-bottom);
	transition: color 0.25s;
}

.travelling .dial { color: inherit; }

.degree {
	order: 0;
	position: relative;
	min-width: 2.2em;
	font-size: clamp(2rem, 4.6vh, 3.1rem);
	line-height: 1.05;
	touch-action: none;
	outline-offset: 0.1em;
}

.degree:not(:focus-visible) { outline: none; }

/* the sign hangs outside: the number itself is what is centred */
.degree sup {
	position: absolute;
	font-size: inherit;
	line-height: inherit;
	top: 0.08em;
}

@media (hover: hover) {
	.degree { cursor: ew-resize; }
}

/* The arrows say that the number can be moved: faint at rest, plain as soon as one comes near. */
.arrow {
	padding: 0.75rem;
	opacity: 0.3;
	touch-action: none;
	transition: opacity 0.2s;
}

.arrow svg {
	width: 0.6rem;
	fill: none;
	stroke: currentColor;
	stroke-width: 2;
	stroke-linecap: round;
	stroke-linejoin: round;
}

.card:hover .arrow,
.degree:focus-visible ~ .arrow,
.dial:focus-within .arrow,
.travelling .arrow { opacity: 0.6; }
.dial .arrow:hover,
.step .arrow:hover { opacity: 1; }

/* As high with the sentence as with the button: nothing jumps on leaving now */
.about {
	position: relative;
	display: flex;
	flex-direction: column;
	justify-content: center;
	min-height: 1.7em;
}

.calendar {
	display: flex;
	align-items: center;
	gap: 0.9rem;
}

/* A window on the moon shown. Its margin lets the ring of today through. */
.moons {
	position: relative;
	overflow: hidden;
	margin: -4px;
	padding: 4px;
	touch-action: none;
}

.next-enter-active,
.next-leave-active,
.previous-enter-active,
.previous-leave-active { transition: transform 0.4s cubic-bezier(0.3, 0, 0.1, 1), opacity 0.4s; }

.next-leave-active,
.previous-leave-active { position: absolute; top: 4px; left: 4px; }

.next-enter-from,
.previous-leave-to { transform: translateX(115%); opacity: 0; }

.next-leave-to,
.previous-enter-from { transform: translateX(-115%); opacity: 0; }

@media (prefers-reduced-motion: reduce) {
	.days { transition: none !important; }
}

/* Dots of 3 every 4, as in the menu bar: close enough to read as one block that fills up. */
.days {
	display: block;
	height: calc(var(--calendar) * 0.75);
	fill: currentColor;
	overflow: visible;
}

.days g:hover .day { opacity: 0.65; }

/* Now, seen from elsewhere */
.today {
	fill: #fff;
	stroke: currentColor;
	stroke-width: 0.6;
	opacity: 1;
}

/* The two lines share their columns */
.steps {
	display: grid;
	grid-template-columns: auto auto auto auto;
	align-items: center;
	line-height: calc(var(--calendar) / 2);
}

.steps.rainbow { grid-template-columns: auto auto auto; }

.step { display: contents; }

.step span {
	text-align: left;
	font-size: calc(var(--calendar) * 0.32);
	letter-spacing: 0.06em;
	text-transform: uppercase;
	opacity: 0.7;
}

.step b {
	margin-left: 0.4em;
	font-size: calc(var(--calendar) * 0.49);
}

.step .arrow {
	position: relative;
	display: flex;
	align-items: center;
	height: calc(var(--calendar) / 2);
	padding: 0 0.45rem;
}

.step .arrow svg { width: 0.4rem; }

/* What a finger can touch is larger than what is drawn: outwards, never over the other line */
.step .arrow::after {
	content: '';
	position: absolute;
	inset: -0.8rem -0.6rem 0;
}

.step:last-child .arrow::after { inset: 0 -0.6rem -0.8rem; }

.artificial {
	font-size: 0.74em;
	font-style: italic;
	white-space: nowrap;
	opacity: 0;
	transition: opacity 0.3s;
	margin-top: -0.3em;
}

.artificial.shown { opacity: 0.6; }

.gap {
	position: relative;
	font-weight: 600;
	line-height: 1.5;
}

.gap::after {
	content: '';
	position: absolute;
	inset: -0.4rem -1rem;
}

.gap svg {
	display: inline-block;
	width: 0.9em;
	margin-left: 0.45em;
	vertical-align: -0.08em;
	fill: none;
	stroke: currentColor;
	stroke-width: 3;
	stroke-linecap: round;
	stroke-linejoin: round;
	opacity: 0.7;
	transition: opacity 0.2s;
}

.gap svg.forward { transform: scaleX(-1); }
.gap:hover svg { opacity: 1; }

@media (hover: hover) {
	.card { pointer-events: auto; }
	.info:not(.travelling) .card:hover::after { opacity: 0.1; }
	.card:hover .label { opacity: 1; }
}

/* A finger needs taller lines, and a phone has the room */
@media (min-height: 700px) {
	@container (max-width: 759px) {
		.moment { --calendar: 2.7rem; }
		.step .arrow { padding: 0 0.7rem; }
	}
}

/* A phone lying down: the block goes beside the dial. */
@media (max-height: 520px) and (orientation: landscape) {
	.moment {
		--calendar: 2.4rem;
		top: 2.2rem;
		left: var(--words-left);
		right: var(--bar-right, 0px);
	}

	.info { font-size: 0.9rem; }
	.degree { font-size: 2.9rem; }

	.info:not(.travelling) .card,
	.info:not(.travelling) .dial { color: var(--ink-top); }

	.place { top: 0.85rem; left: var(--words-left); right: var(--bar-right, 0px); }
	.alone .place { left: calc(var(--bar-left, 0px) + 1rem); right: 58%; text-align: left; }
}
</style>
