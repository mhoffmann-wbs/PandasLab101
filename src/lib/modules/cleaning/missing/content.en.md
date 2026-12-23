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

Two readings in the greenhouse log have a gap. Plato's sensor dropped out at 06:20 and logged no
temperature and no humidity. Kepler's CO2 probe gave no value at 06:40. In the CSV these are empty
fields. When `read_csv` loads them, pandas marks each gap as **NaN** ("not a number"), the standard
marker for a missing value in a float column.

To see how many gaps each column has, ask every cell "are you missing?" with <DocLink api="DataFrame.isna" />, then add up the `True`s per column with `sum()`. Step through it:

<StepPlayer code={frames.count} start="reduce" />

Now run the same code in real pandas, plus a few more places where gaps show up:

<PythonPanel code={examples.missing} />

What the output shows:

- Three columns have exactly one gap each: `temp_c`, `humidity_pct` and `co2_ppm`. The rows
  behind them are reading 17 (Kepler, no CO2) and reading 27 (Plato, no temperature or humidity).
- `co2_ppm` holds whole numbers like 790, yet it is `float64`. NaN is a float, so a column with a
  gap becomes float. That is why you saw `823.0` in Plato's row.
- A text column can have gaps too. Harvest 14 has no grade, shown as `NaN` in the `str` column.
- `None` in a list becomes NaN in a float Series, so `pd.Series([1.0, None, 3.0])` has a NaN in the
  middle.
- `s == np.nan` is `False` everywhere, even for the gap. NaN is not equal to anything, not even to
  itself. So never test for missing with `==`; use `isna()` (the Series version
  is <DocLink api="Series.isna" />). Its opposite is `notna()`.
- The last table shows `<NA>`, not `NaN`. `astype("Int64")` gives a **nullable** integer column
  that keeps the whole numbers as integers and marks the gap with <DocLink api="NA" />.
  The <DocLink guide="missing_data" /> guide explains when pandas uses which marker.

<TryThis>

- Count the values that are present: `readings["temp_c"].notna().sum()`. It should be 29.
- Add up all the gaps in the table with `readings.isna().sum().sum()`.
- Run `(readings["temp_c"] == np.nan).sum()` and compare it with `readings["temp_c"].isna().sum()`.
  One of them is wrong. Which?
- Show only the rows that have a gap in `humidity_pct`.
- See the share of missing values per column with `readings.isna().mean().round(3)`. The three
  columns with a gap show 0.033 (1 of 30 readings), all others 0.0.

</TryThis>

<SqlCompare pair={sql.gaps}>

`isna()` is `IS NULL`. Don't write `= NULL`: comparing with `NULL` is never true, not even for
`NULL` itself, so `WHERE temp_c = NULL` returns no rows at all. Both queries find the same two
readings: Kepler at 06:40 without CO₂ and Plato at 06:20 without a temperature.

</SqlCompare>

**Takeaway:** a missing value is `NaN` (or `pd.NA` in nullable dtypes), and a gap turns an integer
column into float. It never equals anything, so test with `isna()` / `notna()`, and count gaps with
`isna().sum()`.
