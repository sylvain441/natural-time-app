// description: Counts a gesture on our own server (plugins/matomo.js), to learn what is used and where one gives up. A word or a number, never a place, a name or what was typed. The privacy page tells of it.
export function count(category, action, name, value) {
  if (typeof window !== 'undefined') window._paq?.push(['trackEvent', category, action, name, value].filter(part => part !== undefined)); // on the dev server there is nobody to tell
}
