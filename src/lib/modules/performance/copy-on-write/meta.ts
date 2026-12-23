import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: { en: 'Copy-on-Write', de: 'Copy-on-Write' },
	summary: {
		en: 'In pandas 3 every derived object behaves like a copy: changing it never changes the original.',
		de: 'In pandas 3 verhält sich jedes abgeleitete Objekt wie eine Kopie: Es zu ändern verändert nie das Original.'
	},
	docs: [
		{ guide: 'copy_on_write' },
		{ api: 'DataFrame.loc' },
		{ api: 'DataFrame.copy' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.head' },
		{ api: 'Series.unique' },
		{ api: 'DataFrame.iloc' },
		{ api: 'Series.to_numpy' },
		{ api: 'Series.sum' }
	],
	related: ['selecting/boolean-masks', 'selecting/loc-iloc']
} satisfies ModuleMetaInput;
