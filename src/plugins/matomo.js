// description: Counts the pages seen and the links followed to other sites, on our own server. The gestures are in utils/count.js. What the privacy page promises is kept here: one cookie, of this site alone, that tells a regular from a newcomer, no banner, and never the end of an address, where a place may be written (?lat=…&lng=…).
import VueMatomo from 'vue-matomo'
import { count } from '@/utils/count'
import { isOptedOut } from '@/utils/optOut'

export const setupMatomo = (app, router) => {
  // Only what is seen on the site itself: not on a dev server, a preview or a copy. Nor for those who asked not to be counted
  if (window.location.hostname !== 'naturaltime.app' || isOptedOut()) return

  // Given without its router: with it, each page would be counted by its whole address
  app.use(VueMatomo, { host: 'https://stats.naturaltime.app/matomo', siteId: 1, trackInitialView: false })
  const pathOf = route => route.path.replace(/(.)\/$/, '$1') // a page may be reached with a slash at its end: it is the same one
  const track = to => {
    const url = window.location.origin + pathOf(to)
    for (const order of [['setCustomUrl', url], ['setDocumentTitle', pathOf(to)], ['trackPageView'], ['setReferrerUrl', url]]) window._paq.push(order)
  }
  const before = sessionStorage.getItem('came-from') // the root of the site sends each language to its page: index.html
  if (before !== null) { window._paq.push(['setReferrerUrl', before]); sessionStorage.removeItem('came-from') }
  track(router.currentRoute.value)
  if (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone) count('App', 'open', 'installed')
  router.afterEach((to, from) => { if (pathOf(to) !== pathOf(from)) track(to) })
}
