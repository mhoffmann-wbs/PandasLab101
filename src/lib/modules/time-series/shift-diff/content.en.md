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

How much did the temperature change since the last reading? To answer that, every row needs a look at
the row before it. <DocLink api="Series.shift" /> does exactly that: it moves the values down by one
row, so each row sees its predecessor's value next to its own (the first row gets `NaN`, there is
nothing before it). <DocLink api="Series.diff" /> is the shortcut for the subtraction:
`s.diff()` is `s - s.shift()`, the change since the previous row.

```python
readings["temp_c"].diff()
```

Step through it. This is the whole table, and there is a trap in it: the `readings` log holds six
readings per module, module after module.

<StepPlayer code={frames.whole} />

Look at the first COP row. Its "previous row" is the last TYC reading, a different module, so the
result 2.4 is not a change in anything. The same happens at the first KEP, ARI and PLA row.
The fix is to compare only inside a module: group first, then take the difference. The first row of
each module has no predecessor and becomes `NaN`, which is honest.

```python
readings.groupby("module_id")["temp_c"].diff()
```

<StepPlayer code={frames.grouped} start="transform" />

Like `transform`, the grouped `diff` returns a result for every row, in the original order, so it
can go straight into a new column. (<DocLink api="api.typing.SeriesGroupBy.diff" /> exists on the
group object, and `shift` does too.)

Now in real pandas. The table shows the three rows around the TYC/COP boundary, with the wrong and
the right column side by side:

<PythonPanel code={examples.change} />

Some things to read off:

- Row 6, the first COP reading, shows `2.4` in `whole` (24.6 minus TYC's 22.2) and `NaN` in
  `per_module`. Everywhere else inside a module the two columns agree.
- The whole-table version invents a change at every boundary, 2.4 for COP, -4.8 for KEP, 6.1 for ARI
  and -10.6 for PLA: at the boundaries only the very first row of the table is `NaN`. The grouped
  version has a `NaN` at the start of all five modules.
- Plato's missing reading at 06:20 costs two differences: the row itself (nothing to subtract) and the row after
  it (nothing to subtract from). That is why the grouped result has 7 `NaN`, not 5.
- `shift` and `diff` turn an integer column into `float64`: `reading_id` is `int64`, `reading_id.shift()`
  is `float64`, because the first value is `NaN` and `NaN` is a float.

The second use is finding gaps in a time series. On datetimes, `diff` gives durations (a
`timedelta64` column), and a <DocLink api="Timedelta" /> compares like a number. `readings_week.csv`
is hourly. Here is Kepler's `taken_at` column, differenced:

<StepPlayer code={frames.gap} />

<PythonPanel code={examples.gaps} />

Kepler has 165 rows, and `diff` is 1 hour for 163 of them. The first is `NaT` (not a time, the
datetime `NaN`), and one is 4 hours: the row at 2041-03-11 16:00 follows 12:00, because the logger was
offline from 13:00 to 15:00. `gap > pd.Timedelta("1h")` is the mask that finds it.

<TryThis>

- Print `readings["temp_c"].shift(-1)`. A negative number moves values up instead: each row sees the
  next reading.
- Compare `readings["temp_c"].diff(2)` with the grouped `diff(2)`. The argument is the distance in
  rows. How many `NaN` does the grouped one have?
- Turn the Kepler gap into hours: `kep["gap"] / pd.Timedelta("1h")` gives a plain number, and its
  maximum is 4.0.
- Change the threshold to `pd.Timedelta("30min")`. Which rows pass now?

</TryThis>

<SqlCompare pair={sql.change}>

`LAG(temp_c)` is `shift()`: the value of the previous row inside the window. `PARTITION BY module_id`
is the `groupby`, so the first row of each module gets `NULL`, like `NaN`, and `ORDER BY taken_at` says
what "previous" means. SQL has no row order of its own, so you always have to say it. pandas uses the
order of the table.

</SqlCompare>

**Takeaway:** `shift()` moves values down a row and `diff()` is `x - x.shift()`, the change since the
previous row. On a table with several entities, use `groupby(...)[col].diff()`, otherwise the first
row of each is compared with the last row of the one above. On timestamps `diff()` gives durations,
and a comparison with `pd.Timedelta` finds the gaps.
