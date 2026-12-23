<script>
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

So far the data came from a CSV file. You can also build a Series or a DataFrame by hand, which is
handy for a small lookup table, a test or a quick experiment. The crew has just received three new
seed trays, so let's record them.

- A **Series** takes a list. pandas numbers the values 0, 1, 2, … unless you pass `index=` with one
  label per value. `name=` sets the name.
- A **DataFrame** takes a dict of lists: every key is a column name, every list the values of that
  column. All lists must have the same length, and each list becomes one Series.
- You never state a dtype. pandas **infers** it from the values of each column.

<PythonPanel code={examples.trays} />

The first print is <DocLink api="Series" /> without an index: labels 0, 1, 2, and dtype `int64`
because all values are whole numbers. The second gives the same values labels by crop name and a
name, `seeds`. Then <DocLink api="DataFrame" /> turns the dict into a table with three rows and
four columns, `(3, 4)`. Its <DocLink api="DataFrame.dtypes" /> show how pandas decides:

- `tray_id` and `seeds` hold only integers: `int64`.
- `crop` holds text: `str`. (That is new in pandas 3; older versions showed `object`.)
- `germ_rate` mixes floats with a `None`. The missing value becomes `NaN`, and since `NaN` is a
  float, the whole column is `float64`.

<TryThis>

- In the dict for `trays`, change the `60` of `"seeds"` to `None`. The column turns `float64` and the value shows as `NaN`: one
  gap changes the dtype of a whole integer column.
- Change `"basil"` to `7`. A column that mixes text and numbers falls back to `object`.
- Add a column `"extra": [1, 2]`. pandas refuses with `ValueError: All arrays must be of the same
length`.
- Look up a tray by crop: `by_crop["basil"]` gives `60`.

</TryThis>

## From a list of rows, and choosing the dtype

Often the data arrives row by row, one dict per tray, as a log or an API would deliver it. Pass that
list of dicts to <DocLink api="DataFrame" /> and the keys become the columns:

<PythonPanel code={examples.rows} />

The first tray has no `germ_rate` key. pandas doesn't mind: the column exists because other rows
have it, and the gap is `NaN`, so the column is `float64` again. The columns appear in the order in
which their keys show up first.

Inference is only a guess. `tray_id` came out as `int64`, but a tray number is a label, not
something to add up. <DocLink api="DataFrame.astype" /> takes a dict of column name to dtype and
returns a new table; after it `tray_id` is `str` and the other columns are unchanged. A column with
gaps is picky about the target: `trays["germ_rate"].astype("int64")` raises
`IntCastingNaNError`, because `NaN` has no integer form.

**Takeaway:** `pd.Series(list, index=…, name=…)` and `pd.DataFrame({"col": list, …})` build the two
structures. pandas infers one dtype per column: integers stay `int64`, a float or a `None` among
integers makes `float64`, text is `str`.
