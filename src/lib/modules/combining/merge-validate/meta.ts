import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 30,
	title: {
		en: 'validate: catch row explosions before they happen',
		de: 'validate: Zeilenexplosionen abfangen, bevor sie passieren'
	},
	summary: {
		en: 'Duplicated keys multiply rows in a merge. validate= checks the relationship you expect and raises MergeError otherwise.',
		de: 'Doppelte Schlüssel vervielfachen Zeilen in einem Merge. validate= prüft die erwartete Beziehung und löst sonst einen MergeError aus.'
	},
	docs: [
		{ guide: 'merging' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.merge' },
		{ api: 'errors.MergeError' },
		{ api: 'DataFrame.groupby' },
		{ api: 'api.typing.SeriesGroupBy.mean' },
		{ api: 'Series.reset_index' },
		{ api: 'Series.duplicated' },
		{ api: 'Series.sum' }
	],
	related: ['combining/merge', 'combining/merge-how', 'cleaning/duplicates']
} satisfies ModuleMetaInput;
