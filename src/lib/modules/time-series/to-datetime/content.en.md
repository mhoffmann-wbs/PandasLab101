<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
</script>

When `pd.read_csv` reads `readings.csv`, the `taken_at` column arrives as **text** (dtype `str`). It
looks like time and even sorts right, because ISO text puts the biggest unit first. But it is only
characters: you cannot ask for the hour, and you cannot subtract two of them to get a duration.

The function <DocLink api="to_datetime" /> parses the text into real timestamps, dtype `datetime64[us]`.

```python
readings.assign(taken_at=pd.to_datetime(readings["taken_at"]))
```

Step through it: the text column, the parsed column, and then the table with the column replaced.

<StepPlayer code={frames.parse} start="compute" />

The values look nearly the same, but the dtype changed, and that unlocks the
`.dt` family such as <DocLink api="Series.dt.minute" />: the `.dt` accessor reads parts of each timestamp.

<StepPlayer code={frames.minute} />

Things to notice:

- `.dt.minute` is 0, 10, 20, 30, 40 or 50: the sensors log every 10 minutes. `.dt.hour` is 6 for
  every row, and <DocLink api="Series.dt.day_name" /> gives `Thursday`: 2041-03-14 was a Thursday.
- On the text column the same call fails. `readings["taken_at"].dt.hour` raises an
  `AttributeError`: the `.dt` accessor only exists for datetime values.
- You can also parse while reading: `pd.read_csv("readings.csv", parse_dates=["taken_at"])` gives
  the same `datetime64[us]` column in one step.
- Comparing with date text works as time, not as characters: pandas reads the text as a timestamp.

<StepPlayer code={frames.late} />

Now in real pandas, including a duration. Subtracting two datetimes gives a `timedelta64[us]`:
here the age of each planting on 2041-03-14, from `sown` and a single
timestamp made with <DocLink api="Timestamp" />.

<PythonPanel code={examples.parse} />

<PythonPanel code={examples.durations} />

A plain `>` on the text column would count 20 rows, because `"2041-03-14 06:20:00"` is longer than
`"2041-03-14 06:20"` and so counts as greater. On datetimes, the 06:20 rows are not later than
06:20: 15 of the 30 readings are. The oldest planting, number 5, was sown on 2040-11-28 and is 106
days old; <DocLink api="Timedelta" /> is the type of the difference.

Dates in mixed formats do not parse this cleanly: `to_datetime` raises on the first value it
cannot read. Handling that is covered in the module on turning text into numbers and dates, under
Cleaning.

<TryThis>

- Print `readings["taken_at"].dt.hour` before the `to_datetime` line and read the error.
- Print `readings["taken_at"].max() - readings["taken_at"].min()` after parsing: the logging
  window is 50 minutes.
- Use `.dt.dayofweek` instead of `.dt.day_name()`: Thursday is 3 (Monday is 0).
- Change the cutoff to `"2041-03-14 06:45"` and count the later rows again.

</TryThis>

**Takeaway:** `pd.to_datetime(series)` (or `parse_dates=[...]` in `read_csv`) turns text into
`datetime64[us]`. Then `.dt` reads the parts, comparisons with date text compare time, and
subtracting gives a `timedelta64[us]`.
