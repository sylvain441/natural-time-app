<!-- description: The foot of the home page: the last words, then what has to be said at the bottom of a site. -->
<template>
  <footer class="foot">
    <p class="foot__words"><span v-for="line in 5" :key="line">{{ $t(`welcome.footer.closing.line${line}`) }}</span></p>

    <div class="foot__ground">
      <PebbleNews />
      <nav class="foot__links">
        <i18n-t keypath="welcome.footer.credits" tag="span" scope="global">
          <template #author><a href="https://biquette.xyz" target="_blank" rel="noopener noreferrer">{{ $t('welcome.footer.author') }}</a></template>
        </i18n-t>
        <a href="https://github.com/sylvain441/natural-time" target="_blank" rel="noopener noreferrer">{{ $t('welcome.footer.github') }}</a>
        <router-link :to="{ name: getLocalizedRouteName('privacy', locale) }">{{ $t('privacy.title') }}</router-link>
        <button type="button" :title="$t('welcome.footer.resetData')" @click="contextStore.clearLocalStorageAndReload">v{{ version }}</button>
      </nav>
    </div>
  </footer>
</template>

<script setup>
import { useI18n } from 'vue-i18n';
import PebbleNews from '@/components/PebbleNews.vue';
import { getLocalizedRouteName } from '@/i18n/config';
import { useContextStore } from '@/stores/contextStore';
import { version } from '../../package.json';
import '@fontsource/poppins/400.css';
import '@fontsource/poppins/500.css';

const { locale } = useI18n();
const contextStore = useContextStore();
</script>

<style scoped>
.foot { --ink: #F2EFE6; --soft: #A9B4C2; --tone: #F0C43F; padding: clamp(4rem, 9vw, 7rem) 1.5rem calc(2.2rem + var(--bar, 0px)); background: #0C1522; color: var(--soft); font-family: "Poppins", system-ui, sans-serif; font-weight: 500; text-align: center; }

/* Five sentences, five lines on a wide screen. The machines in grey, the sun in light */
.foot__words { max-width: 66rem; margin: 0 auto; font-size: clamp(1.05rem, 1.75vw, 1.45rem); font-weight: 400; line-height: 1.6; }
.foot__words span { display: block; text-wrap: balance; }
.foot__words span + span { margin-top: .35em; }
.foot__words span:nth-child(n + 3) { color: var(--ink); }
.foot__words span:last-child { font-weight: 500; color: var(--tone); }

.foot__ground { max-width: 44rem; margin: clamp(3rem, 6vw, 4.5rem) auto 0; padding-top: 2rem; border-top: 1px solid rgb(242 239 230 / .14); }
.foot__ground :deep(.pebble-news) { width: fit-content; max-width: 40rem; margin: 0 auto; }
.foot__links { display: flex; flex-wrap: wrap; justify-content: center; gap: .3rem 1.6rem; margin-top: 1.6rem; font-size: .82rem; }
.foot__links > * { padding: .45rem 0; }
.foot__links a { text-decoration: underline; text-decoration-color: rgb(242 239 230 / .3); text-underline-offset: .3em; }
.foot__links a:hover, .foot__links button:hover { color: var(--ink); }
.foot__links button { opacity: .6; }
</style>
