// description: What the site has to say in passing: the result of an action, or that the app has just been updated. Shown by SiteNotes.vue.
import { ref } from 'vue';

export const passing = ref(''), isUpdated = ref(false);

let timer = 0;
export function say(words) {
	passing.value = words;
	clearTimeout(timer);
	timer = setTimeout(() => { passing.value = ''; }, 4000);
}
