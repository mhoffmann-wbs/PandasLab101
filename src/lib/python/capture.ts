// Running code like a notebook cell and handing back its results as data: the value of the last
// expression and every top-level variable the code assigns, each serialised by `_lab_capture`.
// The Python source below runs in the Pyodide worker and in `.venv` (python/testing.ts), so the
// browser and the tests see the same data. Missions compare these values (missions/compare.ts).

/** A cell value: missing (NaN, None, pd.NA, NaT) → null; datetimes as ISO text; ±inf as 'inf'/'-inf'. */
export type CellValue = string | number | boolean | null;

export interface CapturedColumn {
	/** Column or index level name; null when it has none. */
	name: string | null;
	dtype: string;
	values: CellValue[];
}

export type Captured =
	| {
			/** frame: a DataFrame; series: a Series (one column); array: an ndarray, Index, list… (one column). */
			kind: 'frame' | 'series' | 'array';
			type: string;
			columns: CapturedColumn[];
			/** The index levels (empty for an array). */
			index: CapturedColumn[];
			/** The number of rows; `values` hold at most CAPTURE_LIMIT of them. */
			rows: number;
	  }
	| { kind: 'scalar'; type: string; value: CellValue }
	| { kind: 'other'; type: string };

export interface CellRun {
	/** The last expression's value, or null if the code doesn't end with an expression (or it is None). */
	value: Captured | null;
	/** The source of that last expression. */
	expr: string | null;
	/** Top-level variables the code assigns (in order of their last assignment), captured. */
	vars: Record<string, Captured>;
	/**
	 * Names whose every assignment is `name = pd.read_csv("name.csv")`: they still hold the original
	 * table, so the teaching engine can step through an expression on them.
	 */
	pristine: string[];
}

export const CAPTURE_LIMIT = 5000;

/** What `_lab_run` returns: a CellRun, or the error (formatted like a notebook's traceback). */
export type CellResult = CellRun | { error: string; errorType: string };

/**
 * Defines `_lab_run(code, ns, display) -> JSON` (a CellResult) and `_lab_namespace(scope, fresh)`.
 * Errors come back as data, so tracebacks show only the cell's own frames.
 */
export const LAB_PY = String.raw`
import ast as _lab_ast
import json as _lab_json

_lab_scopes = {}

def _lab_namespace(scope, fresh=False):
    if fresh or scope not in _lab_scopes:
        _lab_scopes[scope] = {"__name__": "__main__", "__builtins__": __builtins__}
    return _lab_scopes[scope]

def _lab_cell(v):
    import datetime, math
    import numpy as np
    import pandas as pd
    if v is None:
        return None
    try:
        if pd.isna(v):
            return None
    except (TypeError, ValueError):
        pass
    if isinstance(v, (bool, np.bool_)):
        return bool(v)
    if isinstance(v, (int, np.integer)):
        return int(v)
    if isinstance(v, (float, np.floating)):
        f = float(v)
        return f if math.isfinite(f) else ("inf" if f > 0 else "-inf")
    if isinstance(v, str):
        return v
    if isinstance(v, (datetime.datetime, datetime.date, pd.Timestamp)):
        return v.isoformat()
    return str(v)

def _lab_name(n):
    if n is None:
        return None
    return n if isinstance(n, str) else str(n)

def _lab_column(name, values, dtype, limit):
    return {"name": _lab_name(name), "dtype": str(dtype),
            "values": [_lab_cell(v) for v in list(values[:limit])]}

def _lab_capture(obj, limit=${CAPTURE_LIMIT}):
    import numpy as np
    import pandas as pd
    kind = type(obj).__name__
    def index_of(ix):
        return [_lab_column(ix.names[i], ix.get_level_values(i), ix.get_level_values(i).dtype, limit)
                for i in range(ix.nlevels)]
    if isinstance(obj, pd.DataFrame):
        cols = [_lab_column(c, obj.iloc[:limit, i].tolist(), obj.dtypes.iloc[i], limit)
                for i, c in enumerate(obj.columns)]
        return {"kind": "frame", "type": kind, "columns": cols, "index": index_of(obj.index), "rows": len(obj)}
    if isinstance(obj, pd.Series):
        return {"kind": "series", "type": kind, "columns": [_lab_column(obj.name, obj.iloc[:limit].tolist(), obj.dtype, limit)],
                "index": index_of(obj.index), "rows": len(obj)}
    if isinstance(obj, (pd.Index, np.ndarray, pd.api.extensions.ExtensionArray, list, tuple)) and np.ndim(obj) == 1:
        values = list(obj[:limit])
        dtype = getattr(obj, "dtype", "object")
        return {"kind": "array", "type": kind, "columns": [_lab_column(getattr(obj, "name", None), values, dtype, limit)],
                "index": [], "rows": len(obj)}
    if obj is None or isinstance(obj, (str, bool, int, float, np.generic, pd.Timestamp, pd.Timedelta)) or obj is pd.NA or obj is pd.NaT:
        return {"kind": "scalar", "type": kind, "value": _lab_cell(obj)}
    return {"kind": "other", "type": kind}

def _lab_target_names(target):
    # The variable an assignment target writes to: x = …, x["col"] = …, x.attr = …, a, b = …
    if isinstance(target, _lab_ast.Name):
        return [target.id]
    if isinstance(target, (_lab_ast.Subscript, _lab_ast.Attribute)):
        return _lab_target_names(target.value)
    if isinstance(target, (_lab_ast.Tuple, _lab_ast.List)):
        return [n for t in target.elts for n in _lab_target_names(t)]
    if isinstance(target, _lab_ast.Starred):
        return _lab_target_names(target.value)
    return []

def _lab_is_read(name, value):
    # name = pd.read_csv("name.csv"), and nothing else
    return (isinstance(value, _lab_ast.Call) and isinstance(value.func, _lab_ast.Attribute)
            and value.func.attr == "read_csv" and len(value.args) == 1 and not value.keywords
            and isinstance(value.args[0], _lab_ast.Constant) and value.args[0].value == name + ".csv")

def _lab_error(e):
    # Like a notebook: the frames of the cell (with their source lines) and the exception.
    import traceback
    frames = [f for f in traceback.extract_tb(e.__traceback__) if f.filename == "<cell>"]
    head = "Traceback (most recent call last):\n" + "".join(traceback.format_list(frames)) if frames else ""
    return head + "".join(traceback.format_exception_only(type(e), e))

def _lab_run(code, ns, display=False):
    import linecache
    linecache.cache["<cell>"] = (len(code), None, code.splitlines(True), "<cell>")
    try:
        return _lab_cell_run(code, ns, display)
    except Exception as e:
        return _lab_json.dumps({"error": _lab_error(e), "errorType": type(e).__name__})

def _lab_cell_run(code, ns, display):
    tree = _lab_ast.parse(code, "<cell>")
    last = None
    if tree.body and isinstance(tree.body[-1], _lab_ast.Expr):
        last = tree.body.pop()
    assigned, impure = [], set()
    for node in _lab_ast.walk(tree):
        targets = []
        if isinstance(node, _lab_ast.Assign):
            targets = node.targets
        elif isinstance(node, (_lab_ast.AugAssign, _lab_ast.AnnAssign)):
            targets = [node.target]
        for t in targets:
            for n in _lab_target_names(t):
                if n in assigned:
                    assigned.remove(n)
                assigned.append(n)
                if not (isinstance(node, _lab_ast.Assign) and isinstance(t, _lab_ast.Name) and _lab_is_read(n, node.value)):
                    impure.add(n)
    # Only top-level statements count as "the variables of the cell"; names inside functions don't.
    top = set()
    for stmt in tree.body:
        if isinstance(stmt, (_lab_ast.Assign, _lab_ast.AugAssign, _lab_ast.AnnAssign)):
            for t in (stmt.targets if isinstance(stmt, _lab_ast.Assign) else [stmt.target]):
                top.update(_lab_target_names(t))
        elif isinstance(stmt, (_lab_ast.For, _lab_ast.With, _lab_ast.If, _lab_ast.While, _lab_ast.Try)):
            for node in _lab_ast.walk(stmt):
                if isinstance(node, (_lab_ast.Assign, _lab_ast.AugAssign, _lab_ast.AnnAssign)):
                    for t in (node.targets if isinstance(node, _lab_ast.Assign) else [node.target]):
                        top.update(_lab_target_names(t))
    exec(compile(tree, "<cell>", "exec"), ns)
    value, expr = None, None
    if last is not None:
        expr = _lab_ast.get_source_segment(code, last)
        value = eval(compile(_lab_ast.Expression(last.value), "<cell>", "eval"), ns)
        if display and value is not None:
            print(repr(value))
    out_vars = {}
    for n in assigned:
        if n in top and n in ns and not n.startswith("_"):
            c = _lab_capture(ns[n])
            if c["kind"] != "other":
                out_vars[n] = c
    pristine = [n for n in assigned if n in top and n not in impure]
    captured = _lab_capture(value) if value is not None else None
    if captured is not None and captured["kind"] == "other":
        captured = None
    return _lab_json.dumps({"value": captured, "expr": expr, "vars": out_vars, "pristine": pristine})
`;
