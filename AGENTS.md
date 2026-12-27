# Natural Time App

The official PWA at naturaltime.app: anyone, in any language, on any device, can experience and understand Natural Time without installing anything. Natural Time is an open, public-domain time standard: its specification lives in the sibling `natural-time` repository.

## Rules

- This app is only a rendering layer. Astronomy lives in `natural-time-js`, never here.
- Location comes first: nothing meaningful can be shown until a latitude and longitude are set.
- Every user-visible string goes through `$t()`. `fr.json` is the reference; translate into the other languages afterwards.
- SSR-safe: any access to `window`, `navigator`, `document` or `localStorage` must be gated with `import.meta.env.SSR` or placed inside `onMounted`. A single unguarded access breaks the static build.
- UI state lives in stores, not in components. Be intentional about which Pinia keys are persisted.
- Routes are localized per language: a new route needs its slugs in `ROUTE_PATHS`.
- Prefer Tailwind utilities; for a repeated pattern, add a component rather than a custom class.
- Prefer CSS transitions and `requestAnimationFrame` over animation libraries. Always respect `prefers-reduced-motion`.
- Commits are hand-written, short, factual, in English.

## Adding a language

1. In `src/i18n/config.js`, add the locale to `AVAILABLE_LANGUAGES` and extend `ROUTE_PATHS` with localized slugs.
2. Create `src/i18n/lang/<code>.json` from `en.json`.
3. Run `npm run build` and check that the `/<code>/…` routes are generated, with `hreflang` and `canonical` tags.

## What this app is not

It stays universal and didactic: free, neutral, offline-capable. Others may build anything on the concept, but this codebase is not a productivity, meditation or commercial app. No monetization, no intrusive tracking; Matomo is self-hosted, with one cookie of this site alone and no banner; anyone can opt out on the privacy page.

