<!-- description: The clock of the app shown as an object, slightly turned, at a chosen moment. It is the real component and not a picture of it: whatever changes in the clock changes here. -->
<template>
  <div class="clock-portrait" :style="variables" aria-hidden="true">
    <div class="clock-portrait__body">
      <i class="clock-portrait__shadow"></i>
      <i v-for="layer in THICKNESS" :key="layer" class="clock-portrait__edge" :style="{ '--layer': layer }"></i>
      <ClockComponent class="clock-portrait__clock" :context="context" bare />
    </div>
  </div>
</template>

<script setup>
import { NaturalDate, NaturalSunPosition, NaturalSunEvents, NaturalMoonPosition, NaturalMoonEvents, MustachesRange } from 'natural-time-js';
import ClockComponent from '@/components/ClockComponent.vue';
import { clockVariables } from '@/utils/clockLight';

const THICKNESS = 10; // layers of the edge, one behind the other

// An afternoon at the end of March, at 45 degrees north: the sun, not too high, stays close to the ring, and the moon has just risen.
// 30 degrees east, so that the mark of the natural time zone stands clear of the hand.
const LATITUDE = 45, LONGITUDE = 30, MOMENT = new Date(Date.UTC(2026, 2, 27, 12, 20));

const naturalDate = new NaturalDate(MOMENT, LONGITUDE);
const context = {
  naturalDate,
  sun: { ...NaturalSunPosition(naturalDate, LATITUDE), ...NaturalSunEvents(naturalDate, LATITUDE) },
  moon: { ...NaturalMoonPosition(naturalDate, LATITUDE), ...NaturalMoonEvents(naturalDate, LATITUDE) },
  mustaches: MustachesRange(naturalDate, LATITUDE),
  hemisphere: 1,
};
const variables = clockVariables(context);
</script>

<style>
/* Nothing of it is laid out or painted until it comes near the screen. Its box is wider than itself: what is outside would be cut. */
.clock-portrait { --width: min(40vw, 33rem); --room: calc(var(--width) * .12); width: calc(var(--width) + 2 * var(--room)); height: calc(var(--width) + 2 * var(--room)); margin: calc(var(--room) * -1); padding: var(--room); content-visibility: auto; perspective: calc(var(--width) * 2.6); }
.clock-portrait__body { position: relative; width: 100%; height: 100%; transform-style: preserve-3d; transform: rotateX(8deg) rotateY(27deg) rotateZ(-2deg); }
.clock-portrait__clock, .clock-portrait__edge, .clock-portrait__shadow { position: absolute; inset: 0; }
.clock-portrait__edge { border-radius: 50%; background: #18213A; transform: translateZ(calc(var(--layer) * var(--width) * -.0045)); }
/* On the wall, further behind */
.clock-portrait__shadow {
  inset: -2%; border-radius: 50%;
  background: radial-gradient(closest-side, rgb(5 10 20 / .62) 92%, rgb(5 10 20 / .3) 96%, rgb(5 10 20 / 0));
  transform: translate3d(-8%, 10%, calc(var(--width) * -.13));
}
@media (max-width: 860px) { .clock-portrait { --width: min(78vw, 25rem); } }
</style>
