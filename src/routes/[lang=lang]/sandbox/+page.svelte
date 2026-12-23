<!--
	Free practice with every Selene CSV: a Python panel that runs like a notebook cell in its own
	namespace (variables carry over between runs; "Clear variables" empties it), the data browser
	(schema diagram, raw files, first lines) and a history of your code kept in localStorage.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import PageMeta from '#lib/ui/PageMeta.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import SchemaDiagram from '#lib/viz/SchemaDiagram.svelte';
	import Button from '#lib/ui/Button.svelte';
	import { t } from '#lib/i18n/index.ts';
	import { datasetCsv, otherFileInfo, otherFiles, rawFileInfo, selene } from '#lib/data/index.ts';
	import type { RunResult } from '#lib/python/runner.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const lang = $derived(data.lang);

	const START = `import pandas as pd

readings = pd.read_csv("readings.csv")
readings.head()
`;

	interface Entry {
		code: string;
		ok: boolean;
	}
	const KEY = 'pandas-sandbox-history';
	const MAX = 50;

	let panel = $state<PythonPanel>();
	let history = $state<Entry[]>([]);
	let cleared = $state(false);

	onMount(() => {
		try {
			const stored = JSON.parse(localStorage.getItem(KEY) ?? '[]');
			if (Array.isArray(stored))
				history = stored.filter(
					(e): e is Entry => typeof e?.code === 'string' && typeof e.ok === 'boolean'
				);
		} catch {
			// Unreadable entry: start with an empty history.
		}
	});

	function save() {
		try {
			localStorage.setItem(KEY, JSON.stringify(history));
		} catch {
			// Storage unavailable: the history lasts for this page view.
		}
	}

	function onran({ code, result }: { code: string; result: RunResult }) {
		cleared = false;
		const text = code.trim();
		if (!text) return;
		history = [
			{ code: text, ok: result.type === 'result' },
			...history.filter((e) => e.code !== text)
		].slice(0, MAX);
		save();
	}

	function clearHistory() {
		history = [];
		save();
	}

	function clearVariables() {
		panel?.resetScope();
		cleared = true;
	}

	const files = datasetCsv();
	/** A table name (from the diagram) or a raw file name (from the list below it). */
	let selected: string | null = $state(null);
	const isTable = (name: string | null) => selene.some((x) => x.name === name);

	/** Code that loads a file into the editor's namespace. */
	const loadCode: Record<string, (variable: string) => string> = {
		'kep_logger.json': (v) =>
			`import json\nimport pandas as pd\n\nwith open("kep_logger.json") as f:\n    doc = json.load(f)\n${v} = pd.json_normalize(doc, record_path="readings", meta=["logger", "module_id"])\n${v}.head()\n`,
		'supply_sheet.xlsx': () =>
			`import pandas as pd\n\nships = pd.read_excel("supply_sheet.xlsx", sheet_name="Shipments", skiprows=3, engine="calamine")\nruns = pd.read_excel("supply_sheet.xlsx", sheet_name="Runs", engine="calamine")\nships.head()\n`
	};

	const info = $derived.by(() => {
		if (selected === null) return null;
		if (selected in otherFileInfo) {
			const data = otherFiles[selected];
			return {
				file: selected,
				variable: selected.replace(/\.\w+$/, ''),
				description: otherFileInfo[selected][lang],
				rows: null,
				cols: null,
				head: typeof data === 'string' ? data.split('\n').slice(0, 12).join('\n') + '\n…' : null
			};
		}
		const table = selene.find((x) => x.name === selected);
		const file = table ? `${table.name}.csv` : selected;
		const lines = files[file].trimEnd().split('\n');
		return {
			file,
			variable: file.replace(/\.csv$/, ''),
			description: table ? table.description[lang] : rawFileInfo[file][lang],
			rows: lines.length - 1,
			cols: table ? table.columns.length : lines[0].split(',').length,
			head: lines.slice(0, 6).join('\n')
		};
	});

	function load(file: string, variable: string) {
		panel?.setCode(
			loadCode[file]?.(variable) ??
				`import pandas as pd\n\n${variable} = pd.read_csv("${file}")\n${variable}.head()\n`
		);
	}
</script>

<PageMeta
	title={`${t(lang, 'nav.sandbox')} – PandasLab101`}
	description={t(lang, 'sandbox.intro')}
	{lang}
/>

<div class="page">
	<h1>{t(lang, 'nav.sandbox')}</h1>
	<p class="lead">{t(lang, 'sandbox.intro')}</p>

	<PythonPanel
		bind:this={panel}
		code={START}
		scope="sandbox"
		label={t(lang, 'sandbox.editor')}
		{onran}
	>
		{#snippet status()}
			<div class="vars">
				<Button onclick={clearVariables}>{t(lang, 'sandbox.clearVariables')}</Button>
				<span aria-live="polite">
					{#if cleared}{t(lang, 'sandbox.variablesCleared')}{/if}
				</span>
			</div>
		{/snippet}
	</PythonPanel>

	<div class="below">
		<section aria-labelledby="data-h">
			<h2 id="data-h">{t(lang, 'sandbox.data')}</h2>
			<div class="panel diagram">
				<SchemaDiagram
					label={t(lang, 'sandbox.diagram')}
					bind:selected={() => (isTable(selected) ? selected : null), (v) => (selected = v)}
				/>
			</div>
			<h3>{t(lang, 'sandbox.rawFiles')}</h3>
			<ul class="raw">
				{#each Object.keys(rawFileInfo) as name (name)}
					<li>
						<Button
							aria-pressed={selected === name}
							onclick={() => (selected = selected === name ? null : name)}
						>
							<code>{name}</code>
						</Button>
					</li>
				{/each}
			</ul>
			<h3>{t(lang, 'sandbox.otherFiles')}</h3>
			<ul class="raw">
				{#each Object.keys(otherFileInfo) as name (name)}
					<li>
						<Button
							aria-pressed={selected === name}
							onclick={() => (selected = selected === name ? null : name)}
						>
							<code>{name}</code>
						</Button>
					</li>
				{/each}
			</ul>

			<div aria-live="polite">
				{#if info}
					<p class="info">
						<strong>{info.file}</strong>: {info.description}
						{#if info.rows !== null}{t(lang, 'sandbox.shape', {
								rows: info.rows,
								cols: info.cols
							})}.{/if}
					</p>
					{#if info.head !== null}
						<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
						<pre
							class="head"
							tabindex="0"
							aria-label={t(lang, 'sandbox.head', { file: info.file })}>{info.head}</pre>
					{/if}
					<Button onclick={() => load(info.file, info.variable)}>
						{t(lang, 'sandbox.load', { file: info.file })}
					</Button>
				{:else}
					<p class="muted">{t(lang, 'sandbox.schemaHint')}</p>
				{/if}
			</div>
		</section>

		<section class="history" aria-labelledby="history-h">
			<div class="history-head">
				<h2 id="history-h">{t(lang, 'sandbox.history')}</h2>
				{#if history.length}
					<button class="button small" onclick={clearHistory}>
						{t(lang, 'sandbox.clearHistory')}
					</button>
				{/if}
			</div>
			{#if history.length}
				<ol>
					{#each history as e (e.code)}
						<li>
							<button class="entry" onclick={() => panel?.setCode(e.code + '\n')}>
								<code>{e.code}</code>
								{#if !e.ok}<small class="failed">{t(lang, 'sandbox.failed')}</small>{/if}
							</button>
						</li>
					{/each}
				</ol>
			{:else}
				<p class="muted">{t(lang, 'sandbox.historyEmpty')}</p>
			{/if}
		</section>
	</div>
</div>

<style>
	.page {
		max-width: 1100px;
	}
	.lead {
		font-size: 1.1rem;
		color: var(--ink-2);
		max-width: var(--content-width);
	}
	h2 {
		font-size: 1.1rem;
		margin: 1.5rem 0 0.6rem;
	}
	h3 {
		font-size: 1rem;
		margin: 1rem 0 0.4rem;
	}
	.vars {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		flex-wrap: wrap;
		border-top: 1px solid var(--border);
		padding: 0.6rem 1rem;
		color: var(--ink-2);
		font-size: 0.9rem;
	}
	.below {
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
		gap: 1.5rem;
		align-items: start;
	}
	@media (max-width: 1000px) {
		.below {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	.diagram {
		padding: 0.5rem;
	}
	.raw {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		gap: 0.5rem;
		flex-wrap: wrap;
	}
	.raw :global(button[aria-pressed='true']) {
		border-color: var(--accent);
	}
	.info {
		margin: 1rem 0 0.5rem;
		color: var(--ink-2);
	}
	.info strong {
		color: var(--ink);
		font-family: var(--mono);
	}
	.head {
		overflow-x: auto;
		padding: 0.6rem 0.8rem;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--surface);
		font-family: var(--mono);
		font-size: 0.85rem;
	}
	.muted {
		color: var(--muted);
		margin-top: 1rem;
	}
	.history-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 0.5rem;
	}
	.history ol {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.4rem;
		max-height: 32rem;
		overflow-y: auto;
	}
	.entry {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
		width: 100%;
		text-align: left;
		padding: 0.45rem 0.6rem;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
	}
	.entry:hover {
		border-color: var(--accent);
	}
	.entry code {
		font: 0.82rem var(--mono);
		padding: 0;
		background: none;
		box-shadow: none;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
		display: -webkit-box;
		-webkit-line-clamp: 4;
		line-clamp: 4;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
	.failed {
		color: var(--critical);
	}
	.button {
		font: 600 0.9rem var(--font);
		padding: 0.45rem 0.9rem;
		border-radius: 6px;
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
	}
	.button:hover {
		border-color: var(--accent);
	}
	.button.small {
		font-size: 0.82rem;
		padding: 0.25rem 0.6rem;
	}
</style>
