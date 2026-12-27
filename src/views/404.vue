<!-- description: What is shown for an address that does not exist, on the sheet of the privacy page. The build makes a 404.html of it, for GitHub Pages. -->
<template>
  <main class="lost">
    <article>
      <h1>{{ $t('notFound.title') }}</h1>
      <p>{{ $t('notFound.message') }}</p>
      <router-link :to="{ name: getLocalizedRouteName('welcome', locale) }">{{ $t('notFound.button') }}<span aria-hidden="true">→</span></router-link>
    </article>
  </main>
</template>

<script setup>
import { useI18n } from 'vue-i18n';
import { getLocalizedRouteName } from '@/i18n/config';
import '@fontsource/playfair-display/900.css';
import '@fontsource/poppins/400.css';
import '@fontsource/poppins/500.css';

const { locale } = useI18n();
</script>

<style scoped>
.lost { display: grid; place-items: center; min-height: 100dvh; padding: 2rem 1rem; background: #EFE9DD; color: #1A1917; font-family: "Poppins", system-ui, sans-serif; text-align: center; }
article { width: 100%; max-width: 30rem; padding: clamp(2.4rem, 8vw, 4rem) clamp(1.4rem, 6vw, 3rem); border-radius: 1.4rem; background: #F8F5EC; box-shadow: -1px 2px 2px rgb(62 44 24 / .22), -8px 14px 26px rgb(62 44 24 / .15); }
h1 { font: 900 clamp(4rem, 18vw, 6.5rem)/1 'Playfair Display', Georgia, serif; letter-spacing: -.02em; font-variant-numeric: lining-nums; }
p { margin-top: .8rem; font-size: 1.1rem; }
a { display: inline-flex; gap: .6em; margin-top: 2rem; padding: .85em 1.7em; border-radius: 99px; background: #1A1917; color: #F0C43F; font-weight: 500; }
</style>
