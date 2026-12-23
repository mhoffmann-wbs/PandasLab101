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

A reading is suspicious when it is far from its own module's usual temperature. Comparing it with
the greenhouse-wide mean is unfair: Kepler is always cool, so every Kepler reading would look low.
You need each module's mean next to every reading, and then you subtract.

`groupby(...).mean()` cannot do that: it returns one row per group, five rows, and the readings are
gone. <DocLink api="api.typing.SeriesGroupBy.transform" /> computes the same group value but
returns it **for every row**: a result as long as the table, with the same index, in the original
row order.

```python
readings.assign(module_mean=readings.groupby("module_id")["temp_c"].transform("mean"))
```

Step through it: the groups, the column, and then the module's mean written back to each row.

<StepPlayer code={frames.deviation} start="transform" />

Three things to notice:

- The result has 30 values, one per reading, where `.mean()` gives 5. Every ARI row gets the same
  27.27, every KEP row 19.85. The rows are not reordered by group, so the result lines up with the
  table and can go straight into a new column with <DocLink api="DataFrame.assign" />.
- Plato's sensor dropped out at 06:20. That row has no `temp_c`, but it still gets Plato's mean
  (21.14, over its five valid readings): the missing value is skipped in the calculation, not in
  the result.
- The result is a Series named `temp_c`, like the column it came from. The function name is a
  string: `"mean"`, `"sum"`, `"max"`, `"size"` and so on.

Now in real pandas, computing each reading's deviation from its module mean:

<PythonPanel code={examples.deviation} />

`temp_c - module_mean` works row by row because both Series share the same index. The largest
deviation is the Aristarchus heater glitch at 06:50: 31.8 °C against a module mean of 27.27, so
+4.53. Plato's missing reading has a deviation of `NaN`, which sorts to the end.

<TryThis>

- Print `readings.groupby("module_id")["temp_c"].mean()` next to the `transform` result and compare
  lengths: 5 against 30.
- Sort ascending instead: which reading is furthest below its module's mean? Remember that `NaN`
  sorts last.
- Try `"max"`, `"median"` or `"size"` in place of `"mean"` and read the new column. `"size"` puts
  the number of rows of the module on every row.
- Divide instead of subtract: `readings["temp_c"] / module_mean` gives each reading relative to its
  module.

</TryThis>

## A share of the group total

`transform` is not only for means. With `"sum"` it puts each planting's total next to every one of
its harvests, and dividing by it gives the **share** of that harvest in its planting:

<PythonPanel code={examples.share} />

Planting 3 harvested 26.4 kg in three harvests: 9.6 kg is 0.364 of it, and each of the two 8.4 kg
harvests 0.318. The shares of one planting always add up to 1, which the last line checks: eight
plantings, eight times `1.0`. Plantings 5 and 6 were harvested once, so their single harvest has a
share of 1.0. The result keeps all 15 rows; `.sum()` per planting would have left eight.

<TryThis>

- Make a z-score, the deviation in units of the module's own spread:
  `(readings["temp_c"] - module_mean) / readings.groupby("module_id")["temp_c"].transform("std")`.
  Which reading has the highest one? It is the ARI glitch again, with 2.01.
- Repair the dropout: `readings["temp_c"].fillna(module_mean)` fills Plato's missing 06:20 reading
  with Plato's mean, 21.14. How many missing values are left?

</TryThis>

<SqlCompare pair={sql.deviation}>

`transform` is a window function: `AVG(temp_c) OVER (PARTITION BY module_id)` computes the module
mean and keeps every row. `GROUP BY module_id` would collapse the rows to one per module, just as
`.mean()` does. `AVG` skips `NULL` like `mean` skips `NaN`, and the `NULL` row still receives its
module's average.

</SqlCompare>

**Takeaway:** `groupby(...)[col].transform("mean")` computes a group value and returns it for every
row: same length, same index, original order. Use it when you want to compare each row with its own
group, and use `.mean()` when you want one row per group. The same works with `"sum"` to get a row's
share of its group.
