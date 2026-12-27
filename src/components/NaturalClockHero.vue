<!-- description: The home hero: the sun hung on a bare wall falls in the evening with its shadow, day after day, beside its words. The drawing is in SunScene.vue. -->
<template>
  <section class="clock-hero" ref="heroEl">
    <SunScene ref="scene" />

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
const STILL_ANGLE = 222; // when animations are not wanted

const heroEl = ref(null), scene = ref(null), copy = ref(null);
let angle = STILL_ANGLE, position = START, last = 0, frame = 0, moving = false, onScreen = true, observers = [];

// The clock is composed with the text, whatever its language or size. Two promises: the hand and the moustaches are
// never cut by the edge of the screen (REACH), and the plate goes behind the text a little, never its moustaches.
const REACH = 0.86;
function textEdge(origin) {
  const range = document.createRange(), walker = document.createTreeWalker(copy.value.$el, NodeFilter.SHOW_TEXT);
  let right = 0;
  while (walker.nextNode()) {
    range.selectNodeContents(walker.currentNode);
    for (const line of range.getClientRects()) right = Math.max(right, line.right);
  }
  return right - origin;
}
function compose() {
  if (!heroEl.value) return;
  const box = heroEl.value.getBoundingClientRect(), { width, height } = box;
  if (!width || !height) return;
  let x, y, radius;
  if (width / height < 1.05) { // upright: under the text, a little wider than the screen
    const under = copy.value.$el.getBoundingClientRect().bottom - box.top;
    radius = Math.min(0.6 * width, (height - under) / (REACH + 0.75));
    x = width / 2;
    y = Math.min(under + 1.1 * radius, height - REACH * radius);
    y += Math.max(0, height - REACH * radius - y) * 0.2;
  } else { // beside the text
    const right = textEdge(box.left);
    radius = Math.min(0.53 * height, (width - right) / (2 * REACH));
    x = Math.max(right + REACH * radius, Math.min(width - REACH * radius, 0.71 * width));
    y = height / 2 + 0.13 * radius;
  }
  scene.value.place(x, y, Math.round(radius), height);
  render();
}

function render() {
  heroEl.value.classList.toggle('is-night', scene.value.draw({ angle }) < -0.05);
}

function step(now) {
  position = (position + pace(position) * Math.min(50, now - last) / 1000) % LOOP;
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
  if (moving) angle = handAngle(position);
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
.clock-hero.is-night .hero-copy { color: #F2EFE6; }
.clock-hero.is-night .hero-copy__main { background: #F0C43F; color: #1A1917; }

@media (max-aspect-ratio: 105/100) {
  .clock-hero .hero-copy { top: 8%; right: 6.5vw; max-width: none; transform: none; }
}
@media (min-aspect-ratio: 105/100) and (max-height: 520px) {
  .clock-hero { min-height: 0; }
}
</style>
