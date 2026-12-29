<!-- description: The one slip of paper by which the site speaks first: which place to use, a new position, a clock that turns the other way, an update, what one thinks of it. One at a time, the most pressing first, and never over a tutorial or a sheet. At the top of a phone, where the thumb is not; in the empty corner of a wide window. -->
<template>
	<Transition name="note">
		<div v-if="note" :key="note" class="place">
			<aside class="note" :class="{ moons: isMoons }" :role="note === 'link' ? 'dialog' : 'status'" :aria-label="title">
				<h2>{{ title }}</h2>

				<div v-if="note === 'link'" class="choice">
					<button type="button" class="main" @click="answerLink(true)">{{ $t('clock.notifications.routeLocation.updateButton') }}<small>{{ named(context.routeLocation, context.routeLatitude, context.routeLongitude) }}</small></button>
					<button type="button" @click="answerLink(false)">{{ $t('clock.notifications.routeLocation.keepSavedButton') }}<small>{{ named(context.storedLocation, context.storedLatitude, context.storedLongitude) }}</small></button>
				</div>

				<template v-else-if="note === 'moved'">
					<p>{{ named(context.newPlaceName, context.geolocationLatitude, context.geolocationLongitude) }}</p>
					<div class="answers">
						<button type="button" @click="context.dismissGeolocationChange">{{ $t('clock.notifications.geolocation.ignoreButton') }}</button>
						<button type="button" class="main" @click="context.acceptNewGeolocation">{{ $t('clock.notifications.geolocation.updateButton') }}</button>
					</div>
				</template>

				<template v-else-if="note === 'south'">
					<p>{{ $t('clock.notifications.southernHemisphere.description') }}</p>
					<div class="answers"><button type="button" class="main" @click="config.hemisphereNotificationDismissed = true">{{ $t('clock.notifications.southernHemisphere.dismissButton') }}</button></div>
				</template>

				<!-- The address is the button: it can also be read, or copied where no mail opens -->
				<template v-else-if="note === 'feedback'">
					<p>{{ $t('feedback.text') }}</p>
					<div class="answers"><a class="main" :href="`mailto:${MAIL}?subject=${encodeURIComponent($t('welcome.title'))}`" @click="isFeedbackOpen = false">{{ MAIL }}</a></div>
					<button type="button" class="leave" aria-label="Close" @click="isFeedbackOpen = false"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" /></svg></button>
				</template>

				<template v-else-if="note === 'updated'">
					<p v-if="news()">{{ news() }}</p>
					<div v-if="news('_url')" class="answers"><a class="main" :href="news('_url')" target="_blank" rel="noopener noreferrer" @click="isUpdated = false">{{ news('_cta') }}</a></div>
					<button type="button" class="leave" aria-label="Close" @click="isUpdated = false"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" /></svg></button>
				</template>
			</aside>
		</div>
	</Transition>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { NaturalDate } from 'natural-time-js';
import { useContextStore } from '@/stores/contextStore';
import { useConfigStore } from '@/stores/configStore';
import { isUpdated, passing } from '@/utils/notes';
import { countDay, feedbackAsked, isFeedbackOpen } from '@/utils/feedback';
import { version } from '../../package.json';
import '@fontsource/poppins/400.css';
import '@fontsource/poppins/500.css';
import '@fontsource/poppins/600.css';

const MAIL = 'sylvain@biquette.xyz';

const route = useRoute(), router = useRouter(), { t, te } = useI18n();
const context = useContextStore(), config = useConfigStore();

const isClock = computed(() => String(route.name).startsWith('time-')), isMoons = computed(() => String(route.name).startsWith('13moons-'));
const isBusy = computed(() => config.asksForAnswer || config.clockTutorialMode || config.spiralTutorialMode || Boolean(route.query.tutorial));
const isMounted = ref(false); // what it says depends on the visitor: nothing of it is in the pages made in advance
onMounted(() => { isMounted.value = true; });

const note = computed(() => {
	if (!isMounted.value) return '';
	if (passing.value) return 'passing';
	if (isBusy.value) return '';
	if (isClock.value || isMoons.value) {
		if (isFeedbackOpen.value) return 'feedback';
		if (context.routeLocationChanged) return 'link';
		if (context.newPlaceName && context.positionChanged && !context.isGeolocationChangeIgnored()) return 'moved';
	}
	if (isClock.value && context.latitude < 0 && !config.hemisphereNotificationDismissed) return 'south';
	return isUpdated.value ? 'updated' : '';
});
const title = computed(() => ({
	passing: passing.value,
	link: t('clock.notifications.routeLocation.title'),
	moved: t('clock.notifications.geolocation.title'),
	south: t('clock.notifications.southernHemisphere.title'),
	feedback: t('feedback.title'),
	updated: t('update.title'),
})[note.value]);

// A day counts once the page is in use, not on a first visit. The installed app may stay open for weeks: coming back to it is an opening
const isUsed = computed(() => (isClock.value && !config.clockWelcomeMode) || (isMoons.value && !config.spiralWelcomeMode));
const look = () => { if (isUsed.value && document.visibilityState === 'visible') countDay(); };
onMounted(() => { watch(isUsed, look, { immediate: true }); document.addEventListener('visibilitychange', look); });
onUnmounted(() => document.removeEventListener('visibilitychange', look));
watch(note, shown => { if (shown === 'feedback') feedbackAsked(); });

const named = (name, latitude, longitude) => `${name || `${Number(latitude).toFixed(2)}°, ${Number(longitude).toFixed(2)}°`} · ${new NaturalDate(Date.now(), longitude).toLongitudeString()}`;

// What is new in this version, if there is something to say: update.v2_8, and a link to go further
const NEWS = `update.v${version.split('.').slice(0, 2).join('_')}`;
const news = (part = '') => te(NEWS + part) ? t(NEWS + part) : '';

const PLACE_QUERY = ['lat', 'latitude', 'lon', 'lng', 'long', 'longitude', 'location', 'place'];
const answerLink = accepted => {
	if (accepted) context.acceptRouteLocation(); else context.clearRouteLocation();
	router.replace({ query: Object.fromEntries(Object.entries(route.query).filter(([key]) => !PLACE_QUERY.includes(key))) });
};
</script>

<style scoped>
/* The paper and the lamp of the bar (NavBar.vue), dimmed with it at night. The dark of its buttons is that of the tutorials. */
/* The place is not the paper: Safari paints the top of an iPhone with the colour of what is fixed there. */
.place { position: fixed; z-index: 55; top: 0; left: 0; right: 0; padding: max(12px, env(safe-area-inset-top, 0px)) 12px 0; pointer-events: none; }
.note {
	--ink: #14262e; --tone: #f0c43f;
	position: relative;
	max-width: 420px;
	margin: 0 auto;
	padding: 1rem 1.15rem 1.1rem;
	border-radius: 22px;
	background: var(--bar-paper, #f6f2e8);
	box-shadow: -1px 2px 3px rgb(5 10 20 / 0.28), -8px 16px 30px rgb(5 10 20 / 0.24);
	color: var(--ink);
	font: 400 0.9rem/1.5 'Poppins', system-ui, sans-serif;
	pointer-events: auto;
}
.note.moons { --tone: #a9dde8; }
h2 { font-weight: 600; font-size: 0.95rem; line-height: 1.4; text-wrap: balance; }
p { margin-top: 0.15rem; text-wrap: pretty; }
:is(button, a) { min-height: 2.75rem; padding: 0.55rem 1.15rem; border-radius: 1.4rem; font-weight: 500; line-height: 1.3; }
:is(button, a):not(.main):hover { background: rgb(20 38 46 / 0.09); }
.main { background: var(--ink); color: var(--tone); }
:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }

.answers { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 0.3rem; margin-top: 0.8rem; }
.answers > a { display: grid; place-items: center; }
.choice { display: grid; gap: 0.5rem; margin-top: 0.8rem; }
.choice button { text-align: left; }
.choice button:not(.main) { box-shadow: inset 0 0 0 1.5px rgb(20 38 46 / 0.22); }
.choice small { display: block; margin-top: 0.1rem; font-weight: 400; font-size: 0.82rem; opacity: 0.8; }

/* An update may be left unread */
.note:has(.leave) { padding-right: 3.6rem; }
.leave { position: absolute; top: 0.4rem; right: 0.4rem; display: grid; place-items: center; width: 2.75rem; padding: 0; }
.leave svg { width: 0.75rem; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }

@media (min-width: 768px) { .place { top: auto; left: auto; bottom: 0; width: 26rem; padding: 0 1.5rem calc(1.5rem + var(--bar, 0px)); } }
/* A phone lying down */
@media (max-height: 520px) and (orientation: landscape) { .place { top: auto; left: auto; bottom: 0; width: auto; padding: 0 max(12px, env(safe-area-inset-right, 0px)) 12px 0; } .note { width: 20rem; } }

.note-enter-active { transition: transform 0.35s cubic-bezier(0.32, 0.72, 0.3, 1), opacity 0.25s; }
.note-leave-active { transition: transform 0.2s ease-in, opacity 0.2s; }
.note-enter-from, .note-leave-to { transform: translateY(-0.5rem); opacity: 0; }
@media (min-width: 768px), (max-height: 520px) and (orientation: landscape) { .note-enter-from, .note-leave-to { transform: translateY(0.5rem); } }
@media (prefers-reduced-motion: reduce) { .note-enter-from, .note-leave-to { transform: none; } }
</style>
