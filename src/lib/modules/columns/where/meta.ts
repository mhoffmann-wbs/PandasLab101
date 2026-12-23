import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 30,
	title: { en: 'Replace values with where and mask', de: 'Werte mit where und mask ersetzen' },
	summary: {
		en: 'where keeps values where a condition holds, mask is the opposite; np.where picks one of two values.',
		de: 'where behält Werte, wo eine Bedingung gilt, mask ist das Gegenteil; np.where wählt einen von zwei Werten.'
	},
	docs: [
		{ api: 'Series.where' },
		{ api: 'Series.mask' },
		{ api: 'DataFrame' },
		{ api: 'read_csv' },
		{ api: 'Series.equals' },
		{ api: 'DataFrame.assign' },
		{ api: 'DataFrame.loc' },
		{ api: 'DataFrame.iloc' },
		{ api: 'Series.isna' },
		{ api: 'Series.sum' },
		{ api: 'Series.max' },
		{ api: 'Series.mean' }
	],
	related: ['selecting/boolean-masks', 'columns/assign']
} satisfies ModuleMetaInput;
