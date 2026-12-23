import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: {
		en: 'Sort rows by one or more columns',
		de: 'Zeilen nach einer oder mehreren Spalten sortieren'
	},
	summary: {
		en: 'sort_values orders the rows by a list of keys; the next key breaks the ties of the one before.',
		de: 'sort_values ordnet die Zeilen nach einer Liste von Schlüsseln; der nächste entscheidet bei Gleichstand.'
	},
	docs: [
		{ api: 'read_csv' },
		{ api: 'DataFrame.sort_values' },
		{ api: 'Series.str' },
		{ api: 'Series.str.split' }
	],
	related: ['sorting/nlargest', 'sorting/sort-index']
} satisfies ModuleMetaInput;
