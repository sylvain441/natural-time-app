<!-- description: The page of the 13 moons: the plate to use, on the wall of the clock seen in cyan, with the place above it. The tutorial shows it from afar, with words under it. -->
<template>
	<div id="moons-view" class="fixed inset-0 flex flex-row overflow-hidden touch-none" @touchmove="handleTouchMove">
		<div class="relative h-[calc(100%-var(--bar,0px))]" :class="spiralActivePanel ? 'hidden md:block md:w-1/2 xl:w-2/3' : 'w-full'" :style="variables">
			<HourWall tones="moons" :light="light.wall" :time="light.time" :hemisphere="context.hemisphere" />
			<SpiralCalendar class="z-10" :wall="light.middle" :light="plateFrom" :dim="light.dim" :inks="light.inks" :date="context.naturalDate" :today="now" :hemisphere="context.hemisphere"
				:view="!isGuided ? 'auto' : spiralSkin.singleMoonView ? 'moon' : 'year'" :quiet="isGuided" :has-date="spiralSkin.showDisplay" :room="isGuided ? 230 : 0"
				@go="goTo" @now="closeTimeTravel" />

			<!-- PLACE -->
			<ClockInfo v-if="!isGuided" class="z-20 pointer-events-none" :context="context" place-only>
				<template #place>
					<button type="button" class="change" :title="$t('locationPicker.title')" @click.stop="openPanel(AVAILABLE_PANELS.locationPicker)"><component :is="editIcon" class="pencil" aria-hidden="true" />{{ location || $t('locationPicker.title') }} <span class="zone">{{ context.naturalDate.toLongitudeString() }}</span></button>
					<button v-if="enableGeolocation" type="button" class="absolute p-1 ml-1 transition-opacity duration-500" :class="showLocationIcons ? 'opacity-100' : 'opacity-0'"
						:disabled="isRefreshingGeolocation" :title="$t('locationPicker.geolocation.refresh')" @click.stop="handleRefreshGeolocation">
						<component :is="isRefreshingGeolocation ? spinIcon : refreshIcon" class="w-5 h-5" :class="isRefreshingGeolocation ? 'animate-spin' : ''" />
					</button>
				</template>
			</ClockInfo>

			<TutorialWords v-if="spiralTutorialMode" v-model:step="spiralTutorialCurrentStep" class="z-20" :title="spiralSkin.titleText" :text="spiralSkin.descriptionText" :last="spiralTutorialStepsTotal"
				:has-place="hasPlace" :open-label="$t('welcome.thirteenMoons.cta.open')" @close="leaveTutorial" @place="openPanel(AVAILABLE_PANELS.locationPicker)" />
		</div>

		<!-- BESIDE THE PLATE -->
		<SidePanel v-if="spiralActivePanel" :title="$t(spiralActivePanel === AVAILABLE_PANELS.faq ? 'faq.title' : 'locationPicker.title')" @close="spiralActivePanel = null">
			<FAQAccordion v-if="spiralActivePanel === AVAILABLE_PANELS.faq" :chapter="3" />
			<LocationPicker v-else view-type="spiral" @save="() => { spiralActivePanel = null; spiralWelcomeMode = false; }" />
		</SidePanel>
	</div>
</template>

<script setup>
import { ref, computed, defineAsyncComponent, onMounted, watch } from 'vue';
import { useHead } from '@unhead/vue';
import { socialImage } from '@/utils/socialImage';
import { storeToRefs } from 'pinia'
import { NaturalDate, NaturalSunAltitude, NaturalSunEvents } from 'natural-time-js';
import { useBarLight } from '@/composables/useBarLight';
import { sunElevation } from '@/utils/clockLight';
import { mixHexColors, smoothstep } from '@/utils/color';
import { trialHour } from '@/utils/trials';
import { DARK_INK, hourWall, plateLight } from '@/utils/hourWall';
import { useI18n } from 'vue-i18n'

import { useTutorial } from '@/composables/useTutorial';
import { usePlaceRefresh } from '@/composables/usePlaceRefresh';

// Store imports
import { useContextStore } from '@/stores/contextStore'
import { useConfigStore, AVAILABLE_PANELS } from '@/stores/configStore'

// Component imports
import ClockInfo from '@/components/ClockInfo.vue';
import HourWall from '@/components/HourWall.vue';
import SpiralCalendar from '@/components/SpiralCalendar.vue';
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
const { spiralWelcomeMode, spiralTutorialMode, spiralTutorialStepsTotal, spiralTutorialCurrentStep, spiralTimeTravelMode, spiralActivePanel } = storeToRefs(configStore);

// I18n setup
const i18n = useI18n();

// Computed property to get the translated skin
const spiralSkin = computed(() => {
  return configStore.getTranslatedSpiralSkin(i18n.t);
});

// SEO Meta tags
const metaTitle = i18n.t('spiral.meta.title');
const metaDescription = i18n.t('spiral.meta.description');
const metaOgUrl = i18n.t('spiral.meta.ogUrl');

useHead({
  title: metaTitle,
  meta: [
    { name: 'description', content: metaDescription },
    { property: 'og:title', content: metaTitle },
    { property: 'og:description', content: metaDescription },
    { property: 'og:url', content: metaOgUrl },
    { property: 'og:type', content: 'website' },
    ...socialImage('13moons', i18n.locale.value, metaTitle),
  ],
});

// Refs and computed properties
let { latitude, longitude, location, currentTime, enableGeolocation } = storeToRefs(contextStore);
const { isShown: showLocationIcons, isRefreshing: isRefreshingGeolocation, refresh: handleRefreshGeolocation } = usePlaceRefresh();

// Welcome and tutorial: the plate is shown, not used
const isGuided = computed(() => spiralTutorialMode.value || (spiralWelcomeMode.value && !spiralActivePanel.value));

const { closeTutorial } = useTutorial('13moons', { isOpen: spiralTutorialMode, step: spiralTutorialCurrentStep, last: spiralTutorialStepsTotal, isFirst: spiralWelcomeMode, panel: spiralActivePanel });
const hasPlace = computed(() => contextStore.storedLatitude != null && contextStore.storedLongitude != null);
// The way out is the way in: the place first, if it is not known
const leaveTutorial = () => {
	if (!hasPlace.value) return openPanel(AVAILABLE_PANELS.locationPicker);
	spiralWelcomeMode.value = false;
	closeTutorial();
};

const DAY = 86400000;
const timeDelta = ref(0); // ms from now
const context = computed(() => {
	const { currentTime: time, longitude: east, latitude: north } = spiralSkin.value.context ?? {};
	return {
		naturalDate: new NaturalDate(new Date(time ?? currentTime.value + timeDelta.value), east ?? longitude.value),
		hemisphere: (north ?? latitude.value) >= 0 ? 1 : -1,
	};
});
// The light of the hour, as on the clock, in the cyan of the 13 moons. Shown from afar or told, the plate is always at noon.
const light = computed(() => {
	const { naturalDate: shown } = context.value, north = latitude.value;
	const naturalDate = trialHour.value === null ? shown : new NaturalDate(shown.nadir + trialHour.value / 360 * DAY, shown.longitude);
	const elevation = isGuided.value && trialHour.value === null ? 60 : sunElevation({ naturalDate, sun: { ...NaturalSunAltitude(naturalDate, north), ...NaturalSunEvents(naturalDate, north) } });
	const { light, top, middle, bottom, inks } = hourWall(elevation, 'moons'), dim = 1 - 0.13 * (1 - smoothstep(-12, 4, elevation));
	const from = isGuided.value && trialHour.value === null ? undefined : plateLight(elevation, naturalDate.time, context.value.hemisphere);
	return { wall: light, top, middle, bottom, dim, from, time: from ? naturalDate.time : undefined, inks: Object.fromEntries(Object.entries(inks).map(([place, ink]) => [place, ink === DARK_INK ? '#14262E' : ink])) };
});
// The same light is the same object: the plate is painted again only when it changes
let lastFrom;
const plateFrom = computed(() => { const { from } = light.value; if (JSON.stringify(from) !== JSON.stringify(lastFrom)) lastFrom = from; return lastFrom; });
const paper = computed(() => mixHexColors('#0D3442', '#F6F2E8', light.value.dim));
const variables = computed(() => ({ '--way-ink': light.value.inks.bottom, '--way-fill': '#14262E', '--way-tone': '#A9DDE8', '--way-beside': 'calc(var(--bar-left, 0px) + (100% - var(--bar-left, 0px) - var(--bar-right, 0px)) * 0.52)', '--ink-top': light.value.inks.top, '--ink-bottom': light.value.inks.bottom }));
useBarLight(() => light.value.inks.top, paper, () => light.value);
// The present, to compare with, while the page shows another day
const now = computed(() => spiralTimeTravelMode.value && !isGuided.value ? new NaturalDate(new Date(currentTime.value), longitude.value) : null);

// Methods
const openPanel = (panel) => {
  closeTutorial();
  spiralActivePanel.value = panel;
  closeTimeTravel();
};

const closeTimeTravel = () => {
  spiralTimeTravelMode.value = false;
  timeDelta.value = 0;
};

// Both are also opened from the bar of the site (NavBar.vue)
watch([spiralTutorialMode, spiralActivePanel], opened => { if (opened.some(Boolean)) closeTimeTravel(); });

// Whole days from now: coming back to today is leaving the travel
const goTo = time => {
  timeDelta.value = Math.round((time - currentTime.value) / DAY) * DAY;
  spiralTimeTravelMode.value = timeDelta.value !== 0;
};

// Lifecycle hooks
onMounted(() => {
  // Deactivate time travel mode on launch
  spiralTimeTravelMode.value = false;
  timeDelta.value = 0;

  // Watchers
  watch([() => spiralSkin.value.animationSpeed, () => spiralTimeTravelMode.value], ([newSpeed, newTimeTravelMode]) => {
    document.documentElement.style.setProperty('--nt-animation-speed', newSpeed && !newTimeTravelMode ? `${newSpeed}s` : '0s');
  }, { immediate: true });
});

// Add this method to handle touch events
const handleTouchMove = (event) => {
  // Allow scrolling in the panel
  if (event.target.closest('.overflow-auto')) {
    return;
  }
  // Prevent default behavior for the rest of the app
  event.preventDefault();
};

</script>


<style lang="scss">
.overflow-auto {
	scroll-behavior: smooth;
	overscroll-behavior-y: contain;
	touch-action: pan-y !important;
}

.fade-enter-active,
.fade-leave-active {
	transition-duration: var(--nt-animation-speed);
}

.fade-enter-from,
.fade-leave-to {
	opacity: 0;
}
</style>
