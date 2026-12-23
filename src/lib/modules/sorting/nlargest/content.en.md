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

The kitchen only wants the five biggest harvests. You could sort everything and cut the top off:
`harvests.sort_values("kg", ascending=False).head(5)`. <DocLink api="DataFrame.nlargest" /> says
what you mean in one call, and on big tables it is faster, because it does not have to order the
rest.

```python
harvests.nlargest(5, "kg")
```

The first argument is how many rows, the second the column that ranks them. Step through it:

<StepPlayer code={frames.top} start="nlargest" />

The rows come out largest first, and keep their index labels (5, 11, 2, 9, 0).
Its counterpart <DocLink api="DataFrame.nsmallest" /> gives the smallest rows, and <DocLink api="Series.nlargest" />
the same for a single column.

<PythonPanel code={examples.top} />

The second print confirms that `nlargest` and the long way round give the same table. The third
shows `nsmallest(3, "kg")`: harvests 2, 9 and 14.

Two details matter:

- **`NaN` comes last.** A row without a value in the ranking column comes after every row with one.
  It only turns up, at the end, if you ask for more rows than there are values.
- **Ties at the cut.** Harvests 4 and 11 both weigh 8.4 kg. `nlargest(5, "kg")` stops before them,
  but `nlargest(6, "kg")` cuts right through the tie. The `keep` argument decides: `"first"` (the
  default) takes the earlier row, 4; `"last"` takes the later one, 11; `"all"` keeps both, so you
  get 7 rows instead of 6.

The ranking column must be numeric (or a date). A text column raises a `TypeError`.

<TryThis>

- Run `harvests.nlargest(6, "kg")`, then add `keep="last"` and `keep="all"`. Which harvest is the
  sixth in each case, and how many rows do you get?
- Give a list of columns: `harvests.nlargest(6, ["kg", "harvest_id"])`. The second column breaks the
  tie, in the same direction as the first, so the larger `harvest_id` wins. Which harvest is the
  sixth now? With `keep="all"` you get 6 rows: no tie is left to keep.
- Try `harvests.nlargest(3, "grade")`. What does pandas say?
- Load the sensor readings with `readings = pd.read_csv("readings.csv")` and run
  `readings.nsmallest(3, "temp_c")`. Row 26 has no temperature: does it
  show up? Then try `readings.nlargest(29, "temp_c")` and `readings.nlargest(30, "temp_c")`: where is
  row 26?

</TryThis>

<SqlCompare pair={sql.top}>

`nlargest(5, "kg")` is `ORDER BY kg DESC LIMIT 5`. The second key, `harvest_id`, decides
ties the way `nlargest` does by default (`keep="first"`): the row that comes first wins. Without
it, the database may pick any of the tied rows.

</SqlCompare>

**Takeaway:** `nlargest(n, col)` and `nsmallest(n, col)` are "sort, then `head(n)`" in one call.
`NaN` never makes it into the top, and `keep` decides what happens when a tie runs across the cut.
