import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 40,
	title: {
		en: 'concat: stacking tables',
		de: 'concat: Tabellen übereinander stapeln'
	},
	summary: {
		en: 'pd.concat stacks tables with the same columns on top of each other; the index labels are kept unless you ignore them.',
		de: 'pd.concat stapelt Tabellen mit gleichen Spalten übereinander; die Index-Labels bleiben erhalten, außer du ignorierst sie.'
	},
	docs: [
		{ guide: 'merging' },
		{ api: 'read_csv' },
		{ api: 'concat' },
		{ api: 'DataFrame' },
		{ api: 'DataFrame.head' },
		{ api: 'DataFrame.tail' },
		{ api: 'DataFrame.loc' },
		{ api: 'DataFrame.index' },
		{ api: 'DataFrame.groupby' },
		{ api: 'api.typing.SeriesGroupBy.mean' }
	],
	related: ['combining/merge', 'selecting/boolean-masks']
} satisfies ModuleMetaInput;
