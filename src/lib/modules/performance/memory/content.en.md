<script>
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

A DataFrame lives in RAM, and a table with millions of rows can fill it. Before you shrink anything,
measure. <DocLink api="DataFrame.info" /> prints a summary, and <DocLink api="DataFrame.memory_usage" /> gives the bytes per column. Both have a trap: by default
they count a text column as one pointer per row (8 bytes on a 64-bit machine, 4 in the
browser's Python) and ignore the text itself. Only
`deep=True` looks at the actual strings:

<PythonPanel code={examples.measure} />

- Every `float64` column costs 8 bytes per row: 837 rows × 8 = 6696 bytes. That holds for
  `temp_c`, `humidity_pct` and `co2_ppm`, with and without `deep`.
- Without `deep`, `module_id` and `taken_at` look as cheap as a number column: only their
  pointers are counted. With `deep=True` they cost several times as much, tens of kilobytes each:
  every row holds its own little text object. (The exact bytes depend on the Python build, so the
  panel here and Python on your machine print different numbers.)
- The `Index` is a `RangeIndex`, which only stores start, stop and step: well under 200 bytes, however
  long the table is.
- `info(memory_usage="deep")` reports the true total; plain `info()` reports less than half of it.
  That is the under-count.

The two text columns take three quarters of the table or more, although the numbers are what the
table is about. So that is where to start.

## Shrinking what you have

Four levers, from safest to most lossy:

- **Right type for dates.** `taken_at` as text costs tens of kilobytes.
  After <DocLink api="to_datetime" /> it is `datetime64` at 8 bytes per row: 6696 bytes.
- **`category` for repeated text.** `module_id` has five different values in 837 rows.
  A categorical stores each value once plus a small integer code per row (the module on
  categories explains how).
- **`float32` for floats.** Half the bytes, but a float32 has only about 7 significant
  digits. <DocLink api="DataFrame.astype" /> changes the values too, as you can see in the last line of the
  output below. Use it where the precision is fine, such as sensor readings that were never that
  exact.
- **Smaller integers.** See the next panel.

<PythonPanel code={examples.shrink} />

The total drops to about 21 KB, a quarter or less of what it was. `temp_c` and `humidity_pct` are 3348 bytes each now
(837 × 4). The price shows in the last line: the 20.7 you read from the file is
20.700000762939453 as a float32 (printed as a Python float). The error is far below what the sensor
measures, but it is an error, so `small["temp_c"].astype("float64") == 20.7` is no longer `True`. Check before you
convert.

A whole-number column can shrink without any loss. <DocLink api="to_numeric" /> with
`downcast="integer"` picks the smallest integer type that holds all values. `co2_ppm` is `float64`
only because one reading is missing; without it, the values are whole numbers:

<PythonPanel code={examples.downcast} />

`int16` holds -32,768 to 32,767, enough for CO2 in ppm, and a quarter of the bytes. With a gap the
column has to stay a float (or become the nullable `Int64`, which does not shrink as nicely).

## Reading less in the first place

The cheapest column is the one you never load. <DocLink api="read_csv" /> can skip columns
(`usecols`), set types while reading (`dtype`) and parse dates (`parse_dates`), so the large
version of the table never exists. See also <DocLink guide="enhancingperf" label="the pandas guide on performance" />.

<PythonPanel code={examples.readLess} />

The read-in table needs about 15 KB, and no `astype` step was necessary. If you
need all columns, `dtype` still saves memory.

<TryThis>

- In the first panel, replace `readings.memory_usage(deep=True)` by
  `readings["module_id"].memory_usage(deep=True)`. Which number do you get? It is larger than the
  table's `module_id` by exactly the `Index` bytes, because a Series counts its index too
  (`index=False` leaves it out).
- In the shrink panel, also convert `co2_ppm` with `astype("float32")`. The total goes down by another 3348
  bytes (837 × 4).
- Change `float32` to `float16`. `float(small["temp_c"].iloc[0])` prints
  20.703125 now: half the bytes again, but the error is visible.

</TryThis>

**Takeaway:** check `memory_usage(deep=True)` (or `info(memory_usage="deep")`), because without
`deep` text is under-counted. `float64` costs 8 bytes per row; text costs much more. Parse dates,
use `category` for repeated text, `downcast="integer"` for whole numbers and `float32` only where
the precision is fine. Best of all: skip columns with `usecols` and set types in `read_csv`.
