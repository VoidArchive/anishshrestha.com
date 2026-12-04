import { mdsvex } from 'mdsvex';
import adapter from '@sveltejs/adapter-cloudflare';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		tailwindcss(),
		mdsvex({
			extensions: ['.md'],
			smart_punctuation: true,
			highlight: { languages: { nginx: 'bash' } }
		}),
		sveltekit({
			preprocess: [vitePreprocess()],
			adapter: adapter()
		})
	]
});
