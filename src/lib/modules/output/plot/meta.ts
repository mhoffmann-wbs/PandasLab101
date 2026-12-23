import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: { en: 'Quick charts with .plot', de: 'Schnelle Diagramme mit .plot' },
	summary: {
		en: 'df.plot() draws lines, bars and histograms straight from a DataFrame: reshape first, then plot.',
		de: 'df.plot() zeichnet Linien, Balken und Histogramme direkt aus einem DataFrame: erst umformen, dann zeichnen.'
	},
	docs: [
		{ guide: 'visualization' },
		{ api: 'DataFrame.plot' },
		{ api: 'DataFrame.plot.line' },
		{ api: 'DataFrame.plot.bar' },
		{ api: 'DataFrame.plot.barh' },
		{ api: 'Series.plot.hist' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.pivot_table' },
		{ api: 'DataFrame.merge' },
		{ api: 'DataFrame.groupby' },
		{ api: 'api.typing.DataFrameGroupBy.sum' },
		{ api: 'DataFrame.mean' },
		{ api: 'DataFrame.round' },
		{ api: 'DataFrame.shape' },
		{ api: 'Series.sort_values' },
		{ api: 'Series.describe' }
	],
	related: ['reshaping/pivot-table', 'groupby/split-apply-combine', 'time-series/resample']
} satisfies ModuleMetaInput;
