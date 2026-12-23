import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: { en: 'Drop or fill the gaps', de: 'Lücken entfernen oder füllen' },
	summary: {
		en: 'dropna removes rows with gaps, fillna puts a value in, ffill/bfill carry a neighbour over.',
		de: 'dropna entfernt Zeilen mit Lücken, fillna setzt einen Wert ein, ffill/bfill übernehmen den Nachbarwert.'
	},
	docs: [
		{ api: 'DataFrame.dropna' },
		{ api: 'DataFrame.fillna' },
		{ api: 'Series.ffill' },
		{ api: 'Series.bfill' },
		{ api: 'Series.mean' },
		{ api: 'read_csv' },
		{ api: 'DataFrame' },
		{ api: 'DataFrame.shape' },
		{ api: 'DataFrame.loc' },
		{ api: 'Series.isna' },
		{ api: 'Series.sum' },
		{ guide: 'missing_data' },
		{ api: 'Series.interpolate' }
	],
	related: ['cleaning/missing', 'cleaning/coerce']
} satisfies ModuleMetaInput;
