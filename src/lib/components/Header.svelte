<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';

	const links = [
		// Labs live under Projects, so a lab page lights the Projects tab
		{ href: '/projects', label: 'Projects', also: '/labs' },
		// Posts live under Writing, so a post page lights the Writing tab
		{ href: '/writing', label: 'Writing', also: '/blog' },
		{ href: '/about', label: 'About' }
	];
	const current = (link: (typeof links)[number]) =>
		page.url.pathname.startsWith(link.href) ||
		(link.also !== undefined && page.url.pathname.startsWith(link.also));

	// Theme toggle: app.html has already set data-theme; this mirrors and changes it
	let dark = $state(false);
	onMount(() => {
		dark = document.documentElement.dataset.theme === 'dark';
	});
	function toggleTheme() {
		dark = !dark;
		document.documentElement.dataset.theme = dark ? 'dark' : 'light';
		try {
			localStorage.setItem('theme', dark ? 'dark' : 'light');
		} catch {
			// private mode: the choice lasts for this page only
		}
	}
</script>

<header class="running-head">
	<a class="sr-only focus:not-sr-only" href="#content">Skip to content</a>
	<div class="container">
		<a class="masthead" href="/">
			<svg class="mark" viewBox="24 24 208 212" aria-hidden="true">
				<path class="arc" d="M46.4 148.7A122 122 0 0 0 209.6 148.7" /><path
					d="M129.1 84.1L64.6 195.8L26.4 234L40.4 181.8L104.9 70.1ZM151.1 70.1L215.6 181.8L229.6 234L191.4 195.8L126.9 84.1Z"
				/><path fill-rule="evenodd" d="M128 26a32 32 0 1 0 .01 0ZM128 46a12 12 0 1 0 .01 0Z" />
			</svg>anishshrestha.com
		</a>
		<nav aria-label="Primary">
			{#each links as link (link.href)}
				<a href={link.href} aria-current={current(link) ? 'page' : undefined}>{link.label}</a>
			{/each}
			<button class="theme" type="button" aria-pressed={dark} onclick={toggleTheme}>Dark</button>
		</nav>
	</div>
</header>

<style>
	.running-head {
		padding-top: 28px;
	}
	.running-head .container {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 0 24px;
		font-family: var(--font-family-sans);
		font-size: 12px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		line-height: 1.5;
	}
	/* The rule sits on the container's content box so it lines up with the page margin */
	.running-head .container::after {
		content: '';
		flex-basis: 100%;
		border-bottom: 1.5px solid var(--color-ink);
	}
	.running-head a {
		display: inline-block;
		padding: 10px 0;
		text-decoration: none;
		white-space: nowrap;
	}
	.masthead {
		color: var(--color-spot-text);
		font-weight: 700;
	}
	/* A drawing compass standing as an A: legs in ink, the arc in the spot ink, in both themes */
	.mark {
		display: inline-block; /* Tailwind preflight makes svg a block */
		width: 22px;
		height: 22px;
		margin: -8px 8px -5px 0;
		vertical-align: middle;
		fill: var(--color-ink);
	}
	.mark .arc {
		fill: none;
		stroke: var(--color-spot);
		stroke-width: 22;
		stroke-linecap: round;
	}
	nav {
		display: flex;
		flex-wrap: wrap;
		gap: 0 28px;
	}
	nav a[aria-current='page'] {
		color: var(--color-spot-text);
		box-shadow: inset 0 -3px 0 var(--color-spot);
	}
	.theme {
		font: inherit;
		letter-spacing: inherit;
		text-transform: inherit;
		color: inherit;
		background: none;
		border: 0;
		padding: 10px 0;
		cursor: pointer;
	}
	/* An 8px square, filled when dark mode is on: the same state marker the reading rows use */
	.theme::before {
		content: '';
		display: inline-block;
		width: 8px;
		height: 8px;
		margin-right: 8px;
		border: 1.5px solid currentColor;
		box-sizing: border-box;
	}
	.theme[aria-pressed='true']::before {
		background: currentColor;
	}
	.theme:hover {
		color: var(--color-spot-text);
	}
	@media (max-width: 640px) {
		.running-head {
			padding-top: 12px;
		}
		.running-head .container {
			letter-spacing: 0.08em;
		}
		nav {
			gap: 0 16px;
		}
	}
</style>
