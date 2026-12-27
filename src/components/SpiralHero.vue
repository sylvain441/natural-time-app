<!-- description: The second home hero: a year goes by on the plate of the 13 moons, hung on a cyan wall. Each day presses its button, the Rainbow Day falls out of the last moon, and its rainbow throws all the buttons back. The drawing is in spiralYear.js. -->
<template>
  <section class="spiral-hero" :class="{ 'is-waiting': waiting }" ref="heroEl">
    <canvas class="spiral-hero__wall" ref="wallEl" aria-hidden="true"></canvas>

    <HeroCopy :title="[$t('welcome.moonsHero.titleLine1'), $t('welcome.moonsHero.titleLine2')]" :subtitle="$t('welcome.moonsHero.subtitle')"
      :main="{ to: { name: getLocalizedRouteName('13moons', locale), query: TUTORIAL }, label: $t('welcome.moonsHero.cta.howToRead') }"
      :side="{ to: { name: getLocalizedRouteName('13moons', locale) }, label: $t('welcome.thirteenMoons.cta.open') }" />

    <div class="spiral-hero__plate" ref="plateEl" aria-hidden="true"><canvas ref="canvasEl"></canvas></div>
  </section>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';
import { useI18n } from 'vue-i18n';
import HeroCopy from '@/components/HeroCopy.vue';
import { createPlate, createWall, reachOf, CYCLE, PACE, WIDTH, X0, Y0 } from '@/components/spiralYear';
import { getLocalizedRouteName } from '@/i18n/config';
import { TUTORIAL } from '@/composables/useTutorial';

const { locale } = useI18n();
const STILL = 150; // the day shown to those who ask for less motion

const heroEl = ref(null), wallEl = ref(null), plateEl = ref(null), canvasEl = ref(null);
const waiting = ref(false); // the word to strike waits to be seen
const START = 5 * 28; // the 6th moon: the year is already under way when one arrives, and its end is not far
let wall = null, plate = null, day = START, last = 0, frame = 0, moving = false, onScreen = false, observers = [];

function measure() {
  const hero = heroEl.value?.getBoundingClientRect(), box = plateEl.value?.getBoundingClientRect();
  if (!box?.width) return;
  const unit = box.width / WIDTH, x = box.left - hero.left + X0 * unit, y = box.top - hero.top + Y0 * unit;
  // The waves are soft: one pixel for one is enough. The plate is not.
  wall.resize(Math.round(hero.width), Math.round(hero.height), x, y, unit);
  plate.resize(unit * Math.min(2, window.devicePixelRatio || 1), reachOf(x, y, hero.width, hero.height, unit));
  render(true);
}
function render(whole) { wall.draw(day); plate.draw(day, whole); }

function step(now) {
  const next = day + PACE * Math.min(50, now - last) / 1000, again = next >= CYCLE;
  day = again ? next - CYCLE : next;
  last = now;
  render(again);
  frame = requestAnimationFrame(step);
}
function play() {
  cancelAnimationFrame(frame);
  if (moving && onScreen) frame = requestAnimationFrame(now => { last = now; step(now); });
}
function jump() { getSelection()?.removeAllRanges(); day = 11 * 28; render(true); }

onMounted(() => {
  moving = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  waiting.value = moving;
  if (!moving) day = STILL;
  wall = createWall(wallEl.value); plate = createPlate(canvasEl.value);
  const resize = new ResizeObserver(measure);
  resize.observe(heroEl.value); resize.observe(plateEl.value);
  // Not before a good part of it is there: what is above is being read
  const visibility = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen) waiting.value = false;
    play();
  }, { threshold: 0.35 });
  visibility.observe(plateEl.value);
  observers = [resize, visibility];
  if (import.meta.env.DEV) heroEl.value.addEventListener('dblclick', jump); // on the dev server, straight to the 12th moon
});
onBeforeUnmount(() => {
  moving = false;
  cancelAnimationFrame(frame);
  observers.forEach(observer => observer.disconnect());
});
</script>

<style>
.spiral-hero {
  position: relative; isolation: isolate;
  display: flex; align-items: center; gap: 1.4vw;
  min-height: 100vh; min-height: 100svh;
  padding: 4rem 3.5vw 4rem 6.5vw;
  overflow: hidden;
  background: linear-gradient(to top, #7FC5D4, rgb(127 197 212 / 0) 30%), radial-gradient(110vw 110vw at 95% 0, #A8DCE6, #79C2D2);
}
.spiral-hero__wall { position: absolute; inset: 0; z-index: -1; width: 100%; height: 100%; }
.spiral-hero .hero-copy { flex: none; width: 37vw; color: #14262E; }
.spiral-hero .hero-copy h2 { font-size: clamp(1.6rem, min(3.65vw, 9vh), 5rem); line-height: 1.12; }
.spiral-hero .hero-copy__main { background: #14262E; color: #A9DDE8; }

/* the word that is not the right one */
.spiral-hero s { position: relative; display: inline-block; text-decoration: none; color: rgb(20 38 46 / .5); }
.spiral-hero s::after {
  content: ''; position: absolute; left: -2%; right: -3%; top: 64%; height: .085em;
  border-radius: 1em; background: #14262E;
  transform: rotate(-1.1deg); transform-origin: 0 50%;
  transition: transform .5s cubic-bezier(.6, 0, .2, 1) 1.1s;
}
.spiral-hero.is-waiting s::after { transform: rotate(-1.1deg) scaleX(0); transition: none; }

.spiral-hero__plate { position: relative; flex: 1; min-width: 0; max-width: calc(82vh * 1.62); margin-left: auto; aspect-ratio: 31.36 / 19.36; }
/* the canvas is wider than the plate, for its shadow: 1.6 day on each side */
.spiral-hero__plate canvas { position: absolute; left: -5.102%; top: -8.264%; width: 110.204%; height: 116.529%; }

@media (max-aspect-ratio: 105/100) {
  .spiral-hero { flex-direction: column; align-items: stretch; justify-content: center; gap: 3.2rem; min-height: min(100vh, 50rem); min-height: min(100svh, 50rem); padding: 4.5rem 5.75vw 5rem; }
  .spiral-hero .hero-copy { width: auto; }
  .spiral-hero .hero-copy h2 { font-size: clamp(1.6rem, min(8.5vw, 6.6vh), 6rem); }
  .spiral-hero__plate { flex: none; width: 100%; max-width: none; margin: 0; }
}
</style>
