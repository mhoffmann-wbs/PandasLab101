import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: {
		en: 'pivot: long to wide',
		de: 'pivot: von lang nach breit'
	},
	summary: {
		en: 'pivot turns the values of one column into column headers: index= gives the rows, columns= the new columns, values= the cells. It never aggregates, so duplicate pairs raise an error.',
		de: 'pivot macht die Werte einer Spalte zu Spaltenköpfen: index= bestimmt die Zeilen, columns= die neuen Spalten, values= die Zellen. Es aggregiert nie, doppelte Paare lösen daher einen Fehler aus.'
	},
	docs: [
		{ guide: 'reshaping' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.pivot' },
		{ api: 'DataFrame.melt' },
		{ api: 'DataFrame.pivot_table' },
		{ api: 'DataFrame.reset_index' },
		{ api: 'DataFrame.dropna' },
		{ api: 'DataFrame.columns' },
		{ api: 'Series.str' },
		{ api: 'DataFrame.copy' },
		{ api: 'DataFrame.isna' },
		{ api: 'DataFrame.shape' },
		{ api: 'DataFrame.sum' },
		{ api: 'DataFrame.loc' }
	],
	related: ['reshaping/melt', 'reshaping/pivot-table', 'combining/merge-how']
} satisfies ModuleMetaInput;
