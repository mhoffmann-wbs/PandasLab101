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

The harvest log lists harvests in the order they were entered. The kitchen wants it by quality:
best grade first, and within a grade the biggest harvest first. That is two sort keys, and
the method <DocLink api="DataFrame.sort_values" /> takes them as a list.

```python
harvests.sort_values(["grade", "kg"], ascending=[True, False])
```

The first key, `grade`, decides the order. Only when two rows have the same grade does the second
key, `kg`, get a say. Every key has its own direction: `ascending=[True, False]` means grade A to
C, but kg from large to small. Pass a single `True` or `False` and it applies to all keys.

Step through it: the table, then the sort with the keys marked.

<StepPlayer code={frames.byGrade} start="sort" />

What to notice in the sorted table:

- The index travels with its rows. Row 9 (harvest 10, the biggest grade A) is now on top, still
  labelled 9. Sorting never renumbers anything.
- Harvest 14 has no grade yet, so `grade` is `NaN`. Missing values go to the **end**, whatever the
  direction. `na_position="first"` puts them at the top instead.

Now run it in real pandas:

<PythonPanel code={examples.byGrade} />

You get all 15 rows: seven grade A, five grade B, two grade C and the ungraded one last. Within
each grade the `kg` column falls from top to bottom.

One more thing about ties. With a single key such as `kg`, the two 8.4 kg harvests (4 and 11) tie.
pandas' default sort algorithm is not stable, so it may put tied rows in either order, and the
order can differ between machines. The step player flags such ties. If you want tied rows to keep
their original order, pass `kind="stable"`.

<TryThis>

- Add `na_position="first"`. Which row is on top now?
- Pass `ascending=False` once, without a list. Which harvest comes first, and where does the
  ungraded one end up?
- Sort by `kg` alone with `ascending=False, kind="stable"`. Which of the two 8.4 kg harvests, 4 or
  11, comes first? Why?

</TryThis>

<SqlCompare pair={sql.byGrade}>

Several keys with their own direction are `ORDER BY grade, kg DESC`. The harvest without a
grade is the catch: pandas puts `NaN` last in both directions, but the databases disagree on
where `NULL` goes. `NULLS LAST` makes it explicit in PostgreSQL and SQLite; MySQL doesn't know it, so
there `grade IS NULL` sorts first (false before true).

</SqlCompare>

**Takeaway:** `sort_values` takes a list of keys; the first decides and the next ones break ties.
Give each key its own `ascending`. `NaN` goes last (or first with `na_position`), the index
travels with the rows, and `kind="stable"` keeps tied rows in their original order.
