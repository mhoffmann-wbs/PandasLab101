<!-- Dev-only test bench for the step player (404 in production builds). -->
<script lang="ts">
	import StepPlayer from '#lib/viz/StepPlayer.svelte';

	const cases: [string, string, ('result' | 'filter' | 'sort' | 'compute' | 'count')?][] = [
		['value_counts', 'harvests["grade"].value_counts()', 'count'],
		['value_counts with NaN', 'shipments["arrived"].value_counts(normalize=True)', 'count'],
		['value_counts result', 'plantings["crop_id"].value_counts()', 'result'],
		['query', 'readings.query("temp_c > 25 & humidity_pct < 70")', 'compute'],
		['query with in', `readings.query('module_id in ["KEP", "PLA"] and temp_c < 20')`, 'filter'],
		['Mask filter (NaN row dropped)', 'readings[readings["temp_c"] > 22]', 'filter'],
		['Combined mask', 'readings[(readings["temp_c"] > 22) & (readings["humidity_pct"] < 70)]'],
		[
			'Chain over lines',
			`(readings
    [readings["temp_c"] > 22]
    .sort_values("temp_c", ascending=False)
    .head(3))`
		],
		['Sort with ties and NaN', 'readings.sort_values("module_id")', 'sort'],
		['loc slice + columns', 'readings.loc[3:6, ["module_id", "temp_c"]]'],
		['iloc', 'readings.iloc[-3:]'],
		['Row as Series', 'modules.loc[2]', 'result'],
		['assign with lambda', 'readings.assign(temp_f=lambda d: d["temp_c"] * 1.8 + 32)'],
		['Reduction in a mask', 'readings[readings["temp_c"] > readings["temp_c"].mean()]'],
		['Scalar', 'readings["temp_c"].mean()', 'result'],
		['Precedence pitfall', 'readings[readings["temp_c"] > 22 & readings["humidity_pct"] < 70]'],
		['Unsupported', 'readings.groupby("module_id")["temp_c"].mean()']
	];
</script>

<main style="max-width: 900px; margin: 2rem auto; padding: 0 1rem">
	<h1>Step player</h1>
	{#each cases as [title, code, start] (title)}
		<h2>{title}</h2>
		<StepPlayer {code} {start} />
	{/each}
</main>
