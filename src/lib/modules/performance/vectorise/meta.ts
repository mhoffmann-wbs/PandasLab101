import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: { en: 'Vectorise instead of looping', de: 'Vektorisieren statt Schleifen' },
	summary: {
		en: 'iterrows, apply(axis=1) and one column expression give the same result, at very different speed.',
		de: 'iterrows, apply(axis=1) und ein Spaltenausdruck liefern dasselbe Ergebnis, aber in sehr unterschiedlicher Zeit.'
	},
	docs: [
		{ api: 'read_csv' },
		{ api: 'Series' },
		{ api: 'DataFrame.iterrows' },
		{ api: 'DataFrame.itertuples' },
		{ api: 'DataFrame.apply' },
		{ api: 'Series.equals' },
		{ api: 'Series.sum' },
		{ api: 'Series.isna' },
		{ api: 'DataFrame.head' },
		{ api: 'DataFrame.shape' },
		{ guide: 'enhancingperf' }
	],
	related: ['columns/map-apply']
} satisfies ModuleMetaInput;
