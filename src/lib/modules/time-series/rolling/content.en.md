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

A single temperature reading is noisy. To see the trend you average each reading with its
neighbours, and the neighbourhood moves along with the row: a **moving
window**. <DocLink api="Series.rolling" /> builds that window, and a statistic such
as <DocLink api="api.typing.Rolling.mean" /> collapses it to one value per row.

```python
readings.query("module_id == 'TYC'")["temp_c"].rolling(3).mean()
```

Each row gets the mean of itself and the two rows above it. Step through it, and use the arrows
under the table to move the window row by row.

<StepPlayer code={frames.tyc} start="window" />

Two things to notice:

- The first two rows are `NaN`. A window of 3 needs 3 values (`min_periods` defaults to the window
  size), and row 0 and row 1 only have one and two. Pass `min_periods=1` to get a mean over the
  rows that are there.
- The result is as long as the input and keeps its index, like `transform`. The window looks
  backwards only: row 2 is the mean of rows 0 to 2, and nothing from the future leaks in.

<PythonPanel code={examples.window} />

With `rolling(3)` the Tycho temperature at row 2 is 21.7 and at row 5 it is 22.23. With
`min_periods=1` the first row is just its own value, 21.8, and the second is the mean of two, 21.7.

## Outliers: mean or median

Moving averages react to every value in the window, including a bad one. On 12 March at 03:00 the
Aristarchus heater spiked to 33.1 °C in the hourly week. A **centred** window,
`rolling(5, center=True)`, has two rows on each side of the current one.
Compare <DocLink api="api.typing.Rolling.mean" /> with <DocLink api="api.typing.Rolling.median" />:

<StepPlayer code={frames.median} start="window" />

<PythonPanel code={examples.spike} />

The mean smears the spike over five hours: every window from 01:00 to 05:00 contains it, and the
means at 01:00 to 04:00 are all at least 26.9 although no other reading from 00:00 to 05:00 is above 25.5. The
median ignores it: at 03:00 it is 25.5, a value that was really measured, and the five medians stay
between 25.4 and 26.6. At the edges of the table a centred window is incomplete, so the first two
and last two rows are `NaN`.

## Windows in time

`rolling(3)` counts **rows**, and that assumes one row per time step. When the logger has a gap,
the assumption breaks. On a `DatetimeIndex`, a string like `"3h"` makes the window cover the last
three hours, however many rows fall into it. Kepler's logger was offline on 11 March from 13:00
to 15:00:

<StepPlayer code={frames.gap} start="window" />

<PythonPanel code={examples.gap} />

At 16:00 the 3-row window reaches back across the gap to 11:00 and 12:00, so the "3 hour average"
silently averages over five hours: 19.9. The `"3h"` window at 16:00 holds only the 16:00 reading
itself (`n_in_3h` is 1.0) and gives 19.6. Where the window has too few rows you can see it
with <DocLink api="api.typing.Rolling.count" />. A time window needs a sorted `DatetimeIndex` (or
`on="taken_at"`).

<TryThis>

- Add `center=True` to the Tycho `rolling(3).mean()`. Which rows are `NaN` now?
- Use `rolling(3).median()` on the Tycho series and compare it with the mean: at row 3 the median is
  21.7 and the mean 21.83.
- Make the spike window wider, `rolling(7, center=True).median()`: is the median at 03:00 still
  25.5?
- Use `rolling("6h").count()` on Kepler's series from the example: how many rows does the window at
  16:00 hold?

</TryThis>

<SqlCompare pair={sql.moving}>

A window function frame is the same idea: `ROWS BETWEEN 2 PRECEDING AND CURRENT ROW` is the window
of 3 rows, and `ORDER BY taken_at` sorts them. `PARTITION BY module_id` restarts the window for
every module, which is what you would otherwise do with a `groupby` before `rolling`. The frame
always holds the rows that exist, so it matches `min_periods=1`: the first row averages itself.

</SqlCompare>

**Takeaway:** `rolling(n)` gives each row a statistic over a moving window of rows, and the first
rows are `NaN` until the window is full (unless you set `min_periods`). Use a median to keep
outliers out, `center=True` to look both ways, and a time window like `"3h"` when rows are not
evenly spaced.
