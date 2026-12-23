<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
</script>

Every sensor reading of Selene Greenhouse has a temperature. Pick that one column out of the
`readings` table and you hold the basic building block of pandas: a **Series**. It is more than a
list of numbers. A Series has four parts:

- the **values**, here the temperatures,
- the **index**, one label per value. Without any other instruction pandas numbers the rows 0, 1,
  2, …,
- a **name**, here the name of the column it came from: `temp_c`,
- one **dtype** for all values. `temp_c` has decimals, so it is `float64`.

Step through it: the table, then the column that is picked out of it.

<StepPlayer code={frames.temp} />

The index travels with the values. That is the difference to a plain Python list: the values carry
their label with them, and operations on a Series line up by label, not by position.

Now run it in real pandas:

<PythonPanel code={examples.temp} />

The column comes out of the table with square brackets, `readings["temp_c"]`. Then the example
asks the Series for its parts:

- the first six rows, via <DocLink api="Series.head" />,
- the index, <DocLink api="Series.index" />: `RangeIndex(start=0, stop=30, step=1)`, the labels 0 to 29, stored
  as a start, a stop and a step rather than as 30 numbers,
- the dtype and name, <DocLink api="Series.dtype" /> and <DocLink api="Series.name" />: `float64` and `temp_c`,
- the values, <DocLink api="Series.values" />: the values alone, without labels (the first three),
- a single value looked up by its label with <DocLink api="Series.loc" />: label `3` is the fourth
  reading of Tycho, 22.2 °C. Label and position happen to be the same here, but they are two
  different things; chapter 2 comes back to that.

<TryThis>

- Look up label 26 with `temp.loc[26]`. It is Plato at 06:20, when its sensor dropped out, so you get
  `nan`: a missing value is a regular float.
- Compare `len(temp)` with `temp.count()`. <DocLink api="Series.count" /> counts only the values that
  are not missing: 30 rows, 29 values.
- Print `type(temp)` and then `type(readings)`. One is a Series, the other a DataFrame, the next
  module.
- Print `readings["co2_ppm"].dtype`. It is `float64`, although every CO₂ value in the file is a whole
  number. The one dropout, at label 16 (`readings["co2_ppm"].loc[16]` is `nan`), forces the whole
  column to floats.

</TryThis>

## A Series from a dict

You don't need a table to get a Series. A dict is one already: the keys become the index, the
values become the values. Here are three modules and their area in m², with the module id as label:

<PythonPanel code={examples.areas} />

The labels are text now, not 0, 1, 2. The index is a plain <DocLink api="Index" /> of `str`, not a
`RangeIndex`, and the order of the dict is kept. A lookup by label, `areas.loc["KEP"]`, gives
Kepler's 25.0. There is no `name` line in the output, because nobody set one.

**Takeaway:** a Series is values plus an index, a name and one dtype. Taking a column from a table
gives you a Series that keeps the table's index, and missing values stay in it as `NaN`.
