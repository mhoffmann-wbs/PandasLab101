// The teaching engine's data model: a small, pure-TS picture of pandas objects. Real pandas is the
// source of truth; `crosscheck.test.ts` compares every result with pandas in .venv.

/**
 * The dtypes the engine models. `str` is pandas 3's default string dtype; `object` appears where
 * pandas mixes types (a row of a DataFrame with str and number columns).
 */
export type Dtype = 'int64' | 'float64' | 'bool' | 'str' | 'object';

/** One value. `null` is missing: NaN in float64/str columns (pandas shows both as NaN). */
export type Value = number | string | boolean | null;

/**
 * An index label: a RangeIndex-like int index, str labels, and whatever values `value_counts` turns
 * into labels (bool, and NaN as `null` with `dropna=False`).
 */
export type Label = Value;

export interface Series {
	kind: 'series';
	name: string | null;
	/** The index's own name (`value_counts` names it after the counted column); absent is None. */
	indexName?: string | null;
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
