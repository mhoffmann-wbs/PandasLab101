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

How many kilograms did each grow module yield? The harvest log has the `kg`, but it only knows the
`planting_id` of each harvest, not the module. The module lives in `plantings`. The answer is spread over two
tables, and both share one column: `planting_id`.

That is what <DocLink api="DataFrame.merge" /> does: it joins them. For every row of the left table it looks for the
rows of the right table with the same key and puts the columns side by side.

```python
harvests.merge(plantings, on="planting_id")
```

Step through it: the two tables, the key, the matching, the result.

<StepPlayer code={frames.harvests} start="match" />

Things to notice:

- The matching step counts the partners of every harvest. Each one has exactly one planting, because
  many harvests belong to one planting but a harvest belongs to only one (a **many-to-one** merge).
  So the result has as many rows as `harvests`: 15, in the order of the harvests.
- The columns are those of the left table, then the other columns of the right table: `crop_id`,
  `module_id`, `sown`, `plants`. The key `planting_id` appears only once.
- The index is new, 0 to 14. The index of the inputs doesn't survive a merge.
- Plantings 9 and 10 have no harvests yet, so they are in no result row. By default `merge` keeps
  only keys found on both sides. The next module shows how to change that.

Now the question, in real pandas:

<PythonPanel code={examples.per_module} />

With `module_id` next to `kg`, <DocLink api="DataFrame.groupby" /> and
followed by <DocLink api="api.typing.SeriesGroupBy.sum" /> answer it: Tycho's potatoes bring in 41.0 kg, Aristarchus
37.8 kg, Plato only 16.3 kg.

<TryThis>

- <DocLink api="merge" /> as a function does the same: `pd.merge(harvests, plantings, on="planting_id")`.
- Leave out `on=`. pandas then uses the columns both tables share, here only `planting_id`, and the
  result is identical. Explicit is safer: a new shared column would silently change the join.
- Chain a second merge to get the species: load `crops` with `pd.read_csv("crops.csv")` and merge on
  `crop_id`. The result still has 15 rows. Which species brought in the most kg?

</TryThis>

## Keys with different names

Often the key column has a different name on each side. The crew log stores the author as text
(`author`), while `crew` calls the same string `name`. Tell <DocLink api="DataFrame.merge" /> with
`left_on` and `right_on`:

<PythonPanel code={examples.names} />

Things to notice:

- The log has 6 entries and every author is in `crew`, so the result has 6 rows, in the order of the log.
- Both key columns stay: `author` and `name` hold the same text. Only with `on=` does pandas merge the
  two into one column. Drop one of them if you don't need both.
- Priya Nair wrote two entries and both get her row from `crew`: the many-to-one case from above.

<SqlCompare pair={sql.harvests}>

`merge` is `JOIN`, and `on=` is the `ON` condition. Both are inner by default: only rows with a partner
on both sides survive. SQL has to name the columns it wants, so the `SELECT` lists the harvest columns
and the other planting columns (the key only once, as pandas does). Without `ORDER BY` SQL promises no
row order; `merge` keeps the order of the left table.

</SqlCompare>

**Takeaway:** `left.merge(right, on="key")` attaches to every row of `left` the matching row of `right`.
The result has the left columns, then the other right columns, the key once, and a new index. Rows
without a partner on the other side are dropped by default. If the key columns have different names, use
`left_on=` and `right_on=`.
