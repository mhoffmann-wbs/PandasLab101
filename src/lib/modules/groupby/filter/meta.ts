import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 50,
	title: {
		en: 'filter: keep or drop whole groups',
		de: 'filter: ganze Gruppen behalten oder verwerfen'
	},
	summary: {
		en: 'groupby(...).filter(func) keeps the rows of every group for which func returns True and drops the others.',
		de: 'groupby(...).filter(func) behält die Zeilen jeder Gruppe, für die func True liefert, und verwirft die übrigen.'
	},
	docs: [
		{ guide: 'groupby' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.groupby' },
		{ api: 'api.typing.DataFrameGroupBy.filter' },
		{ api: 'api.typing.SeriesGroupBy.transform' },
		{ api: 'api.typing.SeriesGroupBy.sum' },
		{ api: 'Series.sum' }
	],
	related: ['groupby/split-apply-combine', 'groupby/transform', 'selecting/boolean-masks']
} satisfies ModuleMetaInput;
