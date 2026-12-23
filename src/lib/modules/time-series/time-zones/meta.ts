import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 60,
	title: {
		en: 'Time zones: lunar base time and Earth time',
		de: 'Zeitzonen: Mondbasiszeit und Erdzeit'
	},
	summary: {
		en: 'tz_localize says what naive timestamps mean, tz_convert shows them in another zone. Daylight saving makes the offset change inside the week.',
		de: 'tz_localize legt fest, was Timestamps ohne Zone bedeuten, tz_convert zeigt sie in einer anderen Zone. Durch die Sommerzeit ändert sich der Versatz mitten in der Woche.'
	},
	docs: [
		{ api: 'DataFrame' },
		{ api: 'DataFrame.iloc' },
		{ api: 'Series.size' },
		{ api: 'Series' },
		{ api: 'Series.sum' },
		{ guide: 'timeseries' },
		{ api: 'read_csv' },
		{ api: 'Series.dt.tz_localize' },
		{ api: 'Series.dt.tz_convert' },
		{ api: 'Series.drop_duplicates' },
		{ api: 'Series.between' },
		{ api: 'Series.shift' },
		{ api: 'Series.dt.date' },
		{ api: 'Timestamp' },
		{ api: 'date_range' },
		{ api: 'DatetimeIndex.tz_localize' },
		{ api: 'DatetimeIndex.tz_convert' },
		{ api: 'DataFrame.groupby' },
		{ api: 'Series.value_counts' },
		{ api: 'DataFrame.to_string' }
	],
	related: ['time-series/to-datetime', 'time-series/resample', 'groupby/transform']
} satisfies ModuleMetaInput;
