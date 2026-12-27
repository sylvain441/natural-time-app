// description: What stands outside of the pages takes their light: the bar of the site has the ink of their wall and the paper of their plate, which dims with the night, and the phone, around the page, the colour of the wall itself.
import { onMounted, onUnmounted, watch } from 'vue';

export function useBarLight(ink, paper, wall) {
  const root = () => document.documentElement.style, theme = () => document.querySelector('meta[name="theme-color"]');
  let before = '';
  onMounted(() => {
    before = theme()?.content ?? '';
    watch([ink, paper, wall], ([color, sheet, ground]) => {
      root().setProperty('--bar-ink', color); root().setProperty('--bar-paper', sheet); root().setProperty('--wall', ground.top); root().setProperty('--wall-low', ground.bottom);
      theme()?.setAttribute('content', ground.top);
    }, { immediate: true });
  });
  onUnmounted(() => {
    for (const name of ['--bar-ink', '--bar-paper', '--wall', '--wall-low']) root().removeProperty(name);
    theme()?.setAttribute('content', before);
  });
}
