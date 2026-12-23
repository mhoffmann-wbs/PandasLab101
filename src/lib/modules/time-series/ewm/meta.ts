import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 51,
	title: {
		en: 'ewm: weighted moving averages',
		de: 'ewm: gewichtete gleitende Mittelwerte'
	},
	summary: {
		en: 'ewm(span=n).mean() weights every row so far, the newest most: it follows a change fast, and a spike fades out instead of dropping out of a window.',
		de: 'ewm(span=n).mean() gewichtet jede bisherige Zeile, die jüngste am stärksten: Es folgt einer Änderung schnell, und ein Ausreißer klingt ab, statt aus einem Fenster herauszufallen.'
	},
	docs: [
		{ guide: 'window' },
		{ api: 'Series.ewm' },
		{ api: 'api.typing.ExponentialMovingWindow.mean' },
		{ api: 'Series.rolling' },
		{ api: 'api.typing.Rolling.mean' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.query' },
		{ api: 'DataFrame' },
		{ api: 'DataFrame.loc' },
		{ api: 'DataFrame.round' },
		{ api: 'Series.index' }
	],
	related: ['time-series/rolling', 'time-series/cumulative']
} satisfies ModuleMetaInput;
