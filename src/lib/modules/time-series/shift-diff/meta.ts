import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 30,
	title: {
		en: 'shift and diff: compare with the previous row',
		de: 'shift und diff: Vergleich mit der Zeile davor'
	},
	summary: {
		en: 'shift moves values down a row, diff is the change since the previous row. Group first so a row is never compared with another module, and use diff on timestamps to find gaps.',
		de: 'shift verschiebt Werte um eine Zeile nach unten, diff ist die Änderung gegenüber der Zeile davor. Gruppiere zuerst, damit eine Zeile nie mit einem anderen Modul verglichen wird, und nutze diff auf Zeitstempeln, um Lücken zu finden.'
	},
	docs: [
		{ api: 'Series.isna' },
		{ api: 'DataFrame.loc' },
		{ api: 'Series.sum' },
		{ api: 'DataFrame.copy' },
		{ api: 'Series.value_counts' },
		{ guide: 'timeseries' },
		{ api: 'read_csv' },
		{ api: 'Series.shift' },
		{ api: 'Series.diff' },
		{ api: 'DataFrame.groupby' },
		{ api: 'api.typing.SeriesGroupBy.diff' },
		{ api: 'DataFrame.assign' },
		{ api: 'DataFrame.query' },
		{ api: 'Timedelta' },
		{ api: 'DataFrame.head' }
	],
	related: ['groupby/transform', 'time-series/resample']
} satisfies ModuleMetaInput;
