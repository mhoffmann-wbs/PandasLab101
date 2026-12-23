import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 50,
	title: {
		en: 'loc and iloc: by label, by position',
		de: 'loc und iloc: nach Label, nach Position'
	},
	summary: {
		en: '.loc selects by label (slice end included), .iloc by position (slice end excluded).',
		de: '.loc wählt nach Label (Slice-Ende inklusive), .iloc nach Position (Slice-Ende exklusive).'
	},
	docs: [
		{ guide: 'indexing' },
		{ api: 'read_csv' },
		{ api: 'DataFrame.loc' },
		{ api: 'DataFrame.iloc' },
		{ api: 'DataFrame.set_index' },
		{ api: 'DataFrame.head' }
	],
	related: ['selecting/boolean-masks', 'selecting/columns']
} satisfies ModuleMetaInput;
