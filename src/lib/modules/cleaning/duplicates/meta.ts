import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 40,
	title: { en: 'Find and remove duplicates', de: 'Duplikate finden und entfernen' },
	summary: {
		en: 'duplicated() marks repeated rows, drop_duplicates() removes them; subset and keep decide which.',
		de: 'duplicated() markiert wiederholte Zeilen, drop_duplicates() entfernt sie; subset und keep bestimmen welche.'
	},
	docs: [
		{ api: 'DataFrame.duplicated' },
		{ api: 'DataFrame.drop_duplicates' },
		{ api: 'DataFrame.assign' },
		{ api: 'read_csv' },
		{ api: 'Series.sum' },
		{ api: 'Series.str.strip' },
		{ api: 'Series.str.lower' },
		{ api: 'DataFrame.sort_values' }
	],
	related: ['cleaning/coerce', 'cleaning/rename-drop']
} satisfies ModuleMetaInput;
