import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 30,
	title: { en: 'Create a Series and a DataFrame', de: 'Series und DataFrame selbst erzeugen' },
	summary: {
		en: 'pd.Series takes a list, pd.DataFrame a dict of lists; pandas infers a dtype per column.',
		de: 'pd.Series nimmt eine Liste, pd.DataFrame ein Dict aus Listen; pandas leitet pro Spalte einen dtype ab.'
	},
	docs: [
		{ guide: 'dsintro' },
		{ api: 'Series' },
		{ api: 'DataFrame' },
		{ api: 'DataFrame.dtypes' },
		{ api: 'DataFrame.shape' },
		{ api: 'DataFrame.astype' }
	],
	related: ['frames/series', 'frames/dataframe']
} satisfies ModuleMetaInput;
