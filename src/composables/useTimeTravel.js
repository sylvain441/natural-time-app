// description: Moving the clock away from now, by turning the hand, sliding the degree or picking a day of the moon.
import { ref, onUnmounted } from 'vue';
import { NaturalDate } from 'natural-time-js';

const DEGREE = 240000; // ms
const DAY = 86400000;
const PRESS = 350; // ms before a press on an arrow becomes a run
const RUN = [8, 70, 2500]; // degrees per second at the start of a run, at the end, and ms to get there

/**
 * @param {import('vue').Ref<boolean>} active the clock shows another moment than now
 * @param {() => {time: number, longitude: number}} aimed the moment the clock is at, or travelling to
 */
export function useTimeTravel(active, aimed) {
  const timeDelta = ref(0); // ms from now
  const held = ref(false); // the finger drives: the clock follows it without easing
  const returning = ref(false);
  let frame = 0, press = 0, back = 0;

  const move = ms => { clearTimeout(back); returning.value = false; active.value = true; timeDelta.value += ms; };
  const turn = degrees => move(degrees * DEGREE);

  const release = () => { clearTimeout(press); cancelAnimationFrame(frame); held.value = false; };

  // An arrow: one degree, then faster and faster as long as it is pressed
  const run = direction => {
    release();
    turn(direction);
    press = setTimeout(() => {
      const start = performance.now(); let last = start;
      held.value = true;
      const step = now => {
        const [slow, fast, ramp] = RUN, progress = Math.min(1, (now - start) / ramp);
        turn(direction * (slow + (fast - slow) * progress ** 2) * (now - last) / 1000);
        last = now; frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }, PRESS);
  };

  const goToDay = days => move(days * DAY);

  // The same day of the next or previous moon. The rainbow days between two years belong to no moon: step over them.
  const goToMoon = direction => {
    const { time, longitude } = aimed(), { dayOfMoon } = new NaturalDate(new Date(time), longitude);
    let days = 28 * direction;
    for (let i = 0; i < 3; i++) {
      const date = new NaturalDate(new Date(time + days * DAY), longitude);
      if (!date.isRainbowDay && date.dayOfMoon === dayOfMoon) break;
      days += direction;
    }
    goToDay(days);
  };

  const backToNow = () => {
    release();
    returning.value = timeDelta.value !== 0;
    active.value = false;
    timeDelta.value = 0;
    clearTimeout(back); back = setTimeout(() => { returning.value = false; }, 1200);
  };

  if (typeof window !== 'undefined') onUnmounted(() => { release(); clearTimeout(back); });
  return { timeDelta, held, returning, turn, run, release, goToDay, goToMoon, backToNow };
}
