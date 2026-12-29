import { fileURLToPath, URL } from 'url'
import { defineConfig } from 'vite'
import { AVAILABLE_LANGUAGES, ROUTE_PATHS, DEFAULT_LANGUAGE } from './src/i18n/config'

// Plugins
import vue from '@vitejs/plugin-vue'
import vitePluginMarkdown, { Mode } from 'vite-plugin-markdown'
import svgLoader from 'vite-svg-loader'
import { VitePWA } from 'vite-plugin-pwa'

import 'vite-ssg'
import { readdirSync, writeFileSync } from 'node:fs'
import { lettersOf, placeSun, showSun } from './src/utils/heroPlace.js'

// The letters of the first words are asked for with the page, not once its style has come; the home sets its sun by itself (src/utils/heroPlace.js)
const OTHER_LETTERS = { ru: ['playfair-display-cyrillic'], hi: ['poppins-devanagari'], el: [], zh: [], ja: [], ko: [], th: [] };
function prepareFirstImage(route, html) {
  if (route === '/') writeFileSync('dist/shell.html', bareWall(html));
  if (route.startsWith('/startpwa')) return bareWall(html);
  const isHome = html.includes('class="clock-hero"');
  if (!isHome && !/id="(day|moons)-view"/.test(html)) return html;
  const letters = OTHER_LETTERS[route.split('/')[1]] ?? ['playfair-display-latin', 'poppins-latin'];
  const files = readdirSync('dist/assets').filter(file => file.endsWith('.woff2'));
  const links = letters.flatMap(font => (font.startsWith('playfair') ? [isHome ? 900 : 700] : isHome ? [400, 500] : [500]).map(weight => files.find(file => file.startsWith(`${font}-${weight}-normal-`)))).filter(Boolean)
    .map(file => `<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/${file}">`).join('');
  const ready = html.replace('</title>', () => `</title>${links}`);
  return isHome ? ready.replace('</section>', () => `</section><script>{ ${placeSun}; ${lettersOf}; (${showSun})(placeSun, lettersOf) }</script>`) : ready;
}

// The page without anything on it. The service worker answers with it whatever the address, and the installed app starts from it: anything written there would be seen before the right page
function bareWall(html) {
  const from = html.indexOf('<div id="app"'), to = html.indexOf('<script>window.__INITIAL_STATE__', from);
  if (from < 0 || to < 0) throw new Error('The page has changed: bareWall() in vite.config.js cannot empty it');
  return `${html.slice(0, from)}<div id="app"></div>${html.slice(to)}`.replace('<!--app-lang-->', DEFAULT_LANGUAGE)
    .replace(/<title>.*?<\/title>/s, '<title>Natural Time</title><meta name="robots" content="noindex" />').replace(/<link rel="preload"[^>]*>|<script type="application\/ld\+json">.*?<\/script>/gs, '');
}

// Function to generate routes for all languages
function generateRoutesForAllLanguages() {
  const routes = ['/', '/startpwa/', '/404']
  
  AVAILABLE_LANGUAGES.forEach(lang => {
    // Add the base route for each language
    routes.push(`/${lang}/`)
    
    // Add routes for each page type defined in ROUTE_PATHS
    Object.keys(ROUTE_PATHS).forEach(routeKey => {
      if (ROUTE_PATHS[routeKey][lang]) {
        routes.push(`/${lang}/${ROUTE_PATHS[routeKey][lang]}`)
      }
    })
  })
  
  return routes
}

// Function to generate sitemap XML content
function generateSitemapXml() {
  const baseUrl = 'https://naturaltime.app'
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n'
  xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  
  // Add entries for each language
  AVAILABLE_LANGUAGES.forEach(lang => {
    // Add the base route for each language
    xml += `  <url>\n`
    xml += `    <loc>${baseUrl}/${lang}/</loc>\n`
    xml += `  </url>\n`
    
    // Add routes for each page type defined in ROUTE_PATHS
    Object.keys(ROUTE_PATHS).forEach(routeKey => {
      if (ROUTE_PATHS[routeKey][lang]) {
        xml += `  <url>\n`
        xml += `    <loc>${baseUrl}/${lang}/${encodeURI(ROUTE_PATHS[routeKey][lang])}/</loc>\n`
        xml += `  </url>\n`
      }
    })
  })
  
  xml += '</urlset>'
  return xml
}

// What a home page says of itself to the machines that read it, taken from its own words: the site, the app, and each question with its answer
function structuredData(content, lang) {
  const plain = html => html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  const meta = name => plain(content.match(new RegExp(`<meta\\s+(?:name|property)="${name}"\\s+content="([^"]*)"`))?.[1] ?? '');
  const url = `https://naturaltime.app/${lang}/`, author = { '@type': 'Person', name: 'Sylvain', alternateName: 'Biquette', url: 'https://biquette.xyz' };
  const questions = [...content.matchAll(/<h4[^>]*>([\s\S]*?)<\/h4>([\s\S]*?)(?=<h[34][ >]|<\/div>)/g)].map(([, question, answer]) => ({ '@type': 'Question', name: plain(question), acceptedAnswer: { '@type': 'Answer', text: plain(answer) } }));
  const graph = [
    { '@type': 'WebSite', '@id': `${url}#site`, url, name: meta('og:title').split(' - ')[0], description: meta('description'), inLanguage: lang, author },
    { '@type': 'WebApplication', name: 'Natural Time', url, description: meta('description'), inLanguage: lang, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' }, license: 'https://github.com/sylvain441/natural-time-app/blob/main/LICENSE', author },
    ...(questions.length ? [{ '@type': 'FAQPage', '@id': `${url}#FAQ`, inLanguage: lang, mainEntity: questions }] : []),
  ];
  return `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`;
}

// For the assistants that look for it: the pages and the questions, as Markdown, in English
async function generateLlmsTxt(fs) {
  const read = path => fs.promises.readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8');
  const en = JSON.parse(await read('./src/i18n/lang/en.json')), faq = await read('./src/i18n/faq/en.md');
  const page = (key, meta) => `- [${meta.title}](https://naturaltime.app/en/${key ? `${ROUTE_PATHS[key].en}/` : ''}): ${meta.description}`;
  return `# ${en.welcome.title}\n\n> ${en.welcome.meta.description}\n\n${[page('', en.welcome.meta), page('time', en.clock.meta), page('13moons', en.spiral.meta)].join('\n')}\n- [Source code](https://github.com/sylvain441/natural-time-app)\n\n## ${en.faq.title}\n\n${faq}`;
}

// Function to inject SEO meta tags
async function injectSEOTags(filePath, lang) {
  try {
    const fs = await import('fs');
    let content = await fs.promises.readFile(filePath, 'utf8');
    
    // Get the relative path from the dist directory
    const relativePath = filePath.split('dist/')[1].replace('index.html', '');
    let canonicalPath = relativePath.endsWith('/') ? relativePath : `${relativePath}/`;
    // Normalize to avoid double slashes (e.g., //)
    canonicalPath = canonicalPath.replace(/\/+/g, '/');
    
    // Build canonical href without producing double slashes for root
    const canonicalHref = canonicalPath === '/' ? '' : canonicalPath.replace(/^\//, '');
    
    // Detect startpwa (utility page): avoid indexing and canonical to root
    const isStartPwa = canonicalPath.startsWith('startpwa/');

    // Helper: build slug->routeKey map for a given lang
    const slugToRouteKey = (language) => {
      const map = {};
      Object.keys(ROUTE_PATHS).forEach((key) => {
        const slug = ROUTE_PATHS[key]?.[language];
        if (slug) map[slug.replace(/\/$/, '')] = key;
      });
      return map;
    };
    const currentSlugToKey = slugToRouteKey(lang);
    
    // Determine page slug (part after lang/), if any
    // canonicalPath is like "en/" or "en/natural-time-clock/" or "" for root
    let pageSlug = '';
    if (canonicalPath && canonicalPath !== '/' && lang && canonicalPath.startsWith(`${lang}/`)) {
      pageSlug = canonicalPath.slice(lang.length + 1).replace(/\/$/, '');
    }
    
    const alternateLinks = isStartPwa ? '' : AVAILABLE_LANGUAGES.map((alternateLang) => {
      if (alternateLang === lang) return '';
      // Root page (no lang in path): alternate homepages
      if (!canonicalPath || canonicalPath === '/') {
        return `<link rel="alternate" hreflang="${alternateLang}" href="https://naturaltime.app/${alternateLang}/" />`;
      }
      // Language homepage
      if (pageSlug === '') {
        return `<link rel="alternate" hreflang="${alternateLang}" href="https://naturaltime.app/${alternateLang}/" />`;
      }
      // Content page: map slug -> route key -> alternate slug
      const routeKey = currentSlugToKey[pageSlug];
      const altSlug = routeKey ? (ROUTE_PATHS[routeKey]?.[alternateLang] || pageSlug) : pageSlug;
      return `<link rel="alternate" hreflang="${alternateLang}" href="https://naturaltime.app/${alternateLang}/${altSlug}/" />`;
    }).filter(Boolean).join('\n    ');

    // Add x-default alternate
    let xDefaultHref = 'https://naturaltime.app/';
    if (canonicalPath && canonicalPath !== '/' && pageSlug) {
      const routeKey = currentSlugToKey[pageSlug];
      const defaultSlug = routeKey ? (ROUTE_PATHS[routeKey]?.[DEFAULT_LANGUAGE] || pageSlug) : pageSlug;
      xDefaultHref = `https://naturaltime.app/${DEFAULT_LANGUAGE}/${defaultSlug}/`;
    } else {
      // For language homepages and root, point x-default to site root
      xDefaultHref = 'https://naturaltime.app/';
    }
    const xDefaultLink = `<link rel="alternate" hreflang="x-default" href="${isStartPwa ? 'https://naturaltime.app/' : xDefaultHref}" />`;
    
    // Only add essential SEO tags that don't conflict with component meta tags
    const seoTags = `
    <meta charset="UTF-8" />
    ${alternateLinks}
    ${xDefaultLink}
    <meta name="robots" content="${isStartPwa ? 'noindex,follow' : 'index,follow'}" />
    <link rel="canonical" href="https://naturaltime.app/${isStartPwa ? '' : canonicalHref}" />`;
    
    // Remove only duplicate canonical and alternate links
    content = content.replace(/<link rel="alternate" hreflang[^>]*>/g, '')
                    .replace(/<link rel="canonical"[^>]*>/g, '')
                    .replace(/<meta charset[^>]*>/g, '');
    
    // Insert the tags after the opening head tag
    const isHome = canonicalPath === `${lang}/`;
    content = content.replace(/<head>/, () => `<head>${seoTags}${isHome ? `\n    ${structuredData(content, lang)}` : ''}`);
    
    await fs.promises.writeFile(filePath, content, 'utf8');
  } catch (err) {
    console.error(`Error injecting SEO tags in ${filePath}:`, err);
  }
}

// Map to store language for each route
const routeLanguageMap = {};

// Populate the route language map
AVAILABLE_LANGUAGES.forEach(lang => {
  // Base route for each language
  routeLanguageMap[`/${lang}/`] = lang;
  
  // Routes for each page type defined in ROUTE_PATHS
  Object.keys(ROUTE_PATHS).forEach(routeKey => {
    if (ROUTE_PATHS[routeKey][lang]) {
      routeLanguageMap[`/${lang}/${ROUTE_PATHS[routeKey][lang]}`] = lang;
      // Also add versions with trailing slash for consistency
      routeLanguageMap[`/${lang}/${ROUTE_PATHS[routeKey][lang]}/`] = lang;
    }
  });
});

// Default routes use the default language
routeLanguageMap['/'] = AVAILABLE_LANGUAGES[0];
routeLanguageMap['/startpwa/'] = AVAILABLE_LANGUAGES[0];

export default defineConfig({
  base: '/',

  // Honour PORT so several worktrees can run their own dev server side by
  // side. Unset (the normal case), Vite keeps its own default.
  server: {
    port: Number(process.env.PORT) || 5173,
  },

  
  // Plugin configurations
  plugins: [
    // Vue plugin
    vue(),

    // PWA configuration
    VitePWA({ 
      registerType: 'autoUpdate',
        workbox: {
        // Precache essential assets
        globPatterns: [
          '**/*.{js,css,ico,jpg,png,webp,svg,ttf}',
          '**/*-latin-*-normal-*.woff2', // the letters of the first words. The others are kept as they are met
          'index.html',
          'shell.html',
          'startpwa/index.html',
          'manifest.webmanifest'
        ],
        // Exclude language-specific HTML files from precaching (but keep startpwa)
        // Automatically generated from AVAILABLE_LANGUAGES config
        globIgnores: [
          'naturaltime-mac-*', // read once, by the Mac that installs the app
          'social/**', // seen by the sites where a link is shared, never by a visitor
          // Exclude language root pages (e.g., fr/index.html, de/index.html)
          ...AVAILABLE_LANGUAGES.map(lang => `${lang}/index.html`),
          // Exclude all HTML files in language directories (e.g., fr/**/*.html)
          ...AVAILABLE_LANGUAGES.map(lang => `${lang}/**/*.html`)
        ],
        navigateFallback: 'shell.html',
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        maximumFileSizeToCacheInBytes: 3_000_000,
        runtimeCaching: [
          {
            urlPattern: /\.(?:js|css|png|jpg|jpeg|svg|gif|ico)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'assets',
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 30 * 24 * 60 * 60 // 30 days
              }
            },
          },
          {
            urlPattern: /\.(?:woff2)$/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'font-assets',
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 180 * 24 * 60 * 60 // 180 days
              }
            }
          },
          {
            // Cache language-specific HTML pages on demand
            // Automatically generated from AVAILABLE_LANGUAGES config
            urlPattern: new RegExp(`^https://naturaltime\\.app/(${AVAILABLE_LANGUAGES.join('|')})/`),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'language-pages',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 7 * 24 * 60 * 60 // 7 days
              }
            }
          }
        ],
      },
      manifest: {
        id: 'naturaltime.app.pwa',
        name: 'Natural time',
        short_name: 'Natural time',
        start_url: `/startpwa/`,
        description: 'Natural time is a fresh, elegant, and coherent way of measuring the movements of time here on the Earth. This new time standard is based on common sense and the observation of natural cycles',
        theme_color: '#EFE9DD',
        background_color: '#EFE9DD', // the wall, while the app opens
        display: 'standalone',
        orientation: 'any',
        icons: [
          {
            src: 'naturaltime-pwa-64x64.png',
            sizes: '64x64',
            type: 'image/png'
          },
          {
            src: 'naturaltime-pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'naturaltime-pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any'  
          },
          {
            src: 'naturaltime-maskable-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable'
          },
          {
            src: 'naturaltime-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      }
    }),

    // Markdown plugin
    vitePluginMarkdown({
      mode: [Mode.HTML],
      enforce: 'pre'
    }),

    // SVG loader
    svgLoader(),
  ],

  // Static Site Generation options
  ssgOptions: {
    script: 'async',
    formatting: 'prettify',
    // Render one route at a time. The vue-i18n instance is a module-level
    // singleton whose `locale` is set per route in src/main.js, so concurrent
    // renders overwrite each other's locale and pages get pre-rendered with a
    // neighbouring route's language (visible until the client hydrates).
    // Do not raise this without making the i18n instance per-app first.
    concurrency: 1,
    crittersOptions: {
      preload: 'js-lazy',
      preloadFonts: true,
    },
    dirStyle: 'nested',
    includedRoutes(paths, routes) {
      return generateRoutesForAllLanguages()
    },
    onPageRendered: prepareFirstImage,
    async onFinished() {
      // Fix language tags in HTML files
      try {
        const fs = await import('fs');
        const path = await import('path');
        const distDir = path.resolve('./dist');
        
        // Generate and write sitemap.xml
        const sitemapContent = generateSitemapXml();
        await fs.promises.writeFile(path.join(distDir, 'sitemap.xml'), sitemapContent, 'utf8');
        
        await fs.promises.writeFile(path.join(distDir, 'llms.txt'), await generateLlmsTxt(fs), 'utf8');

        // The Mac has a manifest of its own, which index.html asks for: offered the icons of Android, it takes the one with the most room around the clock
        const manifest = JSON.parse(await fs.promises.readFile(path.join(distDir, 'manifest.webmanifest'), 'utf8'));
        const icons = [{ src: 'naturaltime-mac-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }];
        await fs.promises.writeFile(path.join(distDir, 'manifest-mac.webmanifest'), JSON.stringify({ ...manifest, icons }), 'utf8');

        // What GitHub Pages shows for an address that does not exist, in place of its own page
        await fs.promises.rename(path.join(distDir, '404', 'index.html'), path.join(distDir, '404.html'));
        await fs.promises.rmdir(path.join(distDir, '404'));
        const notFound = await fs.promises.readFile(path.join(distDir, '404.html'), 'utf8');
        await fs.promises.writeFile(path.join(distDir, '404.html'), notFound.replace('<!--app-lang-->', DEFAULT_LANGUAGE).replace('<head>', '<head>\n    <meta name="robots" content="noindex" />'), 'utf8');

        // Fix lang attribute and inject SEO tags in each HTML file
        async function fixLangAttribute(filePath, targetLang) {
          try {
            const data = await fs.promises.readFile(filePath, 'utf8');
            const result = data.replace(/<html lang="<!--app-lang-->">/, `<html lang="${targetLang}">`);
            await fs.promises.writeFile(filePath, result, 'utf8');
            await injectSEOTags(filePath, targetLang);
          } catch (err) {
            console.error(`Error fixing lang attribute in ${filePath}:`, err);
          }
        }
        
        // Process each language directory
        for (const lang of AVAILABLE_LANGUAGES) {
          const langDir = path.join(distDir, lang);
          
          if (fs.existsSync(langDir)) {
            // Process HTML files in this language directory
            const files = await fs.promises.readdir(langDir);
            for (const file of files) {
              if (file.endsWith('.html')) {
                await fixLangAttribute(path.join(langDir, file), lang);
              } else {
                const subdir = path.join(langDir, file);
                try {
                  const stats = await fs.promises.stat(subdir);
                  if (stats.isDirectory()) {
                    const subdirFiles = await fs.promises.readdir(subdir);
                    for (const subdirFile of subdirFiles) {
                      if (subdirFile.endsWith('.html')) {
                        await fixLangAttribute(path.join(subdir, subdirFile), lang);
                      }
                    }
                  }
                } catch (err) {
                  // Not a directory or can't access, skip
                }
              }
            }
          }
        }
        
        // Fix root files (defaults to default language)
        const rootFiles = ['index.html', 'startpwa/index.html'];
        for (const file of rootFiles) {
          const filePath = path.join(distDir, file);
          if (fs.existsSync(filePath)) {
            await fixLangAttribute(filePath, DEFAULT_LANGUAGE);
          }
        }
      } catch (err) {
        console.error('Error during post-build processing:', err);
      }
    }
  },

  // Build configuration
  build: {
    ssrManifest: true,
    rollupOptions: {
      output: {
        sanitizeFileName: (name) => name.replace(/\x00/g, '').replace(/^_/, '')
      }
    }
  },

  // Path aliases
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },

  // CSS configuration
  css: {
    preprocessorOptions: {
      scss: {
        api: 'modern',
      }
    }
  }
})