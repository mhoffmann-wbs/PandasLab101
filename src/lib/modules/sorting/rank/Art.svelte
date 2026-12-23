<!--
	Tile illustration, 4 phases: five bars, two of the same length; the tie is marked; each bar gets a rank badge;
	the tied bars share rank 3 and the next rank is 5.
-->
<script lang="ts">
	import { ART_H, ART_W, rowY } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const V = [66, 100, 66, 30, 84];
	const RANK = ['3', '1', '3', '5', '2'];
	const TIED = (r: number) => V[r] === 66;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="40" y="12" width="110" height="9" rx="3" />
	{#each V as v, r (r)}
		{@const y = rowY(12, r)}
		<rect class="cell" x="40" {y} width="110" height="14" rx="3" />
		<rect class="t fill" class:hot={TIED(r) && p >= 1} x="40" {y} width={v} height="14" rx="3" />
		<g class="t oc" style:opacity={p >= 2 ? 1 : 0} style:transform={p >= 2 ? 'none' : 'scale(0.3)'}>
			<rect
				class="t ink"
				class:lit={TIED(r) && p >= 3}
				x="164"
				y={y + 1}
				width="22"
				height="12"
				rx="6"
			/>
			<text class="label" x="171" y={y + 11} style="font-size: 10px">{RANK[r]}</text>
		</g>
	{/each}
</svg>
