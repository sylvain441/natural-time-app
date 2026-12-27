import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router/router'
import { scrollBehavior } from './router/scroll'
import i18n from './i18n/i18n'
import { languageService, preloadLocaleAssets, ensureLocaleMessages } from './i18n/i18n'
import { DEFAULT_LANGUAGE } from './i18n/config'
import { watch } from 'vue'

import { initializePWA } from './plugins/pwa'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate';
import { ViteSSG } from 'vite-ssg'

export const createApp = ViteSSG(
  App, 
  {
    base: '/',
    routes: router.options.routes,
    scrollBehavior,
  },
  async ({ app, router, initialState }) => {

    const pinia = createPinia();
    if(!import.meta.env.SSR) {
      pinia.use(piniaPluginPersistedstate);
    }
    app.use(pinia)

    if (import.meta.env.SSR) {
      initialState.pinia = pinia.state.value
      
      const routePath = router.currentRoute.value?.path || '';
      const lang = languageService.determineAndSetLanguage({
        isSSR: true,
        pathname: routePath
      });
      await ensureLocaleMessages(lang);
      await ensureLocaleMessages(DEFAULT_LANGUAGE);
      i18n.global.locale.value = lang;
    } else {
      pinia.state.value = initialState.pinia || {}
    }
    
    app.use(i18n)

    if (!import.meta.env.SSR) {
      const initialPathLang = languageService.determineAndSetLanguage({ pathname: window.location.pathname });
      await Promise.all([
        ensureLocaleMessages(initialPathLang),
        ensureLocaleMessages(DEFAULT_LANGUAGE),
      ]);
      i18n.global.locale.value = initialPathLang;
      await preloadLocaleAssets(initialPathLang);

      watch(() => i18n.global.locale.value, (newLocale) => {
        if (typeof localStorage !== 'undefined' && newLocale) {
          localStorage.setItem('user-language', newLocale);
        }
        if (newLocale) {
          // eslint-disable-next-line @typescript-eslint/no-floating-promises
          preloadLocaleAssets(newLocale);
        }
      });

      import('./plugins/matomo').then(({ setupMatomo }) => {
        setupMatomo(app, router)
      })
      
      initializePWA()
    }

  }
)
