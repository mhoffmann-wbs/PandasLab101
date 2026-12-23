import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: {
		en: 'to_datetime: turn text into time',
		de: 'to_datetime: Text in Zeit verwandeln'
	},
	summary: {
		en: 'to_datetime parses text into datetime64, so .dt can read the hour, comparisons work on time and subtracting gives durations.',
		de: 'to_datetime wandelt Text in datetime64 um: Danach liefert .dt die Stunde, Vergleiche gelten der Zeit und Differenzen sind Dauern.'
	},
	docs: [
		{ guide: 'timeseries' },
		{ api: 'read_csv' },
		{ api: 'to_datetime' },
		{ api: 'DataFrame.assign' },
		{ api: 'Series.dt.minute' },
		{ api: 'Series.dt.hour' },
		{ api: 'Series.dt.day_name' },
		{ api: 'Series.head' },
		{ api: 'DataFrame.head' },
		{ api: 'Timestamp' },
		{ api: 'Timedelta' }
	],
	related: ['cleaning/coerce', 'time-series/resample', 'selecting/boolean-masks']
} satisfies ModuleMetaInput;
