import { redirect } from '@sveltejs/kit';

// The blog index moved into /system-design; the posts themselves stay at /blog/<slug>
export const prerender = false;
export const GET = () => redirect(308, '/system-design');
