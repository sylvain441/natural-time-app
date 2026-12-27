// description: Where the sun of the home hero stands, and how the page waits for it. These functions are also written as they are into the page made in advance (vite.config.js), to run before anything is loaded: they may use nothing from outside of them.

/**
 * The clock is composed with the text, whatever its language or size. Two promises: the hand and the moustaches are
 * never cut by the edge of the screen (REACH), and the plate goes behind the text a little, never its moustaches.
 * @returns {{x: number, y: number, r: number, height: number} | null} px, in the hero
 */
export function placeSun(hero, copy) {
  const REACH = 0.86, box = hero.getBoundingClientRect(), { width, height } = box;
  if (!width || !height) return null;
  if (width / height < 1.05) { // upright: under the text, a little wider than the screen
    const under = copy.getBoundingClientRect().bottom - box.top, r = Math.min(0.6 * width, (height - under) / (REACH + 0.75));
    const y = Math.min(under + 1.1 * r, height - REACH * r);
    return { x: width / 2, y: y + Math.max(0, height - REACH * r - y) * 0.2, r: Math.round(r), height };
  }
  // Beside the text
  const range = document.createRange(), walker = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT);
  let right = 0;
  while (walker.nextNode()) {
    range.selectNodeContents(walker.currentNode);
    for (const line of range.getClientRects()) right = Math.max(right, line.right - box.left);
  }
  const r = Math.min(0.53 * height, (width - right) / (2 * REACH));
  return { x: Math.max(right + REACH * r, Math.min(width - REACH * r, 0.71 * width)), y: height / 2 + 0.13 * r, r: Math.round(r), height };
}

/** The letters of these words, or two seconds and a half: they are shown with what there is rather than never. */
export function lettersOf(copy) {
  const fonts = [...copy.querySelectorAll('h1, p, a')].map(el => { const { fontWeight, fontFamily } = getComputedStyle(el); return document.fonts.load(`${fontWeight} 16px ${fontFamily}`, el.textContent); });
  return Promise.race([Promise.allSettled(fonts), new Promise(resolve => setTimeout(resolve, 2500))]);
}

/** On a slow connection the page is there long before the app. The wall waits for the letters of the words, then shows the words and the sun together, where they will stay: the app takes over from the same image. */
export function showSun(place, letters) {
  const script = document.currentScript, hero = script.previousElementSibling, copy = hero.querySelector('.hero-copy'), scene = hero.querySelector('.sun-scene');
  script.remove(); // the app expects the page as it made it
  const put = () => { const at = place(hero, copy); if (at) for (const name of ['r', 'x', 'y']) scene.style.setProperty(`--${name}`, `${Math.round(at[name])}px`); };
  hero.classList.add('is-coming'); put();
  hero.early = new ResizeObserver(put); hero.early.observe(hero); hero.early.observe(copy);
  const show = () => { put(); hero.classList.remove('is-coming'); hero.classList.add('is-set'); };
  letters(copy).then(show);
}
