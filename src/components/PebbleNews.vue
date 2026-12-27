<!-- description: One line at the foot of the home page, until there is a place for the downloads: the clock is on the wrist too, and it won a contest there. The page gives --soft, --ink and --tone. -->
<template>
  <a class="pebble-news" href="https://apps.repebble.com/ec836faa1fdf48b294e94560" target="_blank" rel="noopener noreferrer">
    <span aria-hidden="true">🏆</span>
    <span>{{ $t('welcome.topbar.before') }}{{ $t('welcome.topbar.long') }}{{ $t('welcome.topbar.after') }} <b>{{ $t('welcome.topbar.cta') }}&nbsp;<i aria-hidden="true">→</i></b></span>
  </a>
</template>

<style scoped>
.pebble-news { display: flex; gap: .7em; font-size: .88rem; line-height: 1.55; text-align: left; color: var(--soft); }
b { font-weight: 500; white-space: nowrap; color: var(--ink); text-decoration: underline; text-decoration-color: var(--tone); text-decoration-thickness: 1px; text-underline-offset: .3em; }
i { display: inline-block; font-style: normal; transition: transform .25s ease; }
.pebble-news:hover i { transform: translateX(3px); }
@media (prefers-reduced-motion: reduce) { i { transition: none; } }
</style>
