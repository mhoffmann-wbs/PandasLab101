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

The morning climate report wants three numbers per grow module: the mean temperature, the maximum
temperature and how many temperature readings there were. Three `groupby` calls glued together
would work, but there is a better way: <DocLink api="api.typing.DataFrameGroupBy.agg" /> computes
several aggregations in one call. With **named aggregation** you choose the name of every result
column yourself.

```python
readings.groupby("module_id").agg(mean_temp=("temp_c", "mean"), max_temp=("temp_c", "max"), readings=("temp_c", "count"))
```

Each keyword is the name of an output column. Its value is a tuple `(column, function)`: which
column to read and which aggregation to run on it, given as the function's name.

<StepPlayer code={frames.report} start="aggregate" />

Things to notice:

- The result is a **DataFrame**, not a Series: one column per keyword, in the order you wrote them.
  The group keys are its index, named `module_id`.
- The same column can feed several outputs (`temp_c` is used three times), and every output gets
  its own function.
- Plato's sensor dropped out at 06:20, so `count` gives 5 for PLA and 6 for everyone else.
  `count` skips missing values, just like `mean` and `max`.

Now in real pandas:

<PythonPanel code={examples.report} />

Two other forms do the same job with less naming. On one column, a list of function names gives
one result column per function, named after it: `by_module["temp_c"].agg(["mean", "max"])`
(<DocLink api="api.typing.SeriesGroupBy.agg" />). A dict maps each column to one function:
`by_module.agg({"temp_c": "mean", "co2_ppm": "max"})`. Named aggregation is usually the clearest,
because the result already carries the names the report needs.

<TryThis>

- Add a fourth output, `median_hum=("humidity_pct", "median")`. The outputs can read different
  columns. For ARI the median humidity is 74.15.
- Run `by_module["temp_c"].agg(["mean", "max"])`. The columns are called `mean` and `max`, after
  the functions.
- Run `by_module.agg({"temp_c": "mean", "co2_ppm": "max"})`. One function per column, and the
  columns keep the names `temp_c` and `co2_ppm`. For ARI the highest CO2 is 1026.0 ppm.
- Change `"count"` to `"size"` in `readings=`. PLA now shows 6: `size` counts rows, including the
  one with the missing temperature (see the next module).
- Point a keyword at a column that does not exist, such as `("nope", "mean")`. pandas raises a
  `KeyError`.

</TryThis>

<SqlCompare pair={sql.report}>

In SQL every aggregate is one more expression in the `SELECT` list, and the alias after `AS` plays
the role of the keyword. `COUNT(temp_c)` skips `NULL` just like `count` skips `NaN`, while
`COUNT(*)` would count every row. As before, `ORDER BY` is what promises the order that pandas
gives by default.

</SqlCompare>

**Takeaway:** `df.groupby("key").agg(name=("col", "func"), ...)` computes several aggregations at
once and returns a DataFrame indexed by the group keys, with one column per keyword. Lists and
dicts of functions work too, but named aggregation names the results as you want them.
