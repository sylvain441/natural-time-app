<template>
  <div class="home-page min-h-dvh">

    <div class="home-switcher">
      <LanguageSwitcher />
    </div>

    <NaturalClockHero />

    <ClockIntroduction />

    <SpiralHero />

    <SpiralIntroduction />

    <ProjectStatement />

    <FAQAccordion />

    <SiteFooter />
  </div>
</template>

<script setup>
import FAQAccordion from '@/components/FAQAccordion.vue';
import ClockIntroduction from '@/components/ClockIntroduction.vue';
import SpiralIntroduction from '@/components/SpiralIntroduction.vue';
import ProjectStatement from '@/components/ProjectStatement.vue';
import LanguageSwitcher from '@/components/LanguageSwitcher.vue';
import NaturalClockHero from '@/components/NaturalClockHero.vue';
import SpiralHero from '@/components/SpiralHero.vue';
import { useHead } from '@unhead/vue';
import { socialImage } from '@/utils/socialImage';
import SiteFooter from '@/components/SiteFooter.vue';
import { useI18n } from 'vue-i18n';

const { t, locale } = useI18n();

useHead({
  title: t('welcome.meta.title'),
  meta: [
    { name: 'description', content: t('welcome.meta.description') },
    { property: 'og:title', content: t('welcome.meta.title') },
    { property: 'og:description', content: t('welcome.meta.description') },
    { property: 'og:url', content: t('welcome.meta.ogUrl') },
    { property: 'og:type', content: 'website' },
    ...socialImage('natural-clock', locale.value, t('welcome.meta.title')),
  ],
});
</script>

<style scoped>
/* In the place of the button of the bar, which takes over as one reads */
.home-switcher { position: fixed; z-index: 50; top: 1rem; right: max(1rem, env(safe-area-inset-right, 0px)); }
.home-switcher:has(.veil) { z-index: 60; } /* its sheet goes over a note, its button does not */
@media (min-width: 900px) and (min-height: 521px) { .home-switcher { top: calc(.7rem + 2px); right: 1.25rem; } }
</style>
