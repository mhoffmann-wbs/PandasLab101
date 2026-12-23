import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 50,
	title: {
		en: 'JSON and Excel files',
		de: 'JSON- und Excel-Dateien'
	},
	summary: {
		en: 'read_json for flat JSON, json_normalize for nested records, read_excel with sheet_name and skiprows for a workbook with title rows.',
		de: 'read_json für flaches JSON, json_normalize für verschachtelte Datensätze, read_excel mit sheet_name und skiprows für eine Arbeitsmappe mit Titelzeilen.'
	},
	docs: [
		{ guide: 'io' },
		{ api: 'read_json' },
		{ api: 'json_normalize' },
		{ api: 'read_excel' },
		{ api: 'to_datetime' },
		{ api: 'DataFrame.merge' },
		{ api: 'DataFrame.shape' },
		{ api: 'DataFrame.head' },
		{ api: 'DataFrame.loc' },
		{ api: 'DataFrame.dtypes' }
	],
	related: ['reading/read-csv', 'reading/read-csv-options', 'combining/merge']
} satisfies ModuleMetaInput;
