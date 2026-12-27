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

  <!-- NOTIFICATION: Geolocation refresh result -->
  <transition name="fade">
    <div v-if="geolocationNotification"
      :class="[
        'fixed top-20 left-1/2 -translate-x-1/2 z-50 shadow-lg rounded-lg overflow-hidden max-w-sm px-4 py-3',
        geolocationNotification.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
      ]">
      <p class="text-sm font-medium flex items-center gap-2">
        <span v-if="geolocationNotification.type === 'success'">✓</span>
        <span v-else>✗</span>
        {{ geolocationNotification.message }}
      </p>
    </div>
  </transition>

  <!-- MODAL: URL location differs from saved location -->
  <RouteLocationModal
    i18n-namespace="spiral.notifications.routeLocation"
    highlight-classes="border-nt-cyan-light bg-nt-cyan-light/20"
    accept-button-classes="bg-nt-cyan-light hover:bg-nt-cyan-lighter" />

  <!-- Update the notification to use context.location -->
  <transition name="fade">
    <div v-if="showPositionChangedNotification && shouldShowNotification && spiralActivePanel !== AVAILABLE_PANELS.locationPicker" 
         class="fixed bottom-[calc(1rem+var(--bar,0px))] right-4 z-50 bg-white shadow-lg rounded-lg overflow-hidden max-w-sm">
      <div class="p-4">
        <p class="text-sm text-gray-700 mb-3">{{ $t('spiral.notifications.geolocation.title') }}</p>
        <div class="flex justify-between space-x-2">
          <button @click="preventNotificationForOneDay" class="text-xs text-gray-500 hover:text-gray-700 transition-colors duration-200">
            {{ $t('spiral.notifications.geolocation.ignoreButton') }}
          </button>
          <div class="flex space-x-2">
            <button @click="openPanel(AVAILABLE_PANELS.locationPicker)" 
                    class="bg-nt-cyan-light text-black text-xs py-1 px-3 rounded-md transition duration-200 ease-in-out hover:bg-nt-cyan-lighter">
              {{ $t('spiral.notifications.geolocation.updateButton') }}
            </button>
            <button @click="closeNotification" 
                    class="bg-slate-100 text-black text-xs py-1 px-3 rounded-md transition duration-200 ease-in-out hover:bg-slate-200">
              {{ $t('spiral.notifications.geolocation.dismissButton') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </transition>
	</div>
</template>

<script setup>
import { ref, computed, defineAsyncComponent, onMounted, onUnmounted, watch } from 'vue';
import { useHead } from '@unhead/vue';
import { storeToRefs } from 'pinia'
import { NaturalDate, NaturalSunAltitude, NaturalSunEvents } from 'natural-time-js';
import { useBarLight } from '@/composables/useBarLight';
import { sunElevation } from '@/utils/clockLight';
import { mixHexColors, smoothstep } from '@/utils/color';
import { trialHour } from '@/utils/trials';
import { DARK_INK, hourWall, plateLight } from '@/utils/hourWall';
import { useI18n } from 'vue-i18n'

import { useTutorial } from '@/composables/useTutorial';

// Store imports
import { useContextStore } from '@/stores/contextStore'
import { useConfigStore, AVAILABLE_PANELS } from '@/stores/configStore'

// Component imports
import ClockInfo from '@/components/ClockInfo.vue';
import HourWall from '@/components/HourWall.vue';
import SpiralCalendar from '@/components/SpiralCalendar.vue';
import TutorialWords from '@/components/TutorialWords.vue';
import SidePanel from '@/components/SidePanel.vue';
import RouteLocationModal from '@/components/RouteLocationModal.vue';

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
const metaOgImage = i18n.t('spiral.meta.ogImage');
const metaOgUrl = i18n.t('spiral.meta.ogUrl');

useHead({
  title: metaTitle,
  meta: [
    { name: 'description', content: metaDescription },
    { property: 'og:title', content: metaTitle },
    { property: 'og:description', content: metaDescription },
    { property: 'og:image', content: metaOgImage },
    { property: 'og:url', content: metaOgUrl },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ],
});

// Refs and computed properties
let { latitude, longitude, location, currentTime, geolocationNotificationDismissedAt, positionChanged, enableGeolocation, geolocationStatus } = storeToRefs(contextStore);
let showPositionChangedNotification = ref(false);
const isRefreshingGeolocation = ref(false);

// Location icons visibility (show on mouse move / touch, hide after delay)
const showLocationIcons = ref(false);
let hideIconsTimeout = null;
const ICONS_HIDE_DELAY = 5000; // 5 seconds

const showIcons = () => {
  showLocationIcons.value = true;
  if (hideIconsTimeout) {
    clearTimeout(hideIconsTimeout);
  }
  hideIconsTimeout = setTimeout(() => {
    showLocationIcons.value = false;
  }, ICONS_HIDE_DELAY);
};

const handleMouseMove = () => {
  showIcons();
};

const handleTouchStart = () => {
  showIcons();
};

// Geolocation notification
const geolocationNotification = ref(null); // { type: 'success' | 'error', message: string }
let geolocationNotificationTimeout = null;

const showGeolocationNotification = (type, message) => {
  geolocationNotification.value = { type, message };
  if (geolocationNotificationTimeout) {
    clearTimeout(geolocationNotificationTimeout);
  }
  geolocationNotificationTimeout = setTimeout(() => {
    geolocationNotification.value = null;
  }, 4000);
};

// Refresh geolocation handler
const handleRefreshGeolocation = async () => {
  isRefreshingGeolocation.value = true;
  await contextStore.refreshGeolocation();
  isRefreshingGeolocation.value = false;
  
  // Show notification based on result
  if (geolocationStatus.value === 'success') {
    const placeName = location.value || i18n.t('welcome.title');
    showGeolocationNotification('success', `${i18n.t('locationPicker.geolocation.updated')}: ${placeName}`);
  } else if (geolocationStatus.value === 'permission denied') {
    showGeolocationNotification('error', i18n.t('locationPicker.geolocation.errors.denied'));
  } else if (geolocationStatus.value === 'position unavailable') {
    showGeolocationNotification('error', i18n.t('locationPicker.geolocation.errors.unavailable'));
  } else if (geolocationStatus.value === 'timeout') {
    showGeolocationNotification('error', i18n.t('locationPicker.geolocation.errors.timeout'));
  } else if (geolocationStatus.value === 'error') {
    showGeolocationNotification('error', i18n.t('locationPicker.geolocation.errors.error'));
  }
};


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
	const { light, middle, inks } = hourWall(elevation, 'moons'), dim = 1 - 0.13 * (1 - smoothstep(-12, 4, elevation));
	const from = isGuided.value && trialHour.value === null ? undefined : plateLight(elevation, naturalDate.time, context.value.hemisphere);
	return { wall: light, middle, dim, from, time: from ? naturalDate.time : undefined, inks: Object.fromEntries(Object.entries(inks).map(([place, ink]) => [place, ink === DARK_INK ? '#14262E' : ink])) };
});
// The same light is the same object: the plate is painted again only when it changes
let lastFrom;
const plateFrom = computed(() => { const { from } = light.value; if (JSON.stringify(from) !== JSON.stringify(lastFrom)) lastFrom = from; return lastFrom; });
const paper = computed(() => mixHexColors('#0D3442', '#F6F2E8', light.value.dim));
const variables = computed(() => ({ '--way-ink': light.value.inks.bottom, '--way-fill': '#14262E', '--way-tone': '#A9DDE8', '--way-beside': '55%', '--ink-top': light.value.inks.top, '--ink-bottom': light.value.inks.bottom }));
useBarLight(() => light.value.inks.top, paper);
// The present, to compare with, while the page shows another day
const now = computed(() => spiralTimeTravelMode.value && !isGuided.value ? new NaturalDate(new Date(currentTime.value), longitude.value) : null);

const shouldShowNotification = computed(() => {
  if (!geolocationNotificationDismissedAt.value) return true;
  const oneDay = 24 * 60 * 60 * 1000;
  return (new Date() - new Date(geolocationNotificationDismissedAt.value)) > oneDay;
});

// Methods
const openPanel = (panel) => {
  closeTutorial();
  spiralActivePanel.value = panel;
  closeNotification();
  closeTimeTravel();
};

const preventNotificationForOneDay = () => {
  geolocationNotificationDismissedAt.value = new Date().toISOString();
  closeNotification();
};

const closeNotification = () => {
  showPositionChangedNotification.value = false;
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

  if (enableGeolocation.value) {
    // Wait 10 seconds before calculating whether to show the notification
    setTimeout(() => {
      if (enableGeolocation.value && positionChanged.value && shouldShowNotification.value) {
        showPositionChangedNotification.value = true;
      }
    }, 10000);
  }
  
  // Add event listeners for location icons visibility
  document.addEventListener('mousemove', handleMouseMove);
  document.addEventListener('touchstart', handleTouchStart);
  
  // Watchers
  watch([() => spiralSkin.value.animationSpeed, () => spiralTimeTravelMode.value], ([newSpeed, newTimeTravelMode]) => {
    document.documentElement.style.setProperty('--nt-animation-speed', newSpeed && !newTimeTravelMode ? `${newSpeed}s` : '0s');
  }, { immediate: true });
});

onUnmounted(() => {
  // Remove event listeners for location icons
  document.removeEventListener('mousemove', handleMouseMove);
  document.removeEventListener('touchstart', handleTouchStart);
  if (hideIconsTimeout) {
    clearTimeout(hideIconsTimeout);
  }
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
