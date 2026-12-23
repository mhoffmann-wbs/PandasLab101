<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
</script>

Until now the time was just a column. You can filter it with a mask, but "everything on 11 March" or
"from noon to 17:00" then needs a comparison with two ends every time. If the timestamps are the
**index**, you write the time as text and pandas works out the rows. The same index is what
`resample` and time-window `rolling` need in the next modules.

Load the hourly week with `parse_dates` and `index_col`: the column is parsed to timestamps and
becomes the index, a <DocLink api="DatetimeIndex" />. The file holds all five modules at every
hour, so the same timestamp appears five times. To keep one reading per timestamp, take Kepler
first with <DocLink api="DataFrame.query" />.

```python
pd.read_csv("readings_week.csv", parse_dates=["taken_at"], index_col="taken_at")
```

<StepPlayer code={frames.index} start="source" />

The week has 837 rows, not 840: Kepler's logger was offline on 11 March from 13:00 to 15:00, so
Kepler has 165 rows instead of 168. Then <DocLink api="DataFrame.loc" /> takes date text. A **whole
day** is the day's date:

```python
kep.loc["2041-03-11"]
```

<StepPlayer code={frames.day} start="loc" />

A **slice** runs from one text to another, and unlike a slice of positions it includes both ends.
The stop `"2041-03-11 17"` means "up to the end of the hour 17", so the 17:00 row is in:

```python
kep.loc["2041-03-11 12":"2041-03-11 17"]
```

<StepPlayer code={frames.slice} start="loc" />

Three things to notice:

- 11 March has 21 rows, not 24. The gap is not filled: the missing hours are simply not there, in
  the day as well as in the slice. The slice from 12 to 17 has three rows (12:00, 16:00, 17:00).
- The text can be as coarse or as fine as you like: `"2041-03-11"` is a day, `"2041-03-11 12"` an
  hour. Hourly data has one row per hour, so an hour text names exactly one label and `.loc` returns
  that **row as a Series**. A coarser text, like the day, is a period and returns a table.
- `.loc["2041-03-11 13"]` raises a `KeyError`: the text is as fine as the data, so it must be an
  existing label, and 13:00 is in the gap.

Now in real pandas:

<PythonPanel code={examples.select} />

Slicing by text relies on the index being **sorted**. The full table is ordered by time, so it
slices too: `week.loc["2041-03-11 12":"2041-03-11 13"]` returns the readings of all modules at
those hours. On a shuffled copy the same slice on Kepler raises a `KeyError` ("non-monotonic");
call `sort_index()` first.

<TryThis>

- Select two days with `kep.loc["2041-03-11":"2041-03-12"]`: 21 + 24 rows.
- Select the whole month with `kep.loc["2041-03"]`: every row, because the data is one week.
- Pick a column after the row text: `kep.loc["2041-03-11", "temp_c"].max()`. At what hour was it?
- Write `kep.loc["2041-03-11 12":"2041-03-11 12"]` and compare with `kep.loc["2041-03-11 12"]`: a
  one-row table instead of a Series.
- Run `week.loc["2041-03-11 12"]` on the full table. Why is it a table of five rows now?

</TryThis>

**Takeaway:** with a `DatetimeIndex`, `.loc` takes date text: a day, an hour, or a slice with both
ends included. Gaps stay gaps, and a text as fine as the data is an exact label. Keep the index
sorted for slices.
