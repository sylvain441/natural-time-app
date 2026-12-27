<!-- description: The wall, the sun as a thick plate, the hand: the one scene of the home hero and of the tutorial. draw() gives the image of a state, and the same state always gives the same image. A few layers painted once that only slide, turn and fade: any old phone can do it. -->
<template>
  <div class="sun-scene" ref="sceneEl" aria-hidden="true">
    <!-- The wall at four moments, one over the other -->
    <div class="sun-scene__wall wall-night"></div>
    <div class="sun-scene__wall wall-dusk" data-moment="dusk" :style="first.dusk"></div>
    <div class="sun-scene__wall wall-low" data-moment="low" :style="first.low"></div>
    <div class="sun-scene__wall wall-day" data-moment="day" :style="first.day"></div>
    <div class="sun-scene__axis" data-part="axis">
      <div class="sun-scene__lamp wall-lamp" data-part="lamp" :style="first.lamp"></div>
      <div class="sun-scene__ember" data-part="ember" :style="first.ember"></div>
      <slot name="wall" />
      <!-- What stands above the horizon, and sinks into it when there is one -->
      <div class="sun-scene__sky" data-part="sky">
        <!-- Painted at two sizes: the big one, shrunk to the tip of the hand, would have a ragged edge -->
        <template v-for="[name, painted] in [['big', 1], ['small', PAINTED]]" :key="name">
          <div class="sun-scene__shadow" :data-part="`${name}Shadow`" :style="[{ '--painted': painted }, first[`${name}Shadow`]]"></div>
          <div class="sun-scene__disc sun-scene__plate" :data-part="`${name}Plate`" :style="[{ '--painted': painted }, first[`${name}Plate`]]">
            <i class="is-sunset" data-part="sunset" :style="first.sunset"></i><i class="is-gold" data-part="gold" :style="first.gold"></i><i class="is-edge"></i>
          </div>
        </template>
      </div>
      <!-- Dug into whatever is behind, the sun by day, the wall by night: they never shine -->
      <svg class="sun-scene__holes" data-part="holes" :style="first.holes" viewBox="-100 -100 200 200">
        <g v-for="layer in ['lip', 'hole']" :key="layer" :class="`is-${layer}`">
          <circle v-for="(hole, i) in HOLES" :key="i" :cx="hole.x" :cy="hole.y" r="1.85" />
          <rect x="-42" y="-1.15" width="84" height="2.3" rx="1.15" />
        </g>
      </svg>
      <div class="sun-scene__hand is-shadow" data-part="handShadow" :style="first.handShadow"><i class="rod"></i><i class="hub"></i></div>
      <div class="sun-scene__hand is-dark" data-part="dark" :style="first.dark"><i class="rod"></i><i class="hub"></i></div>
      <div class="sun-scene__hand is-moonlit" data-part="moonlit" :style="first.moonlit"><i class="rod"></i><i class="hub"></i></div>
      <!-- Against the sun the hand stays dark: a second one, seen through a porthole that falls with the plate -->
      <div class="sun-scene__disc sun-scene__porthole" data-part="porthole" :style="first.porthole">
        <div class="sun-scene__still" data-part="still" :style="first.still">
          <div class="sun-scene__hand is-dark" data-part="against" :style="first.against"><i class="rod"></i><i class="hub"></i></div>
        </div>
      </div>
    </div>
    <div class="sun-scene__grain"></div>
  </div>
</template>

<script>
// Where the scene was last drawn, whichever page it was on: the tutorial takes over from the very image of the home page.
export const lastScene = {};
</script>

<script setup>
import { ref, onMounted } from 'vue';
import { interpolateNumber, smoothstep } from '@/utils/color';

const RADIANS = Math.PI / 180;

// Moustaches at 45 degrees north. The first hole is as far from the hub as the holes are from each other.
const MUSTACHE_ANGLE = 25.7;
const HOLES = [[1, 1], [1, -1], [-1, 1], [-1, -1]].flatMap(([sideX, sideY]) => Array.from({ length: 9 }, (_, i) => {
  const radius = 13.2 + 6.8 * i;
  return {
    x: (sideX * radius * Math.cos(MUSTACHE_ANGLE * RADIANS)).toFixed(2),
    y: (sideY * radius * Math.sin(MUSTACHE_ANGLE * RADIANS)).toFixed(2),
  };
}));

const SMALL_SUN = 0.1; // of the radius: the sun once it has gone to the tip of the hand
const PAINTED = 2 * SMALL_SUN;

const props = defineProps({ start: { type: Number, default: 210 } }); // the angle of the hand on the first image

const sceneEl = ref(null), first = {};
let parts = {}, written = {}, radius = 0, bottom = 0, isFirst = false;

function write(name, property, value) {
  if (isFirst) { (first[name] ||= {})[property] = value; return; }
  const key = `${name}.${property}`;
  if (written[key] === value) return;
  written[key] = value;
  for (const node of parts[name]) node.style[property] = value;
}
// What cannot be seen is not there at all: it costs nothing.
function set(name, opacity, transform) {
  const seen = opacity >= 0.004;
  write(name, 'visibility', seen ? 'inherit' : 'hidden'); // not "visible": it would show inside something hidden
  if (!seen) return;
  write(name, 'opacity', opacity.toFixed(3));
  if (transform) write(name, 'transform', transform);
}
const at = (dx, dy) => isFirst ? `translate(${[dx, dy].map(d => `calc(var(--r) * ${d.toFixed(4)})`)})` : `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0)`;

/** Everything is painted for this place: the axis of the hand and the radius of the plate, in pixels, in a box of that height. */
function place(x, y, r, height) {
  radius = r;
  bottom = Math.max(2.25 * r, height - y + 1.1 * r); // out of sight
  for (const [name, value] of [['r', r], ['x', x], ['y', y]]) sceneEl.value.style.setProperty(`--${name}`, `${Math.round(value)}px`);
  Object.assign(lastScene, { x, y, r });
}

/**
 * The image of a state. Returns the height of the sun, for the words written on the wall.
 * angle: of the hand. light: of the sun that lights the wall, the same unless the hand works alone.
 * out: 0 the sun is the big plate behind the hand, 1 it is small, at its tip. sun, marks, hand: is it there at all.
 * aside: degrees between the hand and the sun, before it has found it.
 * orbit: how far the small sun goes, in radii. ember: how much its glow shows on the wall. reach: how much longer the hand is than on the home page. horizon: whether the sun sets behind a line instead of falling down the wall. shift: [x, y, scale] away from the place.
 */
function draw({ angle, light = angle, out = 0, sun = 1, marks = 1, hand = 1, aside = 0, orbit = 1, ember = 1, reach: longer = 1, horizon = false, shift = null }) {
  const turn = light * RADIANS, midnight = ((((light + 180) % 360) + 360) % 360) - 180;
  const height = 0.177 - 0.685 * Math.cos(turn); // of the sun, as a sine
  const sunX = -Math.sin(turn), sunY = Math.cos(turn); // y goes down
  const day = smoothstep(0.02, 0.42, height), night = 1 - smoothstep(-0.28, -0.04, height);
  const sunlight = smoothstep(-0.1, 0.04, height), length = interpolateNumber(2.3, 0.75, smoothstep(0, 0.6, height));
  const drop = bottom * (1 - (midnight > 0 ? smoothstep(40, 90, midnight) : smoothstep(20, 90, -midnight))) * (1 - out);
  const rotated = `rotate(${((((angle + aside) % 360) + 360) % 360).toFixed(3)}deg)${longer === 1 ? '' : ` scale(${longer.toFixed(4)})`}`;

  write('axis', 'transform', shift ? `${at(shift[0], shift[1])} scale(${shift[2].toFixed(4)})` : '');
  write('sky', 'clipPath', horizon ? 'inset(-6000px -6000px 0 -6000px)' : '');

  set('dusk', smoothstep(-0.27, -0.09, height));
  set('low', smoothstep(-0.09, 0.05, height));
  set('day', day);
  set('lamp', 0.85 * interpolateNumber(0.55, 1, day) * sunlight, at(sunX * 1.3 * radius, sunY * 1.3 * radius));

  // The sun goes to the tip of the hand, which is not always where the light comes from
  const reach = orbit * out * radius, size = interpolateNumber(1, SMALL_SUN, out), little = size <= PAINTED;
  const scaled = out ? ` scale(${(little ? size / PAINTED : size).toFixed(4)})` : '';
  const x = -Math.sin(angle * RADIANS) * reach, y = Math.cos(angle * RADIANS) * reach + drop;
  const there = at(x, y) + scaled, gone = drop > 0.985 * bottom;
  // The glow stays on the horizon, where the sun went down
  set('ember', 0.8 * ember * sun * smoothstep(-0.4, -0.1, height) * (1 - smoothstep(-0.04, 0.16, height)), at(x, horizon ? Math.min(0, y) : y) + (out ? ` scale(${interpolateNumber(1, 0.28, out).toFixed(4)})` : ''));
  // Small, it is the light itself: it throws no shadow.
  const cast = 0.17 * length * radius * (1 - out);
  for (const [name, used] of [['big', !little], ['small', little]]) {
    set(`${name}Shadow`, used ? sun * (1 - out) * interpolateNumber(0.34, 0.24, day) * sunlight : 0, at(x - sunX * cast, y - sunY * cast) + scaled);
    set(`${name}Plate`, used && !gone ? sun : 0, there);
  }
  set('sunset', smoothstep(-0.24, -0.04, height));
  set('gold', smoothstep(-0.03, 0.22, height));
  set('holes', marks);

  // The sun is right above the hand, its shadow would hide under it: the light comes a little from the side too.
  const leanX = interpolateNumber((-sunX - 0.55) * 0.04 * length, 0.037, night);
  const leanY = interpolateNumber((-sunY + 0.35) * 0.04 * length, 0.05, night);
  set('handShadow', hand * interpolateNumber(0.3, 0.42, night), `${at(leanX * radius, leanY * radius)} ${rotated}`);
  const moonlit = 1 - smoothstep(-0.17, -0.11, height), crossing = moonlit > 0 && !gone && !out ? 1 : 0;
  set('dark', moonlit > 0.996 ? 0 : hand, rotated);
  set('moonlit', moonlit * hand, rotated);
  set('porthole', crossing, at(0, drop));
  set('still', crossing, at(0, -drop));
  set('against', crossing * hand, rotated);
  if (!isFirst) lastScene.angle = angle;
  return height;
}

// The first image is in the page itself, made in advance, before any script: in radii, since its size is not known yet
radius = 1; bottom = 9; isFirst = true;
draw({ angle: props.start });
isFirst = false;

onMounted(() => {
  // Several nodes may share a name. Whatever is painted for a moment, here or by what is put in the scene, fades with the wall.
  for (const node of sceneEl.value.querySelectorAll('[data-part], [data-moment]')) (parts[node.dataset.part || node.dataset.moment] ||= []).push(node);
});

defineExpose({ place, draw });
</script>

<style>
/* Everything is placed from the axis of the hand; r is the radius of the plate. These values only serve until place() is called. */
.sun-scene { --r: min(50vh, 30vw); --x: 71%; --y: 57%; }
.sun-scene, .sun-scene div, .sun-scene i, .sun-scene svg { position: absolute; }
.sun-scene, .sun-scene__wall, .sun-scene__grain, .sun-scene__plate i { inset: 0; }
.sun-scene *, .sun-scene { box-sizing: border-box; }
.sun-scene :is([data-part], [data-moment]) { will-change: transform, opacity; }
.sun-scene :is([data-part="axis"], [data-part="sky"]) { will-change: auto; }
.sun-scene__ember, .sun-scene__hand.is-moonlit, .sun-scene__porthole { visibility: hidden; }

.sun-scene .wall-night { background: radial-gradient(circle at var(--x) var(--y), #2B415A, #1A2A3E 45%, #0C1522); }
.sun-scene .wall-dusk { background: linear-gradient(100deg, #48687A, #93897A 58%, #D08E5E); }
.sun-scene .wall-low { background: linear-gradient(#EBCBA0, #EDBE8C); }
.sun-scene .wall-day { background: #EFE9DD; }
.sun-scene .wall-lamp { background: radial-gradient(closest-side, #FFFBF0, rgb(255 251 240 / .6) 45%, rgb(255 251 240 / 0)); }

.sun-scene__axis { left: var(--x); top: var(--y); width: 0; height: 0; }
.sun-scene__sky { width: 0; height: 0; }
.sun-scene__lamp {
  width: calc(var(--r) * 5); height: calc(var(--r) * 5); margin: calc(var(--r) * -2.5);
}
.sun-scene__ember {
  width: calc(var(--r) * 3.6); height: calc(var(--r) * 3.6); margin: calc(var(--r) * -1.8);
  background: radial-gradient(closest-side, rgb(238 140 70 / .75) 54%, rgb(238 140 70 / .22) 74%, rgb(238 140 70 / 0));
}
/* Soft edges are painted once, as gradients and box shadows: a blur filter would be computed again at every frame. */
.sun-scene__shadow {
  --d: calc(var(--r) * var(--painted) * 1.03); width: calc(var(--d) * 2); height: calc(var(--d) * 2); margin: calc(var(--d) * -1);
  background: radial-gradient(closest-side, #3E2C18 95.5%, rgb(62 44 24 / .5) 97.5%, rgb(62 44 24 / 0));
}
.sun-scene__disc, .sun-scene__holes { --d: calc(var(--r) * var(--painted, 1)); width: calc(var(--d) * 2); height: calc(var(--d) * 2); margin: calc(var(--d) * -1); }
.sun-scene__disc, .sun-scene__plate i { border-radius: 50%; }
.sun-scene__plate { background: #BE6A2C; }
.sun-scene__plate .is-sunset { background: #E2923A; }
.sun-scene__plate .is-gold { background: #F3C843; }
.sun-scene__plate .is-edge { box-shadow: inset 0 1.5px 0 rgb(255 255 255 / .28), inset 0 -1.5px 0 rgb(0 0 0 / .1); }

.sun-scene__holes { overflow: visible; }
.sun-scene__holes .is-lip { fill: #FFF; opacity: .2; transform: translateY(.7px); }
.sun-scene__holes .is-hole { fill: #0A0B0D; opacity: .8; }

.sun-scene__hand { width: 0; height: 0; color: #1B1A18; transform: rotate(222deg); }
.sun-scene__hand.is-moonlit { color: #E9E5D9; }
.sun-scene__hand.is-shadow { color: #2A1D0C; opacity: .3; }
.sun-scene__hand i { background: currentColor; }
.sun-scene__hand .rod { width: calc(var(--r) * .072); height: calc(var(--r) * .836); left: calc(var(--r) * -.036); top: calc(var(--r) * -.036); border-radius: 999px; }
.sun-scene__hand .hub { width: calc(var(--r) * .156); height: calc(var(--r) * .156); left: calc(var(--r) * -.078); top: calc(var(--r) * -.078); border-radius: 50%; }
.sun-scene__hand.is-shadow i { box-shadow: 0 0 calc(var(--r) * .03) currentColor; transform: scale(.94, .985); }
.sun-scene__porthole { overflow: hidden; }
.sun-scene__still { left: 50%; top: 50%; width: 0; height: 0; }

/* Keeps the dark gradients from banding */
.sun-scene__grain { background: url('@/assets/sky/grain.png') 0 0 / 96px; opacity: .3; }

@media (max-aspect-ratio: 105/100) { .sun-scene { --r: 60vw; --x: 50%; --y: 64%; } }
</style>
