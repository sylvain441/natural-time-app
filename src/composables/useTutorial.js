// description: A tutorial is an address, ?tutorial=1 on the page of the clock or of the 13 moons: a link opens it from anywhere, and the back button closes it. On a first visit it is the page itself, until a place is known.
import { nextTick, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { count } from '@/utils/count';

export const TUTORIAL = { tutorial: '1' };

/**
 * The router opens it on arrival, this follows the address afterwards.
 * @param {'time'|'13moons'} page @param {object} refs isOpen, step: the one shown, last: the end,
 * isFirst: nobody has been here before, panel: what is open beside, the choice of a place among them
 */
export function useTutorial(page, { isOpen, step, last, isFirst, panel }) {
  const route = useRoute(), router = useRouter();
  const isHere = () => String(route.name).startsWith(`${page}-`); // while it fades out, a page sees the address of the next one

  watch(() => route.query.tutorial, asked => {
    if (!isHere()) return;
    if (asked && isOpen.value) step.value = 0; // asked for again from the bar
    isOpen.value = asked === TUTORIAL.tutorial || (isFirst.value && !panel.value);
  });

  // On a first visit, what opens beside takes its place, and gives it back at the step where it was
  let paused = null;
  watch(panel, (now, before) => {
    if (now && isOpen.value) closeTutorial();
    else if (!now && before && isFirst.value && isHere()) { isOpen.value = true; nextTick(() => { step.value = paused ?? 0; }); }
  });

  // How far one goes. The step is set back to the first one as the tutorial closes: the furthest is kept here
  let furthest = -1, told = -1;
  watch(isOpen, open => {
    if (open && furthest < 0) { furthest = step.value; count('Tutorial', 'start', page); }
    if (!open && furthest >= 0 && furthest < last.value && furthest > told) { told = furthest; count('Tutorial', 'leave', page, furthest + 1); }
    if (!open && !isFirst.value) furthest = told = -1; // the next one is another reading
  }, { immediate: true });
  watch(step, now => {
    if (!isOpen.value || now <= furthest) return;
    furthest = now;
    if (now >= last.value) count('Tutorial', 'end', page);
  });

  function closeTutorial() {
    paused = step.value;
    isOpen.value = false;
    const { tutorial, ...query } = route.query;
    if (tutorial && isHere()) router.replace({ query });
  }
  return { closeTutorial };
}
