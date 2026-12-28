/**
 * What search engines, AI assistants and link previews read. Most of them don't run JavaScript, so
 * the build writes these texts into every page (src/hooks.server.ts). All of it comes from APP_NAME,
 * SITE_URL, the lobby's intro and the list of games: a new game needs no extra step.
 */
import { APP_NAME } from './app.ts';
import { games } from './games/index.ts';
import { t } from './messages.ts';

interface Page {
	path: string;
	title: string;
	description: string;
}

const pages = (): Page[] => [
	{ path: '/', title: APP_NAME, description: t().intro },
	...games.map((game) => ({
		path: game.path,
		title: `${game.title()} · ${APP_NAME}`,
		description: game.description()
	}))
];

export const escapeHtml = (text: string): string =>
	text.replace(/[&<>"]/g, (character) => `&#${character.charCodeAt(0)};`);

/** The tags for <head>. A page that is not in the list is the fallback for unknown addresses. */
export function pageHead(path: string, site: string): string {
	const page = pages().find((other) => other.path === path);
	if (!page)
		return `<title>${escapeHtml(APP_NAME)}</title><meta name="robots" content="noindex" />`;

	const { title, description } = page;
	const data = {
		'@context': 'https://schema.org',
		'@type': path === '/' ? 'WebSite' : 'VideoGame',
		name: path === '/' ? APP_NAME : title.replace(` · ${APP_NAME}`, ''),
		description,
		...(site && { url: site + path })
	};
	const meta = (name: string, content: string) =>
		`<meta ${name.startsWith('og:') ? 'property' : 'name'}="${name}" content="${escapeHtml(content)}" />`;
	return [
		`<title>${escapeHtml(title)}</title>`,
		meta('description', description),
		meta('og:type', 'website'),
		meta('og:site_name', APP_NAME),
		meta('og:title', title),
		meta('og:description', description),
		...(site
			? [
					`<link rel="canonical" href="${escapeHtml(site + path)}" />`,
					meta('og:url', site + path),
					meta('og:image', `${site}/social.png`),
					meta('twitter:card', 'summary_large_image')
				]
			: []),
		`<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`
	].join('\n\t\t');
}

/** The page in words, for readers without JavaScript. */
export function pageText(path: string): string {
	const page = pages().find((other) => other.path === path);
	if (!page) return '';
	const links = pages()
		.filter((other) => other !== page && other.path !== path)
		.map(({ path, title, description }) => {
			const name = escapeHtml(title.replace(` · ${APP_NAME}`, ''));
			return `<li><a href="${path}">${name}</a>: ${escapeHtml(description)}</li>`;
		});
	return `<noscript><h1>${escapeHtml(page.title)}</h1><p>${escapeHtml(page.description)}</p><ul>${links.join('')}</ul></noscript>`;
}

export const robotsTxt = (site: string): string =>
	['User-agent: *', 'Allow: /', ...(site ? ['', `Sitemap: ${site}/sitemap.xml`] : []), ''].join(
		'\n'
	);

/** Without a site address there is nothing to list: a sitemap must not hold relative links. */
export const sitemapXml = (site: string): string =>
	[
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
		...(site
			? pages().map(({ path }) => `\t<url><loc>${escapeHtml(site + path)}</loc></url>`)
			: []),
		'</urlset>',
		''
	].join('\n');

/** A short overview for AI assistants, see https://llmstxt.org */
export const llmsTxt = (site: string): string =>
	[
		`# ${APP_NAME}`,
		'',
		`> ${t().intro}`,
		'',
		`## ${t().games}`,
		'',
		...games.map((game) => `- [${game.title()}](${site}${game.path}): ${game.description()}`),
		''
	].join('\n');
