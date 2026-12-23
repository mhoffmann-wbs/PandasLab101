import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: {
		en: 'DataFrame: columns that share an index',
		de: 'DataFrame: Spalten mit gemeinsamem Index'
	},
	summary: {
		en: 'A DataFrame is a table of Series that share one index; every column has its own dtype.',
		de: 'Ein DataFrame ist eine Tabelle aus Series mit einem gemeinsamen Index; jede Spalte hat ihren eigenen dtype.'
	},
	docs: [
		{ guide: 'dsintro' },
		{ api: 'DataFrame' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.dtypes' },
		{ api: 'DataFrame.shape' },
		{ api: 'DataFrame.columns' },
		{ api: 'DataFrame.index' },
		{ api: 'Series.sum' },
		{ api: 'Series.isna' },
		{ api: 'Series.tolist' }
	],
	related: ['frames/series']
} satisfies ModuleMetaInput;
