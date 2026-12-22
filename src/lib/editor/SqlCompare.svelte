<!--
	The SQL equivalent of a pandas example (the pandas ↔ SQL toggle). While the toggle is off it is
	one button that turns it on; while on, it shows the pandas expression, the explanation (children)
	and a runnable SqlPanel. The pair is checked against pandas in `sql/pairs.test.ts`.
	Usage in content: <SqlCompare pair={sql.hot}> markdown… </SqlCompare>
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import hljs from 'highlight.js/lib/core';
	import python from 'highlight.js/lib/languages/python';
	import { currentLang, t } from '#lib/i18n/index.ts';
	import type { SqlPair } from '#lib/sql/pair.ts';
	import { sqlView } from '#lib/sql/view.svelte.ts';
	import DialectSwitch from '#lib/ui/DialectSwitch.svelte';
	import SqlPanel from './SqlPanel.svelte';

	hljs.registerLanguage('python', python);

	let { pair, children }: { pair: SqlPair; children?: Snippet } = $props();
	const lang = $derived(currentLang());
	const html = $derived(hljs.highlight(pair.pandas, { language: 'python' }).value);
</script>

{#if sqlView.on}
	<section class="compare">
		<div class="head">
			<h2>{t(lang, 'sqlView.heading')}</h2>
			<!-- The header's dialect switch is hidden on narrow screens (layout); this one stands in. -->
			<div class="dialect"><DialectSwitch label={t(lang, 'dialect.label')} /></div>
			<button type="button" class="hide" onclick={() => sqlView.set(false)}>
				{t(lang, 'sqlView.hide')}
			</button>
		</div>
		<div class="pandas">
			<span class="badge">pandas</span>
			<!-- Scrollable code must be keyboard-reachable (WCAG 2.1.1), hence the tabindex. -->
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<!-- The highlighted HTML comes from highlight.js over the module's own pandas code. -->
			<!-- eslint-disable svelte/no-at-html-tags -->
			<pre tabindex="0" role="region" aria-label={t(lang, 'sqlView.pandasCode')}><code class="hljs"
					>{@html html}</code
				></pre>
			<!-- eslint-enable svelte/no-at-html-tags -->
		</div>
		{#if children}
			<div class="text">{@render children()}</div>
		{/if}
		<SqlPanel snippet={pair.sql} />
	</section>
{:else}
	<p class="offer">
		<button type="button" onclick={() => sqlView.set(true)}>
			<span class="badge sql" aria-hidden="true">SQL</span>
			{t(lang, 'sqlView.show')}
		</button>
	</p>
{/if}

<style>
	.compare {
		border-left: 4px solid var(--series-1);
		background: color-mix(in srgb, var(--series-1) 6%, var(--surface));
		border-radius: 0 var(--radius) var(--radius) 0;
		padding: 0.75rem 1.25rem;
		margin: 1.5rem 0;
	}
	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1rem;
	}
	.head h2 {
		flex: 1;
	}
	.dialect {
		display: none;
	}
	@media (max-width: 640px) {
		.dialect {
			display: block;
		}
	}
	h2 {
		font-size: 1rem !important;
		margin: 0.25rem 0 !important;
		color: var(--series-1-ink);
	}
	.hide,
	.offer button {
		background: none;
		border: 1px solid var(--border);
		border-radius: 999px;
		padding: 0.15rem 0.7rem;
		color: var(--ink-2);
		font: inherit;
		font-size: 0.85rem;
		cursor: pointer;
	}
	.hide:hover,
	.offer button:hover {
		border-color: var(--accent);
		color: var(--ink);
	}
	.offer {
		margin: 1rem 0;
	}
	.offer button {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
	}
	.pandas {
		position: relative;
		margin: 0.5rem 0;
	}
	.badge {
		font-family: var(--mono);
		font-size: 0.75rem;
		background: var(--surface-2);
		color: var(--ink-2);
		border-radius: 4px;
		padding: 0 0.35rem;
	}
	.pandas .badge {
		position: absolute;
		top: 0.4rem;
		right: 0.5rem;
	}
	.badge.sql {
		background: var(--accent-fill);
		color: var(--accent-ink);
	}
	pre {
		margin: 0;
		padding: 0.6rem 4.5rem 0.6rem 0.8rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 6px;
		font-size: 0.85rem;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	/* Syntax colours as in the Python panel. */
	pre :global(.hljs-keyword),
	pre :global(.hljs-built_in) {
		color: var(--code-keyword);
	}
	pre :global(.hljs-string) {
		color: var(--code-string);
	}
	pre :global(.hljs-number),
	pre :global(.hljs-literal) {
		color: var(--code-number);
	}
	pre :global(.hljs-comment) {
		color: var(--muted);
		font-style: italic;
	}
	.text :global(p) {
		margin: 0.5rem 0;
	}
</style>
