import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 50,
	title: {
		en: 'rolling: moving windows',
		de: 'rolling: gleitende Fenster'
	},
	summary: {
		en: 'rolling(n) gives every row a statistic over a window of rows; a window like "3h" counts time instead of rows, which matters when the logger has gaps.',
		de: 'rolling(n) gibt jeder Zeile eine Kennzahl über ein Fenster von Zeilen; ein Fenster wie "3h" zählt Zeit statt Zeilen, was bei Lücken im Logger wichtig ist.'
	},
	docs: [
		{ guide: 'window' },
		{ api: 'read_csv' },
		{ api: 'Series.rolling' },
		{ api: 'api.typing.Rolling.mean' },
		{ api: 'api.typing.Rolling.median' },
		{ api: 'api.typing.Rolling.count' },
		{ api: 'DataFrame.query' },
		{ api: 'DataFrame' },
		{ api: 'DataFrame.loc' }
	],
	related: ['time-series/resample', 'groupby/transform']
} satisfies ModuleMetaInput;
