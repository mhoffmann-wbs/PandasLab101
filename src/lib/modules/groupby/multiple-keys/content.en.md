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

The kitchen wants to know, per planting, how many kg of each quality grade were harvested. One key
is not enough: `groupby("planting_id")` mixes the grades, `groupby("grade")` mixes the plantings.
Pass a **list of keys** and every combination that occurs becomes its own group.

```python
harvests.groupby(["planting_id", "grade"])["kg"].sum()
```

Step through it to the result:

<StepPlayer code={frames.sum} start="result" />

Four things to notice:

- Planting 1 with grade A is one group, planting 1 with grade B another. There are 13 groups, one
  per combination that **occurs**: planting 5 never delivered an A, so there is no row for it.
- The groups are sorted by the first key, then by the second: `planting_id`, then `grade`.
- The result has a **MultiIndex** (<DocLink api="MultiIndex" />): one index level per key. pandas
  prints a repeated outer label only once and leaves the cells below it blank. Planting 3 has two
  A harvests, 9.6 and 8.4 kg, and they add up to 18.0 in a single row.
- Harvest 14 (planting 8) has no grade yet. A missing key puts a row in no group, so its 1.9 kg are
  not in the result. Planting 8 only shows its graded 2.4 kg.

The keys are now index levels, not columns. Often you want them back as ordinary columns, to
filter, merge or export the result. There are two ways to get a flat table:

- Then <DocLink api="Series.reset_index" /> moves every index level back into a column and numbers the
  rows 0, 1, 2, and so on. The Series becomes a DataFrame.
- `as_index=False` in <DocLink api="DataFrame.groupby" /> does the same while grouping.

<StepPlayer code={frames.flat} start="result" />

Both give the same table: the columns `planting_id`, `grade` and `kg`, and a plain index 0 to 12.

Now in real pandas:

<PythonPanel code={examples.grades} />

The printed `index.names` are `['planting_id', 'grade']`: each level has a name, taken from its key.
The last print is the flat version, produced by `reset_index()`.

<TryThis>

- Select one group from the MultiIndex with a tuple: `per_grade.loc[(3, "A")]` gives 18.0. A single
  label, `per_grade.loc[3]`, gives all grades of planting 3 as a Series.
- Group with `as_index=False` and compare: `harvests.groupby(["planting_id", "grade"],
as_index=False)["kg"].sum()`. Is it equal to `per_grade.reset_index()`?
- Swap the keys: `groupby(["grade", "planting_id"])`. The groups are the same, but now sorted by
  grade first.
- Add `dropna=False` to `groupby`. A group `(8, NaN)` with 1.9 kg appears.

</TryThis>

## Spread one key across the columns

A table with a row for every combination is long. For a report you often want it wide: one row per
planting and one column per grade. That is a different topic, reshaping, covered in chapter 8; here
is a preview with <DocLink api="Series.unstack" />. It takes the innermost index level and turns its
values into columns:

<PythonPanel code={examples.wide} />

The outer level, `planting_id`, stays the index; the inner level, `grade`, becomes the columns `A`,
`B` and `C`. The table has 8 rows and 3 columns, which makes 24 cells for 13 groups. The 11
combinations that never occurred are `NaN`: planting 5, for example, delivered only a B.

<TryThis>

- Add `fill_value=0` to `unstack()`. Where did the `NaN` cells go?
- Name several results for two keys at once:
  `harvests.groupby(["planting_id", "grade"]).agg(total=("kg", "sum"), n=("kg", "size"))`. For
  planting 3 and grade A, what are the total and the count?

</TryThis>

<SqlCompare pair={sql.grades}>

`GROUP BY planting_id, grade` is the list of keys, and `SUM(kg)` the aggregation. SQL has no index,
so the keys are columns from the start, like `as_index=False` in pandas. The `WHERE` is needed for
the same result: SQL's `GROUP BY` keeps `NULL` as a group of its own, so without it there is an extra
row for planting 8 with grade `NULL`. pandas drops missing keys by default (`dropna=True`).

</SqlCompare>

**Takeaway:** `groupby(["a", "b"])` makes one group per combination of keys that occurs and
returns a result with a MultiIndex, sorted by `a`, then `b`. `reset_index()` or `as_index=False`
turns the keys back into columns, and `unstack()` spreads the last key across the columns. Rows with a missing key belong to no group.
