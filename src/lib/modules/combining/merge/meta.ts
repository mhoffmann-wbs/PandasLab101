import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: {
		en: 'merge: bring two tables together on a key',
		de: 'merge: zwei Tabellen über einen Schlüssel verbinden'
	},
	summary: {
		en: 'merge looks up, for every row, the matching row of another table by a key column and puts the columns side by side.',
		de: 'merge sucht zu jeder Zeile die passende Zeile einer anderen Tabelle über eine Schlüsselspalte und legt die Spalten nebeneinander.'
	},
	docs: [
		{ guide: 'merging' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.merge' },
		{ api: 'merge' },
		{ api: 'DataFrame.head' },
		{ api: 'DataFrame.shape' },
		{ api: 'DataFrame.columns' },
		{ api: 'DataFrame.groupby' },
		{ api: 'api.typing.SeriesGroupBy.sum' }
	],
	related: ['combining/merge-how', 'groupby/split-apply-combine']
} satisfies ModuleMetaInput;
