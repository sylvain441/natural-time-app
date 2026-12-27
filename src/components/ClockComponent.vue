<template>
	<div class="clock-wrapper flex items-center justify-center" ref="clockWrapper" :style="{ '--size': `${BASESIZE}px` }">
		<HourWall v-if="!bare" :light="wall.light" :time="context.naturalDate.time" :hemisphere="context.hemisphere" :size="BASESIZE" />
		<div class="clock-box relative" :class="{ turnable }" ref="clockBox" :style="clockBoxStyle"
			@pointerdown="grab" @pointermove="turn" @pointerup="drop" @pointercancel="drop">

			<!-- SHADOW of the ring on the wall. It grows with the ring: alone, it would draw a hole around the plate -->
			<Transition name="scale-with-delay">
				<div v-if="clockSkin.dayNightRingDisplay && !bare" class="ring-shadow nt-box-outer"></div>
			</Transition>

			<!-- DAY / NIGHT -->
			<Transition name="scale-with-delay">
				<div v-if="clockSkin.dayNightRingDisplay" class="clock-day-night nt-box-outer" :class="clockSkin.dayNightRing">
					<div class="horizon-ring nt-box-outer"></div>
				</div>
			</Transition>

			<!-- HAND NTZ-->
			<Transition name="fade">
				<div v-if="clockSkin.ntzDisplay && !diyMode" class="clock-hand-ntz nt-box-outer" :class="clockSkin.ntzHand">
					<div class="turn nt-box-outer" style="--angle: var(--ntz-angle)">
						<HandNtzSVG class="mirror" fill="currentColor"/>
					</div>
				</div>
			</Transition>

			<!-- SUN: between the ring and the plate, it sets on the edge of the plate, right on the gold mark, and stays there unlit -->
			<Transition name="scale-with-delay">
				<div v-if="clockSkin.sunDisplay" class="clock-sun nt-box-outer">
					<div class="turn nt-box-outer" style="--angle: var(--time)">
						<div class="body sun-body"></div>
					</div>
				</div>
			</Transition>

			<!-- MOON: always there, resting on the edge while it is under the horizon -->
			<Transition name="fade">
				<div v-if="clockSkin.moonDisplay" class="clock-moon nt-box-outer">
					<div class="turn nt-box-outer" style="--angle: var(--moon-angle)">
						<div class="body moon-body">
							<svg class="moon-lit" viewBox="-1 -1 2 2"><path :d="moonLit" fill="#EAE7DF" /></svg>
							<!-- SEAS, the right way up for each hemisphere -->
							<div class="moon-seas"></div>
						</div>
					</div>
				</div>
			</Transition>

			<!-- DIAL: a plate laid over the ring, its shadow turns with the sun -->
			<Transition name="fade">
				<div v-if="clockSkin.dialDisplay" class="nt-box-outer">
					<div class="nt-box-inner dial-face" :class="clockSkin.dial"></div>
				</div>
			</Transition>

			<!-- ENGRAVING: moustaches, title, numbers and dots, cut in the same plate by the same tool -->
			<div class="nt-box-outer pointer-events-none">
				<svg class="w-full h-full overflow-visible" viewBox="-100 -100 200 200">
					<defs>
						<clipPath :id="`${id}-moustache`"><path :d="moustacheShape" /></clipPath>
						<clipPath :id="`${id}-equinox`"><path :d="EQUINOX" /></clipPath>
					</defs>

					<!-- MUSTACHES -->
					<!-- Display logic based on context.mustaches.averageMustacheAngle:
						 - < 3° (équatorial) : axe des équinoxes seul (les 4 moustaches se chevauchent et n'apportent pas d'info)
						 - 3° à <90° (tempéré) : axe des équinoxes + 4 moustaches solstices
						 - >= 90° (polaire, au-delà du cercle polaire) : barre verticale seule -->
					<Transition name="fade">
						<g v-if="clockSkin.mustachesDisplay && !isSmall">
							<g v-for="cut in cuts" :key="cut.id" :class="cut.skin" :style="{ '--angle': cut.angle }">
								<g class="lip"><path class="cut" :d="cut.shape" /></g>
								<g class="cut">
									<path :d="cut.shape" fill="currentColor" />
									<path class="side" :d="cut.shape" />
									<!-- The floor of the groove, slid away from the sun: what it uncovers is the wall in shadow -->
									<g :clip-path="`url(#${cut.clip})`"><g class="uncut"><g class="floor"><path class="cut" :d="cut.shape" fill="currentColor" /></g></g></g>
								</g>
							</g>
						</g>
					</Transition>

					<!-- TITLE: written on the equinox axis, as on the wooden clocks -->
					<Transition name="fade">
						<g v-if="titleOnAxis" class="font-bold" :class="clockSkin.title" :font-size="titleHalves.size">
							<g v-for="layer in ENGRAVED" :key="layer" :class="layer">
								<text x="-9.5" :dy="titleHalves.size * DASH" text-anchor="end">– {{ titleHalves.left }}</text>
								<text x="9.5" :dy="titleHalves.size * DASH">{{ titleHalves.right }} –</text>
							</g>
						</g>
					</Transition>

					<!-- LONGITUDE: the natural time this dial tells -->
					<Transition name="fade">
						<g v-if="clockSkin.longitudeDisplay && !isSmall" class="font-medium" :class="clockSkin.title" text-anchor="middle" font-size="5" opacity=".42">
							<text v-for="layer in ENGRAVED" :key="layer" :class="layer" y="41">{{ context.naturalDate.toLongitudeString() }}</text>
						</g>
					</Transition>

					<!-- NUMBERS, and one dot every 10° between them, on the same circle -->
					<Transition name="fade">
						<g v-if="clockSkin.numbersDisplay" class="clock-numbers" text-anchor="middle">
							<g v-for="layer in ENGRAVED" :key="layer" :class="layer">
								<text v-for="mark in numbers" :key="mark.angle" :data-time="mark.angle" :font-size="mark.size" :x="mark.x" :y="mark.y" :dy="mark.size * DIGIT"
									:class="mark.angle % 90 === 0 ? clockSkin.numbersMultipleOf90 : clockSkin.numbersMultipleOf30">{{ mark.angle }}</text>
							</g>
						</g>
					</Transition>
					<Transition name="fade">
						<g v-if="clockSkin.dotsDisplay" class="clock-dots">
							<g v-for="layer in ENGRAVED" :key="layer" :class="layer">
								<circle v-for="mark in dots" :key="mark.angle" :cx="mark.x" :cy="mark.y" :r="mark.r"
									:class="mark.angle % 90 === 0 ? clockSkin.dotsMultipleOf90 : mark.angle % 30 === 0 ? clockSkin.dotsMultipleOf30 : clockSkin.dotsMultipleOf10" />
							</g>
						</g>
					</Transition>

					<!-- CENTRE: the hub stays when the hand is away, everything on the dial is built around it. -->
					<circle v-if="clockSkin.dialDisplay" r="4.6" :fill="clockSkin.hub" />
				</svg>
			</div>

			<!-- TITLE under the axis: tutorial, and latitudes where the moustaches close on the axis -->
			<Transition name="fade">
				<div v-if="clockSkin.titleDisplay && !titleOnAxis && !isSmall"
					 class="clock-title nt-box-outer text-center"
					 :style="{ fontSize: `${BASESIZE * 0.03}px` }"
					 :class="clockSkin.title">
					<div class="nt-box-inner">
						<h1 :style="`padding-top: ${BASESIZE * 0.58}px;`">
							<span class="font-bold">{{ $t('clock.component.title') }}</span>
						</h1>
					</div>
				</div>
			</Transition>

			<!-- HAND, and its shadow on the plate. -->
			<Transition name="fade">
				<div v-if="clockSkin.handDisplay" class="clock-hand" style="--angle: var(--time)">
					<div class="hand-shadow nt-box-outer">
						<div class="turn nt-box-inner"><i class="rod"></i><i class="hub"></i></div>
					</div>
					<div class="nt-box-outer" :class="clockSkin.hand">
						<div class="turn nt-box-inner"><HandSVG fill="currentColor" /></div>
					</div>
				</div>
			</Transition>

			<!-- DIY ANGLES -->
			<Transition name="fade">
				<div v-if="diyMode" class="diy-angles nt-box-outer pointer-events-none rotate-180">
					<div
						v-for="marker in diyMarkers"
						:key="marker.id"
						class="diy-angle-slot text-center"
						:class="[marker.outerLayer ? 'nt-box-outer absolute' : 'nt-box-inner absolute']"
						:style="marker.slotStyle">
						<span
							class="diy-angle-label inline-block align-baseline"
							:class="`diy-angle-label--${marker.kind}`"
							:style="marker.labelStyle"
							:title="marker.title">
							{{ marker.label }}
						</span>
					</div>
				</div>
			</Transition>
		</div>
	</div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, useId } from 'vue';
import { useConfigStore } from '@/stores/configStore';
import { clockSkins } from '@/stores/clockSkins';
import { storeToRefs } from 'pinia';
import HourWall from '@/components/HourWall.vue';
import { sunElevation } from '@/utils/clockLight';
import { hourWall } from '@/utils/hourWall';
import HandSVG from '@/assets/clock/hand-default.svg';
import HandNtzSVG from '@/assets/clock/hand-ntz-default.svg';
import { useI18n } from 'vue-i18n';

// Props
const props = defineProps({
	context: {
		type: Object,
		required: true
	},
	turnable: { // the hand can be turned to travel in time
		type: Boolean,
		default: false
	},
	large: { // nothing else on the page asks for room
		type: Boolean,
		default: false
	},
	diyMode: {
		type: Boolean,
		default: false
	},
	bare: { // the clock alone, as an object: no sky, no wall, filling its box, whatever the settings of the app
		type: Boolean,
		default: false
	}
});

const emit = defineEmits(['resize', 'hold', 'turn', 'release']);

// Store
const configStore = useConfigStore();
const { clockSkin: rawClockSkin } = storeToRefs(configStore);
const { t, locale } = useI18n();

// Computed property to get the translated skin
const clockSkin = computed(() => {
	if (props.bare) return clockSkins.full.default;
	return configStore.getTranslatedClockSkin(t);
});

// Refs
const clockWrapper = ref(null);
let resizeObserver = null;
const BASESIZE = ref(555); // This is our reference size

// Update computed
const clockBoxStyle = computed(() => ({
	width: `${BASESIZE.value}px`,
	height: `${BASESIZE.value}px`,
	minWidth: `${BASESIZE.value}px`,
	minHeight: `${BASESIZE.value}px`,
}));

const wall = computed(() => hourWall(sunElevation(props.context)));
const id = useId(); // several clocks on a page: each cuts its own holes

// ENGRAVING, in units of a hundredth of the ring's radius
const ENGRAVED = ['lip', 'ink']; // the lit lip of the cut first, then the cut itself
const NUMBERS_ORBIT = 79.5;
// Baselines are lowered by hand, by half a digit or up to the dash of the title: browsers do not agree on "dominant-baseline".
const DIGIT = 0.353, DASH = 0.265;
const SMALL_DIAL = 230; // px: under it only the ring, the hand and the four quarters can be read
// A moustache is a row of holes, the same as the dots of the scale. Rows as strokes were tried: they were read as other hands.
const HOLE = 1.35, HOLES = Array.from({ length: 8 }, (_, i) => 11 + i * 5.3);
const holes = radii => radii.map(radius => `M0 ${radius - HOLE}a${HOLE} ${HOLE} 0 1 1 -.01 0Z`).join('');
// The axis of the equinoxes is one plain bar, on both sides of the hub, as on the wooden clocks: neither a day nor a night is the longest there.
const EQUINOX = [1, -1].map(side => `M-1 ${side * 9}V${side * 29}A1 1 0 0 ${side > 0 ? 0 : 1} 1 ${side * 29}V${side * 9}A1 1 0 0 ${side > 0 ? 0 : 1}-1 ${side * 9}Z`).join('');

const isSmall = computed(() => BASESIZE.value < SMALL_DIAL);
const at = (angle, radius) => ({
	x: -Math.sin(angle * Math.PI / 180) * radius * props.context.hemisphere,
	y: Math.cos(angle * Math.PI / 180) * radius,
});
const numbers = computed(() => Array.from({ length: 12 }, (_, i) => i * 30)
	.filter(angle => !isSmall.value || angle % 90 === 0)
	.map(angle => ({ angle, ...at(angle, isSmall.value ? 74 : NUMBERS_ORBIT), size: isSmall.value ? 15 : angle % 90 === 0 ? 8 : 5.6 })));
const dots = computed(() => Array.from({ length: 36 }, (_, i) => i * 10)
	.filter(angle => isSmall.value ? angle % 30 === 0 && angle % 90 !== 0 : !clockSkin.value.numbersDisplay || angle % 30 !== 0)
	.map(angle => ({ angle, ...at(angle, isSmall.value ? 76 : NUMBERS_ORBIT), r: isSmall.value ? 2.4 : angle % 90 === 0 ? 1.9 : angle % 30 === 0 ? 1.4 : 0.95 })));

const moustacheAngle = computed(() => props.context.mustaches.averageMustacheAngle);
// The holes nearest the hub give way where they would touch the title, or the next row.
const moustacheShape = computed(() => {
	const clearance = titleOnAxis.value ? 4.6 : 3.1, slope = Math.sin(moustacheAngle.value * Math.PI / 180);
	const free = HOLES.filter(radius => radius * slope >= clearance);
	return holes(free.length < 5 ? [] : free); // near the equator, too few to draw a line: the axis alone remains
});
const titleOnAxis = computed(() => Boolean(clockSkin.value.titleDisplay && clockSkin.value.titleOnAxis) && !isSmall.value && moustacheAngle.value >= 14);
const cuts = computed(() => {
	const angle = moustacheAngle.value, polar = angle >= 90, skin = clockSkin.value;
	const list = [];
	if (!titleOnAxis.value || polar) list.push({ id: 'equinox', angle: polar ? 0 : 90, shape: EQUINOX, clip: `${id}-equinox`, skin: skin.mustachesEquinox });
	if (angle >= 3 && !polar) list.push(
		{ id: 'winter-sunrise', angle: 90 + angle, skin: skin.mustachesWinterSunrise },
		{ id: 'summer-sunrise', angle: 90 - angle, skin: skin.mustachesSummerSunrise },
		{ id: 'winter-sunset', angle: 270 - angle, skin: skin.mustachesWinterSunset },
		{ id: 'summer-sunset', angle: 270 + angle, skin: skin.mustachesSummerSunset },
	);
	return list.map(cut => ({ shape: moustacheShape.value, clip: `${id}-moustache`, ...cut }));
});

// The limb on the side of the sun, then back along the terminator, half an ellipse.
const moonLit = computed(() => {
	const { phase } = props.context.moon, waxing = phase < 180 ? 1 : -1, terminator = Math.cos(phase * Math.PI / 180);
	return `M0-1A1 1 0 0 ${waxing > 0 ? 1 : 0} 0 1A${Math.abs(terminator).toFixed(4)} 1 0 0 ${(terminator > 0) === (waxing > 0) ? 0 : 1} 0-1Z`;
});

// The title is cut in two around the hub. Languages written without spaces are cut by words, never inside one.
const titleHalves = computed(() => {
	const title = t('clock.component.title');
	let words = title.split(' '), glue = ' ';
	if (words.length < 2 && typeof Intl !== 'undefined' && Intl.Segmenter) { words = [...new Intl.Segmenter(locale.value, { granularity: 'word' }).segment(title)].map(({ segment }) => segment); glue = ''; }
	const middle = Math.ceil(words.length / 2);
	const left = words.slice(0, middle).join(glue), right = words.slice(middle).join(glue);
	return { left, right, size: Math.min(5.2, 58 / Math.max(left.length, right.length, 1)) };
});

const normalizeAngle = (angle) => ((angle % 360) + 360) % 360;

const roundAngle = (angle) => Math.round(normalizeAngle(angle)) % 360;

const angleDistance = (a, b) => {
	const diff = Math.abs(normalizeAngle(a) - normalizeAngle(b));
	return Math.min(diff, 360 - diff);
};

const layerRotation = (angle) => normalizeAngle(angle) * props.context.hemisphere;

const labelFontSize = (marker) => BASESIZE.value * (marker.prominent ? 0.04 : marker.large ? 0.04 : 0.032);

const labelSlotStyle = (marker) => {
	return {
		transform: [
			`rotate(${layerRotation(marker.angle)}deg)`,
			marker.translateY ? `translateY(${marker.translateY}%)` : '',
		].filter(Boolean).join(' '),
		padding: `${BASESIZE.value * marker.orbit}px`,
		fontSize: `${labelFontSize(marker)}px`,
		lineHeight: 0,
	};
};

const isLowerHalf = (angle) => {
	const normalized = normalizeAngle(angle);
	return normalized >= 270 || normalized <= 90;
};

const shouldFlipLabel = (marker) => {
	const normalized = normalizeAngle(marker.angle);
	return marker.radial ? normalized > 180 : isLowerHalf(normalized);
};

const labelStyle = (marker) => ({
	fontSize: `${labelFontSize(marker)}px`,
	transform: [
		marker.radial ? 'rotate(90deg)' : '',
		shouldFlipLabel(marker) ? 'rotate(180deg)' : '',
	].filter(Boolean).join(' ') || undefined,
	color: marker.color,
	opacity: marker.opacity,
});

const diyMarkers = computed(() => {
	const sunAngle = normalizeAngle(props.context.naturalDate.time);
	const mustacheAmplitude = props.context.mustaches.averageMustacheAngle;
	const eventColor = 'var(--ink-bottom)'; // written on the sky, outside the dial
	const mustacheBranchOrbit = 0.15;
	const mustacheEquinoxOrbit = 0.25;

	// Aligned with the mustache rendering rules above:
	// - solstice labels (4) only in the tempered zone [3°, 90°[
	// - equinox labels (90° / 270°) only when the horizontal bar is shown (i.e. < 90°)
	const showSolsticeLabels = mustacheAmplitude >= 3 && mustacheAmplitude < 90;
	const showEquinoxLabels = mustacheAmplitude < 90;

	const rawMarkers = [
		{ id: 'sun', angle: sunAngle, label: `${roundAngle(sunAngle)}°`, title: t('clock.diy.labels.sun'), kind: 'sun', orbit: 0.03, prominent: true, lockOrbit: true },
		{ id: 'sunrise', angle: props.context.sun.sunrise, label: `${roundAngle(props.context.sun.sunrise)}°`, title: t('clock.diy.labels.sunrise'), kind: 'event', orbit: 0, outerLayer: true, color: eventColor, translateY: -3, large: true },
		{ id: 'sunset', angle: props.context.sun.sunset, label: `${roundAngle(props.context.sun.sunset)}°`, title: t('clock.diy.labels.sunset'), kind: 'event', orbit: 0, outerLayer: true, color: eventColor, translateY: -3, large: true },
		showSolsticeLabels && { id: 'mustache-summer-sunrise', angle: 90 - mustacheAmplitude, label: `${roundAngle(90 - mustacheAmplitude)}°`, title: t('clock.diy.labels.summerSunrise'), kind: 'mustache', orbit: mustacheBranchOrbit, lockOrbit: true, radial: true },
		showEquinoxLabels && { id: 'mustache-equinox-sunrise', angle: 90, label: '90°', title: t('clock.diy.labels.equinoxSunrise'), kind: 'mustache', orbit: mustacheEquinoxOrbit, lockOrbit: true, radial: true },
		showSolsticeLabels && { id: 'mustache-winter-sunrise', angle: 90 + mustacheAmplitude, label: `${roundAngle(90 + mustacheAmplitude)}°`, title: t('clock.diy.labels.winterSunrise'), kind: 'mustache', orbit: mustacheBranchOrbit, lockOrbit: true, radial: true },
		showSolsticeLabels && { id: 'mustache-winter-sunset', angle: 270 - mustacheAmplitude, label: `${roundAngle(270 - mustacheAmplitude)}°`, title: t('clock.diy.labels.winterSunset'), kind: 'mustache', orbit: mustacheBranchOrbit, lockOrbit: true, radial: true },
		showEquinoxLabels && { id: 'mustache-equinox-sunset', angle: 270, label: '270°', title: t('clock.diy.labels.equinoxSunset'), kind: 'mustache', orbit: mustacheEquinoxOrbit, lockOrbit: true, radial: true },
		showSolsticeLabels && { id: 'mustache-summer-sunset', angle: 270 + mustacheAmplitude, label: `${roundAngle(270 + mustacheAmplitude)}°`, title: t('clock.diy.labels.summerSunset'), kind: 'mustache', orbit: mustacheBranchOrbit, lockOrbit: true, radial: true },
	].filter(Boolean);

	const placed = [];
	for (const marker of rawMarkers) {
		let orbit = marker.orbit;
		while (!marker.lockOrbit && placed.some((placedMarker) => Math.abs(placedMarker.orbit - orbit) < 0.01 && angleDistance(marker.angle, placedMarker.angle) < 10)) {
			orbit += 0.045;
			if (orbit > 0.2) {
				orbit = Math.max(0.015, marker.orbit - 0.025);
				break;
			}
		}
		const placedMarker = {
			...marker,
			orbit,
		};
		placed.push({
			...placedMarker,
			slotStyle: labelSlotStyle(placedMarker),
			labelStyle: labelStyle(placedMarker),
			fontSize: labelFontSize(placedMarker),
		});
	}
	return placed;
});

// Methods
const updateScale = () => {
	if (!clockWrapper.value) return;
	const wrapperWidth = clockWrapper.value.offsetWidth;
	const wrapperHeight = clockWrapper.value.offsetHeight;
	// Alone with its few words, the clock takes the room they leave; on a low window they need more of it. Lying down, a phone has them beside.
	const maxWidth = wrapperWidth * (props.large ? 0.88 : 0.85);
	const maxHeight = !props.large ? (wrapperHeight > 520 ? Math.min(wrapperHeight * 0.55, wrapperHeight - 310) : wrapperHeight * 0.55) : wrapperHeight > 520 ? Math.min(wrapperHeight * 0.6, wrapperHeight * 1.05 - 310) : wrapperHeight * 0.6;
	// The words of the tutorial under it: 238px, as in ClockView.vue. A phone standing up in a browser has little height left.
	const maxRoom = !props.large && (wrapperHeight > 520 || wrapperHeight > wrapperWidth) ? wrapperHeight - 248 : Infinity;
	const isLying = !props.diyMode && window.matchMedia('(max-height: 520px) and (orientation: landscape)').matches; // it has the whole height, and the sun goes round it
	BASESIZE.value = props.bare ? Math.min(wrapperWidth, wrapperHeight) : isLying ? Math.min(wrapperWidth / 1.16, wrapperHeight * 0.82) : Math.min(maxWidth, maxHeight, maxRoom);
	emit('resize', BASESIZE.value);
};
watch(() => [props.large, props.diyMode], updateScale);

// TURNING THE HAND: from wherever the dial is held, it follows the finger round the hub
const clockBox = ref(null);
let held = null;
const pointerAngle = event => {
	const box = clockBox.value.getBoundingClientRect();
	const x = event.clientX - box.left - box.width / 2, y = event.clientY - box.top - box.height / 2;
	return { angle: Math.atan2(-x, y) * 180 / Math.PI * props.context.hemisphere, distance: Math.hypot(x, y) / box.width * 2 };
};
const grab = event => {
	if (!props.turnable || event.button) return;
	const { angle, distance } = pointerAngle(event);
	if (distance < 0.15 || distance > 1.05) return;
	held = { angle, x: event.clientX, y: event.clientY, moving: false };
	clockBox.value.setPointerCapture(event.pointerId);
};
const turn = event => {
	if (!held) return;
	if (!held.moving) {
		if (Math.hypot(event.clientX - held.x, event.clientY - held.y) < 4) return;
		held.moving = true;
		emit('hold');
	}
	const { angle } = pointerAngle(event);
	emit('turn', (angle - held.angle + 540) % 360 - 180);
	held.angle = angle;
};
const drop = () => { if (held?.moving) emit('release'); held = null; };

// Lifecycle hooks
onMounted(() => {
	updateScale();

	resizeObserver = new ResizeObserver(updateScale);
	if (clockWrapper.value) {
		resizeObserver.observe(clockWrapper.value);
	}
});

onUnmounted(() => {
	if (resizeObserver) {
		resizeObserver.disconnect();
	}
});
</script>
<style lang="scss" scoped>
	.nt-box-outer {
		@apply absolute inset-0 w-full h-full bg-cover bg-center;
	}
	.nt-box-inner {
		--inner-size: calc(0.9 * v-bind(BASESIZE) * 1px);
		--margin-size: calc(0.05 * v-bind(BASESIZE) * 1px);
		width: var(--inner-size);
		height: var(--inner-size);
		margin: var(--margin-size);
	}


/* Everything below is drawn from the variables of utils/clockLight.js. Nothing has a tempo of its own: change the time, the drawing follows. */
.clock-box {
	--dial-ink: rgb(26 25 23);
	--dial-number: rgb(26 25 23 / .74);
	--dial-soft: rgb(26 25 23 / .46);
	--dial-faint: rgb(26 25 23 / .34);
	--dial-engraved: color-mix(in srgb, var(--dial-ink) 42%, var(--dial-face));
}

/* 0° at the bottom, clockwise in the north, the other way in the south. What it carries is drawn pointing up. */
.turn {
	transform: rotate(calc((180 + var(--angle) * var(--hemisphere)) * 1deg));
}

.mirror {
	transform: scaleX(var(--hemisphere));
}

/* The same in the engraving, drawn pointing down. */
.cut {
	transform: rotate(calc(var(--angle) * var(--hemisphere) * 1deg));
}

.uncut {
	transform: rotate(calc(var(--angle) * var(--hemisphere) * -1deg));
}

.lip {
	fill: rgb(255 255 255 / var(--dial-lip));
	transform: translate(calc(var(--lean-x) * .45px), calc(var(--lean-y) * .45px));
}

.floor {
	transform: translate(calc(var(--lean-x) * .8px), calc(var(--lean-y) * .8px));
}

.side {
	fill: #0B1020;
	opacity: .45;
}

.ink {
	fill: currentColor;
}

.body {
	position: absolute;
	left: 43.5%;
	width: 13%;
	height: 13%;
	border-radius: 50%;
	/* a percentage of its own size: 7.692 of them make the box */
	transform: translateY(calc((43.5 - var(--orbit) * 50) * 7.6923%));
}

.sun-body {
	--orbit: var(--sun-orbit);
}

.sun-body::after {
	content: '';
	position: absolute;
	inset: 0;
	border-radius: 50%;
	background: var(--sun-color);
	box-shadow: 0 0 calc(var(--size) * .05) color-mix(in srgb, var(--sun-color) calc(var(--sun-glow-opacity) * 75%), transparent);
}

.moon-body {
	--orbit: var(--moon-orbit);
	overflow: hidden;
	background: var(--moon-shade);
	/* its light falls on the ring too */
	box-shadow:
		0 0 calc(var(--size) * .022) rgb(232 239 250 / var(--moon-halo)),
		0 0 calc(var(--size) * .085) calc(var(--size) * .012) rgb(186 206 236 / calc(var(--moon-halo) * .75));
}

.moon-seas {
	position: absolute;
	inset: 0;
	background: url('@/assets/sky/moon.webp') center / 100%;
	opacity: .8;
	transform: scale(var(--hemisphere));
}

.ring-shadow {
	border-radius: 50%;
	/* a plain edge for the direction of the light, a wide one for the distance to the wall, and what stays when nothing shines */
	box-shadow:
		calc(var(--shadow-x) * var(--size) * .045) calc(var(--shadow-y) * var(--size) * .045) calc(var(--size) * .022) rgb(var(--shade) / var(--wall-shadow)),
		calc(var(--shadow-x) * var(--size) * .06) calc(var(--shadow-y) * var(--size) * .06) calc(var(--size) * .07) rgb(var(--shade) / calc(var(--wall-shadow) * .5)),
		0 0 calc(var(--size) * .03) rgb(var(--shade) / .16);
}

.horizon-ring {
	--night: #1A2028; /* nearly black, but lighter than the night sky it stands on. Any redder and it turns violet */
	--day: #47BEE5;
	--gold: #FFD21F;
	--soft-edge: calc(min(1, var(--event-width)) / 5 * 1deg); /* not "* .2deg": the minifier turns it into an invalid "/5deg" */
	--rise-start: calc((var(--sunrise) - var(--event-width)) * 1deg);
	--rise-end: calc((var(--sunrise) + var(--event-width)) * 1deg);
	--set-start: calc((var(--sunset) - var(--event-width)) * 1deg);
	--set-end: calc((var(--sunset) + var(--event-width)) * 1deg);
	border-radius: 50%;
	background: conic-gradient(from 180deg,
			var(--night) var(--rise-start), var(--gold) calc(var(--rise-start) + var(--soft-edge)),
			var(--gold) var(--rise-end), var(--day) calc(var(--rise-end) + var(--soft-edge)),
			var(--day) var(--set-start), var(--gold) calc(var(--set-start) + var(--soft-edge)),
			var(--gold) var(--set-end), var(--night) calc(var(--set-end) + var(--soft-edge)));
	transform: scaleX(var(--hemisphere));
}

.dial-face {
	border-radius: 50%;
	background-color: var(--dial-face);
	background-image: radial-gradient(circle at 50% 35%, rgba(255, 255, 255, .05), rgba(11, 16, 32, .035));
	/* it falls on the ring: a warm shadow would look dirty on its blues */
	box-shadow:
		calc(var(--shadow-x) * var(--size) * .014) calc(var(--shadow-y) * var(--size) * .014) calc(var(--size) * .022) rgb(11 16 32 / var(--shadow-opacity)),
		0 0 calc(var(--size) * .018) rgb(11 16 32 / .26);
}

.turnable { cursor: grab; touch-action: none; }
.turnable:active { cursor: grabbing; }

/* Two dots stretched by a soft box shadow, along the hand and under its hub: far cheaper than a blur filter. */
.hand-shadow {
	opacity: var(--shadow-opacity);
	transform: translate(calc(var(--shadow-x) * var(--size) * .012), calc(var(--shadow-y) * var(--size) * .012));
}

.rod,
.hub {
	position: absolute;
	left: calc(50% - 1px);
	width: 2px;
	border-radius: 1px;
}

.rod {
	top: 12%;
	height: 38%;
	box-shadow: 0 0 calc(var(--size) * .013) calc(var(--size) * .0105) rgb(var(--shade));
}

.hub {
	top: calc(50% - 1px);
	height: 2px;
	border-radius: 50%;
	box-shadow: 0 0 calc(var(--size) * .013) calc(var(--size) * .029) rgb(var(--shade));
}

/* The lit side faces the sun, whichever way the dial turns. */
.moon-lit {
	position: absolute;
	inset: 0;
	transform: scaleX(var(--hemisphere));
}

.fade-enter-active,
.fade-leave-active {
	transition-duration: var(--nt-animation-speed);
}

.fade-enter-from,
.fade-leave-to {
	opacity: 0;
}

.scale-with-delay-enter-active,
.scale-with-delay-leave-active {
	transition: opacity var(--nt-animation-speed),
							transform 1s cubic-bezier(0.25, 0.1, 0.25, 2) 1s;
}

.scale-with-delay-enter-from,
.scale-with-delay-leave-to {
	opacity: 0;
	transform: scale(0.7);
}

.scale-with-delay-enter-to,
.scale-with-delay-leave-from {
	opacity: 1;
	transform: scale(1);
}

.diy-angle-label {
	font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
	font-variant-numeric: tabular-nums;
	font-weight: 800;
	letter-spacing: 0;
	pointer-events: auto;
	cursor: help;
	text-shadow:
		0 0 2px rgba(255, 255, 255, 0.95),
		0 0 4px rgba(255, 255, 255, 0.95),
		0 1px 8px rgba(15, 23, 42, 0.18);
}

.diy-angle-label--sun {
	color: #000;
}

.diy-angle-label--event {
	color: #0e7490;
	text-shadow: none;
}

.diy-angle-label--mustache {
	color: #64748b;
}
</style>
