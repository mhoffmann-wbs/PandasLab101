import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 40,
	title: { en: 'isin and between', de: 'isin und between' },
	summary: {
		en: 'isin([...]) is a short "one of these values"; between(a, b) is a range check, ends included.',
		de: 'isin([...]) ist ein kurzes „einer dieser Werte“; between(a, b) prüft einen Bereich, Grenzen inklusive.'
	},
	docs: [
		{ guide: 'indexing' },
		{ api: 'read_csv' },
		{ api: 'Series.isin' },
		{ api: 'Series.between' },
		{ api: 'Series.sum' },
		{ api: 'Series.isna' },
		{ api: 'DataFrame.head' }
	],
	related: ['selecting/combining-masks', 'selecting/query']
} satisfies ModuleMetaInput;
