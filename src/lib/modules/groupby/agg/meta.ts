import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: {
		en: 'agg: several results per group',
		de: 'agg: mehrere Ergebnisse pro Gruppe'
	},
	summary: {
		en: 'agg computes several aggregations in one call; named aggregation gives each result column its own name.',
		de: 'agg berechnet mehrere Aggregationen in einem Aufruf; die benannte Aggregation gibt jeder Ergebnisspalte einen eigenen Namen.'
	},
	docs: [
		{ guide: 'groupby' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.groupby' },
		{ api: 'api.typing.DataFrameGroupBy.agg' },
		{ api: 'api.typing.SeriesGroupBy.agg' },
		{ api: 'Series.max' },
		{ api: 'Series.min' },
		{ api: 'DataFrame.round' }
	],
	related: ['groupby/split-apply-combine', 'groupby/size-count']
} satisfies ModuleMetaInput;
