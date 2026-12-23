<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
	import SqlCompare from '#lib/editor/SqlCompare.svelte';
	import sql from './sql.ts';
</script>

Sorting tells you the order, but not the place. The botanists want a "place" column: 1 for the
biggest harvest, 2 for the next, and so on. <DocLink api="Series.rank" /> computes it, and
`ascending=False` makes the largest value place 1.

```python
harvests["kg"].rank(method="min", ascending=False)
```

The result is a new column next to the original one, in the original row order, so you can attach
it with <DocLink api="DataFrame.assign" />. Step through it: the table, then the new `place`
column.

<StepPlayer code={frames.place} start="compute" />

Harvests 4 and 11 both weigh 8.4 kg, so which place do they get? That is what `method` decides.
Here, ranking from the largest, with the two tied values at places 6 and 7:

| method                | the two 8.4s get | next value gets |
| --------------------- | ---------------- | --------------- |
| `"average"` (default) | 6.5 and 6.5      | 8               |
| `"min"`               | 6 and 6          | 8               |
| `"max"`               | 7 and 7          | 8               |
| `"dense"`             | 6 and 6          | 7               |
| `"first"`             | 6 and 7          | 8               |

`"min"` is the sports ranking: two silver medals, then bronze is skipped. `"dense"` does not skip
a place. `"first"` breaks the tie by order of appearance, so every place is given out once.

<PythonPanel code={examples.place} />

The table shows the eight biggest harvests by place; the two 8.4s are both 6, and the next is 8.
The last line prints `float64`: `rank` always returns floats, even with no ties, because
`"average"` can produce halves.

Missing values stay missing: `NaN` in, `NaN` out. If you want them ranked anyway, `na_option="top"`
puts them first, `na_option="bottom"` last. With `pct=True` you get the place as a share of the
rows (0 to 1, the percentile) instead of a count.

<TryThis>

- Remove `method="min"` and print the two 8.4 rows. Which place do they get?
- Try `method="dense"` and `method="first"`. What are the places of harvests 4 and 11?
- Rank the text column: `harvests["grade"].rank()`. What does harvest 14 get, and what do you get
  with `na_option="top"`?
- Use `kg.rank(pct=True)` and look at the biggest and the smallest harvest.

</TryThis>

## Places within a group

A place across the whole table is not always what you want. Which is the biggest harvest of each
planting? That needs a place that starts again at 1 for every planting. The grouping itself
(<DocLink api="DataFrame.groupby" />) is the topic of the next chapter; here it is a preview. The
only new thing is that `rank` runs inside each group:

<PythonPanel code={examples.inPlanting} />

The first table is planting 3 with its three harvests: 9.6 kg is place 1, and the two 8.4 kg
harvests, 4 and 11, get 2 and 3. They tie, and `method="first"` gives each a place of its own. The
second table keeps the rows with place 1: one harvest per planting, eight rows in all. With
`method="min"` a tie for first place would put two rows into this table; `"first"` always leaves
exactly one.

<TryThis>

- Change `method="first"` to `method="min"` and compare the places of planting 3. What do harvests
  4 and 11 get now?
- Use `ascending=True` and filter for place 1: you get the smallest harvest per planting. How many
  of the eight are harvest 14?

</TryThis>

<SqlCompare pair={sql.place}>

Ranking is a window function in SQL: `RANK() OVER (ORDER BY kg DESC)`. `RANK()` is
`method="min"`: harvests 4 and 11 both weigh 8.4 kg and share place 6, and the next one is 8.
`ROW_NUMBER()` is close to `method="first"`. pandas' default, `method="average"`, has no window
function.

</SqlCompare>

<SqlCompare pair={sql.dense}>

`DENSE_RANK()` is `method="dense"`: the two 8.4 kg harvests still share place 6, but the next
harvest gets 7, not 8. No place is skipped, so the places count the distinct weights. One difference
in type: SQL returns whole numbers, pandas returns `6.0`, `7.0`, … as floats, as every `rank` does.

</SqlCompare>

**Takeaway:** `rank` turns values into places, as floats and in the original row order. `method`
decides what tied values get, `ascending=False` makes the largest value first, and `NaN` stays `NaN`
unless you set `na_option`. Inside a `groupby`, the places start again
for every group.
