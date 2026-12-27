<!-- description: For trials, in the settings of the dev server only: slides the light behind the 13 moons, to see it change without waiting for the evening. -->
<template>
	<div class="hour">
		<span>Lumière (dev)</span><b>{{ trialHour === null ? 'maintenant' : `${trialHour}°` }}</b><button v-if="trialHour !== null" type="button" @click="trialHour = null">×</button>
		<input type="range" min="0" max="359" :value="trialHour ?? 180" aria-label="Lumière" @input="trialHour = Number($event.target.value)">
	</div>
</template>

<script setup>
import { trialHour } from '@/utils/trials';
</script>

<style scoped>
.hour { display: grid; grid-template-columns: 1fr auto auto; align-items: center; gap: 0.2rem 0.6rem; margin: 4px 12px 0; padding: 12px 0 8px; border-top: 1px solid rgb(20 38 46 / 0.12); }
b { font-weight: 500; font-size: 13px; opacity: 0.65; font-variant-numeric: tabular-nums; }
button { padding: 0 0.4rem; font-size: 1.1rem; }
input { grid-column: 1 / -1; width: 100%; height: 1.8rem; accent-color: #14262e; touch-action: none; }
</style>
