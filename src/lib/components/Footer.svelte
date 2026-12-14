<script lang="ts">
	const currentYear = new Date().getFullYear();
</script>

<footer class="colophon-foot">
	<div class="container">
		<p>&copy; {currentYear} Anish Shrestha</p>
		<p>
			<a class="github" href="https://github.com/VoidArchive" rel="me">VoidArchive on GitHub</a>
			· <a class="github" href="/rss.xml">RSS</a>
		</p>
	</div>
</footer>

<style>
	.colophon-foot {
		margin-top: 72px;
	}
	.colophon-foot .container {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: baseline;
		gap: 0 24px;
		padding-bottom: 40px;
		font-family: var(--font-family-sans);
		font-size: 12px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}
	/* The rule sits on the content box, like the running head's */
	.colophon-foot .container::before {
		content: '';
		flex-basis: 100%;
		border-top: 1.5px solid var(--color-ink);
		margin-bottom: 6px;
	}
	.colophon-foot p {
		margin: 0;
		padding: 4px 0;
	}
	.github {
		text-decoration: none;
	}
	.github:hover {
		color: var(--color-spot-text);
	}
</style>
