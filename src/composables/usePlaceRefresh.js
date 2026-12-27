// description: The small button beside the name of the place, that asks the phone where it is again. It shows for a few seconds when one moves or touches, and the answer comes as a note (SiteNotes.vue).
import { onMounted, onUnmounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useContextStore } from '@/stores/contextStore';
import { say } from '@/utils/notes';

const SHOWN_FOR = 5000;
const ERRORS = { 'permission denied': 'denied', 'position unavailable': 'unavailable', timeout: 'timeout', error: 'error' };

export function usePlaceRefresh() {
	const context = useContextStore(), { t } = useI18n();
	const isShown = ref(false), isRefreshing = ref(false);
	let timer = 0;

	const show = () => {
		isShown.value = true;
		clearTimeout(timer);
		timer = setTimeout(() => { isShown.value = false; }, SHOWN_FOR);
	};
	const refresh = async () => {
		isRefreshing.value = true;
		await context.refreshGeolocation();
		isRefreshing.value = false;
		const error = ERRORS[context.geolocationStatus];
		if (error) say(t(`locationPicker.geolocation.errors.${error}`));
		else if (context.geolocationStatus === 'success') say(`${t('locationPicker.geolocation.updated')} · ${context.location || t('welcome.title')}`);
	};

	onMounted(() => { document.addEventListener('mousemove', show); document.addEventListener('touchstart', show); });
	onUnmounted(() => { document.removeEventListener('mousemove', show); document.removeEventListener('touchstart', show); clearTimeout(timer); });

	return { isShown, isRefreshing, refresh };
}
