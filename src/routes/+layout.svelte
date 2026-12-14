<script lang="ts">
	import '../fonts.css';
	import '../app.css';
	import { afterNavigate, onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import Header from '#lib/components/Header.svelte';
	import Footer from '#lib/components/Footer.svelte';

	let { children } = $props();

	// Every off-site link opens in a new tab; done after navigation so rendered markdown is covered too
	afterNavigate(() => {
		for (const a of document.querySelectorAll<HTMLAnchorElement>('a[href^="http"]')) {
			if (a.host !== location.host) {
				a.target = '_blank';
				a.relList.add('noopener');
			}
		}
	});

	// Use the native View Transitions API for smooth page transitions
	onNavigate((navigation) => {
		if (navigation.shallow && navigation.type === 'goto') return;
		if (!document.startViewTransition) return;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
		});
	});
</script>

<svelte:head>
	<!-- Title, description, robots and canonical come from each page's <Seo>; only site-wide tags live here -->
	<meta name="author" content="Anish Shrestha" />
	<meta property="og:site_name" content="Anish Shrestha" />
	<meta property="og:locale" content="en_US" />
	<meta property="og:image" content="https://anishshrestha.com/og-image.png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content="Anish Shrestha, software engineer" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:image" content="https://anishshrestha.com/og-image.png" />

	{#if !page.error}
		<!-- JSON-LD Schema -->
		<script type="application/ld+json">
			{
				"@context": "https://schema.org",
				"@type": "Person",
				"name": "Anish Shrestha",
				"jobTitle": "Software Engineer",
				"alternateName": ["Anish", "VoidArchive"],
				"description": "Software engineer in Kathmandu who makes software and games: NTX, a payment SDK for Nepal, a NEPSE client library and Kursi Fighter.",
				"url": "https://anishshrestha.com",
				"image": "https://anishshrestha.com/og-image.png",
				"sameAs": ["https://github.com/VoidArchive", "https://linkedin.com/in/theinanish"],
				"address": {
					"@type": "PostalAddress",
					"addressLocality": "Kathmandu",
					"addressRegion": "Bagmati",
					"addressCountry": "Nepal"
				},
				"knowsAbout": [
					"Go",
					"ConnectRPC",
					"Protobuf",
					"REST",
					"HMAC and RSA request signing",
					"SQLite",
					"PostgreSQL",
					"sqlc",
					"SvelteKit",
					"TypeScript",
					"Tailwind",
					"Docker",
					"Railway",
					"Cloudflare Workers",
					"Linux"
				],
				"knowsLanguage": ["en", "ne"],
				"mainEntityOfPage": {
					"@type": "WebPage",
					"@id": "https://anishshrestha.com"
				}
			}
		</script>

		<!-- Projects Schema -->
		<script type="application/ld+json">
			{
				"@context": "https://schema.org",
				"@type": "ItemList",
				"name": "Projects by Anish Shrestha",
				"description": "Software and games Anish Shrestha has made and runs.",
				"itemListElement": [
					{
						"@type": "ListItem",
						"position": 1,
						"item": {
							"@type": "WebApplication",
							"name": "NTX",
							"description": "A stock snapshot for the Nepal Stock Exchange: a screener with fundamental filters, company pages with the source beside every figure, and a market overview.",
							"url": "https://ntx.anishshrestha.com",
							"applicationCategory": "FinanceApplication",
							"author": {
								"@type": "Person",
								"name": "Anish Shrestha",
								"url": "https://anishshrestha.com"
							},
							"keywords": ["Go", "NEPSE", "Stock Market", "Nepal"]
						}
					},
					{
						"@type": "ListItem",
						"position": 2,
						"item": {
							"@type": "SoftwareSourceCode",
							"name": "nepal-payment-go",
							"description": "One Go SDK for eSewa, Khalti, ConnectIPS and FonePay behind a single interface. It does the HMAC and RSA signing each provider asks for.",
							"programmingLanguage": "Go",
							"codeRepository": "https://github.com/voidarchive/nepal-payment-go",
							"author": {
								"@type": "Person",
								"name": "Anish Shrestha",
								"url": "https://anishshrestha.com"
							},
							"keywords": ["Go", "Payment SDK", "eSewa", "Khalti", "Nepal"]
						}
					},
					{
						"@type": "ListItem",
						"position": 3,
						"item": {
							"@type": "SoftwareSourceCode",
							"name": "go-nepse",
							"description": "An unofficial, type-safe Go client for Nepal Stock Exchange market data: prices, floor sheets, market depth, indices and company fundamentals.",
							"programmingLanguage": "Go",
							"codeRepository": "https://github.com/voidarchive/go-nepse",
							"author": {
								"@type": "Person",
								"name": "Anish Shrestha",
								"url": "https://anishshrestha.com"
							},
							"keywords": ["Go", "NEPSE", "Stock Market", "API Client", "Nepal"]
						}
					},
					{
						"@type": "ListItem",
						"position": 4,
						"item": {
							"@type": "VideoGame",
							"name": "Kursi Fighter",
							"description": "A one-on-one fighting game for the browser, built for phones. Online Fights are peer-to-peer with rollback netcode, on Cloudflare’s Free plan.",
							"url": "https://kursi.anishshrestha.com",
							"author": {
								"@type": "Person",
								"name": "Anish Shrestha",
								"url": "https://anishshrestha.com"
							},
							"keywords": ["Fighting game", "Rollback netcode", "Browser game", "Nepal"]
						}
					}
				]
			}
		</script>
	{/if}
</svelte:head>

<div class="flex min-h-screen flex-col">
	<Header />

	<div id="content" class="flex-1 focus:outline-none" tabindex="-1">
		{@render children()}
	</div>
	<Footer />
</div>
