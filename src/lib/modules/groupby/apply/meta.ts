import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 70,
	title: {
		en: 'Your own function: agg with a lambda, apply',
		de: 'Eine eigene Funktion: agg mit Lambda, apply'
	},
	summary: {
		en: 'agg(func) reduces each group with your function to one value; apply(func) hands it the whole group and combines whatever it returns. Both call Python once per group.',
		de: 'agg(func) reduziert jede Gruppe mit deiner Funktion auf einen Wert; apply(func) gibt ihr die ganze Gruppe und fügt zusammen, was sie zurückgibt. Beide rufen Python einmal pro Gruppe auf.'
	},
	docs: [
		{ guide: 'groupby' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.groupby' },
		{ api: 'api.typing.SeriesGroupBy.agg' },
		{ api: 'api.typing.DataFrameGroupBy.apply' },
		{ api: 'api.typing.SeriesGroupBy.apply' },
		{ api: 'api.typing.SeriesGroupBy.max' },
		{ api: 'api.typing.SeriesGroupBy.min' },
		{ api: 'api.typing.DataFrameGroupBy.head' },
		{ api: 'api.typing.DataFrameGroupBy.size' },
		{ api: 'DataFrame.nlargest' },
		{ api: 'DataFrame.sort_values' },
		{ api: 'Series.max' },
		{ api: 'Series.min' },
		{ api: 'Series.idxmax' },
		{ api: 'Series.sum' },
		{ api: 'Series.equals' },
		{ api: 'DataFrame.loc' },
		{ api: 'DataFrame.index' },
		{ api: 'Index.tolist' },
		{ api: 'DataFrame.reset_index' },
		{ api: 'Series' }
	],
	related: ['groupby/agg', 'groupby/filter', 'performance/vectorise', 'columns/map-apply']
} satisfies ModuleMetaInput;
