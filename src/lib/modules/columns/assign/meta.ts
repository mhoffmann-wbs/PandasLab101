import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: { en: 'Add columns with assign', de: 'Spalten mit assign hinzufügen' },
	summary: {
		en: 'df["col"] = … changes the table; df.assign(col=…) returns a new one and chains.',
		de: 'df["col"] = … verändert die Tabelle; df.assign(col=…) liefert eine neue und lässt sich verketten.'
	},
	docs: [
		{ api: 'DataFrame.assign' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.head' },
		{ api: 'DataFrame.columns' },
		{ api: 'DataFrame.query' }
	],
	related: ['columns/arithmetic', 'columns/where']
} satisfies ModuleMetaInput;
