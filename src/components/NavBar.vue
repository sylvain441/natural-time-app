<!-- description: The way around, one bar for the whole site: plain words on the sky, at the bottom of a phone and of a tablet, on the left of a phone lying down, at the top of a wide window. Over a page to read, which goes by under it, a plate. The help and the settings, or the language, are always at the top right, quieter than the way around. It leaves when the page asks for an answer. -->
<template>
	<div v-if="opened && !away" class="veil" @click="opened = ''"></div>
	<nav class="bar" :class="{ away, reading: !isTool }" :inert="away" :aria-label="$t('navigation.mainMenu')">
		<div class="tabs">
			<RouterLink v-for="tab in TABS" :key="tab.id" class="tab" :to="tab.to" @click="isHere(tab) && toTop()">
				<svg viewBox="0 0 24 24" aria-hidden="true" v-html="ICONS[tab.id]"></svg><span>{{ $t(`navigation.${tab.id}`) }}</span>
			</RouterLink>
		</div>

		<div class="apart">
			<!-- On a page to read there is nothing to set but the language -->
			<button v-if="!isTool" type="button" class="gear" aria-haspopup="dialog" :aria-label="LANGUAGE_TITLE" :title="LANGUAGE_TITLE" @click="chooseLanguage"><span class="flag" aria-hidden="true">{{ LANGUAGE_FLAGS[locale] }}</span></button>
			<template v-else>
				<button v-for="[name, label] in [['help', $t('welcome.clockHero.cta.howToRead')], ['settings', $t('navigation.openSettings')]]" :key="name" type="button" class="gear"
					:aria-expanded="opened === name" :aria-label="label" :title="label" @click="opened = opened === name ? '' : name"><svg viewBox="0 0 24 24" aria-hidden="true" v-html="ICONS[name]"></svg></button>
			</template>
			<Transition name="sheet">
				<div v-if="opened === 'settings' && !away" key="settings" class="sheet">
					<button type="button" @click="openPanel(AVAILABLE_PANELS.locationPicker)"><svg viewBox="0 0 24 24" aria-hidden="true" v-html="ICONS.place"></svg><span>{{ $t('locationPicker.title') }}</span><small>{{ location }}</small></button>
					<button type="button" @click="chooseLanguage"><svg viewBox="0 0 24 24" aria-hidden="true" v-html="ICONS.language"></svg><span>{{ $t('navigation.language') }}</span><small>{{ language }}</small></button>
					<button type="button" @click="share"><svg viewBox="0 0 24 24" aria-hidden="true" v-html="ICONS.share"></svg><span>{{ $t('navigation.share') }}</span></button>
					<button type="button" @click="giveFeedback"><svg viewBox="0 0 24 24" aria-hidden="true" v-html="ICONS.feedback"></svg><span>{{ $t('navigation.feedback') }}</span></button>
					<component :is="HourSlider" v-if="HourSlider && isMoons" />
				</div>
				<div v-else-if="opened === 'help' && !away" key="help" class="sheet">
					<RouterLink class="row" :to="{ query: TUTORIAL }" @click="opened = ''"><svg viewBox="0 0 24 24" aria-hidden="true" v-html="ICONS.learn"></svg><span>{{ $t('clock.tutorial.tutorialStep') }}</span></RouterLink>
					<button type="button" @click="openPanel(AVAILABLE_PANELS.faq)"><svg viewBox="0 0 24 24" aria-hidden="true" v-html="ICONS.faq"></svg><span>{{ $t('faq.title') }}</span></button>
				</div>
			</Transition>
		</div>
	</nav>
</template>

<script setup>
import { computed, defineAsyncComponent, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { useContextStore } from '@/stores/contextStore';
import { useConfigStore, AVAILABLE_PANELS } from '@/stores/configStore';
import { getLocalizedRouteName } from '@/i18n/config';
import { LANGUAGE_FLAGS, LANGUAGE_TITLE } from '@/i18n/languageNames';
import { gently } from '@/router/scroll';
import { say } from '@/utils/notes';
import { isFeedbackOpen } from '@/utils/feedback';
import { TUTORIAL } from '@/composables/useTutorial';
import '@fontsource/poppins/500.css';
import '@fontsource/poppins/600.css';

const props = defineProps({ away: { type: Boolean, default: false } });

const route = useRoute(), { locale, t } = useI18n();
const config = useConfigStore(), { location } = storeToRefs(useContextStore());

const link = name => ({ name: getLocalizedRouteName(name, locale.value) });
const TABS = computed(() => [
	{ id: 'home', to: link('welcome') },
	{ id: 'clock', to: link('time') },
	{ id: 'moons', to: link('13moons') },
]);

// 24 a side, drawn with one stroke. The clock and the moons are those of the tab bar on iOS (TabIcons.swift): the plain dial, the spiral of 13 blocks and its ring.
const BLOCKS = [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [1, 1]]
	.map(([x, y]) => `<rect x="${(0.8 + x * 6).toFixed(1)}" y="${(3.1 + y * 4.8).toFixed(1)}" width="4.4" height="3.4" rx=".9"/>`).join('');
const ICONS = {
	home: '<path d="M3.6 11.2 12 4l8.4 7.2M5.8 9.6V20h12.4V9.6"/>',
	clock: '<circle cx="12" cy="12" r="9.4" stroke-width="1.3"/><path d="M12 12 7.4 6.5" stroke-width="1.9"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/>',
	moons: `<g fill="currentColor" stroke="none">${BLOCKS}</g><circle cx="15" cy="9.6" r="1.4" stroke-width="1.1"/>`,
	settings: '<path d="M4 7.5h7M17 7.5h3M4 16.5h3M13 16.5h7"/><circle cx="14" cy="7.5" r="2.6"/><circle cx="10" cy="16.5" r="2.6"/>',
	place: '<path d="M12 21s6.5-6.1 6.5-11.2A6.5 6.5 0 0 0 5.5 9.8C5.5 14.9 12 21 12 21Z"/><circle cx="12" cy="9.8" r="2.3"/>',
	language: '<circle cx="12" cy="12" r="8.8"/><path d="M3.2 12h17.6M12 3.2c5 5.2 5 12.4 0 17.6M12 3.2c-5 5.2-5 12.4 0 17.6"/>',
	share: '<path d="M12 14.5V3.8M8.2 7.4 12 3.6l3.8 3.8M8 10.5H5.8v9.7h12.4v-9.7H16"/>',
	feedback: '<rect x="3.6" y="5.6" width="16.8" height="12.8" rx="2"/><path d="m4.4 7 7.6 6 7.6-6"/>',
	faq: '<path d="M4 5.5h16v10.5h-8.5L7 20v-4H4Z"/><path d="M8 9.2h8M8 12.4h5"/>',
	learn: '<circle cx="12" cy="12" r="8.8"/><path d="M10.2 8.6v6.8l5.4-3.4Z"/>',
	help: '<circle cx="12" cy="12" r="8.8"/><path d="M9.6 9.6a2.5 2.5 0 1 1 3.6 2.25c-.8.4-1.2.9-1.2 1.75M12 16.5v.01"/>',
};

// The tab of the page one is on goes back to its top
const isHere = tab => route.name === tab.to.name;
const toTop = () => window.scrollTo({ top: 0, behavior: gently() });

// On a page to read the bar is over anything: it has its own paper and ink

// SETTINGS
const opened = ref(''); // 'settings', 'help' or none
const language = computed(() => new Intl.DisplayNames([locale.value], { type: 'language' }).of(locale.value));
const HourSlider = import.meta.env.DEV ? defineAsyncComponent(() => import('@/components/HourSlider.vue')) : null;
const isMoons = computed(() => String(route.name).startsWith('13moons'));

const isTool = computed(() => /^(time|13moons)-/.test(String(route.name))); // the clock or the 13 moons, not a page to read

const openPanel = panel => { opened.value = ''; config[isMoons.value ? 'spiralActivePanel' : 'clockActivePanel'] = panel; };
const chooseLanguage = () => { opened.value = ''; window.dispatchEvent(new CustomEvent('open-language-picker')); };

// The installed app has no address to copy. What is shared is the page, never the end of its address, where a place may be written (?lat=…&lng=…)
const share = async () => {
	opened.value = '';
	const url = `https://naturaltime.app${route.path.replace(/\/?$/, '/')}`;
	try {
		if (navigator.share) return await navigator.share({ title: t(isMoons.value ? 'spiral.meta.title' : 'clock.meta.title'), url });
		await navigator.clipboard.writeText(url);
		say(t('navigation.linkCopied'));
	} catch (error) { if (error.name !== 'AbortError') console.warn(error); }
};
const giveFeedback = () => { opened.value = ''; isFeedbackOpen.value = true; };

watch(() => [props.away, route.name], () => { opened.value = ''; });
const onKey = event => { if (event.key === 'Escape') opened.value = ''; };
onMounted(() => { document.addEventListener('keydown', onKey); });
onUnmounted(() => { document.removeEventListener('keydown', onKey); });
</script>

<style>
/* The room it takes, for the pages to leave: at the bottom, on both sides lying down, at the top right, and on both sides of the line of the place. */
.has-bar {
	--bar: calc(max(12px, calc(env(safe-area-inset-bottom, 0px) - 12px)) + 64px); /* above the home indicator of an iPhone, not above its whole zone */
	--bar-corner: 6.3rem;
}

@media (max-height: 520px) and (orientation: landscape) {
	.has-bar { --bar: 0px; --bar-left: calc(max(10px, env(safe-area-inset-left, 0px)) + 64px); --bar-right: calc(max(8px, env(safe-area-inset-right, 0px)) + 42px); --bar-corner: calc(var(--bar-right) + 0.4rem); }
}

@media (min-width: 900px) and (min-height: 521px) {
	.has-bar { --bar: 0px; --bar-sides: 21.5rem; --bar-corner: 7.6rem; }
}

/* The language of the home page is in the bar as soon as it is there */
.home-switcher { pointer-events: none; }
.home-switcher :is(.trigger, .veil) { pointer-events: auto; }
.has-bar .home-switcher .trigger { visibility: hidden; }
</style>

<style scoped>
/* PAPER, as the card of time travel and the plate of the 13 moons, under the same small lamp at the upper right.
   On the clock it is the paper of the dial, which dims with the night: --bar-paper and --bar-ink come from ClockView.vue. */
.bar {
	--paper: var(--bar-paper, #f6f2e8);
	--pressed: rgb(20 38 46 / 0.09);
	--drop: -1px 2px 2px rgb(20 38 46 / 0.26), -4px 8px 14px rgb(20 38 46 / 0.17);
	--gone: 0 150%;
	color: #14262e;
	font: 500 11px/1 'Poppins', system-ui, sans-serif;
	-webkit-tap-highlight-color: transparent;
}
.bar.reading { --paper: #f6f2e8; }
.tabs, .apart { position: fixed; z-index: 30; display: flex; transition: translate 0.35s cubic-bezier(0.32, 0.72, 0.3, 1), opacity 0.25s, visibility 0s; }
.away :is(.tabs, .apart) { opacity: 0; visibility: hidden; transition-delay: 0s, 0s, 0.35s; }
.away .tabs { translate: var(--gone); }
.away .apart { translate: 0 -150%; }
.veil { position: fixed; z-index: 29; inset: 0; }

svg { width: 24px; height: 24px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }

.tabs {
	bottom: max(12px, calc(env(safe-area-inset-bottom, 0px) - 12px));
	left: 50%;
	width: max-content;
	margin-left: calc(var(--tab) * -1.5 - 4px);
	padding: 4px;
	border-radius: 20px;
	background: var(--paper);
	box-shadow: var(--drop);
	--tab: clamp(68px, 23vw, 88px);
}
.tab {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 4px;
	width: var(--tab);
	height: 48px;
	border-radius: 16px;
	white-space: nowrap;
	opacity: 0.72;
	transition: background 0.25s, opacity 0.25s;
}
.tab:hover { opacity: 1; }
.tab[aria-current] { background: var(--pressed); box-shadow: inset -1px 2px 2px rgb(20 38 46 / 0.16); opacity: 1; } /* pressed in, as a day on the plate */

/* On the clock and the 13 moons, no plate: at night it was the first thing one saw */
.bar:not(.reading) .tabs { background: none; box-shadow: none; color: var(--bar-ink-low, #14262e); }
.bar:not(.reading) .tab[aria-current] { background: color-mix(in srgb, currentColor 11%, transparent); box-shadow: none; }

/* Lines on the sky, in its ink. Over a page to read, which goes by under it, the flag has its own paper */
.apart { top: 0.6rem; right: 0.7rem; gap: 2px; color: var(--bar-ink, #14262e); }
.gear { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 99px; opacity: 0.75; transition: opacity 0.25s; }
.gear:hover, .gear[aria-expanded='true'] { opacity: 1; }
.reading .apart { top: 1rem; right: max(1rem, env(safe-area-inset-right, 0px)); color: inherit; }
.reading .gear { background: var(--paper); box-shadow: var(--drop); opacity: 1; }
.flag { font-size: 22px; line-height: 1; }

.sheet {
	position: absolute;
	right: 0;
	top: calc(100% + 10px);
	width: min(320px, calc(100vw - 24px));
	padding: 8px;
	border-radius: 22px;
	background: #f6f2e8;
	box-shadow: var(--drop);
	color: #14262e;
	font-size: 15px;
	line-height: 1.2;
	transform-origin: calc(100% - 20px) 0;
}
.sheet :is(button, .row) { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 48px; padding: 0 12px; border-radius: 14px; text-align: left; }
.sheet :is(button, .row):hover { background: var(--pressed); }
.sheet svg { width: 22px; height: 22px; }
.sheet span { flex: 1; }
.sheet small { max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; opacity: 0.65; }
.sheet small::first-letter { text-transform: uppercase; }
.sheet hr { height: 1px; margin: 4px 12px; border: 0; background: currentColor; opacity: 0.12; }
.sheet-enter-active, .sheet-leave-active { transition: transform 0.2s cubic-bezier(0.32, 0.72, 0.3, 1), opacity 0.16s; }
.sheet-enter-from, .sheet-leave-to { transform: scale(0.94); opacity: 0; }

/* A phone lying down: its height is precious, its sides are empty */
@media (max-height: 520px) and (orientation: landscape) {
	.bar { --gone: -150% 0; font-size: 10px; }
	.tabs { --tab: 52px; top: 50%; bottom: auto; left: max(10px, env(safe-area-inset-left, 0px)); flex-direction: column; margin: -82px 0 0; }
	.tab { height: 52px; }
	.bar:not(.reading) .apart { top: 0.5rem; right: max(8px, env(safe-area-inset-right, 0px)); flex-direction: column; }
	.sheet { top: 0; right: calc(100% + 10px); transform-origin: 100% 20px; }
}

/* A wide window: no plate, words on the sky, in its ink, on the line of the place */
@media (min-width: 900px) and (min-height: 521px) {
	.bar { --gone: 0 -150%; font-size: 14px; }
	.tabs { top: 0.7rem; bottom: auto; left: 1.25rem; gap: 2px; margin: 0; padding: 0; background: none; box-shadow: none; color: var(--bar-ink, #14262e); }
	.tab { width: auto; height: 36px; padding: 0 14px; border-radius: 99px; }
	.tab svg { display: none; }
	.tab[aria-current] { background: color-mix(in srgb, currentColor 11%, transparent); box-shadow: none; }
	.reading .tabs { padding: 4px; background: var(--paper); box-shadow: var(--drop); border-radius: 99px; color: inherit; }
	.apart, .reading .apart { top: calc(0.7rem - 2px); right: 1.25rem; gap: 6px; }
	.reading .apart { top: calc(0.7rem + 2px); }
}

@media (prefers-reduced-motion: reduce) {
	.tabs, .apart, .tab, .gear, .sheet-enter-active, .sheet-leave-active { transition: none; }
}
</style>
