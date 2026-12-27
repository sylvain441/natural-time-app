<!-- description: What the 13 moons are, in one sentence, beside one moon seen from close, on a wall of paper by day, as the clock above is on its own at night. -->
<template>
  <IntroBlock class="spiral-intro" :to="{ name: getLocalizedRouteName('13moons', locale) }" :lead="$t('welcome.moonsIntro.lead')" :label="$t('welcome.moonsIntro.links.spiral')">
    <template #portrait><MoonPortrait /></template>
    <p class="spiral-intro__formula">{{ $t('welcome.moonsIntro.formula') }}</p>
    <i18n-t keypath="welcome.moonsIntro.statement" tag="p" class="intro__statement" scope="global">
      <template #moon><span class="intro__strong">{{ $t('welcome.moonsIntro.moonWord') }}</span></template>
      <template #same><span class="intro__mark">{{ $t('welcome.moonsIntro.sameWord') }}</span></template>
    </i18n-t>
  </IntroBlock>
</template>

<script setup>
import { useI18n } from 'vue-i18n';
import IntroBlock from '@/components/IntroBlock.vue';
import MoonPortrait from '@/components/MoonPortrait.vue';
import { getLocalizedRouteName } from '@/i18n/config';

const { locale } = useI18n();
</script>

<style>
.spiral-intro {
  --lit: #F6EEDF; --mid: #DDD2BE; --dark: #B5A78D;
  --ink: #14262E; --soft: #4A5A60; --tone: #14262E; --on-tone: #A8DCE6;
}
.spiral-intro__formula { margin-top: clamp(.9rem, 1.8vw, 1.5rem); font-weight: 500; font-size: clamp(1.7rem, 3vw, 2.5rem); line-height: 1.2; font-variant-numeric: tabular-nums; }
</style>
