import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: { en: 'Series: values with labels', de: 'Series: Werte mit Labels' },
	summary: {
		en: 'A Series is a column of values plus an index of labels, a name and one dtype.',
		de: 'Eine Series ist eine Spalte von Werten plus ein Index aus Labels, ein Name und ein dtype.'
	},
	docs: [
		{ guide: 'dsintro' },
		{ api: 'Series' },
		{ api: 'read_csv' },
		{ api: 'Series.head' },
		{ api: 'Series.index' },
		{ api: 'Series.dtype' },
		{ api: 'Series.name' },
		{ api: 'Series.values' },
		{ api: 'Series.loc' },
		{ api: 'Series.count' },
		{ api: 'Index' }
	],
	related: ['frames/dataframe']
} satisfies ModuleMetaInput;
