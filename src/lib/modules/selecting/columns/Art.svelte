<!--
	Tile illustration, 4 phases: a 4-column table; two columns are picked (outlined); the others fade; the
	picked columns slide together into a narrower table.
-->
<script lang="ts">
	import { ART_H, ART_W, P, range, rowY } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const W = 30;
	const PICK = [false, true, false, true];
	// x of each column at rest in the final picture: picked ones slide together, centred
	const x = (c: number) => {
		const slot = PICK.slice(0, c).filter(Boolean).length;
		return p >= 3 && PICK[c] ? 75 + slot * (W + 3) : 40 + c * (W + 3) + (p >= 3 ? 0 : 0);
	};
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each range(4) as c (c)}
		<g
			class="c{c + 1} t"
			style:opacity={p >= 2 && !PICK[c] ? 0.12 : 1}
			style:transform="translate({x(c) - (40 + c * (W + 3))}px, 0)"
		>
			<rect class="fill" x={40 + c * (W + 3)} y="12" width={W} height="9" rx="3" />
			{#each range(4) as r (r)}
				<rect class="cell" x={40 + c * (W + 3)} y={rowY(12, r)} width={W} height="14" rx="3" />
				<rect
					class="fill"
					x={45 + c * (W + 3)}
					y={rowY(12, r) + 5}
					width={10 + ((r + c) % 3) * 5}
					height="4"
					rx="2"
				/>
			{/each}
			{#if PICK[c]}
				<rect
					class="t ghost"
					x={38 + c * (W + 3)}
					y="10"
					width={W + 4}
					height={5 * P + 2}
					rx="4"
					style:opacity={p >= 1 ? 1 : 0}
					style="stroke-width: 1.8; stroke-dasharray: none; --c: var(--series-2)"
				/>
			{/if}
		</g>
	{/each}
</svg>
