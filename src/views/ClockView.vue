<template>
	<div id="day-view"
		class="fixed inset-0 flex flex-row overflow-hidden touch-none" :class="{ beside: !clockDiyMode }" :style="[variables, wayColors, { '--clock-size': `${clockSize}px`, '--rise': clockRise }]" @touchmove="handleTouchMove">

		<div
			:class="['relative h-full transition-all duration-300 ease-in-out', clockActivePanel ? 'w-full md:w-1/2 xl:w-2/3' : 'w-full']">

			<!-- Everything here is handled by sliding: nothing may be selected on the way -->
			<div class="absolute z-10 inset-0 h-[calc(100%-var(--bar,0px))] flex flex-col items-center justify-end select-none" @selectstart.prevent
				:class="{ 'mode-frame': clockDiyMode }">

				<!-- CLOCK COMPONENT -->
				<ClockComponent class="the-clock absolute w-full h-full min-w-72"
					style="transform: translateY(calc(-1 * var(--clock-rise)))"
					:context="context"
					:diy-mode="clockDiyMode"
					:turnable="showsInfo && !asksForPlace"
					:large="!isSpecialMode"
					@hold="travel.held.value = true" @turn="travel.turn" @release="travel.release"
					@resize="clockSize = $event">
				</ClockComponent>

				<!-- PLACE, DEGREE, SUN AND DATE -->
				<ClockInfo v-if="showsInfo" class="z-20" :context="context" :now="now" :place-only="asksForPlace"
					@open="startTimeTravel" @hold="travel.held.value = true" @turn="travel.turn" @run="travel.run" @release="travel.release" @day="travel.goToDay" @moon="travel.goToMoon" @now="travel.backToNow">
					<template #place>
						<button type="button" class="change" :title="$t('locationPicker.title')" @click.stop="openPanel(AVAILABLE_PANELS.locationPicker)"><component :is="editIcon" class="pencil" aria-hidden="true" />{{ location || $t('locationPicker.title') }} <span v-if="!asksForPlace" class="zone">{{ context.naturalDate.toLongitudeString() }}</span></button>
						<button v-if="enableGeolocation" type="button" class="absolute p-1 ml-1 transition-opacity duration-500" :class="showLocationIcons ? 'opacity-100' : 'opacity-0'"
							:disabled="isRefreshingGeolocation" :title="$t('locationPicker.geolocation.refresh')" @click.stop="handleRefreshGeolocation">
							<component :is="isRefreshingGeolocation ? spinIcon : refreshIcon" class="w-5 h-5" :class="isRefreshingGeolocation ? 'animate-spin' : ''" />
						</button>
					</template>
				</ClockInfo>

				<TutorialWords v-if="clockTutorialMode" v-model:step="clockTutorialCurrentStep" class="z-20" :title="clockSkin.titleText" :text="clockSkin.descriptionText" :last="clockTutorialStepsTotal"
					:has-place="hasPlace" :open-label="$t('welcome.naturalClock.cta.open')" @close="leaveTutorial" @place="openPanel(AVAILABLE_PANELS.locationPicker)" />

				<!-- DIY: the angles to build a clock for this place -->
				<footer v-else-if="clockDiyMode" class="diy z-20">
					<h1>
						<button type="button" :title="$t('locationPicker.title')" @click.stop="openPanel(AVAILABLE_PANELS.locationPicker)">{{ location || $t('welcome.title') }} <small>{{ context.naturalDate.toLongitudeString() }}</small><component :is="editIcon" aria-hidden="true" /></button>
					</h1>
					<p>{{ $t('clock.diy.subtitle') }}</p>
				</footer>
			</div>
		</div>

		<!-- BESIDE THE CLOCK -->
		<SidePanel v-if="clockActivePanel" :title="$t(clockActivePanel === AVAILABLE_PANELS.faq ? 'faq.title' : 'locationPicker.title')" @close="clockActivePanel = null">
			<FAQAccordion v-if="clockActivePanel === AVAILABLE_PANELS.faq" :chapter="2" />
			<LocationPicker v-else view-type="clock" @save="() => { clockActivePanel = null; clockWelcomeMode = false; }" />
		</SidePanel>

		<!-- DIY MODE CLOSE BUTTON -->
		<button v-if="clockDiyMode && !clockActivePanel" type="button" class="leave" @click="closeDiyMode">{{ $t('clock.diy.exitButton') }}<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" /></svg></button>
	</div>
</template>

<script setup>
// Imports
import { ref, computed, defineAsyncComponent, onMounted, watch } from 'vue';
import { useHead } from '@unhead/vue';
import { socialImage } from '@/utils/socialImage';
import { useRoute, useRouter } from 'vue-router';
import { storeToRefs } from 'pinia'
import { NaturalDate } from 'natural-time-js';
import { NaturalSunAltitude, NaturalSunEvents, NaturalMoonPosition, NaturalMoonEvents, MustachesRange } from 'natural-time-js';
import { useI18n } from 'vue-i18n'
import { evenSun } from '@/utils/evenSun';
import { clockVariables, sunElevation } from '@/utils/clockLight';
import { DARK_INK, hourWall } from '@/utils/hourWall';
import { useBarLight } from '@/composables/useBarLight';
import { usePlaceRefresh } from '@/composables/usePlaceRefresh';
import { useMoment } from '@/composables/useMoment';
import { useTimeTravel } from '@/composables/useTimeTravel';
import { useTutorial } from '@/composables/useTutorial';

// Store imports
import { useContextStore } from '@/stores/contextStore'
import { useConfigStore, AVAILABLE_PANELS } from '@/stores/configStore'

// Component imports
import ClockComponent from '@/components/ClockComponent.vue';
import ClockInfo from '@/components/ClockInfo.vue';
import TutorialWords from '@/components/TutorialWords.vue';
import SidePanel from '@/components/SidePanel.vue';

// Lazy loaded components
const FAQAccordion = defineAsyncComponent(() => import('@/components/FAQAccordion.vue'));
const LocationPicker = defineAsyncComponent(() => import('@/components/LocationPicker.vue'));

// Icon imports
import refreshIcon from '@/assets/icon/refresh-icon.svg';
import spinIcon from '@/assets/icon/spin-icon.svg';
import editIcon from '@/assets/icon/edit-icon.svg';


// Store setup
const contextStore = useContextStore()
contextStore.init();

const configStore = useConfigStore()
const { clockSkin: rawClockSkin, clockWelcomeMode, clockTutorialMode, clockTutorialStepsTotal, clockTutorialCurrentStep, clockTimeTravelMode, clockDiyMode, clockActivePanel } = storeToRefs(configStore);

// I18n setup
const i18n = useI18n();
const route = useRoute();
const router = useRouter();

// Refs and computed properties first
let { latitude, longitude, location, currentTime, enableGeolocation } = storeToRefs(contextStore);
const { isShown: showLocationIcons, isRefreshing: isRefreshingGeolocation, refresh: handleRefreshGeolocation } = usePlaceRefresh();

// Time travel: the finger moves the clock itself, there is no other panel
// It counts from where the clock is going, not from the image on its way there: two quick clicks must add up.
const travel = useTimeTravel(clockTimeTravelMode, () => ({ time: currentTime.value + timeDelta.value, longitude: longitude.value }));
const { timeDelta } = travel;

// Computed property to get the translated skin
const clockSkin = computed(() => {
	return configStore.getTranslatedClockSkin(i18n.t);
});

// The moment and the place to show. The whole page is computed from it, so moving it is the only animation there is.
const travelSeconds = () => travel.held.value ? 0 : travel.returning.value ? 0.9 : clockTimeTravelMode.value ? 0.35 : null;
const moment = useMoment(() => ({
	time: clockSkin.value.context?.currentTime ? clockSkin.value.context.currentTime.getTime() : currentTime.value + timeDelta.value,
	latitude: clockSkin.value.context?.latitude ?? latitude.value,
	longitude: clockSkin.value.context?.longitude ?? longitude.value,
}), () => travelSeconds() ?? clockSkin.value.animationSpeed ?? 0);

// Context computed property
const context = computed(() => {
	const { time: theCurrentTime, latitude: theLatitude, longitude: theLongitude } = moment.value;

	const naturalDate = new NaturalDate(new Date(theCurrentTime), theLongitude);

	// Compute Sun data
	let sun = {
		...NaturalSunAltitude(naturalDate, theLatitude),
		...NaturalSunEvents(naturalDate, theLatitude)
	};

	// Compute Moon data
	let moon = {
		...NaturalMoonPosition(naturalDate, theLatitude),
		...NaturalMoonEvents(naturalDate, theLatitude)
	};

	let mustaches = MustachesRange(naturalDate, theLatitude);
	if (clockTutorialMode.value) sun = evenSun(sun, naturalDate, theLatitude);

	let hemisphere = theLatitude >= 0 ? 1 : -1;

	// Calculate luminosity progression for day/night mode
	let dayProgression = 0;

	let dayPeriods = [
		{ rangeStart: sun.morningGoldenHour, rangeStop: sun.eveningGoldenHour, start: 1, stop: 1 },
		{ rangeStart: sun.nightEnd, rangeStop: sun.morningGoldenHour, start: 0, stop: 1 },
		{ rangeStart: sun.eveningGoldenHour, rangeStop: sun.nightStart, start: 1, stop: 0 },
	];

	for (let step of dayPeriods) {
		if (naturalDate.time >= step.rangeStart & naturalDate.time < step.rangeStop) {
			dayProgression = step.start + (step.stop - step.start) * ((naturalDate.time - step.rangeStart) / (step.rangeStop - step.rangeStart));
		}
	}

	return {
		naturalDate: naturalDate,
		sun: sun,
		moon: moon,
		mustaches: mustaches,
		hemisphere: hemisphere,
		dayProgression: dayProgression,
	};
});

// The present, to compare with, while the clock shows another moment
const now = computed(() => clockTimeTravelMode.value ? new NaturalDate(new Date(currentTime.value), longitude.value) : null);

// TUTORIAL
const { closeTutorial } = useTutorial('time', { isOpen: clockTutorialMode, step: clockTutorialCurrentStep, last: clockTutorialStepsTotal, isFirst: clockWelcomeMode, panel: clockActivePanel });
const hasPlace = computed(() => contextStore.storedLatitude != null && contextStore.storedLongitude != null);
// The way out is the way in: the place first, if it is not known
const leaveTutorial = () => {
	if (!hasPlace.value) return openPanel(AVAILABLE_PANELS.locationPicker);
	clockWelcomeMode.value = false;
	closeTutorial();
};

// Every colour, shadow and position of the page, as CSS variables
const variables = computed(() => clockVariables(context.value, clockSkin.value.moonDisplay));
// The words of the tutorial stand on the sky, and their buttons are those of the home page: black by day, yellow by night
const wayColors = computed(() => {
	const isDark = variables.value['--ink-bottom'] !== DARK_INK;
	return { '--way-ink': 'var(--ink-bottom)', '--way-fill': isDark ? '#f0c43f' : DARK_INK, '--way-tone': isDark ? DARK_INK : '#f3c843' };
});
useBarLight(() => variables.value['--ink-top'], () => variables.value['--dial-face'], () => hourWall(sunElevation(context.value)));
const clockSize = ref(0);
const isSpecialMode = computed(() => clockWelcomeMode.value && !clockActivePanel.value || clockTutorialMode.value || clockDiyMode.value);
const asksForPlace = computed(() => clockActivePanel.value === AVAILABLE_PANELS.locationPicker && contextStore.tempLongitude === null);
const showsInfo = computed(() => !isSpecialMode.value);
const clockRise = computed(() => showsInfo.value ? '2.1vh' : clockTutorialMode.value ? 'var(--tutorial-rise)' : '3.5vh');

// SEO Meta tags - MOVED AFTER context is defined
const metaTitle = i18n.t('clock.meta.title');
const metaDescription = i18n.t('clock.meta.description');
const metaOgUrl = i18n.t('clock.meta.ogUrl');

const pageTitle = computed(() => {
	if (clockWelcomeMode.value || clockTutorialMode.value || clockTimeTravelMode.value || clockDiyMode.value) {
		return metaTitle;
	}
	return `${context.value.naturalDate.toTimeString(0)} ${context.value.naturalDate.toLongitudeString()} ${location.value ? " | " + location.value : ""} | ${context.value.naturalDate.toDateString()} | ${i18n.t('welcome.title')}`;
});

useHead({
	title: pageTitle,
	meta: [
		{ name: 'description', content: metaDescription },
		{ property: 'og:title', content: metaTitle },
		{ property: 'og:description', content: metaDescription },
		{ property: 'og:url', content: metaOgUrl },
		{ property: 'og:type', content: 'website' },
		...socialImage('natural-clock', i18n.locale.value, metaTitle),
	],
});

// Methods
const startTimeTravel = () => {
	clockActivePanel.value = null;
	clockWelcomeMode.value = false;
	clockDiyMode.value = false;
	clockTimeTravelMode.value = true;
};

const openPanel = (panel) => {
	closeTutorial();
	clockActivePanel.value = panel;
	closeTimeTravel();
};

const closeTimeTravel = () => {
	travel.backToNow();
};

// Both are also opened from the bar of the site (NavBar.vue)
watch([clockTutorialMode, clockActivePanel], opened => { if (opened.some(Boolean)) closeTimeTravel(); });

// DIY mode is entered by its shareable link only, ?mode=diy&lat=...&lng=..., read in router.js. Leaving it cleans the
// address, without touching other queries.
const clearDiyQuery = () => {
	const { mode, lat, lng, lon, ...query } = route.query;
	if (mode === 'diy') router.replace({ query });
};

const closeDiyMode = () => {
	clockDiyMode.value = false;
	clockActivePanel.value = null;
	clearDiyQuery();
};

// Add touch event handler
const handleTouchMove = (event) => {
  // Allow scrolling in the panel
  if (event.target.closest('.overflow-auto')) {
    return;
  }
  // Prevent default behavior for the rest of the app
  event.preventDefault();
};

// Lifecycle hooks
onMounted(() => {
	// Watchers
	watch([() => clockSkin.value.animationSpeed, () => clockTimeTravelMode.value], ([newSpeed, newTimeTravelMode]) => {
		document.documentElement.style.setProperty('--nt-animation-speed', newSpeed && !newTimeTravelMode ? `${newSpeed}s` : '0s');
	}, { immediate: true });
});

</script>

<style lang="scss">
#day-view {
	// Over the sky, which would hide a plain border
	.mode-frame::after {
		content: '';
		@apply hidden md:block absolute inset-0 border-8 border-[#f3c843] pointer-events-none;
	}
}

// Location icons fade transition
.fade-icon-enter-active,
.fade-icon-leave-active {
	transition: opacity 0.5s ease;
}

.fade-icon-enter-from,
.fade-icon-leave-to {
	opacity: 0;
}
</style>

<style scoped>
.diy { position: absolute; left: 0; right: 0; bottom: 0; padding: 0 1.5rem clamp(1.5rem, 6vh, 3.5rem); text-align: center; color: var(--way-ink); font-family: 'Poppins', system-ui, sans-serif; }
.diy h1 { font: 700 clamp(1.3rem, 3.4vw, 2rem) / 1.2 'Playfair Display', Georgia, serif; }
.diy small { font: 400 0.6em 'Poppins', system-ui, sans-serif; opacity: 0.6; }
.diy svg { display: inline; width: 0.7em; height: 0.7em; margin-left: 0.5em; opacity: 0.6; }
.diy p { margin-top: 0.4rem; }
.leave { position: fixed; z-index: 40; top: 1rem; right: 1rem; display: flex; align-items: center; gap: 0.6rem; padding: 0.55rem 0.9rem 0.55rem 1.1rem; border-radius: 99px; background: var(--way-fill); color: var(--way-tone); font: 500 0.85rem 'Poppins', system-ui, sans-serif; }
.leave svg { width: 0.65rem; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; }
/* 238px: the longest words of the tutorial, and a little air. The clock rises as far as they ask, whatever the browser leaves of the screen; ClockComponent.vue keeps it small enough for that. */
#day-view { --clock-rise: var(--rise); --tutorial-rise: max(6vh, calc(238px + var(--clock-size) / 2 - (100dvh - var(--bar, 0px)) / 2)); --way-beside: calc(50% + var(--clock-size) / 2); }
/* A phone lying down: the clock takes the height, and the words the column beside it, under the name of the place */
@media (max-height: 520px) and (orientation: landscape) {
	#day-view { --tutorial-rise: 0px; }
	#day-view.beside {
		--clock-rise: 0px;
		--words: max(250px, 40%);
		--clock-left: var(--bar-left, 0px);
		--clock-room: calc(100% - var(--bar-left, 0px) - var(--bar-right, 0px) - var(--words));
		--words-left: calc(100% - var(--bar-right, 0px) - var(--words));
		--way-beside: var(--words-left);
		--clock-x: calc(var(--clock-left) + var(--clock-room) / 2);
	}
	#day-view:not(.beside) { --clock-rise: 0px; }
	.diy { top: 0; left: 62%; display: flex; flex-direction: column; justify-content: center; padding: 3rem 1.5rem 0; }
	.beside .the-clock { left: var(--clock-left); width: var(--clock-room); min-width: 0; }
}
</style>
