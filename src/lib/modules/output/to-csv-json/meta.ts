import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: {
		en: 'Write results: CSV, JSON, Parquet',
		de: 'Ergebnisse schreiben: CSV, JSON, Parquet'
	},
	summary: {
		en: 'to_csv writes the index as a column unless you say index=False; CSV forgets dtypes, to_json feeds web tools, Parquet keeps the dtypes.',
		de: 'to_csv schreibt den Index als Spalte, außer du gibst index=False an; CSV vergisst Dtypes, to_json füttert Web-Werkzeuge, Parquet behält die Dtypes.'
	},
	docs: [
		{ guide: 'io' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.groupby' },
		{ api: 'api.typing.DataFrameGroupBy.agg' },
		{ api: 'DataFrame.round' },
		{ api: 'DataFrame.reset_index' },
		{ api: 'Series.astype' },
		{ api: 'DataFrame.dtypes' },
		{ api: 'DataFrame.index' },
		{ api: 'DataFrame.to_csv' },
		{ api: 'DataFrame.to_json' },
		{ api: 'read_json' },
		{ api: 'DataFrame.to_parquet' },
		{ api: 'read_parquet' }
	],
	related: ['reading/read-csv', 'reading/read-csv-options', 'groupby/agg']
} satisfies ModuleMetaInput;
