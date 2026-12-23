<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
</script>

Filtering and sorting leave the index labels where they were. That is useful: after
`harvests.nlargest(3, "kg")` you can still see that these rows were 5, 11 and 2 in the full table.
But sometimes you want a clean table with a fresh `0, 1, 2`, or the original order back. Two methods
do that.

The method <DocLink api="DataFrame.reset_index" /> throws the old labels away and numbers the rows again:

```python
harvests.nlargest(3, "kg").reset_index(drop=True)
```

<StepPlayer code={frames.fresh} start="reset_index" />

Without `drop=True` the old index is not lost but becomes a column, named `index`. That is handy
when the old labels mean something, and noise when they don't.

Its partner <DocLink api="DataFrame.sort_index" /> goes the other way: it orders the rows by their index
labels. Since the labels travelled with their rows, `sort_index()` restores the original order after
a `sort_values`.

On a `value_counts` result the index holds the counted values, so `sort_index` orders by them,
alphabetically here. <DocLink api="Series.sort_index" /> is the Series version:

```python
crew["role"].value_counts().sort_index()
```

<StepPlayer code={frames.counts} start="sort" />

Run both ideas in real pandas:

<PythonPanel code={examples.fresh} />

The first table has the index `0, 1, 2`. The second has the same rows plus an `index` column with
5, 11 and 2. In the third, `sort_index()` puts those rows back in the order 2, 5, 11. The last
print lists the roles alphabetically: botanist 2, commander 1, engineer 2, nutritionist 1.

<TryThis>

- Run `harvests.sort_values("kg").sort_index()`. Do you get the original order back? Compare it with
  `harvests`.
- Add `ascending=False` to `sort_index()` on the role counts. Which role is first?
- Print `harvests.sort_values("kg").head(3).reset_index(drop=True).index.tolist()`.
- A preview of the next chapter: `harvests.groupby("grade")["kg"].sum()` has the grades as its index.
  Add `.reset_index()`: how many columns does the result have, and what are they called?

</TryThis>

## The columns have an index too

A DataFrame has two axes, and the columns are labels just like the rows. `sort_index(axis=1)` orders
the columns by their names, which is handy for a table with many columns: you find a name by its
alphabet instead of by where the file happened to put it.

<PythonPanel code={examples.columns} />

The harvest columns are listed as `grade`, `harvest_id`, `harvested`, `kg`, `planting_id`:
alphabetical, where the file has `harvest_id`, `planting_id`, `harvested`, `kg`, `grade`. The values
do not move; every column keeps its own rows. With `ascending=False` the order is reversed.
Without `axis=1`, `sort_index` always sorts the rows.

**Takeaway:** `sort_index` orders by the labels (and restores the original order after a
`sort_values`), `reset_index(drop=True)` replaces them with a fresh `0, 1, 2, …`. Without
`drop=True` the old index becomes a column called `index`. With `axis=1` the same method
sorts the columns by name.
