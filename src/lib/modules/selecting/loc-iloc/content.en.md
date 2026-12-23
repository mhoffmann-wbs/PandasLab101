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

A boolean mask picks rows by a condition. Sometimes you know _where_ the rows are instead: "the
rows labelled 5 to 11", "the first three rows", "the temperature of row 3". pandas has two
indexers for that, and they differ in one question: what does the number in the brackets mean?

- Indexing with <DocLink api="DataFrame.loc" /> works by **label**: the values of the index.
- Indexing with <DocLink api="DataFrame.iloc" /> works by **position**: 0 for the first row, 1 for the second,
  like a Python list.

On a fresh table the two look the same, because the labels are 0, 1, 2, … and match the positions.
The difference shows up after a filter, so start with the table of readings above 22 °C. Its labels
are 3 to 11 and 18 to 23: 15 rows, positions 0 to 14.

First by label: `.loc[5:11]` on the filtered table.

<StepPlayer code={frames.byLabel} start="loc" />

The slice runs from label 5 to label 11, and label 11 is **included**. It gives 7 rows. Now the
same numbers by position:

<StepPlayer code={frames.byPosition} start="iloc" />

`.iloc[5:11]` takes positions 5 to 10, and position 11 is **excluded**, exactly like
`mylist[5:11]`. It gives 6 rows, and they are different rows: the labels 3, 4, 5, 6, 7 fill the
positions 0 to 4, so position 5 is the row with label 8.

Rows and columns fit into one call, `df.loc[rows, columns]`: the first part selects rows, the
second columns, as a name, a list of names, or a slice of names.

<StepPlayer code={frames.rowsAndColumns} start="loc" />

Run all three in real pandas:

<PythonPanel code={examples.pick} />

The first table has the labels 5 to 11. The second starts at label 8 and ends at 19, jumping over the rows
the filter removed. The third has only two columns, and the rows 3 to 6.

Keep these rules apart:

| rule                        | `.loc`       | `.iloc`      |
| --------------------------- | ------------ | ------------ |
| selects by                  | label        | position     |
| slice `a:b`                 | includes `b` | excludes `b` |
| a missing label or position | `KeyError`   | `IndexError` |
| columns                     | by name      | by position  |

`.loc` also takes a mask for the rows, so rows and columns of a filter can be chosen together:
`readings.loc[readings["temp_c"] > 25, ["module_id", "temp_c"]]`.

<TryThis>

- On the filtered table, `hot.loc[0]` raises a `KeyError`: there is no label 0. `hot.iloc[0]` works
  and returns the first row, the one with label 3.
- `hot.loc[0:3]` doesn't fail, though. It returns one row (label 3). On a sorted index a slice
  needs no exact labels, it takes everything between the bounds.
- Print the last row with `readings.iloc[-1]`. Negative positions count from the end, as in lists.
- Select the first three rows and the first two columns with `readings.iloc[:3, :2]`.
- Run `readings.loc[readings["temp_c"] > 25, ["module_id", "temp_c"]]`. How many rows come back?

</TryThis>

## Lists, column slices and text labels

A label doesn't have to be a number, and you don't have to ask for a range. `.loc` takes three more
things:

- **A list of labels**: `readings.loc[[5, 2, 9]]` returns exactly these rows, **in the order of the
  list**. A label that doesn't exist makes the whole call fail with a `KeyError`.
- **A slice of column names**: `readings.loc[:, "taken_at":"humidity_pct"]`. The first `:` means all
  rows, and the column slice includes its end, like the row slice.
- **Text labels**: after <DocLink api="DataFrame.set_index" /> with `"module_id"`, the labels are the
  module ids, and `by_module.loc["KEP"]` gives every row with that label.

<PythonPanel code={examples.more} />

The first table has the rows 5, 2 and 9, in this order. The second has three columns, from
`taken_at` to `humidity_pct`, and no `reading_id`. The third has Kepler's six rows: an index may
repeat a label, and one label then selects all rows that carry it. Because `module_id` moved into
the index, it is no longer a column. `.loc["KEP"]` on a table with a unique index would give a
single row instead.

<SqlCompare pair={sql.slice}>

`iloc[5:11]` counts positions: from position 5 up to, but not including, 11. In SQL that is
`OFFSET 5` (skip five rows) and `LIMIT 6` (then take six). Positions only make sense in a fixed
order, so the query sorts by `reading_id` first. There is nothing like `loc` in SQL: without an
index you filter on a column with `WHERE`.

</SqlCompare>

**Takeaway:** `.loc` selects by label and includes the end of a slice, `.iloc` selects by position
and excludes it. After a filter the two no longer agree, so decide which one you mean.
