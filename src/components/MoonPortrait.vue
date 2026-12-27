<!-- description: One moon of the app shown as an object, turned like the clock of ClockPortrait.vue. It is the real drawing: whatever changes in the calendar changes here. -->
<template>
  <div class="moon-portrait" aria-hidden="true">
    <div class="moon-portrait__body">
      <i class="moon-portrait__shadow"></i>
      <i v-for="layer in 10" :key="layer" class="moon-portrait__edge" :style="{ '--layer': layer }"></i>
      <div class="moon-portrait__plate" ref="plateEl"><canvas ref="canvasEl"></canvas></div>
    </div>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { createCalendar, MARGIN } from '@/components/spiralCalendar';
import { MOON_WIDTH, shape } from '@/components/spiralPlate';
import '@fontsource/playfair-display/700.css';
import '@fontsource/poppins/500.css';
import '@fontsource/poppins/600.css';

// The 11th day of the 5th moon: ten days lived in their colours, and the day itself, green as every 11th
const FORM = shape(0.84), MOON = 4, DAY = 10;
const RATIO = `${MOON_WIDTH} / ${FORM.moonHeight}`;
const { t, locale } = useI18n();
const plateEl = ref(null), canvasEl = ref(null);
let calendar = null, observer = null;

function draw() {
  const unit = plateEl.value.offsetWidth / MOON_WIDTH;
  if (!unit) return;
  calendar.resize(unit * Math.min(2, window.devicePixelRatio || 1) * 1.2); // seen from close and turned: a little sharper than the screen
  calendar.draw(MOON * 28 + DAY, { moon: MOON, title: `${t('display.moon')} 05`, isStepped: false });
}
onMounted(() => {
  calendar = createCalendar(canvasEl.value, FORM, true);
  observer = new ResizeObserver(draw); observer.observe(plateEl.value);
  // A canvas does not wait for its fonts: they are asked for by name, with the letters of the title
  const write = () => { draw(); Promise.all([document.fonts.load('700 20px "Playfair Display"', `${t('display.moon')} 05`), document.fonts.load('500 20px Poppins'), document.fonts.load('600 20px Poppins')]).then(() => { if (plateEl.value) draw(); }, () => {}); };
  write();
  watch(locale, write);
});
onBeforeUnmount(() => observer?.disconnect());
</script>

<style>
.moon-portrait { --width: min(42vw, 35rem); --room: calc(var(--width) * .1); width: calc(var(--width) + 2 * var(--room)); margin: calc(var(--room) * -1); padding: var(--room); content-visibility: auto; perspective: calc(var(--width) * 2.6); }
.moon-portrait__body { position: relative; aspect-ratio: v-bind(RATIO); transform-style: preserve-3d; transform: rotateX(8deg) rotateY(27deg) rotateZ(-2deg); }
.moon-portrait__plate, .moon-portrait__edge, .moon-portrait__shadow { position: absolute; inset: 0; border-radius: calc(var(--width) * .055); }
.moon-portrait__plate { overflow: hidden; background: #F4F2E9; }
/* the canvas holds the shadow the plate has on its wall: here it is cut, the plate has another one */
.moon-portrait__plate canvas { position: absolute; left: calc(100% * v-bind('-MARGIN / MOON_WIDTH')); top: calc(100% * v-bind('-MARGIN / FORM.moonHeight')); width: calc(100% * v-bind('1 + 2 * MARGIN / MOON_WIDTH')); max-width: none; }
.moon-portrait__edge { background: #C9C4B2; transform: translateZ(calc(var(--layer) * var(--width) * -.0035)); }
.moon-portrait__shadow { background: rgb(5 30 38 / .42); box-shadow: 0 0 calc(var(--width) * .03) calc(var(--width) * .012) rgb(5 30 38 / .42); transform: translate3d(-8%, 13%, calc(var(--width) * -.13)); }
@media (max-width: 860px) { .moon-portrait { --width: min(84vw, 27rem); } }
</style>
