<!--
	The module's visual, in two parts (`which`): the JSON logger export as a file, as read_json reads it
	and as json_normalize flattens it; the Excel sheet as a grid (rows to skip, the header row) and as
	read_excel reads it. The tables come from stages.ts, checked against pandas in the module test.
-->
<script lang="ts">
	import { currentLang } from '#lib/i18n/index.ts';
	import { otherFiles } from '#lib/data/files.ts';
	import FrameView from '#lib/viz/FrameView.svelte';
	import { excelView, normalizedView, readJsonView, sheetRows, SKIP } from './stages.ts';

	let { which }: { which: 'json' | 'excel' } = $props();
	const lang = $derived(currentLang());

	const TEXT = {
		en: {
			stages: 'Stages',
			json: [
				{
					label: 'kep_logger.json',
					explain:
						'The file: a header (logger, module, firmware, export time) around a list of records. Each record keeps humidity and CO2 in an inner "air" object.'
				},
				{
					label: 'pd.read_json(…)',
					explain:
						'read_json makes a column of every top-level key. The header values are repeated on all 6 rows, and each record lands whole, as a dict, in the readings column.'
				},
				{
					label: 'pd.json_normalize(…)',
					explain:
						'json_normalize makes a row of every record (record_path="readings") and a column of every key; inner keys become air.humidity_pct and air.co2_ppm. meta= copies the header fields onto each row. Only one record has an event, so the others get NaN.'
				}
			],
			excel: [
				{
					label: 'supply_sheet.xlsx',
					explain: `The "Shipments" sheet as Excel shows it: two title rows and an empty row, then the header in row ${SKIP + 1}. skiprows=${SKIP} skips the first ${SKIP} rows, so the header row is the first one pandas reads.`
				},
				{
					label: 'pd.read_excel(…)',
					explain:
						'read_excel with skiprows=3: the cells keep their types. Dates come in as datetime64 and booleans as bool. The empty arrived cells become NaT.'
				}
			],
			skipped: 'skipped',
			header: 'header',
			caption: 'Sheet "Shipments", rows and columns as in Excel'
		},
		de: {
			stages: 'Schritte',
			json: [
				{
					label: 'kep_logger.json',
					explain:
						'Die Datei: ein Kopf (Logger, Modul, Firmware, Exportzeit) um eine Liste von Datensätzen. Jeder Datensatz hält Luftfeuchte und CO2 in einem inneren Objekt "air".'
				},
				{
					label: 'pd.read_json(…)',
					explain:
						'read_json macht aus jedem Schlüssel der obersten Ebene eine Spalte. Die Werte des Kopfs stehen in allen 6 Zeilen, und jeder Datensatz landet als Ganzes, als dict, in der Spalte readings.'
				},
				{
					label: 'pd.json_normalize(…)',
					explain:
						'json_normalize macht aus jedem Datensatz eine Zeile (record_path="readings") und aus jedem Schlüssel eine Spalte; innere Schlüssel werden zu air.humidity_pct und air.co2_ppm. meta= kopiert die Felder des Kopfs in jede Zeile. Nur ein Datensatz hat ein event, die anderen bekommen NaN.'
				}
			],
			excel: [
				{
					label: 'supply_sheet.xlsx',
					explain: `Das Blatt "Shipments", wie Excel es zeigt: zwei Titelzeilen und eine leere Zeile, dann die Kopfzeile in Zeile ${SKIP + 1}. skiprows=${SKIP} überspringt die ersten ${SKIP} Zeilen, sodass pandas als Erstes die Kopfzeile liest.`
				},
				{
					label: 'pd.read_excel(…)',
					explain:
						'read_excel mit skiprows=3: Die Zellen behalten ihre Typen. Datumswerte kommen als datetime64, Wahrheitswerte als bool. Die leeren Zellen in arrived werden zu NaT.'
				}
			],
			skipped: 'übersprungen',
			header: 'Kopfzeile',
			caption: 'Blatt "Shipments", Zeilen und Spalten wie in Excel'
		}
	};
	const text = $derived(TEXT[lang]);
	const stages = $derived(text[which]);
	let index = $state(0);

	/** The file up to the end of its first record, then an ellipsis. */
	const fileText = (() => {
		const lines = (otherFiles['kep_logger.json'] as string).split('\n');
		const end = lines.findIndex((l) => l === '    },');
		return [...lines.slice(0, end + 1), '    …', '  ]', '}'].join('\n');
	})();

	const width = Math.max(...sheetRows.map((r) => r.length));
	const letters = Array.from({ length: width }, (_, j) => String.fromCharCode(65 + j));
	function cellText(c: (typeof sheetRows)[number][number]): string {
		if (c === null || c === undefined) return '';
		if (typeof c === 'boolean') return c ? 'TRUE' : 'FALSE';
		if (typeof c === 'object') return c.date;
		return String(c);
	}
</script>

<figure class="lesson">
	<div class="stages" role="group" aria-label={text.stages}>
		<ol>
			{#each stages as s, i (i)}
				<li>
					<button
						class:active={i === index}
						aria-current={i === index ? 'step' : undefined}
						onclick={() => (index = i)}
					>
						{s.label}
					</button>
				</li>
			{/each}
		</ol>
	</div>
	<p class="explain" aria-live="polite">{stages[index].explain}</p>

	{#if which === 'json'}
		{#if index === 0}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<pre tabindex="0">{fileText}</pre>
		{:else}
			<FrameView
				view={index === 1 ? readJsonView : normalizedView}
				caption={stages[index].label}
				maxHeight="20rem"
			/>
		{/if}
	{:else if index === 0}
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div class="sheet" tabindex="0" role="group" aria-label={text.caption}>
			<table>
				<thead>
					<tr>
						<td class="corner"></td>
						{#each letters as l (l)}<th scope="col">{l}</th>{/each}
					</tr>
				</thead>
				<tbody>
					{#each sheetRows as row, r (r)}
						<tr class:skipped={r < SKIP} class:header={r === SKIP}>
							<th scope="row">
								{r + 1}
								{#if r < SKIP}<small>{text.skipped}</small>{:else if r === SKIP}<small>
										{text.header}
									</small>{/if}
							</th>
							{#if row.length <= 1}
								<!-- A title runs over the empty cells next to it, as in Excel. -->
								<td colspan={width}>{cellText(row[0])}</td>
							{:else}
								{#each letters as l, j (l)}
									<td class:num={typeof row[j] === 'number'}>{cellText(row[j])}</td>
								{/each}
							{/if}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		<FrameView view={excelView} caption={stages[index].label} maxHeight="20rem" />
	{/if}
</figure>

<style>
	.lesson {
		margin: 1.5rem 0;
		padding: 0.85rem;
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
	}
	.stages ol {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		margin: 0;
		padding: 0;
	}
	.stages li {
		display: flex;
		align-items: center;
	}
	.stages li:not(:last-child)::after {
		content: '→';
		margin-left: 0.3rem;
		color: var(--muted);
	}
	.stages button {
		font: 700 0.78rem var(--mono);
		padding: 0.25rem 0.55rem;
	}
	.stages button.active {
		background: var(--accent-fill);
		border-color: var(--accent-fill);
		color: var(--accent-ink);
	}
	.explain {
		margin: 0;
		/* Full of identifiers (skiprows, json_normalize) that must not be split. */
		hyphens: manual;
	}
	pre {
		margin: 0;
		background: var(--surface-2);
		border-radius: var(--radius);
		padding: 0.75rem 1rem;
		overflow-x: auto;
		font-family: var(--mono);
		font-size: 0.82rem;
		max-height: 20rem;
	}
	.sheet {
		overflow-x: auto;
	}
	table {
		border-collapse: collapse;
		font-size: 0.8rem;
		font-family: var(--mono);
	}
	th,
	td {
		border: 1px solid var(--grid);
		padding: 0.2rem 0.45rem;
		white-space: nowrap;
		text-align: left;
	}
	thead th,
	tbody th,
	td.corner {
		background: var(--surface-2);
		color: var(--ink-2);
		font-weight: 600;
	}
	tbody th small {
		display: block;
		font-size: 0.68rem;
		font-weight: 400;
	}
	td.num {
		text-align: right;
	}
	tr.skipped td {
		color: var(--muted);
		text-decoration: line-through;
	}
	tr.header td {
		font-weight: 700;
		background: var(--surface-2);
	}
</style>
