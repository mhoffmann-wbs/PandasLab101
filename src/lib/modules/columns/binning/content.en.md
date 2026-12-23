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

The crew doesn't want to read every temperature. They want to know whether a module is **cool**
(up to 20 °C), **ideal** (up to 25 °C) or **hot**. Sorting numbers into ranges like these is called
**binning**. With `apply` and an `if`/`elif` chain you could do it value by value, but pandas has a
function for it.

You give <DocLink api="cut" label="pd.cut" /> the **edges** of the bins, `[15, 20, 25, 35]`, and one label per bin.
Three bins need four edges, so the labels list is always one shorter than the edges.

<StepPlayer code={frames.bands} start="compute" />

Each bin is an interval that **includes its right edge but not its left one**: `(15, 20]`,
`(20, 25]`, `(25, 35]`. A reading of exactly 20.0 would count as `cool`, and Kepler's 20.1 is
already `ideal`. Plato's reading at 06:20 has no temperature, so its band is `NaN` too, and so is any
value outside all bins, below 15 or above 35.

<PythonPanel code={examples.bands} />

The first block shows Kepler's readings switching between `cool` and `ideal`, then two of
Aristarchus' `hot` ones. The dtype is `category`: a column that stores a small, fixed set of values
(chapter 10 explains how). The line `Categories (3, str): ['cool' < 'ideal' < 'hot']` tells you that
the categories have an **order**, the order of the bins, not the alphabet. That is why
`value_counts(sort=False)` lists them as cool, ideal, hot: 4, 17 and 8 readings. Together that's 29;
the 30th reading is the one without a temperature.

Without `labels`, pandas uses the intervals themselves as labels, as the last block shows: the first
readings are in `(20, 25]`.

<TryThis>

- Bin the module areas with `pd.cut(modules["area_m2"], bins=[0, 25, 40, 50])`. Kepler has exactly
  25.0 m², and that lands in `(0, 25]`. Add `right=False` and the bins become `[0, 25)`, `[25, 40)`,
  `[40, 50)`: now Kepler is in the middle bin.
- Narrow the bins to `bins=[20, 25, 30]`. Now 6 readings are `NaN`: the 4 cool ones, the 31.8 °C of the
  heater glitch and the reading without a temperature.
- Replace the labels with `labels=False`. You get the bin numbers 0, 1, 2 instead, and `float64`,
  because of the `NaN`.

</TryThis>

## Equal widths or equal counts

Instead of a list, you can pass a number: `pd.cut(harvests["kg"], 3)` splits the range from the
lightest to the heaviest harvest into three bins of the **same width**. Its
sibling <DocLink api="qcut" label="pd.qcut" /> picks the edges so that each bin holds the **same
number of values**: its edges are quantiles.

<PythonPanel code={examples.qcut} />

With equal widths, 12 of the 15 harvests land in the first bin, 2 in the second and 1 in the last.
The 41 kg harvest stretches the range so far that each bin is more than 13 kg wide. `qcut` puts 5
harvests in each bin, with edges at 5.3 and 8.8 kg. In both results the first edge sits slightly
below the smallest value (1.2 kg): pandas widens it a little so that the smallest harvest is inside
the first bin, which excludes its left edge.

<TryThis>

- Name the `qcut` bins: `pd.qcut(harvests["kg"], 3, labels=["small", "medium", "large"])`.

</TryThis>

<SqlCompare pair={sql.bands}>

In SQL, binning is a `CASE` with one `WHEN` per bin. Writing `temp_c > 15 AND temp_c <= 20` makes
the right edge inclusive, as in `pd.cut`. A temperature that matches no branch, and a `NULL`, gets
`NULL`, as pandas gives `NaN`.

</SqlCompare>

**Takeaway:** `pd.cut` sorts numbers into bins between the edges you give it, and each bin includes
its right edge. The result is an ordered `category`. Use `pd.qcut` when you want bins with the same
number of values rather than the same width.
