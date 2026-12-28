/** Runs only during development and in the build, which writes one HTML file per page. */
import type { Handle } from '@sveltejs/kit/hooks';
import { SITE_URL } from '#lib/app.ts';
import { i18n } from '#lib/i18n.svelte.ts';
import { pageHead, pageText } from '#lib/seo.ts';

// Not the language of the computer that builds.
i18n.locale = 'en';

export const handle: Handle = ({ event, resolve }) => {
	const path = event.route.id ?? '';
	return resolve(event, {
		transformPageChunk: ({ html }) =>
			html
				.replace('<!-- page head -->', () => pageHead(path, SITE_URL))
				.replace('<!-- page text -->', () => pageText(path))
	});
};
