import { SITE_URL } from '#lib/app.ts';
import { sitemapXml } from '#lib/seo.ts';

export const prerender = true;

export const GET = () =>
	new Response(sitemapXml(SITE_URL), {
		headers: { 'content-type': 'application/xml; charset=utf-8' }
	});
