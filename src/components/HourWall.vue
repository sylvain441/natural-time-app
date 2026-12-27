<!-- description: The wall behind the clock and behind the 13 moons, in the light of the hour. Grounds laid one over the other that only fade: cream by day for the clock, cyan for the moons, the horizon at dusk, then the blue of the first screen, then the night. No canvas. The height of the sun is read in utils/hourWall.js. -->
<template>
	<div class="hour-wall" :class="tones" :style="style" aria-hidden="true">
		<div class="blue"></div>
		<div class="night" :style="{ opacity: light.night }"></div>
		<!-- The horizon leans a little, warmer on the side of the sun -->
		<div class="dusk" :class="{ mirrored: isMorning }" :style="{ opacity: light.dusk }"></div>
		<div class="low" :class="{ mirrored: isMorning }" :style="{ opacity: light.low }"></div>
		<div class="day" :style="{ opacity: light.day }"></div>
		<div class="round lamp" :style="{ opacity: light.lamp }"></div>
		<div v-if="size" class="round ember" :style="{ opacity: light.ember }"></div>
		<div class="grain"></div>
	</div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
	light: { type: Object, required: true }, // from utils/hourWall.js
	tones: { type: String, default: 'clock' }, // or 'moons'
	time: { type: Number, default: 225 }, // degrees, of the sun
	hemisphere: { type: Number, default: 1 },
	size: { type: Number, default: 0 }, // px, diameter of the ring the sun goes round. Without it there is no sun to see, only its light
});

const sun = computed(() => { const turn = props.time * Math.PI / 180; return { x: -Math.sin(turn) * props.hemisphere, y: Math.cos(turn) }; });
const isMorning = computed(() => sun.value.x < 0);
const style = computed(() => ({ ...(props.size && { '--r': `${props.size / 2}px` }), '--sun-x': sun.value.x.toFixed(4), '--sun-y': sun.value.y.toFixed(4) }));
</script>

<style scoped>
/* Taller than its column: the clock slides up a little in some modes, and the bar of the site takes the bottom of a phone. As wide as the window: it goes on behind the side panel. */
.hour-wall { --x: var(--clock-x, 50%); --r: 38vmin; position: absolute; top: -12rem; bottom: -12rem; left: calc(-1 * var(--clock-left, 0px)); width: 100vw; overflow: hidden; pointer-events: none; }
.hour-wall div { position: absolute; inset: 0; }
.hour-wall .mirrored { transform: scaleX(-1); }

/* The clock: the grounds of the first screen (SunScene.vue), and the horizon of outside */
.blue { background: radial-gradient(circle at 50% 50%, #263B52, #1A2A3D 45%, #101A27); }
.night { background: radial-gradient(circle at 50% 50%, #1A232F, #111822 42%, #090D13 85%); }
.dusk { background: linear-gradient(168deg, #34536B 12%, #66808A 36%, #B79A7B 60%, #DE955F 82%); }
.low { background: linear-gradient(168deg, #D9D3C0 12%, #EBCBA0 48%, #F0B881 86%); }
.day { background: #EFE9DD; }
.lamp { background: radial-gradient(closest-side, #FFFBF0, rgb(255 251 240 / .6) 45%, rgb(255 251 240 / 0)); }

/* The 13 moons: their cyan, that goes down to the same night */
.moons .blue { background: radial-gradient(circle at 50% 50%, #204557, #173644 45%, #0E212B); }
.moons .dusk { background: linear-gradient(168deg, #1C465B 12%, #3E7E93 48%, #86C2CB 86%); }
.moons .low { background: linear-gradient(168deg, #62A9BB 12%, #83C6D2 55%, #A9D9DD 88%); }
.moons .day { background: linear-gradient(#93D3DF, #7AC3D3); }
.moons .lamp { background: radial-gradient(closest-side, rgb(214 239 231 / .75), rgb(214 239 231 / .4) 45%, rgb(214 239 231 / 0)); }

.hour-wall .round { inset: auto; left: var(--x); top: 50%; }
.hour-wall .lamp { --d: calc(var(--r) * 5); width: var(--d); height: var(--d); margin: calc(var(--d) / -2); transform: translate(calc(var(--sun-x) * 1.3 * var(--r)), calc(var(--sun-y) * 1.3 * var(--r))); }
/* Around a small sun: no edge, it would be a second one */
.hour-wall .ember { --d: calc(var(--r) * 2.6); width: var(--d); height: var(--d); margin: calc(var(--d) / -2); transform: translate(calc(var(--sun-x) * var(--r)), calc(var(--sun-y) * var(--r))); background: radial-gradient(closest-side, rgb(238 140 70 / .62), rgb(238 140 70 / .44) 22%, rgb(238 140 70 / .2) 50%, rgb(238 140 70 / .06) 76%, rgb(238 140 70 / 0)); }
.hour-wall .grain { background: url('@/assets/sky/grain.png') 0 0 / 96px; opacity: .3; }
</style>
