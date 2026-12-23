import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 50,
	title: { en: 'map and apply', de: 'map und apply' },
	summary: {
		en: 'map looks values up in a dict, apply calls a Python function per value: flexible, but prefer vectorised code.',
		de: 'map schlägt Werte in einem Dict nach, apply ruft pro Wert eine Python-Funktion auf: flexibel, aber besser vektorisiert rechnen.'
	},
	docs: [
		{ api: 'Series.map' },
		{ api: 'Series.apply' },
		{ api: 'Series.equals' },
		{ api: 'Series.value_counts' },
		{ api: 'read_csv' },
		{ api: 'Series.tail' },
		{ api: 'DataFrame.apply' },
		{ api: 'DataFrame.set_index' },
		{ api: 'DataFrame.assign' },
		{ api: 'DataFrame.drop_duplicates' },
		{ api: 'Series.isna' },
		{ api: 'Series.sum' },
		{ api: 'Series.to_dict' }
	],
	related: ['columns/where', 'columns/arithmetic']
} satisfies ModuleMetaInput;
