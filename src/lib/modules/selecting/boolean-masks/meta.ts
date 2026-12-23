import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: { en: 'Filter rows with a boolean mask', de: 'Zeilen mit einer booleschen Maske filtern' },
	summary: {
		en: 'A comparison gives a True/False per row; df[mask] keeps the rows where it is True.',
		de: 'Ein Vergleich liefert ein True/False pro Zeile; df[maske] behält die Zeilen mit True.'
	},
	docs: [
		{ guide: 'indexing' },
		{ api: 'read_csv' },
		{ api: 'Series.head' },
		{ api: 'Series.sum' },
		{ api: 'Series.isna' },
		{ api: 'Series.notna' }
	]
} satisfies ModuleMetaInput;
