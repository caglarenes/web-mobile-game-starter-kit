import { expect, test } from 'vite-plus/test';
import { games } from './games/index.ts';
import { escapeHtml, llmsTxt, pageHead, pageText, robotsTxt, sitemapXml } from './seo.ts';

const SITE = 'https://games.example.com';

test('every page tells its title, description and address', () => {
	for (const { path, title } of games) {
		const head = pageHead(path, SITE);
		expect(head).toContain(`<title>${title()} · `);
		expect(head).toContain('<meta name="description" content="');
		expect(head).toContain(`<link rel="canonical" href="${SITE}${path}" />`);
		expect(pageText('/')).toContain(`<a href="${path}">`);
		expect(sitemapXml(SITE)).toContain(`<loc>${SITE}${path}</loc>`);
		expect(llmsTxt(SITE)).toContain(`(${SITE}${path})`);
	}
	expect(robotsTxt(SITE)).toContain(`Sitemap: ${SITE}/sitemap.xml`);
});

test('without a site address no page claims one', () => {
	expect(pageHead('/', '')).not.toMatch(/canonical|og:url|og:image/);
	expect(sitemapXml('')).not.toContain('<loc>');
	expect(robotsTxt('')).not.toContain('Sitemap');
});

test('texts are safe inside HTML, and unknown addresses stay out of search results', () => {
	expect(escapeHtml('<b> "A" & B')).toBe('&#60;b&#62; &#34;A&#34; &#38; B');
	expect(pageHead('', SITE)).toContain('noindex');
	expect(pageText('')).toBe('');
});
