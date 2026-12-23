import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 40,
	title: {
		en: 'transform: a group result for every row',
		de: 'transform: ein Gruppenergebnis für jede Zeile'
	},
	summary: {
		en: 'transform computes a group value like the mean but returns it for every row, aligned to the original index.',
		de: 'transform berechnet einen Gruppenwert wie den Mittelwert, liefert ihn aber für jede Zeile, passend zum ursprünglichen Index.'
	},
	docs: [
		{ guide: 'groupby' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.groupby' },
		{ api: 'api.typing.SeriesGroupBy.transform' },
		{ api: 'DataFrame.assign' },
		{ api: 'api.typing.SeriesGroupBy.mean' },
		{ api: 'DataFrame.sort_values' },
		{ api: 'Series.head' },
		{ api: 'DataFrame.head' },
		{ api: 'Series.sum' },
		{ api: 'Series.fillna' },
		{ api: 'DataFrame.round' },
		{ api: 'Series.tolist' }
	],
	related: ['groupby/split-apply-combine', 'columns/assign', 'groupby/filter']
} satisfies ModuleMetaInput;
