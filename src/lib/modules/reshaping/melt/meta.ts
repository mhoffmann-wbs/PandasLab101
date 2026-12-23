import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: {
		en: 'melt: from wide to long',
		de: 'melt: von breit nach lang'
	},
	summary: {
		en: 'melt turns one column per day into one row per day: id_vars stay, the other columns become two columns of names and values.',
		de: 'melt macht aus einer Spalte pro Tag eine Zeile pro Tag: id_vars bleiben, die übrigen Spalten werden zu zwei Spalten aus Namen und Werten.'
	},
	docs: [
		{ guide: 'reshaping' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.melt' },
		{ api: 'DataFrame.dropna' },
		{ api: 'Series.value_counts' },
		{ api: 'DataFrame.shape' },
		{ api: 'Categorical' },
		{ api: 'Series.sum' },
		{ api: 'DataFrame.assign' },
		{ api: 'DataFrame.sort_values' },
		{ api: 'DataFrame.groupby' },
		{ api: 'api.typing.DataFrameGroupBy.size' }
	],
	related: ['combining/merge', 'groupby/size-count', 'cleaning/missing']
} satisfies ModuleMetaInput;
