<!-- description: The tutorial alone, filling the window: to embed it in an app, or to film it with tutorial.seek(step, ms) in the console. -->
<template>
  <TutorialHeroLab ref="tutorial" @quit="router.push({ name: getLocalizedRouteName('welcome', 'fr') })" />
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import TutorialHeroLab from '@/components/TutorialHeroLab.vue';
import { getLocalizedRouteName } from '@/i18n/config';

const router = useRouter(), tutorial = ref(null);
onMounted(() => { window.tutorial = tutorial.value; });
</script>
