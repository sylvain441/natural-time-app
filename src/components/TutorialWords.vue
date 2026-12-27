<!-- description: What a tutorial says under the clock or under the 13 moons, the way through its steps, and the way out. The page gives the inks: --way-ink for the words, --way-fill and --way-tone for the buttons. -->
<template>
	<footer class="words">
		<button type="button" class="skip" @click="$emit('close')"><span>{{ $t('clock.tutorial.skipButton') }}</span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" /></svg></button>

		<div aria-live="polite">
			<h1>{{ title }}</h1>
			<p v-if="!isLast || !hasPlace">{{ text }}</p>
		</div>

		<div v-if="!isLast" class="steps">
			<button type="button" :disabled="!step" aria-label="−1" @click="go(-1)"><svg viewBox="0 0 10 16" aria-hidden="true"><path d="M8 2 2 8l6 6" /></svg></button>
			<span>{{ $t('clock.tutorial.tutorialStep') }} {{ step + 1 }}/{{ last + 1 }}</span>
			<button type="button" aria-label="+1" @click="go(1)"><svg viewBox="0 0 10 16" aria-hidden="true"><path d="M2 2l6 6-6 6" /></svg></button>
		</div>
		<!-- The end is the way in: the place first, if it is not known -->
		<button v-else type="button" class="main" @click="$emit(hasPlace ? 'close' : 'place')">{{ hasPlace ? openLabel : $t('locationPicker.title') }}</button>
	</footer>
</template>

<script setup>
import { computed, onMounted, onUnmounted } from 'vue';
import '@fontsource/playfair-display/700.css';
import '@fontsource/poppins/500.css';

const props = defineProps({
	title: { type: String, default: '' },
	text: { type: String, default: '' },
	last: { type: Number, required: true },
	hasPlace: { type: Boolean, default: false },
	openLabel: { type: String, required: true },
});
defineEmits(['close', 'place']);
const step = defineModel('step', { type: Number, required: true });

const isLast = computed(() => step.value >= props.last);
const go = by => { step.value = Math.max(0, Math.min(props.last, step.value + by)); };

const onKey = event => { const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key]; if (by) go(by); };
onMounted(() => document.addEventListener('keydown', onKey));
onUnmounted(() => document.removeEventListener('keydown', onKey));
</script>

<style scoped>
/* The voices of the home page: the serif for what is said, Poppins for the rest */
.words {
	position: absolute;
	bottom: 0;
	left: 0;
	right: 0;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: flex-end; /* the arrows never move under the finger: the words grow upwards */
	padding: 0 1.25rem clamp(1.5rem, 5vh, 3.5rem);
	text-align: center;
	color: var(--way-ink);
	font-family: 'Poppins', system-ui, sans-serif;
	font-weight: 500;
}
h1 { font: 700 clamp(1.3rem, 3.4vw, 2rem) / 1.2 'Playfair Display', Georgia, serif; font-variant-numeric: lining-nums; text-wrap: balance; }
p { max-width: 34rem; margin: 0.5rem auto 0; font-size: clamp(0.95rem, 1.6vw, 1.1rem); line-height: 1.45; opacity: 0.8; text-wrap: balance; }

.steps { display: flex; align-items: center; gap: 0.75rem; margin-top: 1rem; font-size: 0.95rem; font-variant-numeric: tabular-nums; }
.steps button { display: grid; place-items: center; width: 2.75rem; height: 2.75rem; border-radius: 99px; background: var(--way-fill); color: var(--way-tone); transition: opacity 0.2s; }
.steps button:disabled { opacity: 0.25; }
svg { fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.steps svg { width: 0.6rem; }

.main { margin-top: 1rem; padding: 0.75rem 1.5rem; border-radius: 99px; background: var(--way-fill); color: var(--way-tone); }

.skip { position: fixed; z-index: 40; top: max(1rem, env(safe-area-inset-top, 0px)); right: 1rem; display: flex; align-items: center; gap: 0.6rem; padding: 0.55rem 0.9rem 0.55rem 1.1rem; border-radius: 99px; background: var(--way-fill); color: var(--way-tone); font-size: 0.85rem; }
.skip svg { width: 0.65rem; }

/* On a first visit the bar of the site is there too, its buttons in the corner */
:global(.has-bar .words .skip) { top: 0.65rem; right: var(--bar-corner); }
/* A phone lying down: beside what is shown, --way-beside from the left */
@media (max-height: 520px) and (orientation: landscape) {
	.words { top: 0; left: var(--way-beside); right: var(--bar-right, 0px); justify-content: center; padding: 2.9rem 0.75rem 0; }
	h1 { font-size: clamp(1.15rem, 2.7vw, 1.6rem); }
	p { margin-top: 0.35rem; font-size: 0.9rem; line-height: 1.4; }
	.steps, .main { margin-top: 0.5rem; }
}
</style>
