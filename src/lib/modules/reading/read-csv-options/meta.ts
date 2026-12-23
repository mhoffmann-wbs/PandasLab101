import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 40,
	title: { en: 'Tell read_csv what to expect', de: 'read_csv sagen, was es erwartet' },
	summary: {
		en: 'usecols, parse_dates, dtype and na_values decide which columns you get and as what type.',
		de: 'usecols, parse_dates, dtype und na_values bestimmen, welche Spalten du bekommst und mit welchem Typ.'
	},
	docs: [
		{ api: 'read_csv' },
		{ api: 'DataFrame.head' },
		{ api: 'DataFrame.dtypes' },
		{ api: 'Series.isna' },
		{ guide: 'io' },
		{ guide: 'missing_data' },
		{ api: 'DataFrame.columns' },
		{ api: 'DataFrame.shape' },
		{ api: 'Index.tolist' }
	],
	related: ['reading/read-csv', 'reading/inspect']
} satisfies ModuleMetaInput;
