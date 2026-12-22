import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: { en: 'The n largest or smallest rows', de: 'Die n größten oder kleinsten Zeilen' },
	summary: {
		en: 'nlargest and nsmallest say "the top n by this column" directly, and you choose what happens at a tie.',
		de: 'nlargest und nsmallest sagen direkt „die obersten n nach dieser Spalte“, und du wählst, was bei Gleichstand passiert.'
	},
	docs: [
		{ api: 'read_csv' },
		{ api: 'DataFrame.nlargest' },
		{ api: 'DataFrame.nsmallest' },
		{ api: 'Series.nlargest' },
		{ api: 'DataFrame.sort_values' },
		{ api: 'Series.head' },
		{ api: 'DataFrame.equals' }
	],
	related: ['sorting/sort-values', 'sorting/rank']
} satisfies ModuleMetaInput;
