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

Kepler and Plato are the two modules lit by light pipes instead of LEDs. With what you know so far you would write `(readings["module_id"] == "KEP") | (readings["module_id"] == "PLA")`.
That works, but it grows with every value you add. Two methods cover the two most common cases
of such questions: "is the value one of these?" and "is the value within this range?"

The method <DocLink api="Series.isin" /> takes a list and gives `True` where the value appears in it:
`readings["module_id"].isin(["KEP", "PLA"])`. It is the same mask as the chain of `==` joined by
`|`, in one call.

<StepPlayer code={frames.isin} start="compute" />

The comparison step shows the whole list as one operation, and the filter keeps the 12 rows of
Kepler (labels 12 to 17) and Plato (24 to 29).

The method <DocLink api="Series.between" /> checks a range: `readings["temp_c"].between(21.8, 22.2)` is the
same as `(temp_c >= 21.8) & (temp_c <= 22.2)`. Both ends are **inclusive** by default.

<StepPlayer code={frames.between} start="compute" />

Plato's row with the missing temperature isn't among the results: a range check on `NaN` gives
`False`, like every comparison.

Now run both in real pandas:

<PythonPanel code={examples.pick} />

The first number is the count of rows in Kepler or Plato: 12. Then the first three of them. The
second table has 4 rows: Tycho's 21.8, 22.2 and 22.2 °C, and Plato's 21.9 °C. The readings of exactly
21.8 and 22.2 are in, because the ends count.

The keyword `inclusive` changes that. `"both"` is the default; `"left"` and `"right"` include only
one end; `"neither"` excludes both. With `inclusive="neither"` the same range keeps only the single
reading of 21.9 °C.

<TryThis>

- Select the readings of Copernicus and Aristarchus: `readings["module_id"].isin(["COP", "ARI"])`.
  How many rows?
- Negate a mask with `~`: `readings[~readings["module_id"].isin(["KEP", "PLA"])]` keeps the other
  three modules (18 rows).
- Try `inclusive="neither"`, `"left"` and `"right"` in the `between` call and count the rows
  with <DocLink api="Series.sum" />, as in `mild.sum()`. `"left"` keeps 2 rows, `"right"` 3.
- Combine both: `readings["module_id"].isin(["KEP", "PLA"]) & readings["temp_c"].between(20, 22)`
  needs no extra brackets, because each side is a method call. Which labels
  remain?
- Pass a plain string, `readings["module_id"].isin("KEP")`, and read the `TypeError`: `isin` wants a list.
- Load `harvests = pd.read_csv("harvests.csv")` and try `harvests[~harvests["kg"].between(1, 15)]`.
  Which two harvests fall outside the range?

</TryThis>

## Looking for NaN

Earlier you saw that a range check on `NaN` gives `False`, and a comparison with `==` never finds a `NaN`.
`isin` is the exception. If `NaN` is **in the list**, it matches the missing values:
`readings["temp_c"].isin([float("nan")])`. Where `==` says "unknown is never equal", `isin` asks
"is this value in my list", and `NaN` counts as a value you can list.

<PythonPanel code={examples.nan} />

The comparison with `==` finds 0 rows. The `isin` mask finds 1: Plato's reading at 06:20, label 26.
For a plain "is it missing?" <DocLink api="Series.isna" /> is the clearer choice, but `isin` is
handy when the list mixes real values and `NaN`, for example `isin([20.8, float("nan")])`.

<SqlCompare pair={sql.mild}>

`isin` is `IN` with a list, `between` is `BETWEEN … AND …`. Both include their limits, as
pandas' default `inclusive="both"` does: the readings at exactly 21.8 and 22.2 °C are in the
result.

</SqlCompare>

**Takeaway:** `isin([...])` replaces a chain of `==` with `|`, and `between(a, b)` replaces a pair
of `>=` and `<=` with `&`. Both return a boolean mask, both are `False` for `NaN`, and `between`
includes both ends unless you say `inclusive=`.
