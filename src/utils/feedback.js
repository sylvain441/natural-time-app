// description: Asks those who live with the clock what they think of it: after ten days of use, then twice a year at most (SiteNotes.vue). The days are counted here, on the device, and told to nobody.
import { ref } from 'vue';
import { isUpdated } from '@/utils/notes';

const KEY = 'days-of-use', DAYS = 10, PAUSE = 182 * 24 * 60 * 60 * 1000;

export const isFeedbackOpen = ref(false); // also opened from the settings (NavBar.vue)

const read = () => { try { return { days: 0, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return { days: 0 }; } };
const write = use => localStorage.setItem(KEY, JSON.stringify(use));

/** Called each time the clock or the 13 moons are looked at. One thing at a time: on the day of an update, the question waits for the next opening. */
export function countDay() {
	const use = read(), today = new Date().toDateString();
	if (use.last !== today) { use.days++; use.last = today; write(use); }
	if (use.days >= DAYS && !(Date.now() - use.asked < PAUSE) && !isUpdated.value) isFeedbackOpen.value = true;
}

export const feedbackAsked = () => write({ ...read(), asked: Date.now() });
