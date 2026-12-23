<!--
	Tile illustration, 4 phases: three groups of rows on the left and a function box (λ) in the middle;
	each group's rows light up as the function runs on them; the rows it returns appear on the right,
	stacked group after group, each with its group's key cell in front.
-->
<script lang="ts">
	import { ART_H, ART_W, P, range } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	// rows per group in, rows per group returned
	const IN = [3, 2, 2];
	const OUT = [2, 2, 1];
	const H = 12;
	const inY = (g: number, r: number) =>
		10 + IN.slice(0, g).reduce((a, n) => a + n * (H + 2) + 6, 0) + r * (H + 2);
	const outY = (g: number, r: number) =>
		22 + OUT.slice(0, g).reduce((a, n) => a + n * P, 0) + r * P;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each range(3) as g (g)}
		<g class="t c{g + 1}" style:opacity={p >= 1 && p < 3 ? 1 : 0.55}>
			{#each range(IN[g]) as r (r)}
				<rect class="cell" x="14" y={inY(g, r)} width="56" height={H} rx="2" />
			{/each}
			<path class="line" d="M10,{inY(g, 0)}v{IN[g] * (H + 2) - 2}" />
		</g>
	{/each}

	<g class="t" style:opacity={p >= 1 ? 1 : 0.4}>
		<rect class="line" x="92" y="40" width="44" height="36" rx="6" fill="none" />
		<text class="label" x="114" y="63" text-anchor="middle">λ</text>
		<path class="line" d="M74,58h14m52,0h14" />
	</g>

	{#each range(3) as g (g)}
		<g class="t c{g + 1}" style:opacity={p >= 2 ? 1 : 0}>
			{#each range(OUT[g]) as r (r)}
				<rect class="fill" x="160" y={outY(g, r)} width="18" height="14" rx="2" />
				<rect class="cell" x="181" y={outY(g, r)} width="48" height="14" rx="2" />
			{/each}
		</g>
	{/each}
</svg>
