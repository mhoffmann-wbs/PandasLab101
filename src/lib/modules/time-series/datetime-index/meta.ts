import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: {
		en: 'DatetimeIndex: select by date text',
		de: 'DatetimeIndex: Auswahl per Datumstext'
	},
	summary: {
		en: 'With time as the index, .loc takes date text: a whole day, a slice from hour to hour, or a single timestamp.',
		de: 'Mit der Zeit als Index nimmt .loc Datumstext: einen ganzen Tag, einen Ausschnitt von Stunde zu Stunde oder einen einzelnen Zeitstempel.'
	},
	docs: [
		{ guide: 'timeseries' },
		{ api: 'read_csv' },
		{ api: 'DatetimeIndex' },
		{ api: 'DataFrame.query' },
		{ api: 'DataFrame.loc' },
		{ api: 'DataFrame.index' },
		{ api: 'DataFrame.shape' }
	],
	related: ['time-series/to-datetime', 'time-series/resample', 'time-series/rolling']
} satisfies ModuleMetaInput;
