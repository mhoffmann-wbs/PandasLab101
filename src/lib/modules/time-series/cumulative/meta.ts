import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 52,
	title: {
		en: 'Running totals: cumsum and expanding',
		de: 'Laufende Summen: cumsum und expanding'
	},
	summary: {
		en: 'cumsum adds up from the top, cummax keeps the record so far, idxmax finds the row where it happens.',
		de: 'cumsum summiert von oben, cummax hält den bisherigen Rekord, idxmax findet die Zeile, wo es passiert.'
	},
	docs: [
		{ api: 'Series.cumsum' },
		{ api: 'Series.cummax' },
		{ api: 'Series.cummin' },
		{ api: 'Series.idxmax' },
		{ api: 'Series.idxmin' },
		{ api: 'Series.expanding' },
		{ api: 'api.typing.Expanding.max' },
		{ api: 'api.typing.Expanding.mean' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.assign' },
		{ api: 'DataFrame.iloc' },
		{ api: 'DataFrame.loc' },
		{ api: 'DataFrame.query' },
		{ api: 'Series.nunique' },
		{ api: 'Series.equals' },
		{ api: 'Series.round' },
		{ api: 'api.typing.SeriesGroupBy.cumsum' },
		{ guide: 'window' }
	],
	related: ['time-series/rolling', 'time-series/shift-diff', 'groupby/transform']
} satisfies ModuleMetaInput;
