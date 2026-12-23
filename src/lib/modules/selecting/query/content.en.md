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

A mask expression repeats the table name for every column: `readings[(readings["temp_c"] > 25) &
(readings["humidity_pct"] < 70)]`. <DocLink api="DataFrame.query" /> lets you write the condition
as a string instead, and inside the string the **column names stand on their own**:
`readings.query("temp_c > 25 and humidity_pct < 70")`.

The string is a small expression language that pandas evaluates against the columns. Step
through it. The two comparisons are drawn inside the string, then the logic combines them.

<StepPlayer code={frames.hotDry} start="compute" />

You get the same table you would get from the mask version: the same rows, the original index
labels. `query` is a shorthand for the filtering, not a different kind of result.

Run it in real pandas:

<PythonPanel code={examples.query} />

Two rows are hot and dry: labels 9 and 10, Copernicus at 06:30 and 06:40. The second line
compares two spellings of "not warmer than 22 °C", and it shows a trap that is the same as in a
mask. `not temp_c > 22` keeps 15 rows, `temp_c <= 22` only 14. The missing temperature of the
Plato row makes `temp_c > 22` `False`, and `not` turns that into `True`, so the row comes along. If
you want to exclude missing values, say so, for example with a separate `temp_c.notna()` mask.

What differs from a mask expression:

- **Words work.** `and`, `or` and `not` are allowed in the string. Because the whole string is
  read by pandas, not by Python, they don't hit the "truth value of a Series" problem.
- **`&` and `|` bind like `and` and `or`.** `"temp_c > 25 & humidity_pct < 70"` needs no extra
  brackets, unlike a plain mask expression.
- **Lists mean `isin`.** `module_id in ["KEP", "PLA"]` is the same as `module_id.isin(["KEP", "PLA"])`
  (<DocLink api="Series.isin" />), and `==` with a list means the same. `not in` and `!=` with a
  list invert it.
- **Chained comparisons work.** `20 < temp_c < 21.5` is the range check, with no `&`.
- **Quotes.** The query is one string, so text values need the other kind of quote:
  `'module_id == "KEP"'`.
- **A name that isn't a column** is an `UndefinedVariableError`, a typo like `temp > 22` shows up
  at once.

`query` can also see variables of your program: write `@limit` in the string and pandas reads the
Python variable `limit`. The step player can't draw that, so try it in the panel.

<TryThis>

- Replace `and` by `&`: `readings.query("temp_c > 25 & humidity_pct < 70")`. Is the result the
  same?
- Choose two modules with `readings.query('module_id in ["KEP", "PLA"]')`. How many rows?
- Use a range: `readings.query("20 < temp_c < 21.5")`. Which labels come back?
- Set `limit = 25` first, then run `readings.query("temp_c > @limit")`. How many rows?
- Try `readings.query("temp > 22")` and read the error.

</TryThis>

## Thresholds in variables

A second table shows what `@` is for. Each crop has a temperature range it tolerates, in `crops`:
`temp_min_c` and `temp_max_c`. The botanists plan a day that swings between 20 and 25 °C. A crop
fits if its minimum is at most 20 and its maximum at least 25, so the whole swing lies inside what it
tolerates. Keep the two numbers in variables and the query string stays the same when the plan
changes:

<PythonPanel code={examples.crops} />

Four crops fit: soybean, strawberry, basil and the dwarf tomato (labels 4 to 7). The last line is
`True`: the version with `@low` and `@high` returns the same table as the one with the numbers
written into the string. The string doesn't change when you change `low` and `high`, only the two
numbers above it do.

<TryThis>

- Set `low, high = 18, 22` and run the query again. Which crops are left?

</TryThis>

<SqlCompare pair={sql.hotDry}>

The string you pass to `query` reads almost like a `WHERE` clause: column names without
`readings[...]`, and `and` instead of `&`. Both return the two Copernicus readings from 06:30 and
06:40. One difference in writing: SQL compares with a single `=`, `query` with `==`, as in Python.

</SqlCompare>

**Takeaway:** `df.query("...")` filters with a string in which columns are named directly and
`and`, `or`, `not`, `in` and chained comparisons work. It gives the same rows as a mask, including
the way `NaN` fails comparisons and passes `not`.
