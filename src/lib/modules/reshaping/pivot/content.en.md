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

The sensor log `readings` is **long**: one row per module and time, 30 rows for 5 modules at 6 times.
That is the right shape for storing and grouping, but not for comparing. To see the five
temperatures side by side, you want one row per time and one column per module. That is a **wide**
table, and <DocLink api="DataFrame.pivot" /> builds it from three column names:

```python
readings.pivot(index="taken_at", columns="module_id", values="temp_c")
```

- `index=` is the column whose values become the **rows**.
- `columns=` is the column whose values become the new **column headers**.
- `values=` is the column that fills the **cells**.

Step through it and watch how each `(taken_at, module_id)` pair finds its cell:

<StepPlayer code={frames.wide} start="reshape" />

Things to notice:

- The result has 6 rows and 5 columns, 30 cells for 30 readings. Every reading lands in exactly one
  cell.
- Rows and columns are **sorted**: the times ascending, and the columns `ARI`, `COP`, `KEP`, `PLA`,
  `TYC`, not in the order in which the modules appear in the log (`TYC` first).
- The column index has a **name**, `module_id`. It is printed above the row labels. The row index is
  named `taken_at`, and `taken_at` is no longer a column.
- A pair without a reading becomes `NaN`. Plato at 06:20 is `NaN` here because that reading has no
  temperature. If the row were missing altogether, the cell would be `NaN` just the same.

Now in real pandas:

<PythonPanel code={examples.wide} />

The last line shows the way back to a plain table: <DocLink api="DataFrame.reset_index" /> turns the
index `taken_at` into an ordinary column again. The column names stay what they were (`ARI` and so
on); only the name of the column index, `module_id`, is still attached to them.

### pivot does not aggregate

`pivot` places values, it does not combine them. Each `(index, columns)` pair may occur **once**. The
harvests have two grade-A harvests for planting 3, so this fails:

```python
harvests.dropna().pivot(index="planting_id", columns="grade", values="kg")
```

<StepPlayer code={examples.duplicates} start="reshape" />

pandas raises `ValueError: Index contains duplicate entries, cannot reshape`. It refuses to choose
between 9.6 and 8.4 kg. Either you remove the duplicates first, or you say how to combine
them, and that is the job of <DocLink api="DataFrame.pivot_table" />, the next module.

### The inverse of melt

`pivot` undoes <DocLink api="DataFrame.melt" />. The rota has one column per weekday. Melt it to a long
table, drop the days off, and pivot it back:

<StepPlayer code={frames.roundtrip} start="reshape" />

You get the table of modules per crew member and day, but the day columns come back **sorted
alphabetically**: `fri`, `mon`, `sat`, `sun`, `thu`, `tue`, `wed`. The original order `mon` to `sun`
is lost, because `pivot` sorts the labels. Select the columns in the order you want:
`wide[["mon", "tue", "wed", "thu", "fri", "sat", "sun"]]`.

<TryThis>

- Swap the roles: `readings.pivot(index="module_id", columns="taken_at", values="temp_c")` gives 5
  rows (one per module) and 6 columns (one per time).
- Leave out `values=`. All remaining columns are spread out at once, and the column index gets two
  levels: the old column name on top, the module below it.
- Drop the reading without a temperature first with <DocLink api="DataFrame.dropna" />:
  `readings.dropna(subset=["temp_c"]).pivot(index="taken_at", columns="module_id", values="temp_c")`.
  The result is identical, with the same `NaN` for Plato at 06:20: now a missing pair instead of a
  missing value.

</TryThis>

## A week as a grid

`pivot` also shapes a table into a calendar. `readings_week` has one row per module and hour. Take Kepler's rows,
cut the date and the hour out of the `taken_at` text with <DocLink api="Series.str" />, and pivot
the day to the rows and the hour to the columns:

<PythonPanel code={examples.grid} />

Things to notice:

- 7 days by 24 hours, 168 cells for Kepler's 165 readings: the table is a **grid** you can scan by
  eye or hand to a heatmap.
- The 3 empty cells are the logger gap. Kepler was offline on 11 March from 13:00 to 15:00: there are no
  rows for these hours, and `pivot` turns every missing pair into `NaN`. In the long table the gap is
  invisible; in the grid it stands out.
- The hours are text (`"00"` to `"23"`), so they sort right and `"12":"16"` slices a range of columns.

<TryThis>

- Build the same grid for `"ARI"`. Which day has a maximum of 33.1? `grid.max(axis=1)` shows it: 12 March, the
  heater spike, in the column `"03"`.
- Pass a list, `values=["temp_c", "humidity_pct"]`, and the columns get two levels: the value name on top,
  the hour below.

</TryThis>

<SqlCompare pair={sql.wide}>

SQL has no `PIVOT` in PostgreSQL or SQLite. The standard way is **conditional aggregation**: one
`MAX(CASE WHEN module_id = … THEN temp_c END)` per new column, grouped by the row key. The
aggregate is there only to collapse the one matching row per group into a cell, and it needs a
fixed list of columns written out by hand. Unlike SQL, `pivot` finds the new columns by itself, and
unlike SQL it refuses duplicate pairs instead of silently taking the `MAX`.

</SqlCompare>

**Takeaway:** `pivot(index=, columns=, values=)` turns long into wide: the values of `columns=`
become column headers, sorted, with the name of that column on the column index. Missing pairs
become `NaN`. It never aggregates, so a pair that occurs twice raises a `ValueError`; use
`pivot_table` for that. `reset_index()` brings the row labels back as a column.
