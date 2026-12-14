import { getBlogPosts } from '#lib/utils/blog.js';
import { SITE } from '#lib/site.js';

export const prerender = true;

const escape = (s: string) =>
	s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export async function GET() {
	const posts = await getBlogPosts();

	const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
	<title>Anish Shrestha</title>
	<link>${SITE}/writing</link>
	<description>Writing by Anish Shrestha</description>
	<language>en</language>
${posts
	.map((p) => {
		const link = `${SITE}/blog/${p.slug}`;
		return `	<item>
		<title>${escape(p.title)}</title>
		<link>${link}</link>
		<guid>${link}</guid>
		<description>${escape(p.description)}</description>
		<pubDate>${new Date(p.date).toUTCString()}</pubDate>
	</item>`;
	})
	.join('\n')}
</channel>
</rss>`;

	return new Response(body, {
		headers: { 'Content-Type': 'application/rss+xml', 'Cache-Control': 'max-age=3600' }
	});
}
