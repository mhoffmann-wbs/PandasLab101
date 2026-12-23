<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import SqlCompare from '#lib/editor/SqlCompare.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
	import sql from './sql.ts';
</script>

Every grow module of the Selene Greenhouse should log six readings between 06:00 and 06:50. Did
every sensor deliver? Two methods count per group, and they answer different questions: <DocLink api="api.typing.DataFrameGroupBy.size" /> counts the **rows** of each group, whether or
not they hold missing values. <DocLink api="api.typing.DataFrameGroupBy.count" /> counts the
**values that are present**, column by column.

```python
readings.groupby("module_id").size()
readings.groupby("module_id").count()
```

First `size()`: one number per group.

<StepPlayer code={frames.size} start="aggregate" />

- Every module has 6 rows, so `size()` is 6 everywhere. It doesn't look at any column, which is why
  the result is a Series with the module as index and no name.
- It can't tell you about gaps: a row with a missing `temp_c` is still a row.

Now `count()`: one number per group and per column.

<StepPlayer code={frames.count} start="result" />

- The result is a DataFrame with one column for each non-key column: `reading_id`, `taken_at`,
  `temp_c`, `humidity_pct` and `co2_ppm`.
- Plato's sensor dropped out at 06:20: PLA has 5 for `temp_c` and `humidity_pct`. Kepler's CO2
  sensor missed 06:40: KEP has 5 for `co2_ppm`. Everything else is 6.

Where `count()` is lower than `size()`, values are missing. Now in real pandas:

<PythonPanel code={examples.sensors} />

Selecting a column first gives the Series flavour: <DocLink api="api.typing.SeriesGroupBy.count" /> counts one column only.

<TryThis>

- Count one column: `by_module["co2_ppm"].count()` is a Series named `co2_ppm`. Which module
  has 5?
- Ask for a table instead of a Series: `readings.groupby("module_id", as_index=False).size()`
  returns a DataFrame whose count column is called `size`.
- Missing keys: compare `harvests.groupby("grade").size()` with
  `harvests.groupby("grade", dropna=False).size()` (load the table with
  `pd.read_csv("harvests.csv")`). The ungraded harvest 14 forms its own `NaN` group with 1 row.

</TryThis>

<SqlCompare pair={sql.size}>

`COUNT(*)` is `size()`: it counts rows. `COUNT(temp_c)` is `count()` for that column: it skips
`NULL`, so Plato gets 5. With `as_index=False` the key stays a column, just as in SQL, and the
count column is called `size`.

</SqlCompare>

**Takeaway:** `size()` counts the rows per group, `count()` counts the non-missing values per
column. When the two differ, a value is missing: compare them to see which sensor didn't deliver.
