<!-- description: The home hero: the sun hung on a bare wall falls in the evening with its shadow, day after day, beside its words. The drawing is in SunScene.vue. -->
<template>
  <section class="clock-hero" ref="heroEl">
    <SunScene ref="scene" :start="handAngle(START)" />

    <HeroCopy ref="copy" tag="h1" :title="[$t('welcome.clockHero.titleLine1'), $t('welcome.clockHero.titleLine2')]" :subtitle="$t('welcome.clockHero.subtitle')"
      :main="{ to: tutorialRoute, label: $t('welcome.clockHero.cta.howToRead') }"
      :side="{ to: { name: getLocalizedRouteName('time', locale) }, label: contextStore.isEmpty ? $t('welcome.naturalClock.cta.discover') : $t('welcome.naturalClock.cta.open') }" />
  </section>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { useI18n } from 'vue-i18n';
import { useContextStore } from '@/stores/contextStore';
import HeroCopy from '@/components/HeroCopy.vue';
import SunScene from '@/components/SunScene.vue';
import { getLocalizedRouteName } from '@/i18n/config';
import { TUTORIAL } from '@/composables/useTutorial';
import { smoothstep } from '@/utils/color';
import { lettersOf, placeSun } from '@/utils/heroPlace';

const props = defineProps({ asleep: { type: Boolean, default: false } }); // the tutorial is open, over it
const { locale } = useI18n();
const contextStore = useContextStore();

const tutorialRoute = computed(() => ({ name: getLocalizedRouteName('time', locale.value), query: TUTORIAL })); // told on the clock itself

// THE DAY: angle of the hand along a loop, slow through the day, quick through the night
const LOOP = 18.65, START = 2.58;
const KEYFRAMES = [
  [-3.1667, 145], [0, 180], [3, 215], [6, 252], [8.5, 285], [8.9583, 304], [9.7833, 416], [10.15, 435],
  [12.65, 468], [15.65, 505], [18.65, 540], [21.65, 575],
];
function handAngle(position) {
  let i = 1;
  while (i < KEYFRAMES.length - 2 && KEYFRAMES[i + 1][0] <= position) i += 1;
  const [before, from, to, after] = KEYFRAMES.slice(i - 1, i + 3);
  const width = to[0] - from[0], t = (position - from[0]) / width, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * from[1] + (3 * t2 - 2 * t3) * to[1]
    + (t3 - 2 * t2 + t) * width * (to[1] - before[1]) / (to[0] - before[0])
    + (t3 - t2) * width * (after[1] - from[1]) / (after[0] - from[0]);
}
function pace(position) {
  const phase = (position - START + LOOP) % LOOP;
  return 1.15 - 0.62 * (phase < 9.42 ? 1 - smoothstep(6.62, 9.42, phase) : smoothstep(9.42, LOOP, phase));
}
const heroEl = ref(null), scene = ref(null), copy = ref(null);
let angle = handAngle(START), position = START, last = 0, frame = 0, speed = 0, moving = false, onScreen = true, observers = [];

function compose() {
  const at = heroEl.value && placeSun(heroEl.value, copy.value.$el);
  if (!at) return;
  scene.value.place(at.x, at.y, at.r, at.height);
  render();
}

function render() {
  heroEl.value.classList.toggle('is-night', scene.value.draw({ angle }) < -0.05);
}

function step(now) {
  speed = Math.min(1, speed + Math.min(50, now - last) / 1500); // the hand sets off slowly from the first image
  position = (position + speed * pace(position) * Math.min(50, now - last) / 1000) % LOOP;
  last = now;
  angle = handAngle(position) % 360;
  render();
  frame = requestAnimationFrame(step);
}
function play() {
  cancelAnimationFrame(frame);
  if (!moving || !onScreen || props.asleep) return;
  frame = requestAnimationFrame((now) => { last = now; step(now); });
}

watch(() => props.asleep, play);

onMounted(() => {
  moving = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Another language, another font: the text changes size, the clock takes its place again.
  const resize = new ResizeObserver(compose);
  resize.observe(heroEl.value); resize.observe(copy.value.$el);
  const visibility = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; play(); });
  visibility.observe(heroEl.value);
  observers = [resize, visibility];
  document.fonts?.ready.then(compose);
  const hero = heroEl.value;
  if (hero.early) hero.early.disconnect(); // of heroPlace.js: from here on the app does it
  else { // the page was not made in advance: the installed app, or another page of the site before
    hero.classList.add('is-coming');
    lettersOf(copy.value.$el).then(() => { if (heroEl.value) { compose(); hero.classList.remove('is-coming'); } });
  }
  compose();
  play();
});

onBeforeUnmount(() => {
  moving = false;
  cancelAnimationFrame(frame);
  observers.forEach(observer => observer.disconnect());
});
</script>

<style>
.clock-hero {
  position: relative; overflow: hidden;
  width: 100%; height: 100vh; height: 100svh; min-height: 520px;
  background: #EFE9DD;
  font-family: "Poppins", system-ui, -apple-system, "Segoe UI", sans-serif;
  -webkit-font-smoothing: antialiased;
}
.clock-hero * { box-sizing: border-box; }

.clock-hero .hero-copy {
  position: absolute; left: 6.5vw; top: 50%; transform: translateY(-50%);
  max-width: 46vw;
}
/* On a slow connection, until the letters are there (heroPlace.js) */
.clock-hero .hero-copy { transition: color .7s, opacity .6s; }
.clock-hero .sun-scene__axis { transition: opacity .6s; }
:is(.waking .clock-hero:not(.is-set), .clock-hero.is-coming) :is(.hero-copy, .sun-scene__axis) { opacity: 0; transition: none; }
.clock-hero.is-night .hero-copy { color: #F2EFE6; }
.clock-hero.is-night .hero-copy__main { background: #F0C43F; color: #1A1917; }

@media (max-aspect-ratio: 105/100) {
  .clock-hero .hero-copy { top: 8%; right: 6.5vw; max-width: none; transform: none; }
}
@media (min-aspect-ratio: 105/100) and (max-height: 520px) {
  .clock-hero { min-height: 0; }
}
</style>
