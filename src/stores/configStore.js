import { defineStore } from 'pinia';
import { ref, computed, watch } from 'vue';
import { clockSkins } from './clockSkins.js';
import { spiralSkins } from './spiralSkins.js';

export const AVAILABLE_PANELS = {
  locationPicker: 'locationPicker',
  faq: 'faq',
}

const translated = (skin, t) => ({
  ...skin,
  ...(skin.titleTextKey && { titleText: t(skin.titleTextKey) }),
  ...(skin.descriptionTextKey && { descriptionText: t(skin.descriptionTextKey) }),
});

export const useConfigStore = defineStore('appConfig', () => {
  
  // CLOCK
  const clockWelcomeMode = ref(true);
  const clockTutorialMode = ref(false);
  const clockTimeTravelMode = ref(false);
  const clockDiyMode = ref(false);

  const clockTutorialStepsTotal = computed(() => Object.keys(clockSkins.full.tutorial).length - 1);
  const clockTutorialCurrentStep = ref(0);
  
	const clockActivePanel = ref(null);

  // What the clock shows: the usual one, and over it what the mode asks for
  const getTranslatedClockSkin = t => {
    const { default: usual, diyMode, welcome, tutorial } = clockSkins.full;
    return {
      ...usual,
      ...(!clockWelcomeMode.value && !clockTutorialMode.value && clockDiyMode.value && diyMode),
      ...(!clockActivePanel.value && clockWelcomeMode.value && translated(welcome, t)),
      ...(clockTutorialMode.value && translated(tutorial[clockTutorialCurrentStep.value], t)),
    };
  };

  // When closing tutorial, rewind to step #1
  watch(clockTutorialMode, (newValue, oldValue) => {
    if (oldValue === true && newValue === false) {
      clockTutorialCurrentStep.value = 0;
    } else {
      clockActivePanel.value = null;
    }
  });


  const spiralWelcomeMode = ref(true);
  const spiralTutorialMode = ref(false);
  const spiralTimeTravelMode = ref(false);
  const spiralTutorialStepsTotal = computed(() => Object.keys(spiralSkins.full.tutorial).length - 1);
  const spiralTutorialCurrentStep = ref(0);
  
	const spiralActivePanel = ref(null);

  const getTranslatedSpiralSkin = t => {
    const { default: usual, welcome, tutorial } = spiralSkins.full;
    return {
      ...usual,
      ...(!spiralActivePanel.value && spiralWelcomeMode.value && translated(welcome, t)),
      ...(spiralTutorialMode.value && translated(tutorial[spiralTutorialCurrentStep.value], t)),
    };
  };

  // When closing spiral tutorial, rewind to step #1
  watch(spiralTutorialMode, (newValue, oldValue) => {
    if (oldValue === true && newValue === false) {
      spiralTutorialCurrentStep.value = 0;
    } else {
      spiralActivePanel.value = null;
    }
  });

  const hemisphereNotificationDismissed = ref(false);

  // A tutorial, a panel, the DIY mode: each has its own way out, the bar of the site leaves. Not from the tutorial of a first visit: it is the page itself, and one may want to go elsewhere
  const asksForAnswer = computed(() => Boolean((clockTutorialMode.value && !clockWelcomeMode.value) || clockDiyMode.value || clockActivePanel.value || (spiralTutorialMode.value && !spiralWelcomeMode.value) || spiralActivePanel.value));

  // Function to clear navigation state when changing routes
  const clearNavigationState = () => {
    clockTimeTravelMode.value = false;
    clockDiyMode.value = false;
    spiralTimeTravelMode.value = false;
    clockTutorialMode.value = false;
    spiralTutorialMode.value = false;
    clockActivePanel.value = null;
    spiralActivePanel.value = null;
  };

  return {
    clockWelcomeMode,
    clockTutorialMode,
    clockTimeTravelMode,
    clockDiyMode,
    clockTutorialStepsTotal,
    clockTutorialCurrentStep,
    clockActivePanel,
    spiralWelcomeMode,
    spiralTutorialMode,
    spiralTimeTravelMode,
    spiralTutorialStepsTotal,
    spiralTutorialCurrentStep,
    spiralActivePanel,
    getTranslatedClockSkin,
    getTranslatedSpiralSkin,
    hemisphereNotificationDismissed,
    asksForAnswer,
    clearNavigationState,
  };
}, {
  persist: {
    storage: typeof window !== 'undefined' ? localStorage : null,
  },
});
