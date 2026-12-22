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

At 06:50 the log says "ARI heater spiked to 31.8 C; reset". The reading is a false value: the
heater glitched, the module was never that warm. You don't want to delete the row, only to blank out
this one temperature.

The method <DocLink api="Series.mask" /> does that. `readings["temp_c"].mask(readings["temp_c"] > 30)` takes a
condition, a boolean mask as in the chapter on filtering, and replaces the values **where it is
`True`**. Everything else stays. The replacement is `NaN` unless you pass another value.

<StepPlayer code={frames.mask} start="compute" />

Unlike `df[mask]`, nothing is filtered out: the result has all 30 rows and the same index. Only
values changed.

The opposite is <DocLink api="Series.where" />: it keeps the values where the condition is `True` and
replaces the others. So `temp.where(temp <= 30)` gives the same result as `temp.mask(temp > 30)`.
Use whichever reads better: `mask` says what you remove, `where` says what you keep.

When you want to pick a value for both cases, use NumPy's `np.where(condition, a, b)`: where the
condition is `True` you get `a`, otherwise `b`. It returns a plain NumPy array, not a Series. Put it
into a table with `assign`, which takes the array row by row.

<PythonPanel code={examples.where} />

The first table shows rows 22 and 23 before and after: 26.8 stays, 31.8 becomes `NaN`. `where` with the opposite condition is identical (`True`), and the cleaned Series
has 2 missing values: the glitch, and Plato's sensor dropout from before.

The second block labels each reading with `np.where`. The type is `ndarray`. Row 23 is `warm`.
Row 26 is `ok` although its temperature is missing: `NaN > 25` is `False`, so it falls into the
"otherwise" branch. When missing values matter, handle them before you label.

<TryThis>

- Change the replacement: `temp.mask(temp > 30, 25.0)` writes 25.0 instead of `NaN`.
- Run `temp.where(temp > 30)` by itself. What is left, and what is the dtype?
- Label three cases with a nested call: `np.where(temp > 30, "glitch", np.where(temp > 25, "warm", "ok"))`.

</TryThis>

<SqlCompare pair={sql.clean}>

`mask` is a `CASE` expression: when the condition holds, put `NULL` there, otherwise keep the
value. The ARI glitch of 31.8 °C becomes `NULL`. Plato's dropout stays `NULL`, because `NULL > 30` is
not true and the `ELSE` branch keeps it. `np.where` with two labels would be
`CASE WHEN … THEN 'warm' ELSE 'ok' END`.

</SqlCompare>

**Takeaway:** `mask(cond)` replaces the values where `cond` is `True`, `where(cond)` keeps them. Both
return every row, with `NaN` as the default replacement. For a value in each case use `np.where`,
which returns an array.
