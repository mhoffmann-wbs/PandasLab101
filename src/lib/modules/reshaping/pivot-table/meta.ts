import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 30,
	title: {
		en: 'pivot_table: pivot and aggregate',
		de: 'pivot_table: umformen und aggregieren'
	},
	summary: {
		en: 'pivot_table is pivot that aggregates: duplicate pairs are combined with aggfunc, missing combinations become NaN or fill_value. crosstab counts pairs.',
		de: 'pivot_table ist pivot mit Aggregation: doppelte Paare werden mit aggfunc zusammengefasst, fehlende Kombinationen werden NaN oder fill_value. crosstab zählt Paare.'
	},
	docs: [
		{ guide: 'reshaping' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.pivot_table' },
		{ api: 'pivot_table' },
		{ api: 'crosstab' },
		{ api: 'DataFrame.dtypes' },
		{ api: 'DataFrame.merge' },
		{ api: 'DataFrame.columns' },
		{ api: 'Series.round' },
		{ api: 'Series.sum' }
	],
	related: ['reshaping/pivot', 'groupby/multiple-keys', 'cleaning/missing']
} satisfies ModuleMetaInput;
