<script>
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Selene's loggers write lunar base time, and lunar base time is UTC. The CSV does not say so: a
`taken_at` of `2041-03-08 00:00:00` is just digits, and pandas reads it as a **naive** timestamp,
dtype `datetime64[us]`, with no zone. That is fine until the Earth-side operations team wants to see
the week on its own clock. Then you first say what the numbers mean, and only then convert.

- The method <DocLink api="Series.dt.tz_localize" /> attaches a zone to naive times without changing the digits:
  "these are UTC". The dtype becomes `datetime64[us, UTC]`.
- The method <DocLink api="Series.dt.tz_convert" /> keeps the moment and changes the clock it is shown on:
  UTC to `"America/Chicago"` or `"Europe/Berlin"`. It only works on times that already have a zone.

Use IANA zone names such as `America/Chicago`, not abbreviations such as `CST`. On a column you go
through `.dt`; on a `DatetimeIndex` the same two methods exist without it
(<DocLink api="DatetimeIndex.tz_localize" /> and <DocLink api="DatetimeIndex.tz_convert" />).

<PythonPanel code={examples.localize} />

The first reading, `2041-03-08 00:00` UTC, is `2041-03-07 18:00` in Chicago (offset `-06:00`) and
`01:00` in Berlin (`+01:00`). The same moment, three clocks. Nothing was added or lost: 837 readings
before, 837 after.

## One local hour never happens

The week crosses the US switch to daylight saving time: on the second Sunday of March, 2041-03-10, the
Chicago clocks jump from 02:00 to 03:00. At 08:00 UTC the offset changes from `-06:00` to `-05:00`.
Berlin does not switch until the end of March. Look at the hours around it, once per timestamp
(<DocLink api="Series.drop_duplicates" />, because every hour has five module rows):

<PythonPanel code={examples.dst} />

Chicago goes from `01:00-06:00` straight to `03:00-05:00`: the hour 02:00 does not exist on that day,
so no reading carries it, and the local day of 2041-03-10 has only 23 hours. Berlin, meanwhile,
keeps `+01:00`. The gap between the two cities is the difference of their wall clocks (drop the zone
with `tz_localize(None)` to subtract them): 7 hours for the first 56 hours of the week, 6 hours for the
remaining 112.

This is why you do arithmetic in UTC and convert only to display. A daily average per Chicago day
has a 23-hour day in it, and the first and last local days of the week are partial (6 and 19 hours).

The gap does not stay at 6 hours. Berlin switches on the last Sunday of March. Ask pandas for noon
UTC on every day from 03-08 to 04-02 (<DocLink api="date_range" /> with `tz="UTC"`) and keep the days
where the gap differs from the day before (<DocLink api="Series.shift" />):

<PythonPanel code={examples.gap} />

The gap is 7 hours, then 6 hours from 2041-03-10, and 7 hours again from 2041-03-31. For three weeks
the two Earth cities are one hour closer than usual.

## Naive and aware do not mix

pandas refuses to guess. Converting a naive column raises a `TypeError`, and so does comparing aware
times with a naive `Timestamp`:

<PythonPanel code={examples.errors} />

The fix for the comparison is to give the cutoff the same zone, `pd.Timestamp("2041-03-10 12:00", tz="UTC")`.
Then 532 of the 837 readings are later than that moment.

<TryThis>

- Convert to `"Europe/Berlin"` and print `.dt.hour` of the first reading. It is 1, not 0.
- Localize to `"America/Chicago"` instead of `"UTC"`. pandas raises a `ValueError`: 2041-03-10 02:00
  is a nonexistent time there. Localizing means claiming "these digits are Chicago wall-clock time",
  and the digits of the week contain the hour Chicago skips. UTC, like every zone without daylight saving time, has no gaps.
- Count the Chicago hours of 2041-03-10 and of 2041-03-09. Which one has 23?
- Convert to `"Asia/Kolkata"` (an offset of 5.5 hours, no daylight saving) and check that it never
  changes during the week.

</TryThis>

**Takeaway:** a timestamp without a zone is only digits. `tz_localize("UTC")` says what they mean;
`tz_convert("America/Chicago")` shows the same moment on another clock. Daylight saving changes the
offset inside the week and removes one local hour, and the switch dates differ between regions, so
keep the data in UTC and convert only to show it.
