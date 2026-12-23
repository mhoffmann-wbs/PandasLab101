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

The kitchen wants the harvest log of the productive plantings only: those that have yielded more
than 15 kg in total. A row mask can't decide that. One harvest row of 9.6 kg doesn't know what the
rest of its planting has produced. The decision belongs to the whole group, and it applies to all
of the group's rows at once.

That is what <DocLink api="api.typing.DataFrameGroupBy.filter" /> is for. You give it a function;
pandas calls it once per group and hands it the group as a small DataFrame. If the function returns
`True`, the group's rows stay. If it returns `False`, they all go.

```python
harvests.groupby("planting_id").filter(lambda g: g["kg"].sum() > 15)
```

Step through it: the table, the split by planting, the test per group, the rows that remain.

<StepPlayer code={frames.big} start="groupfilter" />

Things to notice:

- The function runs once per planting, eight times, not once per row. Inside it, `g` is that
  planting's harvests with every column, so `g["kg"].sum()` is the planting's total.
- It must return a single `True` or `False`. Returning anything else, such as `len(g)`, raises a
  `TypeError`.
- The result is not one row per group. It is the original rows, with all columns, their original
  index labels and their original order. Here 7 of the 15 rows remain, from plantings 1, 3, 5 and 6.
- Rows of a planting stay or go together. Harvest 1 (9.6 kg) survives, because planting 3 totals
  26.4 kg. Harvest 5 (5.5 kg) goes, because planting 2 totals only 10.4 kg.

Now in real pandas:

<PythonPanel code={examples.big} />

The first print shows the totals per planting, the numbers the function compares with 15. Plantings
1 (27.4), 3 (26.4), 5 (41.0) and 6 (22.5) pass.

There is a second way to get the same rows: compute each row's group total with
`transform` (<DocLink api="api.typing.SeriesGroupBy.transform" />) and use it as an ordinary mask,
`harvests[harvests.groupby("planting_id")["kg"].transform("sum") > 15]`. `filter` says it in one
step; the mask is handy when you also want the total as a column.

<TryThis>

- Keep plantings that were harvested at least twice: `lambda g: len(g) >= 2`. Six plantings pass,
  13 rows. With `&gt;= 3`, only planting 3 is left.
- Change the threshold. At 10 kg six plantings pass (11 rows), at 25 kg three (6 rows). Planting 2
  has exactly 10.4 kg, so it is in at 10 and out at 15.
- Write the transform mask from above and compare the result with `big`: `.equals(big)` is `True`.
- Return a number instead of a bool, `lambda g: len(g)`, and read the `TypeError`.
- Find the plantings that still have an ungraded harvest: `lambda g: g["grade"].isna().any()`. You
  get harvests 8 and 14, both of planting 8: the filter returns all of a planting's rows, graded or
  not.
- Filter on the group mean instead of the sum: `lambda g: g["kg"].mean() > 12`. Only plantings 1, 5
  and 6 pass (4 rows). Planting 3 has 26.4 kg in total, but its mean is only 8.8.

</TryThis>

<SqlCompare pair={sql.big}>

In SQL the group test is `HAVING`, but `HAVING` alone would give one row per planting. To get the
harvest rows back, the subquery finds the plantings that pass (`GROUP BY planting_id HAVING
SUM(kg) > 15`) and the outer query selects every harvest of those plantings with `IN`. pandas does
both in one call; the `ORDER BY harvest_id` just matches pandas' original row order.

</SqlCompare>

**Takeaway:** `df.groupby("key").filter(func)` calls `func` once per group and keeps all rows of
the groups for which it returns `True`. The result has the original rows, columns, index and order;
use it when the keep-or-drop decision depends on the group as a whole.
