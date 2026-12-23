import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 60,
	title: { en: 'Bins with cut and qcut', de: 'Klassen bilden mit cut und qcut' },
	summary: {
		en: 'pd.cut sorts numbers into bins between edges you choose, pd.qcut into bins with the same number of values.',
		de: 'pd.cut sortiert Zahlen in Klassen zwischen Grenzen, die du wählst, pd.qcut in Klassen mit gleich vielen Werten.'
	},
	docs: [
		{ api: 'cut' },
		{ api: 'qcut' },
		{ api: 'read_csv' },
		{ api: 'Series.iloc' },
		{ api: 'Series.value_counts' },
		{ api: 'Series.isna' },
		{ api: 'Series.sum' },
		{ api: 'Series.head' },
		{ api: 'DataFrame.assign' },
		{ guide: 'categorical' }
	],
	related: ['columns/map-apply', 'columns/where', 'performance/category']
} satisfies ModuleMetaInput;
