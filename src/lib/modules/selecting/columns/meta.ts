import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: { en: 'Pick columns', de: 'Spalten auswählen' },
	summary: {
		en: 'df["col"] gives a Series, df[["a", "b"]] a DataFrame; brackets are safer than df.col.',
		de: 'df["spalte"] liefert eine Series, df[["a", "b"]] einen DataFrame; Klammern sind sicherer als df.spalte.'
	},
	docs: [
		{ guide: 'indexing' },
		{ api: 'read_csv' },
		{ api: 'Series.head' },
		{ api: 'DataFrame.head' },
		{ api: 'Series.shape' },
		{ api: 'DataFrame.shape' }
	],
	related: ['selecting/boolean-masks']
} satisfies ModuleMetaInput;
