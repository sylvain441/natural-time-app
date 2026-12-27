<!-- description: The words of a home hero, the same for the clock and the spiral: a title that speaks, a line, a button and a link. Each hero places it. -->
<template>
  <div class="hero-copy" :lang="locale">
    <component :is="tag"><template v-for="(line, i) in title" :key="i"><span><template v-for="(part, j) in line.split('~~')" :key="j"><s v-if="j % 2">{{ part }}</s><template v-else>{{ part }}</template></template></span>{{ ' ' }}</template></component>
    <p>{{ subtitle }}</p>
    <div class="hero-copy__cta">
      <router-link :to="main.to" class="hero-copy__main"><span>{{ main.label }}</span><span class="hero-copy__arrow">→</span></router-link>
      <router-link :to="side.to" class="hero-copy__side"><span>{{ side.label }}</span></router-link>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n';
import '@fontsource/playfair-display/900.css';
import '@fontsource/poppins/400.css';
import '@fontsource/poppins/500.css';

defineProps({
  tag: { type: String, default: 'h2' },
  title: { type: Array, required: true }, // two lines; ~~a word~~ is struck
  subtitle: { type: String, required: true },
  main: { type: Object, required: true }, // { to, label }
  side: { type: Object, required: true },
});
const { locale } = useI18n();
</script>

<style>
.hero-copy { color: #1A1917; font-family: "Poppins", system-ui, -apple-system, "Segoe UI", sans-serif; transition: color .7s; }
.hero-copy :is(h1, h2) {
  margin: 0; width: fit-content;
  font-family: "Playfair Display", Georgia, serif; font-weight: 900;
  font-size: clamp(1.9rem, min(5.4vw, 10.5vh), 6.4rem); line-height: 1.02; letter-spacing: -.022em; text-wrap: balance;
}
.hero-copy :is(h1, h2) span { display: block; }
/* Accents above and below the letters: the lines would touch */
.hero-copy:is(:lang(vi), :lang(th), :lang(hi)) :is(h1, h2) { line-height: 1.22; }
.hero-copy:lang(ko) { word-break: keep-all; } /* a word is not cut in two */
.hero-copy p { margin: .6em 0 0; max-width: 32ch; font-size: clamp(1rem, min(1.6vw, 3vh), 1.8rem); line-height: 1.45; }
.hero-copy__cta { display: flex; flex-direction: column; align-items: flex-start; gap: .9rem; margin-top: clamp(.8rem, 3vh, 2rem); --pad: 1.7em; }
.hero-copy__main {
  display: inline-flex; align-items: center; gap: .6em;
  padding: .85em var(--pad); border-radius: 999px; white-space: nowrap;
  background: #1A1917; color: #F0C43F; text-decoration: none;
  font-weight: 500; font-size: clamp(.95rem, min(1.35vw, 2.5vh), 1.45rem); letter-spacing: .02em;
  transition: transform .25s ease, background .7s, color .7s;
}
.hero-copy__main:hover, .hero-copy__main:focus-visible { transform: translateY(-2px); }
.hero-copy__arrow { transition: transform .25s ease; }
.hero-copy__main:hover .hero-copy__arrow { transform: translateX(3px); }
.hero-copy__side {
  padding-left: 1.7rem; color: inherit; text-decoration: none;
  font-size: clamp(.66rem, .92vw, .9rem); font-weight: 500; text-transform: uppercase; letter-spacing: .2em;
  opacity: .8; transition: opacity .25s ease;
}
.hero-copy__side span { border-bottom: 1px solid currentColor; padding-bottom: .25em; }
.hero-copy__side:hover, .hero-copy__side:focus-visible { opacity: 1; }

@media (max-aspect-ratio: 105/100) {
  .hero-copy :is(h1, h2) { font-size: clamp(2rem, min(11vw, 7.4vh), 6.5rem); }
  .hero-copy p { font-size: clamp(1rem, min(4.2vw, 2.6vh), 2rem); }
  .hero-copy__cta { margin-top: 1.1rem; gap: .7rem; }
  .hero-copy__main { font-size: clamp(.95rem, min(4vw, 2.4vh), 1.7rem); }
}
@media (min-aspect-ratio: 105/100) and (max-height: 520px) {
  .hero-copy__cta { gap: .5rem; }
}
</style>
