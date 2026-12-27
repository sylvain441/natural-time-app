<!-- description: What is known of the people who use the site: next to nothing. What it says must stay true: plugins/matomo.js, utils/count.js, contextStore.js and LocationPicker.vue. Its address will be given to the App Store: the iPhone app has to be added to it by then. -->
<template>
  <main class="privacy">
    <article>
      <h1>{{ $t('privacy.title') }}</h1>
      <p class="lead">{{ $t('privacy.lead') }}</p>
      <section v-for="part in PARTS" :key="part">
        <h2>{{ $t(`privacy.${part}.title`) }}</h2>
        <i18n-t :keypath="`privacy.${part}.text`" tag="p" scope="global">
          <template #mail><a href="mailto:sylvain@biquette.xyz">sylvain@biquette.xyz</a></template>
          <template #code><a href="https://github.com/sylvain441/natural-time-app" target="_blank" rel="noopener noreferrer">GitHub</a></template>
        </i18n-t>
        <!-- For those who look for it: not to be counted -->
        <div v-if="part === 'visits'" class="choice" aria-live="polite">
          <p v-if="optedOut">{{ $t('privacy.visits.optedOut') }}</p>
          <button type="button" @click="setOptOut(!optedOut)">{{ $t(optedOut ? 'privacy.visits.optIn' : 'privacy.visits.optOut') }}</button>
        </div>
      </section>
      <p class="updated">{{ $t('privacy.updated', { date: updated }) }}</p>
    </article>
  </main>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { useHead } from '@unhead/vue';
import { socialImage } from '@/utils/socialImage';
import { useI18n } from 'vue-i18n';
import { isOptedOut, setOptOut } from '@/utils/optOut';
import '@fontsource/playfair-display/900.css';
import '@fontsource/poppins/400.css';

const PARTS = ['data', 'place', 'services', 'visits', 'contact'];
const UPDATED = Date.UTC(2026, 11, 27); // to change with the texts

const { t, locale } = useI18n();
const optedOut = ref(false); // known by the device alone
onMounted(() => { optedOut.value = isOptedOut(); });
const updated = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: 'long', timeZone: 'UTC' }).format(UPDATED));
const title = `${t('privacy.title')} | ${t('welcome.title')}`;
useHead({ title, meta: [{ name: 'description', content: t('privacy.lead') }, { property: 'og:title', content: title }, { property: 'og:description', content: t('privacy.lead') }, { property: 'og:type', content: 'website' }, ...socialImage('natural-clock', locale.value, t('welcome.meta.title'))] });
</script>

<style scoped>
/* A sheet on the wall of the first screen */
.privacy { min-height: 100dvh; padding: clamp(2rem, 9vw, 6.5rem) 1rem calc(3rem + var(--bar, 0px)); background: #EFE9DD; color: #1A1917; font-family: "Poppins", system-ui, sans-serif; }
article { max-width: 44rem; margin: 0 auto; padding: clamp(1.8rem, 6vw, 4rem); border-radius: 1.4rem; background: #F8F5EC; box-shadow: -1px 2px 2px rgb(62 44 24 / .22), -8px 14px 26px rgb(62 44 24 / .15); }
h1 { font: 900 clamp(2rem, 6vw, 3.2rem)/1.05 'Playfair Display', Georgia, serif; letter-spacing: -.02em; }
.lead { margin-top: .9rem; line-height: 1.6; }
section { margin-top: 2.2rem; }
h2 { font: 900 1.35rem/1.25 'Playfair Display', Georgia, serif; }
section p { margin-top: .5rem; line-height: 1.7; white-space: pre-line; text-wrap: pretty; color: #3B352A; }
a { color: #1A1917; text-decoration: underline; text-decoration-color: #F0C43F; text-decoration-thickness: .14em; text-underline-offset: .2em; }
.choice button { margin-top: .9rem; padding: .6em 1.2em; border: 1px solid rgb(26 25 23 / .35); border-radius: 99px; font-size: .92rem; font-weight: 500; }
.choice button:hover { background: #1A1917; color: #F0C43F; }
.updated { margin-top: 2.6rem; font-size: .85rem; color: rgb(26 25 23 / .6); }
</style>
