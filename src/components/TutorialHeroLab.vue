<!-- description: The tutorial, on the wall of the home page. Draws the score of tutorialScore.js and handles the clicks. Knows nothing of the site around it: it opens on the last image of the home page if there is one, and says when it is left. -->
<template>
  <section class="tutorial" ref="rootEl" tabindex="-1" @keydown="onKey">
    <SunScene ref="scene">
      <template #wall>
        <div class="tutorial__hollow" ref="hollowEl">
          <!-- The sky and the mountains again, in the water -->
          <div class="tutorial__water" ref="waterEl"><svg viewBox="-95 0 190 95"><path v-for="path in [RIDGE_SOLID_PATH, RIDGE_PATH]" :key="path" :d="path" :transform="`scale(1 -1) ${RIDGE}`" fill-rule="evenodd" /></svg></div>
        </div>
        <div class="tutorial__porthole" ref="portholeEl">
          <i class="tutorial__glow" ref="glowEl"></i>
          <div class="tutorial__land" ref="landEl">
            <!-- Painted at the four moments of the wall, and fading with it -->
            <svg v-for="moment in ['night', 'dusk', 'low', 'day']" :key="moment" :class="`is-${moment}`" :data-moment="moment === 'night' ? null : moment" viewBox="-95 -95 190 95">
              <defs><linearGradient :id="`tutorial-haze-${moment}`" x1="0" y1="0" x2="0" y2="1"><stop offset=".1" class="is-peak" /><stop offset="1" class="is-foot" /></linearGradient></defs>
              <path :d="RIDGE_SOLID_PATH" :transform="RIDGE" :fill="`url(#tutorial-haze-${moment})`" /><path class="is-slope" :d="RIDGE_PATH" :transform="RIDGE" fill-rule="evenodd" />
            </svg>
          </div>
        </div>
        <div class="tutorial__rim" ref="rimEl"><i ref="rimShadowEl"></i></div>
        <svg class="tutorial__dial" viewBox="-100 -100 200 200" text-anchor="middle">
          <g v-for="layer in ['lip', 'ink']" :key="layer" :class="`is-${layer}`">
            <circle v-for="dot in DOTS" :key="dot.angle" ref="markEls" :data-angle="dot.angle" r="1.06" />
            <g v-for="mark in NUMBERS" :key="mark.angle" ref="markEls" :data-angle="mark.angle" :class="{ 'is-quarter': mark.angle % 90 === 0 }">
              <text :font-size="mark.size" :dy="mark.size * 0.353">{{ mark.angle }}</text>
            </g>
          </g>
        </svg>
        <!-- Written on both sides of the hand, which passes between the two words -->
        <svg class="tutorial__dial tutorial__names" viewBox="-100 -100 200 200">
          <g v-for="[word, side] in [['midi', -1], ['minuit', 1]]" :key="word" ref="nameEls">
            <path :d="`M0 ${side * 58}V${side * 74}m-3 ${side * -3}l3 ${side * 3}l3 ${side * -3}`" />
            <text x="-7" :y="side * 66 + 1.8" text-anchor="end">{{ word }}</text><text x="8" :y="side * 66 + 1.8">solaire</text>
          </g>
        </svg>
      </template>
    </SunScene>

    <svg class="tutorial__line" aria-hidden="true"><path ref="lineEl" pathLength="1" /><path ref="lineEndEl" /></svg>

    <button class="tutorial__quit" @click="$emit('quit')"><span>Quitter le tutoriel </span>✕</button>

    <!-- Every text is there, one over the other: the longest one makes the room, nothing moves from one step to the next. -->
    <div class="hero-copy tutorial__copy" ref="copyEl">
      <span class="tutorial__count">{{ index + 1 }}/{{ TOTAL }}</span>
      <div class="tutorial__stack">
        <h2 v-for="title in TITLES" :key="title" ref="titleEls" :aria-hidden="title !== STEPS[index].title">{{ title }}</h2>
      </div>
      <div class="tutorial__stack">
        <p v-for="(step, i) in STEPS" :key="i" ref="noteEls" :aria-hidden="i !== index"><span class="tutorial__text" v-html="inline(step.text)"></span></p>
      </div>
      <div class="hero-copy__cta">
        <button class="hero-copy__main" :class="{ 'is-waiting': !settled }" @click="next">
          <span>{{ index === STEPS.length - 1 ? 'Recommencer' : 'Suivant' }}</span><span class="hero-copy__arrow">{{ index === STEPS.length - 1 ? '↺' : '→' }}</span>
        </button>
        <button class="hero-copy__side" :class="{ 'is-absent': index === 0 }" @click="go(index - 1)"><span>Revenir</span></button>
      </div>
    </div>

    <!-- The day goes by along a slot. The parts show when it is approached. -->
    <nav class="tutorial__rail">
      <div class="tutorial__slot">
        <button v-for="part in RAIL" :key="part.name" :style="{ left: `${part.at * 100}%` }" :disabled="part.first >= STEPS.length" @click="go(part.first)"><span>{{ part.name }}</span></button>
        <i ref="headEl"></i>
      </div>
    </nav>
  </section>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import '@fontsource/playfair-display/900.css';
import '@fontsource/poppins/400.css';
import '@fontsource/poppins/500.css';
import '@fontsource/poppins/600.css';
import SunScene, { lastScene } from '@/components/SunScene.vue';
import { OPENING, PARTS, STEPS } from '@/components/tutorialScore';
import { RIDGE_PATH, RIDGE_SOLID_PATH, ridgeTransform } from '@/components/tutorialRidge';
import { interpolateNumber, mixHexColors, smoothstep } from '@/utils/color';

defineEmits(['quit']);

const RADIANS = Math.PI / 180;
const RIDGE = ridgeTransform(234); // wider than the hollow: its edge cuts the mountains, they have no end of their own
const TITLES = [...new Set(STEPS.map(step => step.title))];
const TOTAL = PARTS.reduce((sum, part) => sum + part.steps, 0);
const RAIL = PARTS.map((part, i) => {
  const first = PARTS.slice(0, i).reduce((sum, before) => sum + before.steps, 0);
  return { name: part.name, first, at: first / TOTAL };
});

// THE DIAL has the proportions of the one of the app, in hundredths of its radius (ClockComponent.vue).
// In radii of the scene: the dial, the way of the sun, how much longer the hand is than on the home page.
const DIAL = 1.16, ORBIT = 0.98, REACH = 1.06;
const onDial = (angle, orbit = 88.3) => ({ angle, x: (-Math.sin(angle * RADIANS) * orbit).toFixed(2), y: (Math.cos(angle * RADIANS) * orbit).toFixed(2) });
const NUMBERS = Array.from({ length: 12 }, (_, i) => ({ ...onDial(i * 30), size: i % 3 ? 6.2 : 8.9 }));
const DOTS = Array.from({ length: 36 }, (_, i) => i * 10).filter(angle => angle % 30).map(angle => onDial(angle));

const inline = text => text.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
  .replace(/\*\*([\s\S]+?)\*\*/g, '<mark>$1</mark>').replace(/\*([^*]+)\*/g, '<u>$1</u>').replace(/\n/g, '<br>');

const rootEl = ref(null), scene = ref(null), copyEl = ref(null), titleEls = ref([]), noteEls = ref([]);
const glowEl = ref(null), hollowEl = ref(null), waterEl = ref(null), portholeEl = ref(null), landEl = ref(null), rimEl = ref(null), rimShadowEl = ref(null), markEls = ref([]), nameEls = ref([]);
const lineEl = ref(null), lineEndEl = ref(null), headEl = ref(null);

// TIME: a step, and a moment in it. The scene a step starts from is the one the previous step ends on.
const index = ref(0), time = ref(0), settled = computed(() => time.value >= length(index.value));
let opening = OPENING, starts = [];
const startOf = i => (i ? (starts[i] ??= sceneAt(i - 1, Infinity)) : opening);
function sceneAt(i, t) { const s = { ...startOf(i) }; STEPS[i].play(s, t); return s; }
const played = i => STEPS[i].play({ ...startOf(i) }, 0), length = i => played(i) + (STEPS[i].points ? 800 : 400); // the text comes when the scene has played, the line last

// Leaving a step before its end, or going back: what is on screen joins the new scene instead of jumping to it.
const JOIN_MS = 800;
let shown = null, left = null, before = 0, joined = JOIN_MS;
function join(target) {
  const rest = 1 - smoothstep(0, JOIN_MS, joined);
  if (!left || !rest) return target;
  const s = { ...target };
  for (const key of Object.keys(s)) {
    if (key === 'light') continue;
    let gap = left[key] - target[key];
    if (key === 'angle') gap = ((gap + 180) % 360 + 360) % 360 - 180;
    s[key] = target[key] + gap * rest;
  }
  return s;
}

let frame = 0, last = 0, paused = false, still = false;
function go(i) {
  if (i < 0 || i >= STEPS.length || i === index.value) return;
  const back = i < index.value;
  left = settled.value && !back ? null : shown;
  joined = 0; before = index.value;
  index.value = i;
  time.value = back || still ? length(i) : 0;
  play();
}
function next() { if (index.value < STEPS.length - 1) go(index.value + 1); else { left = shown; joined = 0; before = index.value; index.value = 0; time.value = 0; play(); } }
function step(now) {
  const ms = Math.min(50, now - last);
  last = now;
  if (!paused) { time.value = Math.min(length(index.value), time.value + ms); joined += still ? JOIN_MS : ms; }
  render();
  if (!settled.value || joined < JOIN_MS) frame = requestAnimationFrame(step);
}
function play() { cancelAnimationFrame(frame); frame = requestAnimationFrame(now => { last = now; step(now); }); }
/** Any instant, alone: seek(3, 4200) is the fourth step at 4.2 seconds. This is how it is filmed. */
function seek(i, t) {
  cancelAnimationFrame(frame);
  left = null; joined = JOIN_MS; before = Math.max(0, i - 1);
  index.value = i; time.value = Math.min(t, length(i));
  joined = t; render();
}
defineExpose({ seek, length, steps: STEPS.length });

function onKey(event) {
  const action = { ArrowRight: next, ArrowLeft: () => go(index.value - 1), ' ': () => { paused = !paused; } }[event.key];
  if (!action || (event.key === ' ' && event.target !== rootEl.value)) return;
  event.preventDefault();
  action();
}

// THE PLACE: the hand and the sun at its tip are never cut, and never touch the words. Beside them, or under them on an upright screen.
let poses = [], base = null, upright = false, home = null, box = null, line = {};
function compose() {
  if (!rootEl.value) return;
  box = rootEl.value.getBoundingClientRect();
  const { width, height } = box, words = copyEl.value.getBoundingClientRect(), rail = 0.06 * height, margin = 0.022 * Math.min(width, height);
  if (!width || !height) return;
  upright = width / height < 1.05;
  const top = upright ? words.bottom - box.top : 0, right = upright ? 0 : words.right - box.left + margin;
  const roomX = width - right - (upright ? 2 : 1) * margin, roomY = height - top - rail - margin;
  const r = Math.min(roomX / (2 * DIAL), roomY / (2 * DIAL)), x = upright ? width / 2 : Math.max(right + DIAL * r, Math.min(width - margin - DIAL * r, 0.7 * width));
  const y = top + margin + DIAL * r + (roomY - 2 * DIAL * r) * 0.5;
  const beside = { x, y, r };
  poses = [home || beside, beside];
  base = { x, y, r: Math.max(...poses.map(pose => pose.r)) };
  scene.value.place(base.x, base.y, Math.round(base.r), height + y - poses[0].y);
  // Where the line leaves each text: at the end of its longest row
  const range = document.createRange();
  noteEls.value.forEach((note, i) => {
    const walker = document.createTreeWalker(note, NodeFilter.SHOW_TEXT), text = note.firstChild.getBoundingClientRect();
    let edge = 0;
    while (walker.nextNode()) { range.selectNodeContents(walker.currentNode); for (const row of range.getClientRects()) edge = Math.max(edge, row.right); }
    line[i] = { x: edge - box.left + 14, y: text.top + text.height / 2 - box.top, side: words.right - box.left + 8 };
  });
  render();
}

const written = new Map();
function write(node, property, value) {
  if (!node) return;
  let known = written.get(node);
  if (!known) written.set(node, known = {});
  if (known[property] === value) return;
  known[property] = value;
  if (property.startsWith('--')) node.style.setProperty(property, value); else node.style[property] = value;
}
function show(node, opacity, transform) {
  const seen = opacity >= 0.004;
  write(node, 'visibility', seen ? 'inherit' : 'hidden');
  if (!seen) return;
  write(node, 'opacity', opacity.toFixed(3));
  if (transform != null) write(node, 'transform', transform);
}

function render() {
  if (!base) return;
  const i = index.value, t = time.value, s = shown = join(sceneAt(i, t));
  const pose = Object.fromEntries(['x', 'y', 'r'].map(key => [key, interpolateNumber(poses[0][key], poses[1][key], s.pose)]));
  const light = s.light ?? s.angle, R = Math.round(base.r);
  const height = scene.value.draw({ ...s, light, horizon: s.land > 0 && s.out === 1, orbit: ORBIT, ember: 1 - s.out, hand: s.hand > 0.01 ? 1 : 0, reach: interpolateNumber(1, REACH, s.pose) * Math.max(0.01, s.hand), shift: [Math.round(pose.x) - Math.round(base.x), Math.round(pose.y) - Math.round(base.y), Math.round(pose.r) / R] });

  // The hollow is the place of the sun, found when it leaves. Its edge throws a shadow inside, away from the light: the same rule as in the scene.
  const sunlight = smoothstep(-0.1, 0.04, height), cast = 0.016 * interpolateNumber(2.3, 0.85, smoothstep(0, 0.6, height)) * sunlight * R;
  show(hollowEl.value, s.dug); show(rimEl.value, s.dug); show(portholeEl.value, s.dug);
  show(rimShadowEl.value, 1, `translate3d(${(Math.sin(light * RADIANS) * cast).toFixed(1)}px,${(-Math.cos(light * RADIANS) * cast + 0.005 * R).toFixed(1)}px,0)`);
  show(landEl.value, s.land ? 1 : 0, `translate3d(0,${((1 - s.land) * 62).toFixed(2)}%,0)`);
  show(waterEl.value, s.land);
  // In the dial, the glow of the evening stays behind the mountains
  show(glowEl.value, s.land * 0.9 * smoothstep(-0.4, -0.1, height) * (1 - smoothstep(-0.02, 0.2, height)),
    `translate3d(${(-Math.sin(s.angle * RADIANS) * ORBIT * R).toFixed(1)}px,${Math.min(0, Math.cos(s.angle * RADIANS) * ORBIT * R).toFixed(1)}px,0)`);
  for (const node of markEls.value) {
    const angle = Number(node.dataset.angle), landed = smoothstep(4, 24, s.numbers - angle), { x, y } = onDial(angle);
    show(node, landed * (angle < 90 || angle > 270 ? 1 : 1 - smoothstep(0, 0.35, s.land)), `translate(${x}px,${y}px)`);
  }
  // Their arrows give way to the hand, which says the same thing
  [[s.noon, 180], [s.midnight, 0]].forEach(([shown, angle], k) => {
    show(nameEls.value[k], shown);
    show(nameEls.value[k].firstChild, smoothstep(5, 14, Math.abs(((s.angle - angle + 180) % 360 + 360) % 360 - 180)));
  });

  // The words
  write(rootEl.value, '--ink', mixHexColors('#1A1917', '#F2EFE6', height < -0.055 ? 1 : 0));
  write(rootEl.value, '--button', height < -0.055 ? '#F0C43F' : '#1A1917');
  write(rootEl.value, '--button-ink', height < -0.055 ? '#1A1917' : '#F0C43F');
  const step = STEPS[i], old = STEPS[before], leaving = 1 - smoothstep(0, 280, joined), arriving = smoothstep(260, 620, joined);
  const end = played(i), told = Math.min(smoothstep(end, end + 400, t), arriving);
  titleEls.value.forEach((node, k) => show(node, TITLES[k] === step.title ? (old.title === step.title ? 1 : arriving) : TITLES[k] === old.title ? leaving : 0));
  noteEls.value.forEach((node, k) => show(node, k === i ? told : k === before ? leaving : 0, k === i ? `translateY(${(6 * (1 - told)).toFixed(1)}px)` : null));

  // The line, from the text to what it speaks of
  const drawn = step.points ? smoothstep(end + 300, end + 800, t) * arriving : 0;
  show(lineEl.value, drawn ? 1 : 0); show(lineEndEl.value, smoothstep(0.9, 1, drawn));
  if (drawn) {
    const { to: target, radius } = step.points, angle = upright ? step.points.upright : step.points.angle, k = pose.r;
    const a = (target === 'dial' ? angle : s.angle) * RADIANS, d = target === 'sun' ? ORBIT : target === 'dial' ? DIAL : radius;
    const goal = { x: pose.x - Math.sin(a) * d * k, y: pose.y + Math.cos(a) * d * k }, start = line[i];
    const dx = goal.x - start.x, dy = goal.y - start.y;
    // On an upright screen it goes round the buttons, along the side.
    const bend = upright ? { x: start.side, y: goal.y - 0.25 * k } : { x: start.x + dx * 0.45 + dy * 0.22, y: start.y + dy * 0.45 - dx * 0.22 };
    const toX = goal.x - bend.x, toY = goal.y - bend.y, stop = (target === 'sun' ? 0.1 * k + 14 : target === 'dial' ? 14 : 0.036 * k + 34) / (Math.hypot(toX, toY) || 1);
    const tip = { x: goal.x - toX * stop, y: goal.y - toY * stop };
    lineEl.value.setAttribute('d', `M${start.x.toFixed(1)} ${start.y.toFixed(1)}${upright ? `C${start.side.toFixed(1)} ${start.y.toFixed(1)} ` : 'Q'}${bend.x.toFixed(1)} ${bend.y.toFixed(1)} ${tip.x.toFixed(1)} ${tip.y.toFixed(1)}`);
    write(lineEl.value, 'strokeDashoffset', (1 - drawn).toFixed(3));
// Its head opens along the way it arrives
    const way = Math.atan2(toY, toX), wing = side => `${(tip.x - 11 * Math.cos(way + side)).toFixed(1)} ${(tip.y - 11 * Math.sin(way + side)).toFixed(1)}`;
    lineEndEl.value.setAttribute('d', `M${wing(0.6)}L${tip.x.toFixed(1)} ${tip.y.toFixed(1)}L${wing(-0.6)}`);
  }
  write(headEl.value, 'left', `${((i + Math.min(1, Math.max(0, t / length(i)))) / TOTAL * 100).toFixed(2)}%`);
}

let resize = null;
onMounted(() => {
  still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (lastScene.r) { home = { x: lastScene.x, y: lastScene.y, r: lastScene.r }; opening = { ...OPENING, angle: ((lastScene.angle % 360) + 360) % 360 }; }
  document.documentElement.classList.add('tutorial-open');
  rootEl.value.focus({ preventScroll: true });
  compose();
  resize = new ResizeObserver(compose);
  resize.observe(rootEl.value); resize.observe(copyEl.value);
  document.fonts?.ready.then(compose);
  joined = 0;
  time.value = still ? length(0) : home ? -450 : 0; // the words change first, over an image that has not moved yet
  play();
});
onBeforeUnmount(() => {
  cancelAnimationFrame(frame);
  resize?.disconnect();
  document.documentElement.classList.remove('tutorial-open');
});
</script>

<style>
html.tutorial-open { overflow: hidden; }
.tutorial {
  --dial: 1.16; /* DIAL */
  position: fixed; inset: 0; z-index: 60; overflow: hidden; outline: none;
  background: #EFE9DD; color: var(--ink, #1A1917);
  font-family: "Poppins", system-ui, -apple-system, "Segoe UI", sans-serif; -webkit-font-smoothing: antialiased;
}
.tutorial button { background: none; border: 0; padding: 0; color: inherit; font-family: inherit; cursor: pointer; }

/* THE SCENE, in units of r */
.sun-scene :is(.tutorial__hollow, .tutorial__porthole, .tutorial__rim, .tutorial__dial) { left: calc(var(--r) * var(--dial) * -1); top: calc(var(--r) * var(--dial) * -1); width: calc(var(--r) * var(--dial) * 2); height: calc(var(--r) * var(--dial) * 2); }
.tutorial__hollow, .tutorial__porthole, .tutorial__rim { border-radius: 50%; overflow: hidden; visibility: hidden; will-change: transform, opacity; }
.tutorial__hollow { background: rgb(62 44 24 / .045); }
.tutorial__rim { box-shadow: 0 1.5px 0 rgb(255 255 255 / .45); }
/* All that is outside the hollow, and slides over it */
.sun-scene .tutorial__rim i { inset: -30%; will-change: transform; background: radial-gradient(closest-side, rgb(62 44 24 / 0) 61.7%, rgb(62 44 24 / .3) 62.9%); }

/* Only the half above the water: the mountains rise from it */
.sun-scene .tutorial__porthole { height: calc(var(--r) * var(--dial)); border-radius: 999vmax 999vmax 0 0; }
.sun-scene .tutorial__land { left: 0; top: 0; width: 100%; height: 100%; visibility: hidden; will-change: transform; }
.sun-scene .tutorial__water { left: 0; top: 50%; width: 100%; height: 50%; visibility: hidden; will-change: opacity; -webkit-mask-image: linear-gradient(#000, transparent 55%); mask-image: linear-gradient(#000, transparent 55%); }
.sun-scene :is(.tutorial__land, .tutorial__water) svg { inset: 0; width: 100%; height: 100%; }
.tutorial__water svg { fill: #2C3A44; opacity: .16; }
.tutorial__land .is-night { --peak: #2A3E56; --foot: #22344A; --slope: #15212F; }
.tutorial__land .is-dusk { --peak: #8F8478; --foot: #A08D7B; --slope: #5C5A5C; }
.tutorial__land .is-low { --peak: #F1D6B0; --foot: #EBC79A; --slope: #B08A66; }
.tutorial__land .is-day { --peak: #FAF6EC; --foot: #EAE3D4; --slope: #9A9C97; }
.tutorial__land .is-peak { stop-color: var(--peak); } .tutorial__land .is-foot { stop-color: var(--foot); }
.tutorial__land .is-slope { fill: var(--slope); }

.tutorial__dial .is-lip { fill: #FFF; opacity: .5; transform: translateY(.45px); }
.tutorial__dial .is-ink { fill: rgb(16 15 14 / .55); }
.tutorial__dial .is-ink .is-quarter { fill: rgb(16 15 14 / .85); }
.tutorial__dial text { font-weight: 600; }
.tutorial__dial :is(circle, g > g) { visibility: hidden; }
.tutorial .tutorial__names { z-index: 2; }
.tutorial__names path { fill: none; stroke: var(--ink); stroke-width: 1.1; stroke-linecap: round; stroke-linejoin: round; }
.tutorial__names text { fill: var(--ink); font-size: 5.2px; font-weight: 500; text-transform: uppercase; letter-spacing: .16em; }

.sun-scene .tutorial__glow { left: 50%; top: 100%; width: calc(var(--r) * 1.4); height: calc(var(--r) * 1.4); margin: calc(var(--r) * -.7); visibility: hidden; will-change: transform, opacity; background: radial-gradient(closest-side, rgb(238 140 70 / .8), rgb(238 140 70 / .35) 50%, rgb(238 140 70 / 0)); }
/* The dial takes the whole height: only the cross is left beside it */
@media (min-aspect-ratio: 105/100) {
  section.tutorial .tutorial__quit { right: 1.6rem; font-size: 1rem; }
  .tutorial__quit span { display: none; }
}
/* The sun goes behind the mountains, the hand in front of everything */
.tutorial :is(.tutorial__porthole, .tutorial__rim) { z-index: 1; }
.tutorial .sun-scene__hand { z-index: 2; }

/* THE WORDS: those of the home page */
.tutorial .hero-copy { color: inherit; transition: none; }
.tutorial__copy { position: absolute; left: 6.5vw; top: 47%; transform: translateY(-50%); max-width: min(34vw, 40rem); }
.tutorial__count { display: block; margin-bottom: .5rem; font-size: clamp(.66rem, .92vw, .9rem); font-weight: 500; letter-spacing: .2em; font-variant-numeric: tabular-nums; opacity: .7; }
.tutorial__stack { display: grid; }
.tutorial__stack > * { grid-area: 1 / 1; visibility: hidden; }
.tutorial__copy.hero-copy h2 { font-size: clamp(1.8rem, min(3.5vw, 7vh), 4.4rem); text-wrap: balance; }
.tutorial__copy.hero-copy p { max-width: 27em; line-height: 1.5; }
.tutorial__text { display: block; }
.tutorial__copy mark {
  background: linear-gradient(101deg, rgb(240 196 63 / 0) .5%, rgb(240 196 63) 2.2%, rgb(240 196 63 / .92) 5.5%, rgb(240 196 63 / .92) 92%, rgb(240 196 63) 96%, rgb(240 196 63 / 0) 99%) 0 100% / 100% 92% no-repeat;
  color: #1A1917; border-radius: .42em .15em; padding: .06em .26em; margin: 0 -.18em; -webkit-box-decoration-break: clone; box-decoration-break: clone;
}
.tutorial__copy u { text-decoration: none; white-space: nowrap; background: linear-gradient(#F0C43F, #F0C43F) 0 calc(100% - .08em) / 100% .16em no-repeat; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
.tutorial .hero-copy__main { cursor: pointer; background: var(--button); color: var(--button-ink); padding: .85em 1.7em; box-shadow: inset 0 0 0 1.5px var(--button); transition: transform .25s ease, background .4s, color .4s; }
/* While the scene plays, "next" is within reach but steps back. */
.tutorial .hero-copy__main.is-waiting { background: transparent; color: var(--ink); box-shadow: inset 0 0 0 1.5px var(--ink); opacity: .55; }
@media (hover: hover) { .tutorial .hero-copy__main.is-waiting:hover { opacity: 1; } }
.tutorial .hero-copy__side { padding-left: 1.7rem; }
.tutorial .is-absent { visibility: hidden; }
.tutorial .tutorial__quit { position: absolute; top: 1.6rem; right: 6.5vw; font-size: clamp(.66rem, .92vw, .9rem); font-weight: 500; text-transform: uppercase; letter-spacing: .2em; opacity: .7; }
.tutorial__quit:hover { opacity: 1; }

.tutorial__line { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.tutorial__line path { fill: none; stroke: var(--ink); stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; visibility: hidden; }
.tutorial__line path:first-child { stroke-dasharray: 1; }

.tutorial__rail { position: absolute; left: 0; right: 0; bottom: 0; height: 7.5%; padding: 0 6.5vw; display: flex; align-items: center; }
.tutorial__slot { position: relative; width: 100%; height: 3px; border-radius: 9px; background: color-mix(in srgb, var(--ink) 22%, transparent); }
.tutorial__slot i { position: absolute; top: 50%; width: 16px; height: 16px; margin: -8px; border-radius: 50%; background: #F3C843; box-shadow: 0 3px 5px rgb(62 44 24 / .35), inset 0 1px 0 rgb(255 255 255 / .3); pointer-events: none; }
.tutorial .tutorial__slot button { position: absolute; top: 50%; width: 9px; height: 9px; margin: -4.5px; border-radius: 50%; background: var(--ink); opacity: 0; transition: opacity .25s; }
.tutorial__rail:is(:hover, :focus-within) button { opacity: .8; }
.tutorial__rail:is(:hover, :focus-within) button:disabled { opacity: .35; cursor: default; }
.tutorial__slot button span { position: absolute; left: 0; bottom: 1.1rem; white-space: nowrap; font-size: .75rem; }

@media (max-aspect-ratio: 105/100) {
  .tutorial__copy { top: 8%; right: 6.5vw; max-width: none; transform: none; }
  .tutorial__copy.hero-copy h2 { font-size: clamp(1.8rem, min(8vw, 4.6vh), 4.4rem); }
  .tutorial .hero-copy__cta { flex-direction: row; align-items: center; }
}
</style>
