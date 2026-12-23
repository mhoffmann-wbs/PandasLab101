import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 30,
	title: {
		en: 'size() vs count(): did every sensor deliver?',
		de: 'size() vs. count(): hat jeder Sensor geliefert?'
	},
	summary: {
		en: 'size() counts the rows of each group, count() only the values that are present, column by column.',
		de: 'size() zählt die Zeilen jeder Gruppe, count() nur die vorhandenen Werte, Spalte für Spalte.'
	},
	docs: [
		{ guide: 'groupby' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.groupby' },
		{ api: 'api.typing.DataFrameGroupBy.size' },
		{ api: 'api.typing.DataFrameGroupBy.count' },
		{ api: 'api.typing.SeriesGroupBy.count' },
		{ api: 'DataFrame.div' },
		{ api: 'api.typing.SeriesGroupBy.nunique' },
		{ api: 'DataFrame.round' }
	],
	related: ['groupby/split-apply-combine', 'reading/value-counts', 'cleaning/missing']
} satisfies ModuleMetaInput;
