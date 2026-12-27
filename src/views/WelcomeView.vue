<template>
  <div class="home-page min-h-dvh bg-gray-50 dark:bg-[rgb(24,35,55)] bg-[url('@/assets/debut-light.png')] dark:bg-[url('@/assets/debut-dark.png')]">

    <div class="home-switcher">
      <LanguageSwitcher />
    </div>

    <NaturalClockHero :asleep="telling" />
    <Transition name="tell"><TutorialHeroLab v-if="telling" @quit="router.replace({ query: {} })" /></Transition>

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
import { computed, defineAsyncComponent } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useHead } from '@unhead/vue';
import { socialImage } from '@/utils/socialImage';
import SiteFooter from '@/components/SiteFooter.vue';
import { useI18n } from 'vue-i18n';

const { t, locale } = useI18n();

// The new tutorial opens over the hero, on its very image. On trial: in French and on the dev server only.
const route = useRoute(), router = useRouter();
const TutorialHeroLab = import.meta.env.DEV ? defineAsyncComponent(() => import('@/components/TutorialHeroLab.vue')) : null;
const telling = computed(() => import.meta.env.DEV && locale.value === 'fr' && Boolean(route.query.tutorial));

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
/* Both draw the same wall: only the words are seen to change. */
.tell-enter-active, .tell-leave-active { transition: opacity .45s; }
.tell-enter-from, .tell-leave-to { opacity: 0; }

/* In the place of the button of the bar, which takes over as one reads */
.home-switcher { position: fixed; z-index: 50; top: 1rem; right: max(1rem, env(safe-area-inset-right, 0px)); }
.home-switcher:has(.veil) { z-index: 60; } /* its sheet goes over a note, its button does not */
@media (min-width: 900px) and (min-height: 521px) { .home-switcher { top: calc(.7rem + 2px); right: 1.25rem; } }
</style>
