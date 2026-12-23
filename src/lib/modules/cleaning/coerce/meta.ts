import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 30,
	title: {
		en: 'Turn text into numbers and dates',
		de: 'Text in Zahlen und Datumswerte verwandeln'
	},
	summary: {
		en: 'to_numeric and to_datetime raise on the first bad value; errors="coerce" turns each into NaN instead.',
		de: 'to_numeric und to_datetime brechen beim ersten schlechten Wert ab; mit errors="coerce" wird er zu NaN.'
	},
	docs: [
		{ api: 'to_numeric' },
		{ api: 'to_datetime' },
		{ api: 'Series.str.replace' },
		{ api: 'read_csv' },
		{ api: 'Series.isna' },
		{ api: 'DataFrame.loc' },
		{ api: 'Series.sum' },
		{ api: 'Series.str.extract' },
		{ api: 'Series.map' },
		{ api: 'DataFrame.assign' },
		{ api: 'DataFrame.columns' }
	],
	related: ['cleaning/dropna-fillna', 'cleaning/duplicates']
} satisfies ModuleMetaInput;
