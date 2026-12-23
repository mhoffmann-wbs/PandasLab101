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

Mission Control on Earth reads the greenhouse report in Fahrenheit. The conversion is
`°C × 1.8 + 32`. You could loop over the 30 readings and convert them one by one. In pandas you
write the formula once, with the column in it, and it is applied to every row.

`readings["temp_c"] * 1.8 + 32` multiplies each value by 1.8, then adds 32 to each result. The
result is a new Series with the same index as the table. Nothing is changed in `readings`.

<StepPlayer code={frames.fahrenheit} start="compute" />

Look at row 26 (Plato, 06:20). Its sensor dropped out, so `temp_c` is `NaN`. A missing value in
means a missing value out: `NaN * 1.8 + 32` is still `NaN`. The calculation neither fails nor skips
the row.

Two columns combine **row by row**, matched by index. The temperature range a crop likes is
`crops["temp_max_c"] - crops["temp_min_c"]`: for each row, the maximum minus the minimum of that
same row.

<StepPlayer code={frames.span} start="compute" />

Now run it in real pandas:

<PythonPanel code={examples.fahrenheit} />

The first block shows the Fahrenheit values for the first four rows, then the one for row 26: `nan`.
The second block is the range per crop: 6.0, 6.0, 7.0, 8.0 and a dtype of `float64`.

The `/` operator always gives `float64`, even when the division is exact. `plantings["plants"]` is
`int64`, but dividing it by 2 gives floats: 12.0, 15.0, 30.0. Use `//` if you want whole numbers.

The last print rounds the Fahrenheit values with <DocLink api="Series.round" />: `.round(1)` keeps
one decimal. 71.24 becomes 71.2 and 71.96 becomes 72.0. More about operators and alignment is in the
guide <DocLink guide="basics" />.

<TryThis>

- Convert to Kelvin: `readings["temp_c"] + 273.15`. What does row 26 give?
- Swap the two columns in the range: `crops["temp_min_c"] - crops["temp_max_c"]`. The same numbers
  appear, with a minus sign.
- Run `pd.Series([0.5, 1.5, 2.5, 3.5]).round()`. You get 0, 2, 2, 4, not 1, 2, 3, 4: NumPy rounds a
  tie to the nearest even number.
- Try `plantings["plants"] // 2`. Which dtype do you get?
- Convert CO2 from ppm to percent with `readings["co2_ppm"] / 10_000`. The first value is 0.0832, and
  row 16, Kepler's missing CO2, stays `NaN`.

</TryThis>

<SqlCompare pair={sql.fahrenheit}>

Column arithmetic is an expression after `SELECT`, computed for every row. A `NULL` gives `NULL`,
like `NaN` in pandas. Naming differs: pandas keeps the name `temp_c` on the result, an expression in SQL has no
proper name, so `AS` gives it one. One trap: in PostgreSQL and SQLite, dividing two
whole numbers cuts off the decimals, while pandas' `/` always gives a float.

</SqlCompare>

**Takeaway:** an arithmetic expression on a column is applied to every row at once. `NaN` stays
`NaN`, two columns are combined row by row, and `/` always returns floats.
