import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 50,
	title: {
		en: 'MultiIndex: selecting with two index levels',
		de: 'MultiIndex: auswählen mit zwei Indexebenen'
	},
	summary: {
		en: 'loc with one label takes the outer level, a tuple takes one row, xs reaches the inner level, and IndexSlice slices both. reset_index is the way out.',
		de: 'loc mit einem Label nimmt die äußere Ebene, ein Tupel eine Zeile, xs erreicht die innere Ebene, und IndexSlice schneidet beide. reset_index ist der Weg hinaus.'
	},
	docs: [
		{ guide: 'advanced' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.merge' },
		{ api: 'DataFrame.groupby' },
		{ api: 'api.typing.SeriesGroupBy.sum' },
		{ api: 'MultiIndex' },
		{ api: 'Series.loc' },
		{ api: 'Series.xs' },
		{ api: 'DataFrame.xs' },
		{ api: 'IndexSlice' },
		{ api: 'DataFrame.index' },
		{ api: 'Series.reset_index' },
		{ api: 'DataFrame.reset_index' }
	],
	related: ['reshaping/stack-unstack', 'groupby/multiple-keys', 'selecting/loc-iloc']
} satisfies ModuleMetaInput;
