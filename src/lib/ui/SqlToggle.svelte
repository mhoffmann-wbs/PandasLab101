<!-- Header switch for the pandas ↔ SQL toggle (see sql/view.svelte.ts). -->
<script lang="ts">
	import { sqlView } from '#lib/sql/view.svelte.ts';

	let { label }: { label: string } = $props();
</script>

<button
	type="button"
	aria-pressed={sqlView.on}
	title={label}
	onclick={() => sqlView.set(!sqlView.on)}
>
	<span class="visually-hidden">{label}</span>
	<span aria-hidden="true">SQL</span>
</button>

<style>
	button {
		height: 34px;
		padding: 0 0.8rem;
		border-radius: 17px;
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--ink-2);
		font: 600 0.85rem var(--font);
		cursor: pointer;
	}
	button:hover {
		border-color: var(--accent);
	}
	button[aria-pressed='true'] {
		background: var(--accent-fill);
		border-color: var(--accent-fill);
		color: var(--accent-ink);
	}
</style>
