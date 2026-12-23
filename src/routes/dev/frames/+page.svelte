<!-- Dev-only test bench for the step player (404 in production builds). -->
<script lang="ts">
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import type { StepKind } from '#lib/frame/run.ts';

	const cases: [string, string, (StepKind | 'result')?][] = [
		[
			'read_csv parse_dates',
			'pd.read_csv("readings_week.csv", parse_dates=["taken_at"], index_col="taken_at")',
			'source'
		],
		['.dt.minute', 'pd.to_datetime(readings["taken_at"]).dt.minute', 'compute'],
		['diff per group', 'readings.groupby("module_id")["temp_c"].diff()', 'transform'],
		[
			'resample',
			`pd.read_csv("readings.csv", parse_dates=["taken_at"]).resample("20min", on="taken_at")["temp_c"].mean()`,
			'group'
		],
		[
			'resample empty bins',
			`pd.read_csv("readings_week.csv", parse_dates=["taken_at"], index_col="taken_at").query("module_id == 'KEP'").loc["2041-03-11 10":"2041-03-11 18"].resample("h")["temp_c"].mean()`,
			'aggregate'
		],
		['rolling', `readings.query("module_id == 'TYC'")["temp_c"].rolling(3).mean()`, 'window'],
		[
			'rolling time window',
			`pd.read_csv("readings_week.csv", parse_dates=["taken_at"], index_col="taken_at").query("module_id == 'KEP'").loc["2041-03-11 08":"2041-03-11 20"]["temp_c"].rolling("3h").mean()`,
			'window'
		],
		[
			'melt',
			'rota.melt(id_vars=["crew_id", "shift"], var_name="day", value_name="module_id")',
			'reshape'
		],
		[
			'pivot_table',
			'harvests.pivot_table(index="planting_id", columns="grade", values="kg", aggfunc="sum")',
			'reshape'
		],
		['merge match', 'plantings.merge(harvests, on="planting_id")', 'match'],
		[
			'merge left',
			'plantings.merge(harvests, on="planting_id", how="left", indicator=True)',
			'merge'
		],
		['concat', 'pd.concat([plantings.head(2), harvests.head(2)])', 'concat'],
		['join', 'plantings.join(modules.set_index("module_id"), on="module_id")', 'merge'],
		['groupby split', 'readings.groupby("module_id")["temp_c"].mean()', 'group'],
		['groupby aggregate', 'readings.groupby("module_id")["temp_c"].mean()', 'aggregate'],
		['groupby result', 'readings.groupby("module_id")["temp_c"].mean()', 'result'],
		['groupby NaN key', 'harvests.groupby("grade")["kg"].sum()', 'group'],
		['MultiIndex result', 'harvests.groupby(["planting_id", "grade"])["kg"].sum()', 'result'],
		[
			'named agg',
			'readings.groupby("module_id").agg(mean_temp=("temp_c", "mean"), n=("temp_c", "count"))',
			'result'
		],
		['transform', 'readings.groupby("module_id")["temp_c"].transform("mean")', 'transform'],
		[
			'group filter',
			'harvests.groupby("planting_id").filter(lambda g: g["kg"].sum() > 15)',
			'groupfilter'
		],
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
		['str methods', 'earth_manifest["Item"].str.strip().str.lower()', 'compute'],
		['where', 'readings["temp_c"].where(readings["temp_c"] < 30)', 'compute'],
		['map with a dict', 'harvests["grade"].map({"A": 3, "B": 2, "C": 1})', 'compute'],
		['isna().sum()', 'readings.isna().sum()', 'reduce'],
		['dropna subset', 'readings.dropna(subset=["co2_ppm"])', 'dropna'],
		['fillna on a frame', 'readings.fillna({"co2_ppm": 0, "temp_c": 20.0})', 'fill'],
		['drop_duplicates', 'harvests.drop_duplicates(subset="planting_id")', 'dedupe'],
		['rename', 'earth_manifest.rename(columns={"Shipment No": "shipment_no"})', 'rename'],
		['drop columns', 'readings.drop(columns=["reading_id", "taken_at"])', 'drop'],
		['to_numeric coerce', 'pd.to_numeric(earth_manifest["Qty"], errors="coerce")', 'compute'],
		['nlargest', 'harvests.nlargest(5, "kg")', 'nlargest'],
		['rank', 'harvests["kg"].rank(method="min", ascending=False)', 'compute'],
		['reset_index', 'readings.nlargest(3, "temp_c").reset_index(drop=True)', 'reset_index'],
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
