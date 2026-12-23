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

One reading per hour is too fine to read a week at a glance: Kepler alone has 165 rows. You want one
number per day. That is a `groupby`, where the groups are time bins instead of values.
The method <DocLink api="DataFrame.resample" /> does exactly this: every row goes into the bin its time falls
in (a day, six hours, …), each bin is **labelled by its start**, and an aggregation such as
`mean` (see <DocLink api="api.typing.Resampler.mean" />) gives one row per bin. The table needs a datetime index
(or you name the column with `on=`).

```python
kep.resample("D")["temp_c"].mean()
```

Step through it: the rows are sorted into day bins, then each bin is averaged.

<StepPlayer code={frames.daily} start="group" />

The result has 7 rows for 165 readings. Each is labelled with midnight of its day, so `2041-03-08`
means the mean over 2041-03-08 00:00 to 23:00. The rule `"D"` is one day, `"6h"` six hours,
`"30min"` half an hour. pandas 3 spells hours with a lowercase `h`: `"H"` raises a `ValueError`.

There is one difference from `groupby` that matters. `groupby` only knows the groups that occur in
the data, but `resample` creates **every bin** between the first and the last time, also those
without a single row. KEP's logger was offline from 13:00 to 15:00 on 2041-03-11, so an hourly
resample has three bins with no rows:

<StepPlayer code={frames.gap} start="aggregate" />

What an empty bin shows depends on the aggregation: the `mean` is `NaN` (nothing to average), the
`count` is 0, and the `sum` is 0.0. The gap is no longer hidden between two rows; it is a visible
row. A `groupby` on the hour would have skipped it.

Now in real pandas:

<PythonPanel code={examples.daily} />

KEP's week has 7 daily bins, and the daily means barely move (19.50 to 19.60 °C). The `count` column
shows why 2041-03-11 is different: 21 readings instead of 24, because of the three missing hours.
In the hourly table, `count` is 0, `mean` is `NaN` and `sum` is 0.0 for 13:00, 14:00 and 15:00. The
`"6h"` bins start at midnight: 00:00, 06:00, 12:00 and 18:00, 28 of them for the week.

<TryThis>

- Use `kep.resample("h")["temp_c"].count()`: 168 bins for 165 rows. Compare it with
  `kep.groupby(kep.index.floor("h"))["temp_c"].count()`, which has only 165 groups.
- Replace `"D"` by `"6h"` and `.mean()` by `.max()`. What is the highest temperature per day?
- Move the time out of the index with `kep.reset_index()` and resample with
  `.resample("D", on="taken_at")`. The result is identical.
- Try `resample("H")` and read the error message: pandas 3 suggests the lowercase spelling.

</TryThis>

## One time bin and another key

`resample` works on one table at a time. If you want the daily maximum **per module**, you could resample
each module on its own. <DocLink api="Grouper" /> does it in one `groupby`: it stands in the list of keys
and says "bin this column by time", next to a normal key:

<PythonPanel code={examples.grouper} />

The result has a two-level index, `module_id` and `taken_at`, and 35 rows: 5 modules times 7 days. The
daily maxima are almost constant (KEP is 20.1 on every day), except for ARI on 2041-03-12 with 33.1, the
heater spike. `unstack("module_id")` turns the modules into columns. Put the `Grouper` first and the order
of the index levels flips. For a single module the numbers are the same as with `resample("D")`.

One difference from `resample`: there, empty bins appear. Here, in a `groupby` with another key, they
do not: KEP's hourly groups number 165, the rows that exist, where `resample("h")` gave 168.

<SqlCompare pair={sql.daily}>

In SQL you bin by hand: `date_trunc('day', taken_at)` in PostgreSQL (in SQLite
`datetime(taken_at, 'start of day')`) cuts every timestamp down to its midnight, and `GROUP BY`
collects the rows of each day. For KEP's week the result is the same, because every day has
readings. The difference shows in the gap: `GROUP BY` only makes groups for rows that exist, so
grouping KEP's hours from 10:00 to 18:00 on 2041-03-11 gives 6 rows, while `resample("h")` gives 9,
with the three empty hours included.

</SqlCompare>

**Takeaway:** `resample(rule)` bins rows by time, labels each bin by its start and aggregates it,
one row per bin. Unlike `groupby` it also creates the empty bins: `count` 0, `mean` `NaN`, `sum`
0.0. Use `"D"`, `"6h"`, `"30min"`, and `"h"` in lowercase.
