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

Every harvest in Selene gets a grade: A, B or C. How many harvests of each grade are there? You
could filter three times and count the rows, or you ask pandas once:
the method <DocLink api="Series.value_counts" /> counts how often each distinct value of a column occurs and
sorts the result, most frequent first.

<StepPlayer code={frames.grades} start="count" />

The result is a new Series, and it is built in a fixed way:

- The **index** holds the distinct values, `A`, `B`, `C`, and is named after the column (`grade`).
- The **values** are the counts. The Series itself is named `count`.
- The order is by count, highest first. Values with the same count keep the order in which they
  first appear in the column: pandas sorts stably.

Now in real pandas, with a second call that keeps the gaps:

<PythonPanel code={examples.grades} />

The first call prints `A` 7, `B` 5, `C` 2: 14 harvests, but the table has 15 rows. One harvest has
not been graded yet, and `value_counts` leaves missing values out by default. The second call,
with `dropna=False`, adds a row `NaN` with a count of 1. So the 15 rows are accounted for.

<TryThis>

- Add `normalize=True`. You get shares instead of counts: `A` is 0.5, because 7 of the 14 graded
  harvests got an A. The Series is now named `proportion`. Combine it with `dropna=False` and the
  gap counts too: `A` drops to 0.466667 (7 of 15).
- Add `ascending=True` to start with the rarest grade. `C` comes first.
- Try `value_counts()` on `plantings["module_id"]`. Three modules share a count of 2 (`ARI`, `KEP`,
  `PLA`). They come in the order of their first row in the table, not alphabetically.
- The methods <DocLink api="Series.nunique" /> and <DocLink api="Series.unique" /> answer smaller questions.
  `harvests["grade"].nunique()` is 3, the number of distinct grades (again without the missing one).
  `harvests["grade"].unique()` lists them in order of appearance, `nan` included.
- Read `crew.csv` and run `crew["role"].value_counts()`. Four roles for six people: `botanist` and
  `engineer` have 2 each, `commander` and `nutritionist` 1 each. Two counts are shared by two
  values each, and each tie keeps the order in which the roles first appear in `crew`. That order
  comes from the data, not from the roles: to list a tie alphabetically, sort the result by index
  too.

</TryThis>

## When the gaps are the answer

Sometimes the missing values are what you want to count. The `shipments` table has an `arrived`
date, and a shipment without one is still on its way:

<PythonPanel code={examples.arrived} />

The table has 8 shipments, but the plain `value_counts()` adds up to 5. The three that have not
arrived are silently missing. With `dropna=False` they show up as a row of their own, `NaN` with 3, and
as the largest count it comes first: more shipments are on the way than arrived on any single day.
The third call adds `normalize=True`. The shares add up to 1, and `NaN` is 0.375: three of eight
shipments are still outstanding. Without `dropna=False` the shares would be relative to the 5
that arrived and hide that.

<SqlCompare pair={sql.grades}>

`value_counts()` is `GROUP BY` plus `COUNT(*)`, sorted by the count. pandas leaves the harvest
without a grade out by default (`dropna=True`). `GROUP BY` doesn't: it puts all `NULL`s into a group
of their own, so without the `WHERE` line you get a fourth row with an empty grade and a count of 1.
In pandas the grades become the index of the result; in SQL they are an ordinary column.

</SqlCompare>

**Takeaway:** `value_counts()` turns a column into a frequency table: values in the index, counts
as values, most frequent first. Missing values are dropped unless you pass `dropna=False`, so
check that the counts add up to the number of rows.
