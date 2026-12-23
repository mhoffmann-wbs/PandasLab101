import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: { en: 'Read a CSV file', de: 'Eine CSV-Datei einlesen' },
	summary: {
		en: 'pd.read_csv turns a text file into a DataFrame and guesses a type for every column.',
		de: 'pd.read_csv macht aus einer Textdatei einen DataFrame und rät für jede Spalte einen Typ.'
	},
	docs: [
		{ api: 'read_csv' },
		{ api: 'DataFrame.head' },
		{ api: 'DataFrame.dtypes' },
		{ api: 'DataFrame.shape' },
		{ api: 'Series.sum' },
		{ api: 'Series.isna' },
		{ guide: 'io' }
	]
} satisfies ModuleMetaInput;
