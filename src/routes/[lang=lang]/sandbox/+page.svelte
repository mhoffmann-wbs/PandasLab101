<script lang="ts">
	import PageMeta from '#lib/ui/PageMeta.svelte';
	import SchemaDiagram from '#lib/viz/SchemaDiagram.svelte';
	import Button from '#lib/ui/Button.svelte';
	import { t } from '#lib/i18n/index.ts';
	import { datasetCsv, rawFileInfo, selene } from '#lib/data/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const lang = $derived(data.lang);

	const files = datasetCsv();
	/** A table name (from the diagram) or a raw file name (from the list below it). */
	let selected: string | null = $state(null);
	const isTable = (name: string | null) => selene.some((x) => x.name === name);

	const info = $derived.by(() => {
		if (selected === null) return null;
		const table = selene.find((x) => x.name === selected);
		const file = table ? `${table.name}.csv` : selected;
		const lines = files[file].trimEnd().split('\n');
		return {
			file,
			description: table ? table.description[lang] : rawFileInfo[file][lang],
			rows: lines.length - 1,
			cols: table ? table.columns.length : lines[0].split(',').length,
			head: lines.slice(0, 6).join('\n')
		};
	});
</script>

<!-- Phase 1: a preview of the dataset. The sandbox with a Python panel comes in Phase 6, see PLAN.md. -->
<PageMeta
	title={`${t(lang, 'nav.sandbox')} – PandasLab101`}
	description={t(lang, 'sandbox.intro')}
	{lang}
/>

<div class="page">
	<h1>{t(lang, 'nav.sandbox')}</h1>
	<p class="lead">{t(lang, 'sandbox.intro')}</p>
	<p class="soon panel">{t(lang, 'chapter.comingSoon')}</p>

	<section aria-labelledby="data-h">
		<h2 id="data-h">{t(lang, 'sandbox.data')}</h2>
		<div class="panel diagram">
			<SchemaDiagram
				label={t(lang, 'sandbox.diagram')}
				bind:selected={() => (isTable(selected) ? selected : null), (v) => (selected = v)}
			/>
		</div>
		<h3>{t(lang, 'sandbox.rawFiles')}</h3>
		<ul class="raw">
			{#each Object.keys(rawFileInfo) as name (name)}
				<li>
					<Button
						aria-pressed={selected === name}
						onclick={() => (selected = selected === name ? null : name)}
					>
						<code>{name}</code>
					</Button>
				</li>
			{/each}
		</ul>

		<div aria-live="polite">
			{#if info}
				<p class="info">
					<strong>{info.file}</strong>: {info.description}
					{t(lang, 'sandbox.shape', { rows: info.rows, cols: info.cols })}.
				</p>
				<pre
					class="head"
					aria-label={t(lang, 'sandbox.head', { file: info.file })}>{info.head}</pre>
			{:else}
				<p class="muted">{t(lang, 'sandbox.schemaHint')}</p>
			{/if}
		</div>
	</section>
</div>

<style>
	.page {
		max-width: 1100px;
	}
	.lead {
		font-size: 1.1rem;
		color: var(--ink-2);
		max-width: var(--content-width);
	}
	.soon {
		color: var(--muted);
		padding: 0.75rem 1rem;
		max-width: var(--content-width);
	}
	h2 {
		font-size: 1.1rem;
		margin: 1.5rem 0 0.6rem;
	}
	h3 {
		font-size: 1rem;
		margin: 1rem 0 0.4rem;
	}
	.diagram {
		padding: 0.5rem;
	}
	.raw {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		gap: 0.5rem;
		flex-wrap: wrap;
	}
	.raw :global(button[aria-pressed='true']) {
		border-color: var(--accent);
	}
	.info {
		margin: 1rem 0 0.5rem;
		color: var(--ink-2);
	}
	.info strong {
		color: var(--ink);
		font-family: var(--mono);
	}
	.head {
		overflow-x: auto;
		padding: 0.6rem 0.8rem;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--surface);
		font-family: var(--mono);
		font-size: 0.85rem;
	}
	.muted {
		color: var(--muted);
		margin-top: 1rem;
	}
</style>
