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
	'Index',
	'Index.tolist',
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
	'Series.size',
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
	'DataFrame.add_prefix',
	'DataFrame.set_axis',
	'DataFrame.rename_axis',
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
	'DataFrame.div',
	'Series.median',
	'Series.where',
	'Series.mask',
	'Series.map',
	'Series.to_dict',
	'Series.to_frame',
	'Series.agg',
	'Series.tolist',
	'Series.apply',
	'Series.round',
	'Series.abs',
	'Series.astype',
	'Series.dropna',
	'Series.fillna',
	'Series.ffill',
	'Series.interpolate',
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
	'cut',
	'qcut',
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
	'api.typing.DataFrameGroupBy.apply',
	'api.typing.DataFrameGroupBy.head',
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
	'api.typing.SeriesGroupBy.apply',
	'DataFrame.merge',
	'merge',
	'merge_asof',
	'Grouper',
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
	'IndexSlice',
	'Series.xs',
	'DataFrame.xs',
	'DataFrame.agg',
	'DataFrame.transform',
	'Timestamp',
	'Timedelta',
	'DatetimeIndex',
	'date_range',
	'Series.dt',
	'Series.dt.year',
	'Series.dt.month',
	'Series.dt.day',
	'Series.dt.hour',
	'Series.dt.minute',
	'Series.dt.dayofweek',
	'Series.dt.day_name',
	'Series.dt.date',
	'Series.dt.floor',
	'Series.dt.normalize',
	'Series.dt.strftime',
	'Series.dt.total_seconds',
	'Series.dt.tz_localize',
	'Series.dt.tz_convert',
	'Series.dt.tz',
	'DataFrame.tz_localize',
	'DataFrame.tz_convert',
	'DatetimeIndex.tz_localize',
	'DatetimeIndex.tz_convert',
	'Series.shift',
	'Series.diff',
	'Series.pct_change',
	'DataFrame.shift',
	'DataFrame.diff',
	'api.typing.SeriesGroupBy.shift',
	'api.typing.SeriesGroupBy.diff',
	'DataFrame.resample',
	'Series.resample',
	'api.typing.Resampler.mean',
	'api.typing.Resampler.sum',
	'api.typing.Resampler.min',
	'api.typing.Resampler.max',
	'api.typing.Resampler.count',
	'api.typing.Resampler.size',
	'api.typing.Resampler.first',
	'api.typing.Resampler.aggregate',
	'api.typing.Resampler.asfreq',
	'Series.rolling',
	'DataFrame.rolling',
	'api.typing.Rolling.mean',
	'api.typing.Rolling.sum',
	'api.typing.Rolling.median',
	'api.typing.Rolling.min',
	'api.typing.Rolling.max',
	'api.typing.Rolling.count',
	'Series.ewm',
	'api.typing.ExponentialMovingWindow.mean',
	'Series.cumsum',
	'Series.cummax',
	'Series.cummin',
	'Series.idxmax',
	'Series.idxmin',
	'Series.expanding',
	'api.typing.SeriesGroupBy.cumsum',
	'api.typing.Expanding.mean',
	'api.typing.Expanding.max',
	'DataFrame.pipe',
	'Series.pipe',
	'DataFrame.copy',
	'Series.copy',
	'DataFrame.memory_usage',
	'Series.memory_usage',
	'Series.cat',
	'Series.cat.categories',
	'Series.cat.codes',
	'CategoricalDtype',
	'Categorical',
	'DataFrame.apply',
	'DataFrame.iterrows',
	'DataFrame.itertuples',
	'DataFrame.to_csv',
	'Series.to_csv',
	'DataFrame.to_json',
	'read_json',
	'json_normalize',
	'read_excel',
	'DataFrame.to_parquet',
	'read_parquet',
	'DataFrame.to_dict',
	'DataFrame.to_string',
	'DataFrame.plot',
	'Series.plot',
	'DataFrame.plot.line',
	'DataFrame.plot.bar',
	'DataFrame.plot.barh',
	'DataFrame.plot.scatter',
	'Series.plot.hist',
	'Series.plot.line',
	'Series.plot.bar'
] as const;
export type PandasApi = (typeof pandasApis)[number];

/** User Guide pages: id (the file name in the URL) → the page's title. */
export const pandasGuides = {
	'10min': '10 minutes to pandas',
	dsintro: 'Intro to data structures',
	basics: 'Essential basic functionality',
	io: 'IO tools (text, CSV, HDF5, …)',
	indexing: 'Indexing and selecting data',
	advanced: 'MultiIndex / advanced indexing',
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

/** The names a doc page covers in code: its member, and `agg` for an `aggregate` page. */
export function apiMembers(api: PandasApi): string[] {
	const m = apiMember(api);
	return m === 'aggregate' ? [m, 'agg'] : [m];
}

/** Modules whose functions aren't pandas calls (`np.where`, `plt.subplots`, `time.perf_counter`). */
const NOT_PANDAS = new Set([
	'np',
	'numpy',
	'plt',
	'matplotlib',
	'warnings',
	'time',
	'math',
	'json',
	'os',
	'io'
]);

/** Methods of Python file objects (`open("out.csv").read()`); pandas has none of these names. */
const FILE_METHODS = new Set(['read', 'readlines', 'write', 'close']);

/**
 * pandas functions and methods a Python snippet uses: `pd.read_csv(…)` → read_csv, `df.head()` →
 * head, `df.loc[…]` → loc, `.str.lower()` → lower. Used by the registry test to require a doc link for
 * each of them.
 */
export function usedMembers(code: string): string[] {
	const found = new Set<string>();
	const code1 = code.replace(/#.*$/gm, '').replace(/(['"])(?:\\.|(?!\1).)*\1/g, '""');
	for (const m of code1.matchAll(/(\bpd|\w+|\]|\))\.([A-Za-z_]\w*)\s*[([]/g))
		if (!NOT_PANDAS.has(m[1]) && !FILE_METHODS.has(m[2])) found.add(m[2]);
	for (const m of code1.matchAll(/\b\w+\.(dtypes|shape|columns|index|values)\b(?!\s*[([])/g))
		found.add(m[1]);
	return [...found].sort();
}
