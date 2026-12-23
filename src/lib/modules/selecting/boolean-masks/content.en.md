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

The botanists want to know when a grow module ran warmer than 22 °C. In a spreadsheet you would
filter the temperature column. In pandas it takes two moves: ask every row a yes/no question, then
keep the rows that answered yes.

The question is a comparison: `readings["temp_c"] > 22`. pandas compares every value of the column
with 22 at once and gives back a Series of `True` and `False`, one per row, with the same index as
the table. Such a Series is a **boolean mask**. Put it in square brackets, `readings[mask]`, and
pandas keeps exactly the rows where the mask is `True`.

Step through it: the table, the comparison, the filter.

<StepPlayer code={frames.hot} start="compute" />

Two things to notice in the filter step:

- The index keeps its labels. After label 11 comes 18: rows 12 to 17 (Kepler, the coolest module)
  didn't pass. A filter never renumbers the rows.
- Row 26 is Plato at 06:20, when its sensor dropped out, so `temp_c` is `NaN`. A missing value is
  never greater than 22: the mask says `False` and the row is gone, without a warning.

Now run the same code in real pandas:

<PythonPanel code={examples.hot} />

The first print shows the mask itself, the first 8 values via <DocLink api="Series.head" />: dtype
`bool`, named after the column it came from. The second shows the 15 rows that passed: Tycho from
06:30 on, all of Copernicus and all of Aristarchus.

<TryThis>

- Change `22` to `25`. Which modules are left?
- Add `print(hot.sum())`. <DocLink api="Series.sum" /> counts `True` as 1, so you get the number of
  rows that pass.
- Filter the other way round: `readings[readings["temp_c"] <= 22]`. Do both results together make
  all 30 rows? Which row is missing, and why?
- Masks work on text too: `readings[readings["module_id"] == "PLA"]` gives Plato's six readings.

</TryThis>

## Text and gaps

A comparison with `==` works on text exactly like `>` on numbers: `readings["module_id"] == "KEP"` is
`True` for Kepler's six readings. Kepler also has a gap: at 06:40 its CO₂ sensor wrote nothing.
You can't find a gap with `==`, because `NaN` isn't equal to anything, not even to itself. Ask
with <DocLink api="Series.isna" /> instead, or with <DocLink api="Series.notna" /> for the
opposite. Both return a mask.

<PythonPanel code={examples.text} />

The first print is Kepler's CO₂ column: five whole numbers and one `NaN`. The column is
`float64`, although the numbers are whole, because `NaN` is a float and one gap makes the whole
column float. The second print filters with `isna()` and finds exactly that reading, label 16.
The last number counts the readings that have a CO₂ value: 29 of 30.

<TryThis>

- Try `readings[readings["co2_ppm"] == float("nan")]`. How many rows come back? Why?

</TryThis>

<SqlCompare pair={sql.hot}>

The mask becomes the `WHERE` clause: SQL also asks every row the question and keeps the rows that
answer yes. Plato's dropout behaves the same way. `NULL > 22` is neither true nor false but
unknown, and `WHERE` keeps only true rows, so you get the same 15 rows. There is no index in SQL:
`reading_id` is an ordinary column, and without `ORDER BY` the database doesn't promise any order.

</SqlCompare>

**Takeaway:** a comparison on a column gives a boolean mask, and `df[mask]` keeps the rows where it
is `True`. The index stays as it was, and a row with `NaN` fails every comparison except `!=`.
