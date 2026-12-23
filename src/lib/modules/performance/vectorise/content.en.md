<script>
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Most pandas code is fast because it never loops in Python. When you write `df["temp_c"] * 1.8 + 32`,
pandas hands the whole column to compiled code, which does the arithmetic for all rows in one go.
A loop over rows does the opposite: it runs the Python interpreter once per row, and each of those
steps costs far more than the arithmetic itself. This is what the <DocLink guide="enhancingperf" label="enhancing performance guide" /> means by "vectorised".

Here is the same job, temperature in Fahrenheit for the 837 rows of `readings_week.csv`, done three
ways and timed with `perf_counter()`:

1. A `for` loop over <DocLink api="DataFrame.iterrows" />. It builds a whole `Series` for every row,
   then the loop body runs on it.
2. The method <DocLink api="DataFrame.apply" /> with `axis=1`. It looks like one call, but internally it calls
   your function once per row, so it is a loop too (compare `columns/map-apply`, where `apply` works
   on a single column).
3. One expression on the column. No loop in your code at all.

<PythonPanel code={examples.three} />

- All three give the same numbers: both `equals` checks print `True`. <DocLink api="Series.equals" />
  treats `NaN` in the same place as equal, which matters here, because two rows have a gap in
  `temp_c`. In every version `NaN * 1.8 + 32` simply stays `NaN`.
- The timings change from run to run and from machine to machine, so don't read much into the exact
  numbers. The order is what counts: `iterrows` is the slowest, `apply` is faster but still far from
  the vectorised line, which is the quickest by a wide margin. The ratio on the last line is usually far
  above 10.
- With 837 rows all of them feel instant. The gap is per row, so with a million rows the loop takes
  seconds to minutes where the column expression takes milliseconds.

A condition works the same way. Instead of an `if` inside the loop, compare the column: that gives a
column of `True`/`False`, which you can count with <DocLink api="Series.sum" /> or use to select rows.
For a choice between two values, `np.where(condition, a, b)` from NumPy is the vectorised `if/else`.

<PythonPanel code={examples.flag} />

- `df["temp_c"] > 24` is a boolean column, and `too_warm.sum()` counts the `True` values: 280. A
  `NaN` compares as `False`, so the rows with a gap are not counted.
- The method <DocLink api="DataFrame.itertuples" /> is a faster loop than `iterrows`, because each row is a
  light named tuple instead of a `Series`. It counts the same 280, but it is still a Python loop, so
  it stays well behind the column comparison.

Loops are not forbidden. For a handful of rows, or logic that really can't be written on whole columns,
`apply` or a loop is fine. But reach for a column expression first.

<TryThis>

- Change the formula to Kelvin (`temp_c + 273.15`) in all three versions. Do the `equals` checks stay
  `True`?
- Run the first panel a few times. Does the order of the three timings ever change?
- Use `np.where(df["temp_c"] > 24, "warm", "ok")` (after `import numpy as np`) and count the
  `"warm"` values with `.value_counts()`. How many `"ok"` are there, including the `NaN` rows?

</TryThis>

**Takeaway:** a loop or `apply(axis=1)` runs Python once per row; an expression on whole columns runs
compiled code once per column. Same result, far less time. Use `itertuples` rather than `iterrows`
when you must loop, and compare columns with `>`, `np.where` or masks instead of writing an `if`.
