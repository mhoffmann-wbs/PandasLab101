<!-- Dev-only test bench for the SQL panel and dialect handling (404 in production builds). -->
<script lang="ts">
	import { onMount } from 'svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import DialectSwitch from '#lib/ui/DialectSwitch.svelte';
	import { dialect } from '#lib/sql/dialect.svelte.ts';

	onMount(() => dialect.load());

	const txError =
		"BEGIN;\nUPDATE modules SET area_m2 = 99 WHERE module_id = 'PLA';\nINSERT INTO modules SELECT * FROM modules WHERE module_id = 'PLA';\nSELECT area_m2 FROM modules WHERE module_id = 'PLA';\nCOMMIT;\nSELECT area_m2 FROM modules WHERE module_id = 'PLA';";
	const txOpen = "BEGIN;\nUPDATE modules SET area_m2 = 99 WHERE module_id = 'PLA';";
	const multi =
		'UPDATE readings SET co2_ppm = 0 WHERE co2_ppm IS NULL;\nSELECT reading_id, module_id, co2_ppm FROM readings WHERE co2_ppm < 750;';
</script>

<main style="max-width: 900px; margin: 2rem auto; padding: 0 1rem">
	<h1>SQL panel</h1>
	<DialectSwitch label="SQL dialect" />

	<h2>Same in every dialect</h2>
	<SqlPanel snippet="SELECT * FROM readings ORDER BY co2_ppm DESC;" />

	<h2>Differs: string concatenation</h2>
	<SqlPanel
		snippet={{
			sql: "SELECT name || ' (' || zone || ')' AS label FROM modules;",
			mysql: "SELECT CONCAT(name, ' (', zone, ')') AS label FROM modules;",
			features: ['concat']
		}}
	/>

	<h2>Differs: year of a date</h2>
	<SqlPanel
		snippet={{
			sql: 'SELECT module_id, EXTRACT(YEAR FROM opened) AS year FROM modules;',
			sqlite: "SELECT module_id, CAST(strftime('%Y', opened) AS INTEGER) AS year FROM modules;",
			mysql: 'SELECT module_id, YEAR(opened) AS year FROM modules;',
			features: ['extractYear']
		}}
	/>

	<h2>Several statements, DML and an error</h2>
	<SqlPanel snippet={multi} />
	<SqlPanel snippet="SELECT nope FROM readings;" />

	<h2>Transactions: an error inside one (continueOnError, fresh), an open one</h2>
	<SqlPanel fresh continueOnError snippet={txError} />
	<SqlPanel snippet={txOpen} />
</main>
