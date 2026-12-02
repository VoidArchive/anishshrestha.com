import { redirect } from '@sveltejs/kit';

// The system design hub moved into /writing
export const prerender = false;
export const GET = () => redirect(308, '/writing');
