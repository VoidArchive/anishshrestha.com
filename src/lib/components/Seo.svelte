<!-- The one place a page's title, meta description, robots and canonical are emitted. Use exactly once per page. -->
<script lang="ts">
	import { page } from '$app/state';
	import { SITE } from '#lib/site.js';

	let {
		title,
		description,
		type = 'website',
		noindex = false,
		publishedTime,
		modifiedTime,
		tags = []
	}: {
		title: string;
		description: string;
		type?: 'website' | 'article';
		noindex?: boolean;
		publishedTime?: string;
		modifiedTime?: string;
		tags?: string[];
	} = $props();

	const url = $derived(SITE + (page.url.pathname.replace(/\/$/, '') || '/'));
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<meta name="robots" content={noindex ? 'noindex, nofollow' : 'index, follow'} />
	{#if !noindex}
		<link rel="canonical" href={url} />
	{/if}
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:type" content={type} />
	<meta property="og:url" content={url} />
	{#if type === 'article'}
		{#if publishedTime}
			<meta property="article:published_time" content={publishedTime} />
		{/if}
		{#if modifiedTime}
			<meta property="article:modified_time" content={modifiedTime} />
		{/if}
		{#each tags as tag (tag)}
			<meta property="article:tag" content={tag} />
		{/each}
	{/if}
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
</svelte:head>
