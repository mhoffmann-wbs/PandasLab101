import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 40,
	title: {
		en: 'resample: change the time step',
		de: 'resample: die Zeitschrittweite ändern'
	},
	summary: {
		en: 'resample groups rows into time bins (a day, six hours, …), labels each bin by its start and aggregates it, and it creates the empty bins too.',
		de: 'resample fasst Zeilen in Zeitfächer zusammen (ein Tag, sechs Stunden, …), beschriftet jedes mit seinem Beginn und aggregiert es. Leere Fächer entstehen mit.'
	},
	docs: [
		{ api: 'DataFrame' },
		{ guide: 'timeseries' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.query' },
		{ api: 'DataFrame.loc' },
		{ api: 'DataFrame.resample' },
		{ api: 'Series.resample' },
		{ api: 'api.typing.Resampler.mean' },
		{ api: 'api.typing.Resampler.sum' },
		{ api: 'api.typing.Resampler.count' },
		{ api: 'api.typing.Resampler.aggregate' },
		{ api: 'Series.round' },
		{ api: 'Series.head' },
		{ api: 'DataFrame.groupby' },
		{ api: 'Grouper' },
		{ api: 'api.typing.SeriesGroupBy.max' },
		{ api: 'DataFrame.shape' },
		{ api: 'Series.unstack' }
	],
	related: ['groupby/split-apply-combine', 'time-series/rolling', 'groupby/agg']
} satisfies ModuleMetaInput;
