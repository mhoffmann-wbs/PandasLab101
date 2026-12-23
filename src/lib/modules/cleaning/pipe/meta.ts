import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 60,
	title: {
		en: 'A cleaning pipeline: chaining and pipe',
		de: 'Eine Aufräum-Pipeline: Verkettung und pipe'
	},
	summary: {
		en: 'Write the cleaning steps as one chain, with lambdas that see the frame so far and pipe for steps of your own.',
		de: 'Schreib die Aufräumschritte als eine Kette, mit Lambdas, die den bisherigen Frame sehen, und pipe für eigene Schritte.'
	},
	docs: [
		{ api: 'DataFrame.pipe' },
		{ api: 'DataFrame.assign' },
		{ api: 'DataFrame.rename' },
		{ api: 'Series.str.strip' },
		{ api: 'Series.str.lower' },
		{ api: 'Series.str.replace' },
		{ api: 'DataFrame.drop_duplicates' },
		{ api: 'to_numeric' },
		{ api: 'DataFrame.dropna' },
		{ api: 'read_csv' },
		{ api: 'Series.sum' },
		{ api: 'DataFrame.equals' }
	],
	related: ['cleaning/rename-drop', 'cleaning/duplicates', 'cleaning/coerce']
} satisfies ModuleMetaInput;
