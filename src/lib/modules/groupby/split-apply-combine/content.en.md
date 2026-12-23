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

Which grow module runs warmest? `readings["temp_c"].mean()` gives one number for the whole
greenhouse, but you want one number per module. That is the most common question in data work:
the same calculation, once for every group of rows.

pandas answers it in three moves, known as **split, apply, combine**:

1. **Split** the rows into groups by a key column: <DocLink api="DataFrame.groupby" />.
2. **Apply** a calculation to each group on its own, here the mean of `temp_c`.
3. **Combine** the results into one new table, one row per group.

```python
readings.groupby("module_id")["temp_c"].mean()
```

Step through it: the table, the split into groups, the column to compute, the mean per group.

<StepPlayer code={frames.mean} start="group" />

Three things to notice:

- `groupby` alone computes nothing. It only sorts the rows into groups (here five, one colour each)
  and waits for a calculation.
- The groups come out sorted by their key: ARI, COP, KEP, PLA, TYC. The key becomes the **index**
  of the result, named `module_id`, and the result is a Series named after the column, `temp_c`.
- Plato's sensor dropped out at 06:20. As with `Series.mean`, the missing value is skipped, so
  Plato's mean is over five readings: 21.14.

Now in real pandas:

<PythonPanel code={examples.mean} />

The first print shows what `groupby` returns: a `DataFrameGroupBy` object, not a table. Only the
mean, <DocLink api="api.typing.SeriesGroupBy.mean" />, turns it into numbers. Aristarchus is the warmest at
27.27 °C on average, Kepler the coolest at 19.85 °C.

<TryThis>

- Swap `.mean()` for `.max()` (<DocLink api="api.typing.SeriesGroupBy.max" />). Aristarchus peaks
  at 31.8 °C: the heater glitch at 06:50 that pulls its mean up.
- Sort the result: `by_module["temp_c"].mean().sort_values(ascending=False)`. After ARI and COP,
  which module comes third?
- Group another table: `harvests.groupby("grade")["kg"].sum()` (load it with
  `pd.read_csv("harvests.csv")`). Harvest 14 hasn't been graded yet, so its 1.9 kg are in no group.
  Add `dropna=False` to `groupby` and a `NaN` group appears.
- Try `by_module.mean()` without picking a column. pandas raises a `TypeError`: the mean would run
  on every column, and `taken_at` is text. <DocLink api="api.typing.DataFrameGroupBy.mean" /> with
  `numeric_only=True` skips the text columns.
- A preview of chapter 7: harvests belong to plantings, and plantings to modules. Load both tables
  and join them with <DocLink api="DataFrame.merge" />, then group by module:
  `harvests.merge(plantings, on="planting_id").groupby("module_id")["kg"].sum()`. Which module
  harvested the most, and how many kg?

</TryThis>

## A quick overview per group

`mean` gives one number. When you want to see a group's whole shape, ask for <DocLink api="Series.describe" />
on the grouped column. It runs eight statistics for every group at once and returns one row per
group:

<PythonPanel code={examples.describe} />

The columns are `count`, `mean`, `std`, `min`, the quartiles `25%`, `50%` and `75%`, and `max`.
Everything the module above computed one call at a time is in this table. Two things to read from
it: `count` is 5 for Plato, because the missing value is skipped again, and Aristarchus stands out.
Its maximum of 31.8 is far above the third quartile of 26.78, and its mean, 27.27, is pulled up
over its median of 26.55. That is the heater glitch again, visible without looking at a single row.

<SqlCompare pair={sql.mean}>

Split-apply-combine is SQL's `GROUP BY`: `AVG(temp_c)` runs once per `module_id`, and `AVG` skips
`NULL` just as `mean` skips `NaN`. pandas sorts the groups by default; SQL needs the `ORDER BY` to
promise an order. In pandas the key ends up in the index; in SQL it is an ordinary column of the
result.

</SqlCompare>

**Takeaway:** `df.groupby("key")["col"].mean()` splits the rows by `key`, computes the mean of
`col` in each group and combines the results into a Series indexed by the sorted keys. Missing
values are skipped, and rows with a missing key belong to no group. `describe()` per group is the quick overview of every group at once.
