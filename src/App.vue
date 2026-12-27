<template>
	<div class="z-10 h-min-screen relative" :class="{ 'has-bar': hasBar }">
		<router-view v-slot="{ Component }">
			<transition name="fade" mode="out-in" @enter="enter">
				<component :is="Component"></component>
			</transition>
		</router-view>
		<template v-if="isApp"><i v-for="edge in ['top', 'low']" :key="edge" class="edge" :class="[edge, { covered: configStore.clockActivePanel || configStore.spiralActivePanel }]" aria-hidden="true"></i></template>
		<NavBar :away="!hasBar" />
    <!-- Global Language Picker listener without trigger (only when not on welcome page) -->
    <LanguageSwitcher v-if="!isWelcomePage" :render-trigger="false" />
		<SiteNotes />
	</div>
</template>

<script setup>
import { useRoute } from 'vue-router';
import { onMounted, onUnmounted, computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { languageService } from './i18n/i18n';
import LanguageSwitcher from '@/components/LanguageSwitcher.vue';
import NavBar from '@/components/NavBar.vue';
import SiteNotes from '@/components/SiteNotes.vue';
import { pageEntered } from '@/router/scroll';
import { leaveLight } from '@/composables/useBarLight';
import { clearStorage } from '@/utils/optOut';
import { useContextStore } from '@/stores/contextStore';
import { useConfigStore } from '@/stores/configStore';

const route = useRoute();
const enter = () => { leaveLight(); pageEntered(); };
const { locale, t } = useI18n();

// Check if we're on the welcome page
const isWelcomePage = computed(() => {
  const routeName = route.name;
  return routeName && routeName.toString().startsWith('welcome');
});

// One rule for the bar: the page is all there is when it asks for an answer. The first screen of the home is a poster with its own two doors:
// the bar comes as one starts to read, or with one who has been in an app, and stays.
const configStore = useConfigStore(), contextStore = useContextStore();
const isApp = computed(() => /^(time|13moons|privacy)-/.test(String(route.name)));
const isMet = ref(false);
watch(isApp, app => { if (app) isMet.value = true; }, { immediate: true });
const meet = () => { if (isWelcomePage.value && window.scrollY > window.innerHeight * 0.35) isMet.value = true; };
const hasBar = computed(() => (isApp.value || (isWelcomePage.value && isMet.value && !route.query.tutorial)) && !configStore.asksForAnswer && !contextStore.routeLocationChanged);

// During SSG, use language service to determine language from route path
if (import.meta.env.SSR) {
  // Use language service to determine language from route path
  const pathLang = languageService.determineAndSetLanguage({
    isSSR: true,
    pathname: route.path
  });
  
  // Set the i18n locale value (language service already does this, but we set locale.value for components using it)
  locale.value = pathLang;
}

let keydownHandler = null;

// In client, use language service to ensure URL-based language is set correctly

onMounted(() => {
  // The page made in advance gives way to the app
  requestAnimationFrame(() => document.documentElement.classList.remove('waking'));

  // Use language service to determine and set language based on URL
  const detectedLang = languageService.determineAndSetLanguage({
    pathname: window.location.pathname
  });
  
  // Update the locale reference for components using it
  locale.value = detectedLang;

  // Global keyboard shortcut (CMD/CTRL + K) once at app level
  keydownHandler = (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
      if (confirm(t('common.confirmReset'))) {
        // Reset stores BEFORE clearing localStorage to prevent pinia-plugin-persistedstate
        // from re-saving old in-memory values between localStorage.clear() and the page reload
        // (the 2400ms timer triggers state changes that cause pinia persist to re-write)
        contextStore.$patch({
          storedLatitude: null,
          storedLongitude: null,
          storedLocation: '',
          enableGeolocation: false,
          storedSun: null,
          geolocationNotificationDismissedAt: null,
        });
        configStore.$patch({
          clockWelcomeMode: true,
          spiralWelcomeMode: true,
          clockTutorialMode: false,
          spiralTutorialMode: false,
          clockTimeTravelMode: false,
          spiralTimeTravelMode: false,
          clockTutorialCurrentStep: 0,
          spiralTutorialCurrentStep: 0,
        });
        clearStorage();
        window.location.reload();
      }
    }
  };
  window.addEventListener('keydown', keydownHandler);
  window.addEventListener('scroll', meet, { passive: true });
});

onUnmounted(() => {
  window.removeEventListener('scroll', meet);
  if (keydownHandler) window.removeEventListener('keydown', keydownHandler);
});
</script>

<style lang="scss">
@tailwind base;
@tailwind components;
@tailwind utilities;

:root{
	--wall: #EFE9DD; /* that of the first screen. The clock and the 13 moons give their own (useBarLight.js) */
	background-color: var(--wall);
	--color-1: theme('colors.red.500');
	--color-2: theme('colors.orange.500');
	--color-3: theme('colors.yellow.500');
	--color-4: theme('colors.green.500');
	--color-5: theme('colors.sky.500');
	--color-6: theme('colors.indigo.500');
	--color-7: theme('colors.violet.500');
	--color-light-1: theme('colors.red.400');
	--color-light-2: theme('colors.orange.400');
	--color-light-3: theme('colors.yellow.400');
	--color-light-4: theme('colors.green.400');
	--color-light-5: theme('colors.sky.400');
	--color-light-6: theme('colors.indigo.400');
	--color-light-7: theme('colors.violet.400');
	--color-dark-1: theme('colors.red.900 / 75%');
	--color-dark-2: theme('colors.orange.900 / 75%');
	--color-dark-3: theme('colors.yellow.900 / 75%');
	--color-dark-4: theme('colors.green.900 / 75%');
	--color-dark-5: theme('colors.sky.900 / 75%');
	--color-dark-6: theme('colors.indigo.900 / 75%');
	--color-dark-7: theme('colors.violet.900 / 75%');
}

/* WAKING: on a slow connection the page is there before the app (index.html). On a first visit its words are read on the wall, and the clock comes when it has its size.
   Who has been here before would see the tutorial again, who leaves the root of the site its English words: only the wall, then what is theirs. */
.waking.on-moons { --wall: #8CCFDC; }
.waking.is-dark { --wall: #141C27; }
#app, .clock-wrapper .clock-box { transition: opacity .5s; }
.waking .clock-wrapper .clock-box,
.waking.is-foreign #app,
.waking.is-back:has(#day-view, #moons-view) #app { opacity: 0; transition: none; }

/* Safari paints what surrounds the page, behind the hour and its own bar, with the colour of what is fixed at the edges, and keeps the one it met during a transition.
   These two lines never move nor fade: the wall on the wall, or the paper of the sheet that covers it on a phone (SidePanel.vue). */
.edge { position: fixed; z-index: 39; top: -20px; left: 0; right: 0; height: 24px; background: var(--wall); pointer-events: none; } /* 4px are seen, but Safari does not believe a thinner one */
.edge.low { top: auto; bottom: -20px; background: var(--wall-low, var(--wall)); }
@media (max-width: 767px) { .edge.covered { background: #f6f2e8; } }

.fade-enter-active, .fade-leave-active{
	transition: .8s;
}
.fade-enter-from, .fade-leave-to{
	opacity: 0;
}

.menu-fade-enter-active,
.menu-fade-leave-active {
	transition: opacity 0.5s ease;
}

.menu-fade-enter-from,
.menu-fade-leave-to {
	opacity: 0;
}

.bg-texture{
	background-color: #fff;
	background-image: url('@/assets/debut-light.png');
	background-repeat: repeat;
}

.bg-texture-dark{
	background-color: #000;
	background-image: url('@/assets/debut-dark.png');
	background-repeat: repeat;
}

.section-header {
  @apply relative font-mono font-bold px-4 mt-4 mb-0 pb-2 text-base text-gray-100 border-b-4;
}

svg {
	transform-origin: center;
}

svg line {
	transform-origin: center;
}

/* Locale-specific font stacks (no external calls; uses system fonts or locally packaged fonts if added) */
html[lang="ja"] body {
  font-family: 'Hiragino Kaku Gothic ProN', 'Yu Gothic', 'Meiryo', system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
}
html[lang="ja"] .font-title {
  font-family: 'Hiragino Mincho ProN', 'Yu Mincho', 'MS Mincho', serif !important;
}

html[lang="zh"] body {
  font-family: 'PingFang SC', 'Microsoft YaHei', 'Source Han Sans SC', system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
}
html[lang="zh"] .font-title {
  font-family: 'Songti SC', 'STSong', 'Source Han Serif SC', 'PingFang SC', serif !important;
}

html[lang="ru"] body {
  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, 'Arial', sans-serif;
}
html[lang="ru"] .font-title {
  font-family: 'Times New Roman', serif !important;
}

html[lang="el"] body {
  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, 'Arial', sans-serif;
}
html[lang="el"] .font-title {
  font-family: 'Times New Roman', serif !important;
}

/* Korean */
html[lang="ko"] body {
  font-family: 'Apple SD Gothic Neo', 'Malgun Gothic', 'Nanum Gothic', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
}
html[lang="ko"] .font-title {
  font-family: 'Nanum Myeongjo', 'Batang', 'Apple Myungjo', serif !important;
}

/* Hindi (Devanagari) */
html[lang="hi"] body {
  font-family: 'Noto Sans Devanagari', 'Mangal', 'Kokila', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
}
html[lang="hi"] .font-title {
  font-family: 'Noto Serif Devanagari', 'Aparajita', 'Kokila', serif !important;
}

/* Thai */
html[lang="th"] body {
  font-family: 'Thonburi', 'Tahoma', 'Noto Sans Thai', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
}
html[lang="th"] .font-title {
  font-family: 'Sarabun', 'Thonburi', 'Angsana New', serif !important;
}

</style>