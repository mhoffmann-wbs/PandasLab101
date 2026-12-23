import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: { en: 'Take a first look at a table', de: 'Einen ersten Blick auf eine Tabelle werfen' },
	summary: {
		en: 'head and tail show rows, info shows types and gaps, describe shows the numbers.',
		de: 'head und tail zeigen Zeilen, info zeigt Typen und Lücken, describe zeigt die Zahlen.'
	},
	docs: [
		{ api: 'read_csv' },
		{ api: 'DataFrame.head' },
		{ api: 'DataFrame.tail' },
		{ api: 'DataFrame.info' },
		{ api: 'DataFrame.describe' },
		{ api: 'Series.count' },
		{ api: 'Series.describe' },
		{ api: 'Series.agg' },
		{ api: 'Series.round' },
		{ api: 'Series.to_frame' }
	],
	related: ['reading/read-csv']
} satisfies ModuleMetaInput;
