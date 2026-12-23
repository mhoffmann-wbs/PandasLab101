<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import SqlCompare from '#lib/editor/SqlCompare.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
	import sql from './sql.ts';
</script>

The two south-zone modules, Aristarchus (ARI) and Kepler (KEP), send their sensor logs as separate
files. Both have the same columns, so putting them into one table means one thing: stack one on top
of the other. That is what <DocLink api="concat" /> does. It is not a match on a key (that is
`merge`, the next module): `concat` stacks, `merge` matches.

```python
pd.concat([readings[readings["module_id"] == "ARI"], readings[readings["module_id"] == "KEP"]])
```

Here the two logs are the ARI and KEP rows of `readings`. Step through it: each input with its
filter, then the stacked result, with rows coloured by the table they came from.

<StepPlayer code={frames.south} start="concat" />

Three things to notice:

- 12 rows: ARI's six first, then Kepler's six. `concat` takes a **list** of tables and puts them in
  that order.
- The index labels are **kept**. ARI had the labels 18 to 23, KEP 12 to 17, so the result reads
  18 … 23, 12 … 17: not in order, and with other inputs a label could appear twice. Add
  `ignore_index=True` and the rows are renumbered 0 to 11.
- Columns are united **by name**, not by position. Here both tables have all six columns, so
  nothing is missing.

Now a realistic variant. Two late readings for 2041-03-14 07:00 arrive as a small new table, and
you append them to `readings`:

<PythonPanel code={examples.late} />

Here <DocLink api="DataFrame" /> builds the small table from a dictionary of columns. `readings` has 30
rows and `late` 2; the result has 32. Without `ignore_index=True` the new rows would keep their
labels 0 and 1, which `readings` already uses. With it they get 30 and 31, so the labels stay
unique. `co2_ppm` is a float column (a reading is missing), so the new integers are stored as
floats too.

<TryThis>

- Drop `ignore_index=True` from the call and print `both.tail(3)`. Which labels do the late rows
  have now?
- Stack two tables with different columns:
  `pd.concat([plantings.head(2), harvests.head(2)])` (load them with `pd.read_csv("plantings.csv")`
  and `pd.read_csv("harvests.csv")`). The result has 9 columns, the union of both. Where a table
  lacks a column, pandas fills `NaN`. Integer columns that get a `NaN` (`crop_id`, `plants`,
  `harvest_id`) become `float64`, because an `int64` column can't hold it.
- Keep only what both tables share: `pd.concat([plantings.head(2), harvests.head(2)], join="inner")`.
  The default is `join="outer"` (the union of the columns). Only `planting_id` is in both, so the result
  has 4 rows and 1 column, and no `NaN`.
- With `axis=1`, `concat` places tables side by side and aligns them by index **label**, not by a key:
  `pd.concat([plantings.head(3), harvests.head(2)], axis=1)` has 3 rows and 10 columns, and the third row
  has `NaN` in the harvest columns. Both tables have `planting_id`, so that column appears twice. For a match on a key, use `merge`.
- Which column do the two tables share, so it has no gaps and stays `int64`? Which labels does the
  result have?

</TryThis>

## Remember the source

Stacking throws away where a row came from, unless a column says so. Instead of a list,
pass <DocLink api="concat" /> a **dict** of tables, and its keys become an extra index level. `names=` labels the
levels:

<PythonPanel code={examples.keys} />

Things to notice:

- The index now has two levels: `source` (the dict key) and `row` (the old label from `readings`). The 12
  rows are the same as before, but no label can clash any more, because the source is part of it.
- `south.loc["KEP"]` picks all rows of one source: 6 rows, with the old labels 12 to 17.
  `south.loc[("KEP", 12)]` picks one row.
- `groupby(level="source")` groups by that level: ARI averages 27.27 °C, KEP 19.85 °C. ARI's mean
  includes the heater spike.

<SqlCompare pair={sql.south}>

`concat` is SQL's `UNION ALL`: all rows of the first query, then all rows of the second. Plain
`UNION` would also remove duplicate rows, which `concat` never does. SQL also needs both queries to
have matching column lists in the same order; pandas matches the columns by name and fills the gaps
with `NaN`. SQL has no index, so there are no labels to keep or renumber.

</SqlCompare>

**Takeaway:** `pd.concat([a, b])` stacks tables on top of each other. It matches columns by name,
fills missing ones with `NaN`, and keeps the index labels unless you pass `ignore_index=True`.
Use it for pieces of the same kind of data; to match rows by a key, use `merge`.
