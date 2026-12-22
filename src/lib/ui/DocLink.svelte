<!--
	Inline link to the official pandas docs, written as code: <DocLink api="read_csv" /> → `pd.read_csv`,
	<DocLink guide="groupby" /> → the User Guide page's title. Use it in content wherever an API is named.
-->
<script lang="ts">
	import {
		apiLabel,
		pandasDoc,
		pandasGuide,
		pandasGuides,
		type PandasApi,
		type PandasGuide
	} from '#lib/docs/pandas.ts';

	let { api, guide, label }: { api?: PandasApi; guide?: PandasGuide; label?: string } = $props();

	const href = $derived(api ? pandasDoc(api) : guide ? pandasGuide(guide) : '');
	const text = $derived(label ?? (api ? apiLabel(api) : guide ? pandasGuides[guide] : ''));
</script>

<a class="doc" class:api {href} target="_blank" rel="noopener external">
	{#if api}<code>{text}</code>{:else}{text}{/if}
</a>

<style>
	/* The link blue fails AA on the tinted code chip; the text-safe series ink passes in both themes. */
	.doc.api code {
		color: var(--series-1-ink);
	}
</style>
