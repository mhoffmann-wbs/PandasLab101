import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 40,
	title: {
		en: 'Sort by the index and renumber it',
		de: 'Nach dem Index sortieren und ihn neu nummerieren'
	},
	summary: {
		en: 'sort_index orders by the labels; reset_index(drop=True) replaces them with a fresh 0, 1, 2, …',
		de: 'sort_index ordnet nach den Labels; reset_index(drop=True) ersetzt sie durch ein frisches 0, 1, 2, …'
	},
	docs: [
		{ api: 'read_csv' },
		{ api: 'DataFrame.sort_index' },
		{ api: 'Series.sort_index' },
		{ api: 'DataFrame.reset_index' },
		{ api: 'DataFrame.nlargest' },
		{ api: 'Series.value_counts' },
		{ api: 'DataFrame.groupby' },
		{ api: 'DataFrame.columns' },
		{ api: 'DataFrame.head' },
		{ api: 'Index.tolist' }
	],
	related: ['sorting/sort-values', 'reading/value-counts']
} satisfies ModuleMetaInput;
