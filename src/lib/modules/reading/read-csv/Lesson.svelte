<!--
	Placeholder visual (Phase 0): the first lines of readings.csv as the raw text pandas reads.
	The step-through visual (text → columns → dtypes) comes with the teaching engine, see PLAN.md.
-->
<script lang="ts">
	import { currentLang } from '#lib/i18n/index.ts';
	import { datasetCsv } from '#lib/data/index.ts';

	const lang = $derived(currentLang());
	const lines = datasetCsv()['readings.csv'].split('\n').slice(0, 6);
	const TEXT = {
		en: { caption: 'The first lines of readings.csv, as plain text' },
		de: { caption: 'Die ersten Zeilen von readings.csv als reiner Text' }
	};
</script>

<figure>
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<pre tabindex="0">{lines.join('\n')}</pre>
	<figcaption>{TEXT[lang].caption}</figcaption>
</figure>

<style>
	figure {
		margin: 1.5rem 0;
	}
	pre {
		background: var(--surface-2);
		border-radius: var(--radius);
		padding: 0.75rem 1rem;
		overflow-x: auto;
		font-family: var(--mono);
		font-size: 0.85rem;
	}
	figcaption {
		color: var(--muted);
		font-size: 0.85rem;
	}
</style>
