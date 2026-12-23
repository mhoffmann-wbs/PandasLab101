// The teaching engine's data model: a small, pure-TS picture of pandas objects. Real pandas is the
// source of truth; `crosscheck.test.ts` compares every result with pandas in .venv.

/**
 * The dtypes the engine models. `str` is pandas 3's default string dtype; `object` appears where
 * pandas mixes types (a row of a DataFrame with str and number columns).
 */
export type Dtype = 'int64' | 'float64' | 'bool' | 'str' | 'object' | 'category';

/** One value. `null` is missing: NaN in float64/str columns (pandas shows both as NaN). */
export type Value = number | string | boolean | null;

/**
 * An index label: a RangeIndex-like int index, str labels, and whatever values `value_counts` turns
 * into labels (bool, and NaN as `null` with `dropna=False`). A MultiIndex label is a tuple (an
 * array, one value per level); the index then carries `levels`.
 */
export type Label = Value | Value[];

/** One level of a MultiIndex (a groupby on several keys): its name and the dtype of its values. */
export interface Level {
	name: string | null;
	dtype: Dtype;
}

export interface Series {
	kind: 'series';
	name: string | null;
	/** The index's own name (`value_counts` names it after the counted column); absent is None. */
	indexName?: string | null;
	/** The index's dtype where it can't be told from the labels (a float key with whole values). */
	indexDtype?: Dtype;
	/** Present for a MultiIndex: the labels are tuples, one value per level. */
	levels?: Level[];
	dtype: Dtype;
	index: Label[];
	/** Stable row identity through every step (the row's position in the source table), for animation. */
	ids: number[];
	values: Value[];
}

export interface Column {
	name: string;
	dtype: Dtype;
	values: Value[];
}

export interface Frame {
	kind: 'frame';
	index: Label[];
	indexName?: string | null;
	indexDtype?: Dtype;
	levels?: Level[];
	/** The name of the column index (`pivot_table(columns="grade")` names it `grade`). */
	columnsName?: string | null;
	ids: number[];
	columns: Column[];
}

export interface Scalar {
	kind: 'scalar';
	dtype: Dtype;
	value: Value;
}

export type PdValue = Frame | Series | Scalar;

/** Byte offsets into the code, for highlighting. */
export interface Span {
	start: number;
	end: number;
}
