import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 30,
	title: { en: 'Count how often each value occurs', de: 'Zählen, wie oft jeder Wert vorkommt' },
	summary: {
		en: 'value_counts gives one row per distinct value, sorted by how often it appears.',
		de: 'value_counts liefert eine Zeile pro Wert, sortiert danach, wie oft er vorkommt.'
	},
	docs: [
		{ api: 'read_csv' },
		{ api: 'Series.value_counts' },
		{ api: 'Series.unique' },
		{ api: 'Series.nunique' },
		{ api: 'Series.index' },
		{ api: 'Series.name' },
		{ api: 'Series.sum' }
	],
	related: ['reading/inspect']
} satisfies ModuleMetaInput;
