<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
</script>

The kg per planting and grade, as `groupby(["planting_id", "grade"])["kg"].sum()` gives it, is a
Series with a MultiIndex (<DocLink api="MultiIndex" />): long and narrow, 13 rows. For a report you
would rather have one row per planting and one column per grade. That is what <DocLink api="Series.unstack" /> does: it moves the **last index level** into the columns.

```python
harvests.groupby(["planting_id", "grade"])["kg"].sum().unstack()
```

Step through it. The first steps build the MultiIndex Series, the last one unstacks it:

<StepPlayer code={frames.unstack} start="reshape" />

Things to notice:

- The result is a DataFrame with 8 rows (the plantings) and 3 columns, `A`, `B` and `C`. The
  values of the moved level become the column labels, sorted. The columns are named `grade`, so
  the level name survives as the name of the column index.
- Only 13 of the 24 cells have a value. A combination that did not occur has no entry in the
  Series, so the cell is `NaN`: planting 1 never delivered a C. Because of the `NaN` the columns
  are `float64`, as they were before.
- Harvest 14 (no grade) is still not in the table. It was dropped by `groupby`, long before the
  reshape.

`NaN` for "nothing harvested" is not always what you want. `fill_value` fills the gaps while
unstacking:

```python
harvests.groupby(["planting_id", "grade"])["kg"].sum().unstack(fill_value=0)
```

<StepPlayer code={frames.fill} start="reshape" />

The gaps are now `0.0`; the columns stay `float64`, because the sums are floats. With
`size()` instead of `sum()` the same pattern makes a **count table**, and there the zeros are
integers:

<StepPlayer code={frames.count} start="reshape" />

Now the reverse. <DocLink api="DataFrame.stack" /> moves the column labels back into the index as a
new inner level, so a wide table becomes a long Series. Here the wide table comes from <DocLink api="DataFrame.pivot_table" /> (the previous module); it has the same shape as the
unstacked table above.

```python
harvests.pivot_table(index="planting_id", columns="grade", values="kg", aggfunc="sum").stack()
```

<StepPlayer code={frames.stack} start="reshape" />

Notice that the result has 24 rows, one per cell, **including the `NaN` cells**: stack does not
drop empty combinations. To get back exactly the 13 pairs that occurred, remove them with <DocLink api="Series.dropna" />: `.stack().dropna()`. The result is a Series again, with a
MultiIndex named `planting_id` and `grade`.

Now in real pandas:

<PythonPanel code={examples.roundtrip} />

`table.columns` shows the three labels and the name `grade`. `table.stack()` has 24 rows, and after
`dropna()` the 13 values of the original `per_grade` are back, in the same order.

<TryThis>

- Unstack another level: `per_grade.unstack(0)` (or `unstack("planting_id")`) puts the plantings
  into the columns. The result has 3 rows (the grades) and 8 columns.
- Unstack with `fill_value=0`, then `.sum()`: the column totals are A 45.5, B 85.9, C 13.3. The
  totals of the version with `NaN` are the same, because `sum` skips `NaN`.
- Count instead of summing: `harvests.groupby(["planting_id", "grade"]).size().unstack(fill_value=0)`.
  Planting 3 has 2 A harvests.
- `unstack` also works on a DataFrame with a MultiIndex, see <DocLink api="DataFrame.unstack" />:
  it adds the level as a new inner level of the column labels, so the columns become a MultiIndex.
- Unstack needs unique labels: `harvests.set_index(["planting_id", "grade"])["kg"].unstack()` raises
  `ValueError: Index contains duplicate entries, cannot reshape`, because planting 3 has two A harvests. After
  `groupby(...).sum()` each pair occurs once.
- Add the module as a third level (load `plantings` too): `harvests.merge(plantings, on="planting_id").groupby(["module_id", "planting_id", "grade"])["kg"].sum()`
  has 13 values. `unstack()` still moves only the last level (`grade`) and gives 8 rows with a two-level
  row index; `unstack("planting_id")` moves the middle one instead.

</TryThis>

## A flat table for the report

The unstacked table still has `planting_id` as its index and the name `grade` on the column index. To
hand it to someone as a plain table, with `planting_id` as a column,
call <DocLink api="DataFrame.reset_index" />. The name `grade` is left behind on the columns and prints in the header
line. Remove it with <DocLink api="DataFrame.rename_axis" /> and `columns=None`:

<PythonPanel code={examples.flat} />

Things to notice:

- After `reset_index()` the columns are `planting_id`, `A`, `B`, `C`, and the index is a plain 0 to 7. The
  name `grade` is still attached to the column index, and it prints at the start of the header line.
- `rename_axis(columns=None)` only removes that name. The values do not change, and nor does the
  order of the columns.
- The order of the two calls does not matter: `rename_axis(columns=None).reset_index()` gives the same table.

**Takeaway:** `unstack()` moves the last index level into the columns (sorted, named after the
level), `stack()` moves the columns back into an inner index level. A combination that never occurred
becomes `NaN` when unstacking; `fill_value` fills it. `stack()` keeps `NaN` cells, so use
`.dropna()` to get back only the combinations that occurred. For a flat report, add `reset_index()` and
`rename_axis(columns=None)`.
