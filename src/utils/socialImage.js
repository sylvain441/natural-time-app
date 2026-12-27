// description: The image a link to this page shows when it is shared, in the language of the page: the scene of the clock ('natural-clock') or that of the 13 moons ('13moons') on the home page. Made by scripts/social.mjs.
export const socialImage = (page, language, title) => [
	{ property: 'og:image', content: `https://naturaltime.app/social/${page}-${language}.jpg` },
	{ property: 'og:image:width', content: '1200' },
	{ property: 'og:image:height', content: '630' },
	{ property: 'og:image:alt', content: title },
	{ name: 'twitter:card', content: 'summary_large_image' },
];
