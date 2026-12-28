import { SITE_URL } from '#lib/app.ts';
import { llmsTxt } from '#lib/seo.ts';

export const prerender = true;

export const GET = () =>
	new Response(llmsTxt(SITE_URL), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
