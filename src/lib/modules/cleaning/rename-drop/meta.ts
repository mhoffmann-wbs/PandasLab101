import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 50,
	title: { en: 'Rename and drop columns', de: 'Spalten umbenennen und entfernen' },
	summary: {
		en: 'rename(columns={old: new}) fixes names, drop(columns=...) removes columns; both return a new frame.',
		de: 'rename(columns={alt: neu}) korrigiert Namen, drop(columns=...) entfernt Spalten; beide liefern einen neuen Frame.'
	},
	docs: [
		{ api: 'DataFrame.rename' },
		{ api: 'DataFrame.drop' },
		{ api: 'DataFrame.columns' },
		{ api: 'read_csv' },
		{ api: 'Series.str.lower' },
		{ api: 'Series.str.replace' },
		{ api: 'DataFrame.head' },
		{ api: 'DataFrame.add_prefix' },
		{ api: 'DataFrame.set_axis' }
	],
	related: ['cleaning/duplicates', 'selecting/columns']
} satisfies ModuleMetaInput;
