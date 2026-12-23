import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: {
		en: 'how=: which rows survive a merge',
		de: 'how=: welche Zeilen ein Merge behält'
	},
	summary: {
		en: 'inner keeps only matches; left, right and outer keep unmatched rows and pad them with NaN. indicator=True shows where each row came from.',
		de: 'inner behält nur Treffer; left, right und outer behalten auch Zeilen ohne Partner und füllen sie mit NaN auf. indicator=True zeigt, woher jede Zeile stammt.'
	},
	docs: [
		{ guide: 'merging' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.merge' },
		{ api: 'DataFrame.dtypes' },
		{ api: 'DataFrame.fillna' },
		{ api: 'DataFrame.shape' }
	],
	related: ['combining/merge', 'combining/merge-validate', 'cleaning/missing']
} satisfies ModuleMetaInput;
