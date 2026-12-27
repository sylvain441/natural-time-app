// description: The only animation of the clock. When the time or the place jumps, the moment itself travels there, and everything drawn from it follows.
import { shallowRef, watch, onUnmounted } from 'vue';
import { interpolateNumber } from '@/utils/color';

const DAY = 86400000;
const CLOSE = 60000; // under a minute there is nothing to see: no travel
const VISIBLE = 12000; // 0.05°, a fraction of a pixel at the tip of the hand: below, redrawing the page would show nothing new
const SEASON = 30; // days, a moon and the rainbow days: up to there the season hardly moves, the date can change at once
const WHOLE = 0.95; // of a day: what is shown runs a few seconds late, so a step of one day back is a hair under one
const FAR = 200; // days: beyond, there is no way worth showing, we are simply there

/**
 * @param {() => {time: number, latitude: number, longitude: number}} target
 * @param {() => number} seconds length of a travel
 */
export function useMoment(target, seconds) {
  const moment = shallowRef(target());
  let from, to, days, start = 0, frame = 0;

  const step = now => {
    const progress = Math.min(1, (now - start) / (seconds() * 1000 || 1));
    if (progress === 1) { frame = 0; moment.value = to; return; }
    const eased = 1 - (1 - progress) ** 3;
    moment.value = {
      // The sun walks its way round the dial. Whole days only change the season, no need to spin through them.
      time: interpolateNumber(from.time, to.time - days * DAY, eased) + (Math.abs(days) <= SEASON ? days : Math.round(days * eased)) * DAY,
      latitude: interpolateNumber(from.latitude, to.latitude, eased),
      longitude: interpolateNumber(from.longitude, to.longitude, eased),
    };
    frame = requestAnimationFrame(step);
  };

  watch(target, next => {
    const jump = next.time - moment.value.time;
    const moved = next.latitude !== moment.value.latitude || next.longitude !== moment.value.longitude;
    const far = Math.abs(jump) > FAR * DAY;
    if (!frame && !moved && Math.abs(jump) < VISIBLE) return;
    const still = far || typeof window === 'undefined' || !seconds() || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still || (!frame && !moved && Math.abs(jump) < CLOSE)) { cancelAnimationFrame(frame); frame = 0; moment.value = next; return; }
    if (frame && to && Math.abs(next.time - to.time) < CLOSE && next.latitude === to.latitude && next.longitude === to.longitude) return; // the clock ticking under a travel
    from = moment.value; to = next;
    // Time goes forward, except for a short step back.
    days = Math.abs(jump) < WHOLE * DAY ? 0 : Math.floor(jump / DAY + 0.15);
    start = performance.now();
    if (!frame) frame = requestAnimationFrame(step);
  });

  if (typeof window !== 'undefined') onUnmounted(() => cancelAnimationFrame(frame));
  return moment;
}
