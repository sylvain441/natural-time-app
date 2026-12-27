// description: The bar of the site stands outside of the pages: the clock and the 13 moons give it the ink of their wall and the paper of their plate, which dims with the night.
import { onMounted, onUnmounted, watch } from 'vue';

export function useBarLight(ink, paper) {
  const root = () => document.documentElement.style;
  onMounted(() => watch([ink, paper], ([color, sheet]) => { root().setProperty('--bar-ink', color); root().setProperty('--bar-paper', sheet); }, { immediate: true }));
  onUnmounted(() => { for (const name of ['--bar-ink', '--bar-paper']) root().removeProperty(name); });
}
