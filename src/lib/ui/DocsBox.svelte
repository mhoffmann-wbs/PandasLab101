<!-- The "pandas documentation" box at the end of a module: the module's `meta.docs`, in order. -->
<script lang="ts">
	import { currentLang, t } from '#lib/i18n/index.ts';
	import { apiLabel, docHref, pandasGuides, type DocRef } from '#lib/docs/pandas.ts';

	let { docs }: { docs: DocRef[] } = $props();
	const lang = $derived(currentLang());
</script>

<section class="docs" aria-labelledby="docs-heading">
	<h2 id="docs-heading">{t(lang, 'module.docs')}</h2>
	<ul>
		{#each docs as ref (docHref(ref))}
			<li>
				<a href={docHref(ref)} target="_blank" rel="noopener external">
					{#if 'api' in ref}<code>{apiLabel(ref.api)}</code>{:else}{pandasGuides[ref.guide]}{/if}
				</a>
				<small>{t(lang, 'api' in ref ? 'docs.reference' : 'docs.guide')}</small>
			</li>
		{/each}
	</ul>
	<p class="note">{t(lang, 'docs.note')}</p>
</section>

<style>
	.docs {
		margin-top: 2.5rem;
		padding: 0.75rem 1.25rem;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
	}
	h2 {
		font-size: 1rem;
		margin: 0.25rem 0 0.5rem;
	}
	ul {
		margin: 0;
		padding-left: 1.25rem;
	}
	li {
		margin: 0.3rem 0;
	}
	/* The link blue fails AA on the tinted code chip; the text-safe series ink passes in both themes. */
	a code {
		color: var(--series-1-ink);
	}
	small {
		color: var(--muted);
		margin-left: 0.4rem;
	}
	.note {
		margin: 0.5rem 0 0.25rem;
		font-size: 0.85rem;
		color: var(--muted);
	}
</style>
