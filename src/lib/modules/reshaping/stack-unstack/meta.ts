import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 40,
	title: {
		en: 'unstack and stack: index level to columns and back',
		de: 'unstack und stack: Indexebene in Spalten und zurück'
	},
	summary: {
		en: 'unstack moves the inner index level of a MultiIndex into the columns; stack does the reverse. Missing combinations become NaN, and fill_value fills them.',
		de: 'unstack verschiebt die innere Indexebene eines MultiIndex in die Spalten; stack macht das Gegenteil. Fehlende Kombinationen werden zu NaN, fill_value füllt sie.'
	},
	docs: [
		{ guide: 'reshaping' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.groupby' },
		{ api: 'api.typing.SeriesGroupBy.sum' },
		{ api: 'api.typing.DataFrameGroupBy.size' },
		{ api: 'Series.unstack' },
		{ api: 'DataFrame.unstack' },
		{ api: 'DataFrame.stack' },
		{ api: 'MultiIndex' },
		{ api: 'Series.dropna' },
		{ api: 'DataFrame.pivot_table' },
		{ api: 'DataFrame.columns' },
		{ api: 'DataFrame.reset_index' },
		{ api: 'DataFrame.rename_axis' }
	],
	related: ['groupby/multiple-keys', 'groupby/size-count', 'cleaning/dropna-fillna']
} satisfies ModuleMetaInput;
