import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 40,
	title: { en: 'Text methods with .str', de: 'Textmethoden mit .str' },
	summary: {
		en: 'The .str accessor applies a string method to every value; missing values stay NaN.',
		de: 'Der .str-Accessor wendet eine Textmethode auf jeden Wert an; fehlende Werte bleiben NaN.'
	},
	docs: [
		{ guide: 'text' },
		{ api: 'Series.str' },
		{ api: 'DataFrame' },
		{ api: 'Series.str.contains' },
		{ api: 'Series.str.lower' },
		{ api: 'Series.str.len' },
		{ api: 'Series.str.replace' },
		{ api: 'Series.str.slice' },
		{ api: 'Series.str.split' },
		{ api: 'read_csv' },
		{ api: 'Series.head' },
		{ api: 'Series.str.extract' },
		{ api: 'to_numeric' },
		{ api: 'DataFrame.loc' }
	],
	related: ['selecting/boolean-masks', 'columns/arithmetic']
} satisfies ModuleMetaInput;
