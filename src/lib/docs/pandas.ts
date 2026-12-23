// Links to the official pandas documentation. Every module links the docs for each API it teaches
// (CLAUDE.md); build the URLs here, never by hand. Names are typed, so a link to an unknown page is a
// type error. `scripts/check_doc_links.mjs` checks that every URL exists (needs the network).

/** The stable docs: always the latest pandas release. */
export const PANDAS_DOCS = 'https://pandas.pydata.org/docs/';

/**
 * API reference pages, named as in the URL after `pandas.` (`DataFrame.merge` →
 * …/reference/api/pandas.DataFrame.merge.html). GroupBy methods live under `api.typing.`.
 * Add a name when a module teaches it.
 */
export const pandasApis = [
	'DataFrame',
	'Series',
	'read_csv',
	'DataFrame.head',
	'DataFrame.tail',
	'DataFrame.info',
	'DataFrame.describe',
	'DataFrame.dtypes',
	'DataFrame.shape',
	'DataFrame.columns',
	'DataFrame.index',
	'DataFrame.loc',
	'DataFrame.iloc',
	'DataFrame.query',
	'DataFrame.value_counts',
	'DataFrame.sort_values',
	'DataFrame.to_numpy',
	'Series.head',
	'Series.tail',
	'Series.sum',
	'Series.mean',
	'Series.min',
	'Series.max',
	'Series.count',
	'Series.describe',
	'Series.index',
	'Series.values',
	'Series.dtype',
	'Series.name',
	'Series.shape',
	'Series.to_numpy',
	'Series.loc',
	'Series.iloc',
	'Series.value_counts',
	'Series.unique',
	'Series.nunique',
	'Series.isin',
	'Series.between',
	'Series.isna',
	'Series.notna',
	'Series.sort_values',
	'DataFrame.assign',
	'DataFrame.isna',
	'DataFrame.notna',
	'DataFrame.dropna',
	'DataFrame.fillna',
	'DataFrame.ffill',
	'DataFrame.bfill',
	'DataFrame.drop_duplicates',
	'DataFrame.duplicated',
	'DataFrame.rename',
	'DataFrame.drop',
	'DataFrame.astype',
	'DataFrame.sum',
	'DataFrame.mean',
	'DataFrame.count',
	'DataFrame.nlargest',
	'DataFrame.nsmallest',
	'DataFrame.rank',
	'DataFrame.sort_index',
	'DataFrame.reset_index',
	'DataFrame.round',
	'Series.median',
	'Series.where',
	'Series.mask',
	'Series.map',
	'Series.apply',
	'Series.round',
	'Series.abs',
	'Series.astype',
	'Series.dropna',
	'Series.fillna',
	'Series.ffill',
	'Series.bfill',
	'Series.duplicated',
	'Series.drop_duplicates',
	'Series.nlargest',
	'Series.nsmallest',
	'Series.rank',
	'Series.sort_index',
	'Series.reset_index',
	'Series.str',
	'Series.str.lower',
	'Series.str.upper',
	'Series.str.title',
	'Series.str.capitalize',
	'Series.str.strip',
	'Series.str.lstrip',
	'Series.str.rstrip',
	'Series.str.len',
	'Series.str.contains',
	'Series.str.startswith',
	'Series.str.endswith',
	'Series.str.replace',
	'Series.str.slice',
	'Series.str.get',
	'Series.str.split',
	'Series.str.extract',
	'to_numeric',
	'to_datetime',
	'isna',
	'NA',
	'Series.equals',
	'DataFrame.equals',
	'DataFrame.groupby',
	'api.typing.DataFrameGroupBy.sum',
	'api.typing.DataFrameGroupBy.mean',
	'api.typing.DataFrameGroupBy.median',
	'api.typing.DataFrameGroupBy.min',
	'api.typing.DataFrameGroupBy.max',
	'api.typing.DataFrameGroupBy.count',
	'api.typing.DataFrameGroupBy.size',
	'api.typing.DataFrameGroupBy.nunique',
	'api.typing.DataFrameGroupBy.first',
	'api.typing.DataFrameGroupBy.last',
	'api.typing.DataFrameGroupBy.agg',
	'api.typing.DataFrameGroupBy.transform',
	'api.typing.DataFrameGroupBy.filter',
	'api.typing.SeriesGroupBy.sum',
	'api.typing.SeriesGroupBy.mean',
	'api.typing.SeriesGroupBy.median',
	'api.typing.SeriesGroupBy.min',
	'api.typing.SeriesGroupBy.max',
	'api.typing.SeriesGroupBy.count',
	'api.typing.SeriesGroupBy.size',
	'api.typing.SeriesGroupBy.nunique',
	'api.typing.SeriesGroupBy.first',
	'api.typing.SeriesGroupBy.last',
	'api.typing.SeriesGroupBy.agg',
	'api.typing.SeriesGroupBy.transform',
	'api.typing.SeriesGroupBy.filter',
	'DataFrame.merge',
	'merge',
	'concat',
	'DataFrame.join',
	'DataFrame.set_index',
	'errors.MergeError',
	'DataFrame.melt',
	'melt',
	'DataFrame.pivot',
	'DataFrame.pivot_table',
	'pivot_table',
	'crosstab',
	'DataFrame.stack',
	'DataFrame.unstack',
	'Series.unstack',
	'MultiIndex',
	'DataFrame.agg',
	'DataFrame.transform'
] as const;
export type PandasApi = (typeof pandasApis)[number];

/** User Guide pages: id (the file name in the URL) → the page's title. */
export const pandasGuides = {
	'10min': '10 minutes to pandas',
	dsintro: 'Intro to data structures',
	basics: 'Essential basic functionality',
	io: 'IO tools (text, CSV, HDF5, …)',
	indexing: 'Indexing and selecting data',
	text: 'Working with text data',
	missing_data: 'Working with missing data',
	groupby: 'Group by: split-apply-combine',
	merging: 'Merge, join, concatenate and compare',
	reshaping: 'Reshaping and pivot tables',
	timeseries: 'Time series / date functionality',
	window: 'Windowing operations',
	copy_on_write: 'Copy-on-Write (CoW)',
	categorical: 'Categorical data',
	enhancingperf: 'Enhancing performance',
	visualization: 'Chart visualization'
} as const;
export type PandasGuide = keyof typeof pandasGuides;

/** A module's doc links (`meta.ts` → `docs`), shown in the "pandas documentation" box. */
export type DocRef = { api: PandasApi } | { guide: PandasGuide };

export function pandasDoc(api: PandasApi): string {
	return `${PANDAS_DOCS}reference/api/pandas.${api}.html`;
}

export function pandasGuide(guide: PandasGuide): string {
	return `${PANDAS_DOCS}user_guide/${guide}.html`;
}

export function docHref(ref: DocRef): string {
	return 'api' in ref ? pandasDoc(ref.api) : pandasGuide(ref.guide);
}

/** How an API is written in code: `pd.read_csv`, `DataFrame.merge`, `DataFrameGroupBy.agg`. */
export function apiLabel(api: PandasApi): string {
	const name = api.replace(/^api\.typing\./, '');
	return /^[a-z_]/.test(name) ? `pd.${name}` : name;
}

/** The last part of an API name: the method or attribute a snippet calls (`DataFrame.head` → `head`). */
export function apiMember(api: PandasApi): string {
	return api.split('.').at(-1)!;
}

/**
 * pandas functions and methods a Python snippet uses: `pd.read_csv(…)` → read_csv, `df.head()` →
 * head, `df.loc[…]` → loc, `.str.lower()` → lower. Used by the registry test to require a doc link for
 * each of them.
 */
export function usedMembers(code: string): string[] {
	const found = new Set<string>();
	const code1 = code.replace(/#.*$/gm, '').replace(/(['"])(?:\\.|(?!\1).)*\1/g, '""');
	for (const m of code1.matchAll(/(?:\bpd|\w|\]|\))\.([A-Za-z_]\w*)\s*[([]/g)) found.add(m[1]);
	for (const m of code1.matchAll(/\b\w+\.(dtypes|shape|columns|index|values)\b(?!\s*[([])/g))
		found.add(m[1]);
	return [...found].sort();
}
