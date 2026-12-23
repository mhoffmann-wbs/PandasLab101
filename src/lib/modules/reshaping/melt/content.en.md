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

The rota is easy to read for a human: one row per crew member, one column per weekday, and the cell
holds the module that person tends (empty = day off). It is hard to analyse, though. "How many
shifts does each module get?" has no single column to count, because the module codes are spread
over seven columns. This is a **wide** table. Analysis wants a **long** one, with one row per crew
member and day. <DocLink api="DataFrame.melt" /> does that:

```python
rota.melt(id_vars=["crew_id", "shift"], var_name="day", value_name="module_id")
```

- `id_vars` are the columns that stay as they are and are repeated on every new row.
- All other columns are "melted": their **names** go into one new column (`var_name="day"`) and
  their **values** into another (`value_name="module_id"`).

Step through it and watch the reshape step:

<StepPlayer code={frames.long} start="reshape" />

Things to notice:

- melt goes column by column: first all five `mon` rows, then all five `tue` rows, and so on. Rows
  are not grouped by crew member.
- The result has 35 rows: 5 crew rows times 7 day columns. The 5 x 9 table became 35 x 4.
- The days off did not disappear. They are rows with `NaN` in `module_id`, 10 of them.
- The index is a fresh `RangeIndex` from 0 to 34; the old index is not kept.
- If you leave out `var_name` and `value_name`, the new columns are called `variable` and `value`.
  Name them yourself; `day` and `module_id` say what they contain.

Rows with `NaN` are not shifts, so drop them with <DocLink api="DataFrame.dropna" />:

<StepPlayer code={frames.shifts} start="reshape" />

25 rows are left, one per actual shift. Their index has gaps (0, 1, 3, 4, ...), because `dropna`
keeps the original labels.

If only some columns should be melted, name them with `value_vars`. Then every column that is in
neither list is dropped:

```python
rota.melt(id_vars="crew_id", value_vars=["mon", "tue"])
```

This gives 10 rows (5 crew rows times 2 days) and the columns `crew_id`, `variable` and `value`.

Now in real pandas:

<PythonPanel code={examples.week} />

The rota is `(5, 9)`, the long table `(35, 4)`, and after `dropna` there are `(25, 4)`. In the long
table the question is one call of <DocLink api="Series.value_counts" />: Kepler gets 6 shifts,
Tycho, Aristarchus and Plato 5 each, and Copernicus 4.

<TryThis>

- Remove `var_name` and `value_name` and look at the column names. They are `variable` and `value`.
- Which day is busiest? `shifts.groupby("day").size()` gives 4 shifts on five days, 3 on Saturday
  and 2 on Sunday.
- Keep the old labels: `rota.melt(..., ignore_index=False)` repeats the index 0 to 4 seven times, so
  every crew row appears once per day under its own label. `long.loc[0]` then returns that person's whole week.
- How many of the 25 shifts are `late`? Count them with `shifts["shift"].value_counts()`. Only
  crew member 3 works late, so the answer is 5.

</TryThis>

## Days in the order of the week

The `day` column holds text, and text sorts alphabetically: `fri` comes first, `mon` third. For one
crew member's week that is the wrong order. Give the column an
**ordered** <DocLink api="Categorical" /> with the weekdays in calendar order, and sorting follows the week:

<PythonPanel code={examples.order} />

Things to notice:

- Kenji (crew 2) works five days. Sorted as text they read `mon, sat, thu, tue, wed`; sorted as an
  ordered categorical, `mon, tue, wed, thu, sat`.
- The dtype of `day` is now `category`. The values look the same, but they know their order, so
  comparisons such as `shifts["day"] >= "fri"` work: 9 of the 25 shifts fall on Friday or later.
- `groupby("crew_id").size()` is one call on the long table: every crew member has exactly 5 shifts.

<SqlCompare pair={sql.melt}>

SQL has no `melt`. The portable way is one `SELECT` per column, glued together with `UNION ALL`:
each branch turns its column into a value and writes the column name as a literal. That is
exactly what `melt` does, and it shows why the long format is worth having: with seven day
columns you write seven branches, with 365 you would write a script. Without an `ORDER BY` the row order is
not promised.

</SqlCompare>

**Takeaway:** `melt` turns columns into rows: `id_vars` stay, the other columns become a name column
(`var_name`) and a value column (`value_name`), ordered column by column. Missing cells become
`NaN` rows that you remove with `dropna()`; `value_vars` melts only some columns. Long tables are
what `groupby` and `value_counts` want.
