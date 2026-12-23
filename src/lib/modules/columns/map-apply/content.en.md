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

Harvests are graded `A`, `B` or `C`. For a quality score you want numbers: 3 points for an A, 2 for
a B, 1 for a C. That is a **lookup**: each value is swapped for another one from a table.

The method <DocLink api="Series.map" /> does exactly this with a dict: `harvests["grade"].map({"A": 3, "B": 2, "C": 1})`.
For every value, pandas looks up the key and returns the matching value.

<StepPlayer code={frames.grades} start="compute" />

Harvest 14 hasn't been graded yet, so its grade is `NaN`. `NaN` is not a key of the dict, and
**a value that is not a key becomes `NaN`**. That also forces the whole result to `float64`: an
`int64` column can't hold a missing value, so 3, 2, 1 turn into 3.0, 2.0, 1.0.

The general tool is <DocLink api="Series.apply" />: it calls a Python function **once per value**.
`harvests["kg"].apply(lambda kg: kg * 2)` works, and so does any function you write yourself, with
`if` and `else` and anything else Python allows.

<PythonPanel code={examples.grades} />

The first block shows the last four points: 2.0, 1.0, `NaN` for harvest 14, 3.0, and the dtype
`float64`. The second prints `True`: `apply` with `kg * 2` gives exactly what `harvests["kg"] * 2`
gives. The third block sorts each harvest into `small` (11) or `big` (4) with a function of your
own.

Because both versions agree, take the faster one. `apply` runs Python code row by row, so on large
tables it is much slower than a vectorised expression, which pandas runs in compiled code. Use
`apply` when there is no vectorised way, and use arithmetic, comparisons, `.str`, `map` or `where`
when there is. In the last example, the vectorised version is `np.where(harvests["kg"] > 10, "big", "small")`.

## A Series as lookup table

A dict is not the only lookup table. `map` also takes a Series and looks each value up in its
**index**. The `modules` table holds the floor area of every module. With `module_id` as the index,
the `area_m2` column becomes a lookup from module code to area.

<PythonPanel code={examples.lookup} />

Every one of the 30 readings finds its module, so `area_m2` has no gaps, and it is `float64` like the
column it came from. A code that is not in the index would give `NaN`, as with a dict. The last line
prints `True`: `map(area)` and `map(area.to_dict())` give the same result.

<TryThis>

- Leave out `"C"` from the dict: `harvests["grade"].map({"A": 3, "B": 2})`. Harvests 11 and 13 become
  `NaN` as well, so there are 3 missing values.
- Turn the grade into text: `harvests["grade"].map({"A": "excellent", "B": "good", "C": "fair"})`.
- Replace the dict by a function: `harvests["grade"].map(lambda g: g.lower())` raises an
  `AttributeError`, because the missing grade is a float. Which fix would you pick?
- Call <DocLink api="DataFrame.apply" /> with `axis=1` to run a function once per **row**:
  `harvests.apply(lambda row: row["kg"] * 2, axis=1)`. It equals `harvests["kg"] * 2` again, but it
  builds a Python object for every row, which is the slowest way to do it.

</TryThis>

<SqlCompare pair={sql.points}>

`map` with a dict is a `CASE` that compares one column with several values. Without an `ELSE`,
a value that isn't listed gets `NULL`, as `map` gives `NaN`: harvest 14 has no grade and no
points in both. There is no SQL counterpart to `apply` with your own Python function; there you
write the logic as an expression.

</SqlCompare>

**Takeaway:** `map` with a dict is a lookup, and a value without a key becomes `NaN`. `apply` calls
a function per value and works for anything, but whenever you can write the same thing with
vectorised code, do: the result is equal and the code is much faster.
