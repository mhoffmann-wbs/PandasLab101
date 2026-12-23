import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 50,
	title: {
		en: 'set_index and join: a lookup by key',
		de: 'set_index und join: Nachschlagen per Schlüssel'
	},
	summary: {
		en: 'Put a lookup table into an index with set_index; join then attaches its columns to every row whose key matches.',
		de: 'Mit set_index wird eine Nachschlagetabelle zum Index; join hängt ihre Spalten an jede Zeile mit passendem Schlüssel.'
	},
	docs: [
		{ guide: 'merging' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.join' },
		{ api: 'DataFrame.set_index' },
		{ api: 'DataFrame.merge' },
		{ api: 'DataFrame.groupby' },
		{ api: 'DataFrame.shape' },
		{ api: 'api.typing.DataFrameGroupBy.agg' }
	],
	related: ['combining/merge', 'combining/merge-how', 'selecting/loc-iloc']
} satisfies ModuleMetaInput;
