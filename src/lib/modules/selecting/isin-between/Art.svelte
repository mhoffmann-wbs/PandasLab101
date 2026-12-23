<!--
	Tile illustration, 4 phases: rows with a category chip and a value bar; a set "[ ]" of two colours
	lights the rows whose chip is in it; a range band on the value axis lights bars inside it; both together
	keep the green rows.
-->
<script lang="ts">
	import { ART_H, ART_W, range } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const CAT = [0, 1, 2, 0, 1];
	const VAL = [40, 66, 94, 24, 78];
	const IN_SET = CAT.map((c) => c !== 2);
	const IN_RANGE = VAL.map((v) => v >= 30 && v <= 82);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<g class="t" style:opacity={p >= 1 ? 1 : 0}>
		<rect class="ink" x="20" y="8" width="44" height="22" rx="11" />
		<circle class="dot c1" cx="33" cy="19" r="4.5" />
		<circle class="dot c2" cx="51" cy="19" r="4.5" />
	</g>
	<g class="t" style:opacity={p >= 2 ? 1 : 0}>
		<path class="guide" d="M85,36 V98 M111,36 V98" />
		<rect class="soft c3" x="85" y="36" width="26" height="62" />
	</g>
	{#each range(5) as r (r)}
		{@const y = 38 + r * 12}
		{@const a = IN_SET[r]}
		{@const b = IN_RANGE[r]}
		<g class="t" style:opacity={p >= 3 && !(a && b) ? 0.2 : 1}>
			<circle class="dot c{CAT[r] + 1}" cx="30" cy={y + 5} r="4.5" />
			<rect
				class="cell"
				class:ok={p >= 1 && a}
				x="20"
				y={y - 1}
				width="44"
				height="12"
				rx="3"
				style="opacity: 0.8"
			/>
			<rect
				class="t fill"
				x="70"
				y={y + 2}
				width={VAL[r] * 0.5}
				height="6"
				rx="3"
				style:--c={p >= 2 && b ? 'var(--series-3)' : 'var(--series-4)'}
			/>
		</g>
	{/each}
</svg>
