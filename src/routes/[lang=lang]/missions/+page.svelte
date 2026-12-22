<script lang="ts">
	import PageMeta from '#lib/ui/PageMeta.svelte';
	import { t } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const lang = $derived(data.lang);
</script>

<!-- Placeholder (Phase 0): the missions page comes in a later phase, see PLAN.md. -->
<PageMeta
	title={`${t(lang, 'nav.missions')} – PandasLab101`}
	description={t(lang, 'missions.intro')}
	{lang}
/>

<div class="wrap">
	<h1>{t(lang, 'nav.missions')}</h1>
	<p class="lead">{t(lang, 'missions.intro')}</p>
	<p class="soon panel">{t(lang, 'chapter.comingSoon')}</p>
</div>

<style>
	.wrap {
		max-width: var(--content-width);
	}
	.lead {
		font-size: 1.1rem;
		color: var(--ink-2);
	}
	.soon {
		color: var(--muted);
		padding: 0.75rem 1rem;
	}
</style>
