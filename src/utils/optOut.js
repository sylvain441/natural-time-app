// description: Those who do not want to be counted. Kept on their device: Matomo is then not even loaded (plugins/matomo.js). Chosen on the privacy page.
const KEY = 'not-counted';

export const isOptedOut = () => typeof localStorage !== 'undefined' && localStorage.getItem(KEY) === '1';

export function setOptOut(optOut) {
  if (optOut) { window._paq?.push?.(['deleteCookies']); localStorage.setItem(KEY, '1'); } else localStorage.removeItem(KEY);
  window.location.reload(); // Matomo is loaded once, at the start
}

// Erasing one's data does not undo this choice
export function clearStorage() {
  const optOut = isOptedOut();
  localStorage.clear();
  if (optOut) localStorage.setItem(KEY, '1');
}
