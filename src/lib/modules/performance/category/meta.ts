import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 30,
	title: { en: 'The category dtype', de: 'Der Dtype category' },
	summary: {
		en: 'Repeated labels stored once plus small integer codes: less memory, and an order you define.',
		de: 'Wiederholte Labels einmal gespeichert plus kleine Integer-Codes: weniger Speicher und eine Reihenfolge, die du festlegst.'
	},
	docs: [
		{ api: 'Series.head' },
		{ api: 'Series.nunique' },
		{ api: 'Series.isna' },
		{ api: 'DataFrame.loc' },
		{ api: 'Series.sum' },
		{ api: 'read_csv' },
		{ api: 'Series.astype' },
		{ api: 'Series.cat' },
		{ api: 'Series.cat.categories' },
		{ api: 'Series.cat.codes' },
		{ api: 'CategoricalDtype' },
		{ api: 'Series.memory_usage' },
		{ api: 'Series.value_counts' },
		{ api: 'DataFrame.sort_values' },
		{ api: 'DataFrame.groupby' },
		{ api: 'DataFrame.assign' },
		{ guide: 'categorical' }
	],
	related: ['performance/memory', 'groupby/size-count']
} satisfies ModuleMetaInput;
