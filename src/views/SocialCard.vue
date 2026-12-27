<!-- description: The image a link shows when it is shared, 1200 by 630: one of the two scenes of the home page with its title. The real components, photographed in each language by scripts/social.mjs. On the dev server only: /fr/lab/social/natural-clock or 13moons. -->
<template>
	<main class="social"><SpiralHero v-if="page === '13moons'" /><NaturalClockHero v-else asleep /></main>
</template>

<script setup>
import { useRoute } from 'vue-router';
import NaturalClockHero from '@/components/NaturalClockHero.vue';
import SpiralHero from '@/components/SpiralHero.vue';

const page = useRoute().params.page;
</script>

<style>
.social { height: 100vh; overflow: hidden; }
/* Read small, in a conversation: the title larger, nothing to press */
.social .hero-copy__cta { display: none; }
.social .hero-copy h1 { font-size: 80px; }
.social .hero-copy p { font-size: 28px; }
.social .spiral-hero { padding: 0 44px 0 60px; gap: 36px; }
.social .spiral-hero .hero-copy { width: 470px; }
.social .spiral-hero .hero-copy h2 { font-size: 60px; line-height: 1.08; }
.social .spiral-hero .hero-copy p { font-size: 25px; }
.social .spiral-hero .hero-copy:is(:lang(vi), :lang(th), :lang(hi)) h2 { line-height: 1.32; } /* accents above and below the letters */
.social .hero-copy:lang(hi) p { margin-top: 1.7em; }
</style>
