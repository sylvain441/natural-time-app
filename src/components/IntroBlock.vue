<!-- description: What a hero of the home page is, in one sentence, beside the object itself, and the way to open it. The same for the clock and for the 13 moons, each on its own dark ground: the wall above is pale. -->
<template>
  <section class="intro">
    <TiltedWall :round="round" :object="() => portraitEl?.$el.firstElementChild" />
    <router-link :to="to" ref="portraitEl" class="intro__portrait" tabindex="-1" aria-hidden="true"><slot name="portrait" /></router-link>
    <div class="intro__copy">
      <p class="intro__lead">{{ lead }}</p>
      <slot />
      <router-link :to="to" class="intro__open">{{ label }}<span aria-hidden="true">→</span></router-link>
    </div>
  </section>
</template>

<script setup>
import { ref } from 'vue';
import TiltedWall from '@/components/TiltedWall.vue';
import '@fontsource/poppins/400.css';
import '@fontsource/poppins/500.css';

const portraitEl = ref(null);
defineProps({
  to: { type: Object, required: true },
  lead: { type: String, required: true },
  label: { type: String, required: true },
  round: { type: Boolean, default: false }, // the window that lights the wall: a bull's-eye, or panes
});
</script>

<style>
/* --lit, --mid, --dark, --ink, --soft, --tone: given by each block. The first three are its wall, from the lamp to the shade. The tone is its colour: strokes, highlighter and button. */
.intro {
  position: relative; isolation: isolate; overflow: hidden;
  display: flex; align-items: center; justify-content: center;
  gap: clamp(3rem, 7vw, 8rem);
  padding: clamp(5rem, 10vw, 9rem) 6.5vw;
  background: radial-gradient(circle at 30% 45%, var(--lit), var(--mid) 45%, var(--dark)); color: var(--ink);
  font-family: "Poppins", ui-sans-serif, system-ui, sans-serif;
}
.intro__portrait { flex: none; }
.intro__copy { width: 100%; max-width: 36rem; }
.intro__lead { font-size: clamp(0.95rem, 1.2vw, 1.12rem); line-height: 1.6; text-wrap: pretty; color: var(--soft); }
.intro__statement { margin-top: clamp(0.8rem, 1.5vw, 1.2rem); font-size: clamp(1.3rem, 2vw, 1.68rem); line-height: 1.55; text-wrap: pretty; }
.intro__strong { font-weight: 500; white-space: nowrap; }
.intro__note { white-space: nowrap; text-decoration: underline; text-decoration-color: var(--tone); text-decoration-thickness: .13em; text-underline-offset: .13em; }
.intro__mark {
  --c: var(--tone);
  background: linear-gradient(101deg, transparent .5%, var(--c) 2.2%, color-mix(in srgb, var(--c) 92%, transparent) 5.5%, color-mix(in srgb, var(--c) 92%, transparent) 92%, var(--c) 96%, transparent 99%) 0 100% / 100% 92% no-repeat;
  border-radius: .42em .15em; color: var(--on-tone, #16140F);
  padding: .04em .24em; margin: 0 -.16em;
  -webkit-box-decoration-break: clone; box-decoration-break: clone;
}
.intro__open {
  display: inline-flex; align-items: center; gap: .6em;
  margin-top: clamp(2rem, 3.6vw, 3rem); padding: .9em 1.7em; border-radius: 999px;
  background: var(--tone); color: var(--on-tone, #16140F);
  font-weight: 500; font-size: clamp(1.02rem, 1.35vw, 1.25rem); letter-spacing: .01em; white-space: nowrap;
  transition: transform .25s ease;
}
.intro__open span { transition: transform .25s ease; }
.intro__open:hover, .intro__open:focus-visible { transform: translateY(-2px); }
.intro__open:hover span { transform: translateX(3px); }

@media (max-width: 860px) {
  .intro { flex-direction: column; padding: 4.5rem 1.5rem 5rem; gap: 3.2rem; }
  .intro__copy { text-align: center; }
}
@media (prefers-reduced-motion: reduce) { .intro__open, .intro__open span { transition: none; } }
</style>
