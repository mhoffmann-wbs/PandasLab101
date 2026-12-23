import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 55,
	title: {
		en: 'merge_asof: join to the nearest earlier time',
		de: 'merge_asof: zur nächstfrüheren Zeit verknüpfen'
	},
	summary: {
		en: 'merge_asof joins each row to the latest row at or before its time instead of an exact key match. Both sides must be sorted, and by= keeps the matches inside one module.',
		de: 'merge_asof verknüpft jede Zeile mit der letzten Zeile zu oder vor ihrer Zeit statt mit einem exakten Schlüssel. Beide Seiten müssen sortiert sein, und by= hält die Treffer innerhalb eines Moduls.'
	},
	docs: [
		{ api: 'merge_asof' },
		{ api: 'DataFrame.merge' },
		{ api: 'DataFrame.sort_values' },
		{ api: 'read_csv' },
		{ api: 'Timedelta' },
		{ api: 'Series.isna' },
		{ api: 'Series.sum' },
		{ api: 'DataFrame.to_string' },
		{ api: 'DataFrame.copy' },
		{ api: 'DataFrame.iloc' },
		{ guide: 'merging' },
		{ guide: 'timeseries' }
	],
	related: ['combining/merge', 'time-series/resample', 'time-series/to-datetime']
} satisfies ModuleMetaInput;
