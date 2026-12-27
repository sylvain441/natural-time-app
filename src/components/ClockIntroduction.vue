<!-- description: What the clock is, in one sentence, beside the clock itself, at night: its sun and its moon are what shines. -->
<template>
  <IntroBlock class="clock-intro" round :to="{ name: getLocalizedRouteName('time', locale) }" :lead="$t('welcome.intro.lead')" :label="$t('welcome.naturalClock.cta.open')">
    <template #portrait><ClockPortrait /></template>
    <i18n-t keypath="welcome.intro.statement" tag="p" class="intro__statement" scope="global">
      <template #hand><span class="intro__note">{{ $t('welcome.intro.handWord') }}</span></template>
      <template #dial><span class="intro__note">{{ $t('welcome.intro.dialWord') }}</span></template>
      <template #sun><span class="intro__strong">{{ $t('welcome.intro.sunWord') }} ☀️</span></template>
      <template #reference><span class="intro__mark">{{ $t('welcome.intro.referenceWord') }}</span></template>
    </i18n-t>
  </IntroBlock>
</template>

<script setup>
import { useI18n } from 'vue-i18n';
import IntroBlock from '@/components/IntroBlock.vue';
import ClockPortrait from '@/components/ClockPortrait.vue';
import { getLocalizedRouteName } from '@/i18n/config';

const { locale } = useI18n();
</script>

<style>
.clock-intro {
  --lit: #34506E; --mid: #1F3249; --dark: #0C1522;
  --ink: #F2EFE6; --soft: #BCC6D2; --tone: #F0C43F;
}
</style>
