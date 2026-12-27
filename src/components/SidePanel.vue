<!-- description: A sheet of paper beside the clock or the 13 moons, over them on a phone: the choice of a place, the questions. Its title and its way out are always there, what it holds scrolls. -->
<template>
	<aside class="side" role="dialog" :aria-label="title">
		<div class="sheet">
			<header>
				<h2>{{ title }}</h2>
				<button type="button" aria-label="Close" @click="$emit('close')"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" /></svg></button>
			</header>
			<div class="content overflow-auto"><slot /></div>
		</div>
	</aside>
</template>

<script setup>
import { onMounted, onUnmounted } from 'vue';
import '@fontsource/playfair-display/900.css';
import '@fontsource/poppins/400.css';
import '@fontsource/poppins/500.css';

defineProps({ title: { type: String, required: true } });
const emit = defineEmits(['close']);

const onKey = event => { if (event.key === 'Escape') emit('close'); };
onMounted(() => document.addEventListener('keydown', onKey));
onUnmounted(() => document.removeEventListener('keydown', onKey));
</script>

<style scoped>
/* The paper and the lamp of the menus (NavBar.vue, LanguageSwitcher.vue) */
.side { position: fixed; z-index: 40; top: 0; right: 0; bottom: 0; width: 100vw; color: #14262e; font: 400 1rem/1.5 'Poppins', system-ui, sans-serif; }
.sheet { display: flex; flex-direction: column; height: 100%; overflow: hidden; background: #f6f2e8; }
header { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: max(1.2rem, env(safe-area-inset-top, 0px)) 1.1rem 0.8rem 1.5rem; }
h2 { font: 900 clamp(1.5rem, 2.4vw, 1.9rem) / 1.15 'Playfair Display', Georgia, serif; letter-spacing: -0.02em; text-wrap: balance; }
header button { flex: none; display: grid; place-items: center; width: 2.75rem; height: 2.75rem; border-radius: 99px; }
header button:hover { background: rgb(20 38 46 / 0.09); }
header svg { width: 0.8rem; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }
:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
.content { flex: 1; min-height: 0; }

@media (min-width: 768px) {
	.side { width: 50vw; padding: 1.5rem; }
	.sheet { border-radius: 1.8rem; box-shadow: -1px 2px 3px rgb(5 10 20 / 0.28), -10px 18px 34px rgb(5 10 20 / 0.24); }
}
@media (min-width: 1280px) { .side { width: 33.333vw; } }
/* A phone lying down: no air lost around it */
@media (max-height: 520px) and (orientation: landscape) {
	.side { padding: 0; }
	.sheet { border-radius: 0; padding-right: env(safe-area-inset-right, 0px); }
	header { padding-block: 0.5rem 0.2rem; }
}
</style>
