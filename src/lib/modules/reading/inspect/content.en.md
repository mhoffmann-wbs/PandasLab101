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

A new table has just landed on your desk and you know nothing about it yet. Before you filter or
compute anything, take a first look: how big is it, what do the rows look like, which types did
pandas pick, and where are the gaps? Four calls answer that. Here they are on the sensor log.

First the rows. <DocLink api="DataFrame.head" /> shows the first rows and <DocLink api="DataFrame.tail" />
the last ones; both take the number of rows (the default is 5). The end of a file is worth a look
because logs grow at the bottom and that is where things go wrong first.

<StepPlayer code={frames.tail} />

Then the table as a whole, in real pandas:

<PythonPanel code={examples.look} />

The method <DocLink api="DataFrame.info" /> prints a summary and returns nothing, so don't wrap it in `print`.
The most useful column is **Non-Null Count**: the table has 30 entries, but `temp_c`,
`humidity_pct` and `co2_ppm` have only 29 non-null values. Each of them has one gap (a sensor
dropout). The **Dtype** column confirms what `read_csv` guessed: `taken_at` is still `str`, and
`co2_ppm` is `float64` because of its gap. The last line shows how much memory the table takes.

The method <DocLink api="DataFrame.describe" /> summarises every numeric column: `count`, `mean`, `std`, the
minimum, the quartiles (`25%`, `50%`, `75%`) and the maximum. Look at the `count` row first. It is
30 for `reading_id` but 29 for the three sensor columns: `describe` skips missing values, so the
gaps show up here too. Then the extremes: the highest `temp_c` is 31.8, the heater glitch in
Aristarchus, far above the median of 22.2. It also pulls the mean up, to 23.03. Columns with text,
like `module_id`, are left out.

<TryThis>

- Print `readings.head(10)` and `readings.tail(1)`. Which module does the last row belong to?
- Print `readings["co2_ppm"].count()`. <DocLink api="Series.count" /> counts the non-missing
  values: 29, the same number `info()` shows.
- Print `readings["temp_c"].describe()`. <DocLink api="Series.describe" /> gives the same summary
  for one column, as a Series.
- Read `crew.csv` and print `crew.describe(include="all")`. Now the text columns appear too, with
  `unique` (distinct values: 4 roles for 6 people), `top` and `freq`. The numbers don't apply to text,
  so those cells are `NaN`, and so are the text statistics of the numeric `crew_id`.

</TryThis>

## A skewed column

The same two calls on the `harvests` table, with one gap and one extreme:

<PythonPanel code={examples.skew} />

`info()` says `grade` has 14 non-null values out of 15: one harvest is not graded yet. The text
column `grade` is left out of `describe`, which only shows `harvest_id`, `planting_id` and `kg`.
Look at `kg`. The median (`50%`) is 6.2 kg and the mean is 9.77. When the mean sits far above the
median, a few large values pull it up: the maximum is 41.0 kg, while three quarters of the harvests
are 11.1 kg or less. One huge harvest, such as potatoes from Tycho, is enough. So the median says more about a
typical harvest than the mean does.

<SqlCompare pair={sql.first}>

`head(3)` becomes `LIMIT 3`. One difference matters: a table in a database has no fixed
order, so "the first three rows" only means something with `ORDER BY`. pandas keeps the rows in the
order of the file and the index counts them; SQL needs a column to sort by, here `reading_id`.

</SqlCompare>

<SqlCompare pair={sql.stats}>

Part of `describe` is plain aggregation: `count`, `mean`, `min` and `max` are `COUNT`, `AVG`, `MIN`
and `MAX`. For the harvests that is 15 values, a mean of 9.77 kg, 1.2 kg and 41.0 kg. Like
`describe`, `COUNT(kg)` counts only the values that are there. The rest has no common spelling:
the standard deviation is `STDDEV_SAMP` in PostgreSQL and missing in SQLite, and the quartiles
need `percentile_cont` in PostgreSQL. `describe` gives you all eight numbers for every numeric
column in one call.

</SqlCompare>

**Takeaway:** `head` and `tail` show rows, `info` shows dtypes and non-null counts, `describe` shows
the numbers. A non-null count below the number of rows means missing values, and so does a `count`
below the others in `describe`.
