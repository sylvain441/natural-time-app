// description: What stands outside of the pages takes their light: the bar of the site has the ink of their wall, at the top and at the bottom, what it says the paper of their plate, which dims with the night, and the phone, around the page, the colour of the wall itself.
import { onMounted, watch } from 'vue';

const WALL = '#EFE9DD'; // of the first screen (App.vue)
const root = () => document.documentElement.style, theme = () => document.querySelector('meta[name="theme-color"]');

export function useBarLight(ink, paper, wall) {
  onMounted(() => watch([ink, paper, wall], ([color, sheet, ground]) => {
    root().setProperty('--bar-ink', color); root().setProperty('--bar-ink-low', ground.inks.bottom); root().setProperty('--bar-paper', sheet); root().setProperty('--wall', ground.top); root().setProperty('--wall-low', ground.bottom);
    theme()?.setAttribute('content', ground.top);
  }, { immediate: true }));
}

/** Called as the next page comes in (App.vue), before it gives its own light. Any sooner, a page of the night would fade out on the pale wall: a flash. */
export function leaveLight() {
  for (const name of ['--bar-ink', '--bar-ink-low', '--bar-paper', '--wall', '--wall-low']) root().removeProperty(name);
  theme()?.setAttribute('content', WALL);
}
