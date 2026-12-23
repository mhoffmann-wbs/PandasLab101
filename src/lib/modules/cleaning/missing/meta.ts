import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: { en: 'How pandas marks missing values', de: 'Wie pandas fehlende Werte markiert' },
	summary: {
		en: 'A gap is NaN (or pd.NA). It is never equal to anything, so ask with isna(), not with ==.',
		de: 'Eine Lücke ist NaN (oder pd.NA). Sie ist nie gleich irgendetwas, also frag mit isna(), nicht mit ==.'
	},
	docs: [
		{ api: 'DataFrame.isna' },
		{ api: 'Series.isna' },
		{ api: 'NA' },
		{ api: 'Series' },
		{ api: 'Series.astype' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.loc' },
		{ api: 'Series.sum' },
		{ guide: 'missing_data' },
		{ api: 'DataFrame.mean' }
	],
	related: ['cleaning/dropna-fillna', 'reading/read-csv-options']
} satisfies ModuleMetaInput;
