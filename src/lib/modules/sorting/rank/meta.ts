import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 30,
	title: {
		en: 'Rank values: who is first, who ties',
		de: 'Plätze vergeben: wer ist Erster, wer teilt sich den Platz'
	},
	summary: {
		en: 'rank gives every value its place as a float; the method decides what tied values get.',
		de: 'rank gibt jedem Wert seinen Platz als Float; die method entscheidet, was gleiche Werte bekommen.'
	},
	docs: [
		{ api: 'read_csv' },
		{ api: 'Series.rank' },
		{ api: 'DataFrame.assign' },
		{ api: 'DataFrame.groupby' },
		{ api: 'DataFrame.sort_values' },
		{ api: 'Series.head' }
	],
	related: ['sorting/nlargest', 'sorting/sort-values']
} satisfies ModuleMetaInput;
