import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 60,
	title: { en: 'Filter with query()', de: 'Filtern mit query()' },
	summary: {
		en: 'df.query("temp_c > 25 and humidity_pct < 70"): a string that names the columns directly.',
		de: 'df.query("temp_c > 25 and humidity_pct < 70"): ein String, der die Spalten direkt nennt.'
	},
	docs: [
		{ guide: 'indexing' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.query' },
		{ api: 'Series.isin' },
		{ api: 'DataFrame.equals' }
	],
	related: ['selecting/boolean-masks', 'selecting/combining-masks', 'selecting/isin-between']
} satisfies ModuleMetaInput;
