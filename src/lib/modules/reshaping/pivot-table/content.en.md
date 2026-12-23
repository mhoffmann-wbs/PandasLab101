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

You want a table of the kilograms harvested per planting, with one column per quality grade. The
previous module's `pivot` cannot do it: planting 3 has two A harvests, and `pivot` raises a
`ValueError` for a pair that occurs twice. <DocLink api="DataFrame.pivot_table" /> is `pivot` that
aggregates: it first combines all rows of the same (index, column) pair with `aggfunc`, then
spreads the result.

```python
harvests.pivot_table(index="planting_id", columns="grade", values="kg", aggfunc="sum")
```

Step through it. The rows are grouped by the pair (`planting_id`, `grade`), `kg` is summed per
pair, and the second index level `grade` is moved into the columns.

<StepPlayer code={frames.kg} start="reshape" />

Things to notice:

- Planting 3 now has `18.0` under `A`: the two A harvests, 9.6 and 8.4 kg, were summed. The
  default `aggfunc` is `"mean"`, so without `aggfunc="sum"` the same cell would say `9.0`. Say
  which one you mean.
- Pairs that never happened are `NaN`: planting 1 has no C harvest. Because of the `NaN`, all
  columns are `float64`.
- The harvest without a grade (harvest 14, planting 8, 1.9 kg) is gone. A `NaN` key is dropped,
  as in `groupby`, so the table adds up to 144.7 kg and not to the 146.6 kg in `harvests`.
- `pivot_table` is the same as `harvests.groupby(["planting_id", "grade"])["kg"].sum().unstack()`:
  a `groupby` on two keys, then `unstack` for the second one. Use whichever you find easier to
  read.

A cell that was never filled is not the same as a cell that is zero. If zero is the honest answer,
say so with `fill_value`:

```python
harvests.pivot_table(index="planting_id", columns="grade", values="kg", aggfunc="sum", fill_value=0)
```

<StepPlayer code={frames.filled} start="reshape" />

Now in real pandas, together with <DocLink api="crosstab" />, which counts how often each pair
occurs:

<PythonPanel code={examples.kg} />

The `NaN` cells have become `0.0` and the columns are still `float64`, because the sums are
decimals. `pd.crosstab(harvests["planting_id"], harvests["grade"])` takes the two columns
themselves instead of a table and counts the pairs: an `int64` table with `0` where a pair never
happened. It also leaves out the harvest without a grade. Read the tables with <DocLink api="read_csv" /> first, as in the panel above.

<TryThis>

- Remove `aggfunc="sum"` and look at planting 3, grade A: the mean is `9.0`.
- Count instead of sum: `values="harvest_id", aggfunc="count", fill_value=0` gives the same table
  as `crosstab`, again `int64`.
- Per module instead of per planting:
  `harvests.merge(plantings, on="planting_id").pivot_table(index="module_id", columns="grade", values="kg", aggfunc="sum", fill_value=0)`
  has five rows; Tycho (`TYC`) has only B, 41.0 kg.
- Add `margins=True` for an `All` row and column. The grand total is 144.7.

</TryThis>

## Several numbers per cell

`aggfunc` also takes a **list**. Merge the harvests with their plantings and ask for the sum, the count and the
largest harvest per module in one table:

<PythonPanel code={examples.stats} />

Things to notice:

- The columns are a **MultiIndex** with two levels: the function on top (`sum`, `count`, `max`), the
  value column `kg` below. A column list of several functions always adds the function as a level.
- `stats["count"]` picks one function and returns a table with the column `kg`; `stats[("sum", "kg")]`
  picks one column as a Series.
- Without `columns="grade"` the harvest without a grade is not dropped: the five sums add up to 146.6
  kg, the whole harvest, and `count` counts 15 harvests.

<TryThis>

- Use a dict to give every column its own function:
  `values=["kg", "plants"], aggfunc={"kg": "sum", "plants": "max"}` has the columns `kg` and `plants`
  and no extra level.
- Name the totals row and column with `margins=True, margins_name="total"` instead of `All`.
- Use two row keys, `index=["module_id", "planting_id"]`, together with `columns="grade"` and
  `fill_value=0`: 8 rows, one per planting, with the module as the outer row level.
- Show shares instead of counts: `pd.crosstab(merged["module_id"], merged["grade"], normalize="index")`
  makes every row add up to 1. Tycho has 1.0 under `B`.

</TryThis>

<SqlCompare pair={sql.kg}>

SQL has no pivot keyword that all databases share. The portable form is **conditional
aggregation**: one `SUM(CASE WHEN … END)` per column, and `GROUP BY` on the index. A `CASE` without
`ELSE` gives `NULL`, which `SUM` skips, so a pair that never happened is `NULL` just as pandas has
`NaN`. The difference is that the columns are fixed in the query: you must know the grades in
advance, while `pivot_table` finds them in the data.

</SqlCompare>

**Takeaway:** `pivot_table` is `pivot` plus an aggregation, so duplicate pairs are fine. Name the
`aggfunc` (the default is `"mean"`), expect `NaN` for pairs that never happened and set
`fill_value` when zero is the right answer. Rows with a `NaN` key are dropped. For plain counts of
pairs, `crosstab` is the shortcut.
