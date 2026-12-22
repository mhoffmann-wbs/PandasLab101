import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 30,
	title: { en: 'Combine masks with &, | and ~', de: 'Masken mit &, | und ~ kombinieren' },
	summary: {
		en: 'Put every comparison in brackets and combine with & (and), | (or), ~ (not); and/or raise ValueError.',
		de: 'Setz jeden Vergleich in Klammern und kombiniere mit & (und), | (oder), ~ (nicht); and/or lösen einen ValueError aus.'
	},
	docs: [
		{ guide: 'indexing' },
		{ api: 'read_csv' },
		{ api: 'Series.sum' },
		{ api: 'DataFrame.head' }
	],
	related: ['selecting/boolean-masks', 'selecting/isin-between', 'selecting/query']
} satisfies ModuleMetaInput;
