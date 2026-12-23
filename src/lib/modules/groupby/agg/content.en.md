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

## Your own function

The function in a tuple does not have to be a name from pandas. Any function that takes a Series and
returns one number works, so you can write the statistic you need. The climate team wants the
**spread** of each module, the highest minus the lowest temperature, to find sensors that swing:

<PythonPanel code={examples.spread} />

pandas calls the function once per group and hands it that group's `temp_c` as a Series, so
`s.max() - s.min()` is the spread of one module. Aristarchus stands out with 6.2 °C, because of the
heater glitch; every other module stays at 1.1 °C or less. Use a `lambda` for a one-liner, or a
`def` function if it needs a name or more lines.

<TryThis>

- Group the harvests by grade:
  `harvests.groupby("grade").agg(total=("kg", "sum"), n=("kg", "size"), biggest=("kg", "max"))`
  (load them with `pd.read_csv("harvests.csv")`). Grade A has 7 harvests and 45.5 kg in total, B has
  5 and 85.9, C has 2 and 13.3.
- Aggregate two columns with two functions: `by_module[["temp_c", "humidity_pct"]].agg(["mean", "std"])`.
  The columns are now a two-level index, `("temp_c", "mean")` and so on: 4 columns. Flatten it with
  `report.columns = ["_".join(c) for c in report.columns]` to get `temp_c_mean`, `temp_c_std`,
  `humidity_pct_mean` and `humidity_pct_std`.
- Put a lambda into a list, `by_module["temp_c"].agg(["mean", lambda s: s.max() - s.min()])`: the
  column gets the name `<lambda_0>`. In named aggregation you choose the name yourself.

</TryThis>

<SqlCompare pair={sql.report}>

In SQL every aggregate is one more expression in the `SELECT` list, and the alias after `AS` plays
the role of the keyword. `COUNT(temp_c)` skips `NULL` just like `count` skips `NaN`, while
`COUNT(*)` would count every row. As before, `ORDER BY` is what promises the order that pandas
gives by default.

</SqlCompare>

**Takeaway:** `df.groupby("key").agg(name=("col", "func"), ...)` computes several aggregations at
once and returns a DataFrame indexed by the group keys, with one column per keyword. Lists and
dicts of functions work too, but named aggregation names the results as you want them. The
function can be your own, too: it gets each group's column as a Series and returns one number.
