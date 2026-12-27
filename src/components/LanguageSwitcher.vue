<!-- description: The choice of the language: a sheet of paper, one button for each with its flag, the present one pressed in. Opened by its own button, or from anywhere by the event "open-language-picker". -->
<template>
  <div>
    <button v-if="renderTrigger" type="button" class="trigger" aria-haspopup="dialog" :aria-expanded="isOpen" :aria-label="LANGUAGE_TITLE" :title="LANGUAGE_TITLE" @click="open"><span aria-hidden="true">{{ LANGUAGE_FLAGS[locale] }}</span></button>

    <Transition name="paper">
      <div v-if="isOpen" class="veil" @click.self="close">
        <div ref="sheetEl" class="sheet" role="dialog" aria-modal="true" aria-labelledby="language-title" tabindex="-1" @keydown="walk">
          <header>
            <h2 id="language-title" lang="en">{{ LANGUAGE_TITLE }}</h2>
            <button type="button" class="close" aria-label="Close" @click="close"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" /></svg></button>
          </header>
          <div class="list">
            <button v-for="(name, lang) in LANGUAGE_NAMES" :key="lang" type="button" :lang="lang" class="language" :aria-current="locale === lang || undefined" @click="choose(lang)">
              <span class="flag" aria-hidden="true">{{ LANGUAGE_FLAGS[lang] }}</span>
              <span>{{ name[0] }}<small v-if="name[1]">{{ name[1] }}</small></span>
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { nextTick, onMounted, onUnmounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { useScrollLock } from '@vueuse/core';
import { getLocalizedRouteName } from '@/i18n/config';
import { languageService } from '@/i18n/i18n';
import { LANGUAGE_FLAGS, LANGUAGE_NAMES, LANGUAGE_TITLE } from '@/i18n/languageNames';
import '@fontsource/playfair-display/900.css';
import '@fontsource/poppins/500.css';

defineProps({ renderTrigger: { type: Boolean, default: true } });

const router = useRouter(), { locale } = useI18n();
const isOpen = ref(false), sheetEl = ref(null);
const isLocked = useScrollLock(typeof document !== 'undefined' ? document.body : null);
let opener = null;

async function open() {
  if (isOpen.value) return;
  opener = document.activeElement;
  isOpen.value = true; isLocked.value = true;
  await nextTick();
  (sheetEl.value?.querySelector('[aria-current]') ?? sheetEl.value)?.focus({ preventScroll: true });
}
function close() {
  if (!isOpen.value) return;
  isOpen.value = false; isLocked.value = false;
  opener?.focus?.({ preventScroll: true });
}
// The keyboard stays in the sheet
function walk(event) {
  if (event.key !== 'Tab') return;
  const buttons = [...sheetEl.value.querySelectorAll('button')], first = buttons[0], last = buttons.at(-1);
  if (event.shiftKey && [first, sheetEl.value].includes(document.activeElement)) { last.focus(); event.preventDefault(); }
  else if (!event.shiftKey && document.activeElement === last) { first.focus(); event.preventDefault(); }
}
function choose(lang) {
  close();
  if (lang === locale.value) return;
  languageService.setLanguage(lang);
  locale.value = lang;
  const { name } = router.currentRoute.value; // the same page, in the other language
  if (name) router.push({ name: getLocalizedRouteName(String(name).split('-')[0], lang) });
}

const onKey = event => { if (event.key === 'Escape') close(); };
onMounted(() => { document.addEventListener('keydown', onKey); window.addEventListener('open-language-picker', open); });
onUnmounted(() => { document.removeEventListener('keydown', onKey); window.removeEventListener('open-language-picker', open); isLocked.value = false; });
</script>

<style scoped>
/* The paper, the lamp and the buttons of the bar (NavBar.vue) */
.trigger { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 99px; background: #f6f2e8; color: #14262e; font-size: 22px; line-height: 1; box-shadow: -1px 2px 2px rgb(20 38 46 / .26), -4px 8px 14px rgb(20 38 46 / .17); }

.veil { position: fixed; inset: 0; z-index: 100; display: flex; align-items: center; justify-content: center; padding: 1.5rem; background: rgb(12 21 34 / .5); }
.sheet {
  display: flex; flex-direction: column; width: min(100%, 50rem); max-height: 100%; outline: none;
  border-radius: 1.8rem; background: #f6f2e8; color: #14262e;
  box-shadow: -2px 3px 3px rgb(5 10 20 / .3), -14px 24px 44px rgb(5 10 20 / .35);
  font: 500 1rem/1.25 'Poppins', system-ui, sans-serif;
}
header { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 1.7rem 1.7rem 1.1rem 2.1rem; }
h2 { font: 900 clamp(1.5rem, 4vw, 2rem)/1.15 'Playfair Display', Georgia, serif; letter-spacing: -.02em; }
.close { display: grid; place-items: center; flex: none; width: 2.75rem; height: 2.75rem; border-radius: 99px; }
.close:hover { background: rgb(20 38 46 / .09); }
.close svg { width: .8rem; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }

.list { display: grid; grid-template-columns: repeat(4, 1fr); gap: .6rem; padding: .3rem 1.7rem 1.8rem; overflow-y: auto; overscroll-behavior: contain; }
.language {
  display: flex; align-items: center; gap: .7rem; min-height: 3.2rem; padding: .4rem .8rem; border-radius: 1rem; text-align: left; line-height: 1.15;
  background: #fffdf6; box-shadow: -1px 1.5px 1.5px rgb(20 38 46 / .2), -2px 4px 7px rgb(20 38 46 / .1);
  transition: transform .15s, box-shadow .15s;
}
.language:hover { transform: translate(.5px, -1.5px); box-shadow: -2px 3px 2px rgb(20 38 46 / .2), -4px 8px 12px rgb(20 38 46 / .13); }
.language:active, .language[aria-current] { transform: none; box-shadow: inset -1px 2px 3px rgb(20 38 46 / .28); }
.language[aria-current] { background: #f3c843; }
.flag { font-size: 1.6rem; line-height: 1; }
small { display: block; margin-top: .1rem; font-size: .75rem; font-weight: 400; opacity: .7; }
:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }

.paper-enter-active, .paper-leave-active { transition: opacity .2s; }
.paper-enter-active .sheet, .paper-leave-active .sheet { transition: transform .3s cubic-bezier(.32, .72, .3, 1); }
.paper-enter-from, .paper-leave-to { opacity: 0; }
.paper-enter-from .sheet, .paper-leave-to .sheet { transform: translateY(1.5rem); }

/* On a phone it comes from the bottom, where the thumb is */
@media (max-width: 640px) {
  .veil { align-items: flex-end; padding: 2.5rem 0 0; }
  .sheet { border-radius: 1.8rem 1.8rem 0 0; }
  .list { grid-template-columns: 1fr 1fr; gap: .5rem; padding: .3rem 1.1rem calc(1.4rem + env(safe-area-inset-bottom, 0px)); }
  .language { min-height: 2.9rem; }
  .paper-enter-from .sheet, .paper-leave-to .sheet { transform: translateY(40%); }
}
@media (min-width: 641px) and (max-width: 820px) { .list { grid-template-columns: repeat(3, 1fr); } }
@media (prefers-reduced-motion: reduce) { .language, .paper-enter-active .sheet, .paper-leave-active .sheet { transition: none; } }
</style>
