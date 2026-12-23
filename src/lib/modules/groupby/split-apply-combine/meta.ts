import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: {
		en: 'Split, apply, combine: one number per group',
		de: 'Aufteilen, anwenden, zusammenführen: eine Zahl pro Gruppe'
	},
	summary: {
		en: 'groupby sorts the rows into groups by a key; an aggregation such as mean gives one row per group.',
		de: 'groupby teilt die Zeilen nach einem Schlüssel in Gruppen; eine Aggregation wie mean liefert eine Zeile pro Gruppe.'
	},
	docs: [
		{ guide: 'groupby' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.groupby' },
		{ api: 'api.typing.SeriesGroupBy.mean' },
		{ api: 'api.typing.SeriesGroupBy.max' },
		{ api: 'api.typing.SeriesGroupBy.sum' },
		{ api: 'api.typing.DataFrameGroupBy.mean' },
		{ api: 'Series.sort_values' },
		{ api: 'Series.describe' },
		{ api: 'DataFrame.round' },
		{ api: 'DataFrame.merge' }
	],
	related: ['groupby/agg', 'groupby/size-count', 'reading/value-counts']
} satisfies ModuleMetaInput;
