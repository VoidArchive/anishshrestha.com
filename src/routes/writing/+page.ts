import { getBlogPosts } from '#lib/utils/blog.js';
import { getEntries } from '#lib/utils/entries.js';
import type { PageLoad } from './$types';

export const load: PageLoad = async () => ({
	entries: (await getEntries()).reverse(), // newest first; each keeps its number
	posts: (await getBlogPosts()).filter((p) => p.series !== 'system-design')
});
