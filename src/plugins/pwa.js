// description: Keeps the installed app up to date, and tells when it has just changed (SiteNotes.vue).
import { registerSW } from 'virtual:pwa-register'
import { version } from '../../package.json'
import { isUpdated } from '@/utils/notes'

// A new minor or major version is told, a patch is not
function tellUpdate() {
  const before = localStorage.getItem('appVersion')
  localStorage.setItem('appVersion', version)
  if (!before) return
  const [major, minor] = version.split('.').map(Number), [oldMajor, oldMinor] = before.split('.').map(Number)
  isUpdated.value = major > oldMajor || (major === oldMajor && minor > oldMinor)
}

export function initializePWA() {
  const updateSW = registerSW({
    immediate: true,
    onRegisteredSW: (url, registration) => { setInterval(() => registration?.update(), 60 * 60 * 1000) }, // an app left open looks for news too
    onNeedRefresh: () => updateSW(true),
  })
  tellUpdate()
}
