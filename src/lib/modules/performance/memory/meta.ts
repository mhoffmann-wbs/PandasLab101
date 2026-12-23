import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 40,
	title: { en: 'How much memory a DataFrame takes', de: 'Wie viel Speicher ein DataFrame braucht' },
	summary: {
		en: 'Measure with info and memory_usage(deep=True), then shrink with float32, downcasting, category and usecols.',
		de: 'Mit info und memory_usage(deep=True) messen, dann mit float32, Downcasting, category und usecols verkleinern.'
	},
	docs: [
		{ api: 'DataFrame.iloc' },
		{ api: 'Series.sum' },
		{ api: 'Series.dropna' },
		{ api: 'DataFrame.dtypes' },
		{ api: 'DataFrame.info' },
		{ api: 'DataFrame.memory_usage' },
		{ api: 'DataFrame.astype' },
		{ api: 'DataFrame.copy' },
		{ api: 'to_numeric' },
		{ api: 'to_datetime' },
		{ api: 'read_csv' },
		{ guide: 'enhancingperf' }
	],
	related: ['performance/category', 'reading/read-csv-options']
} satisfies ModuleMetaInput;
