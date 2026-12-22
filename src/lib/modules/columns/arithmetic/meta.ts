import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: { en: 'Arithmetic on whole columns', de: 'Rechnen mit ganzen Spalten' },
	summary: {
		en: 'One expression computes every row at once: no loop, NaN stays NaN, two columns combine row by row.',
		de: 'Ein Ausdruck rechnet alle Zeilen auf einmal: keine Schleife, NaN bleibt NaN, zwei Spalten werden zeilenweise verrechnet.'
	},
	docs: [
		{ guide: 'basics' },
		{ api: 'read_csv' },
		{ api: 'Series.round' },
		{ api: 'Series.head' },
		{ api: 'DataFrame.loc' }
	],
	related: ['selecting/boolean-masks', 'columns/assign']
} satisfies ModuleMetaInput;
