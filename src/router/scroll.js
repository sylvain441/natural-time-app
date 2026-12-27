// description: Where a page is read from when one arrives on it: its top, the place one left, or what the address points at (#FAQ-2), once it is there.
const isStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const gently = () => isStill() ? 'auto' : 'smooth';

// The page that leaves fades first: App.vue says when the next one is in the document
let enter = () => {};
export const pageEntered = () => enter();

// The questions come after their page: without them it would be too short to go down to
const isThere = hash => document.querySelector(hash) && (!hash.startsWith('#FAQ') || document.querySelector('.faq-question'));
function waitFor(hash) {
  return new Promise(resolve => {
    const look = () => {
      if (window.location.hash !== hash) resolve(null);
      else if (isThere(hash)) resolve(document.querySelector(hash));
      else requestAnimationFrame(look);
    };
    look();
  });
}

export async function scrollBehavior(to, from, saved) {
  const isFirst = !from.matched.length, isSame = to.path === from.path;
  if (!isFirst && !isSame) await new Promise(resolve => { enter = resolve; });
  if (saved) return saved;
  const behavior = isSame && !isFirst ? gently() : 'auto';
  if (to.hash) {
    const el = await waitFor(to.hash);
    return el ? { el, behavior, top: to.hash.startsWith('#FAQ-') ? 110 : 0 } : false; // a chapter stands clear of the bars at the top
  }
  return isFirst || (isSame && !from.hash) ? false : { top: 0, behavior };
}
