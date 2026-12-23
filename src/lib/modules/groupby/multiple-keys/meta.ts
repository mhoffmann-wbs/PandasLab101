import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 60,
	title: {
		en: 'Several keys: a MultiIndex, and back to columns',
		de: 'Mehrere Schlüssel: ein MultiIndex und zurück zu Spalten'
	},
	summary: {
		en: 'groupby with a list of keys gives one group per combination and a MultiIndex; reset_index or as_index=False turns the keys back into columns.',
		de: 'groupby mit einer Liste von Schlüsseln liefert eine Gruppe pro Kombination und einen MultiIndex; reset_index oder as_index=False macht die Schlüssel wieder zu Spalten.'
	},
	docs: [
		{ guide: 'groupby' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.groupby' },
		{ api: 'api.typing.SeriesGroupBy.sum' },
		{ api: 'MultiIndex' },
		{ api: 'Series.index' },
		{ api: 'Series.reset_index' },
		{ api: 'DataFrame.reset_index' },
		{ api: 'Series.unstack' },
		{ api: 'DataFrame.shape' }
	],
	related: ['groupby/split-apply-combine', 'groupby/agg', 'sorting/sort-index']
} satisfies ModuleMetaInput;
