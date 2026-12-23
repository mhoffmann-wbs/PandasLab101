<script>
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

What was the temperature in the module when a harvest happened? The harvest log has a date, the
hourly readings have a timestamp, and the two almost never match exactly. An ordinary merge on the
time would find a partner only when both sides carry the same instant. What you want instead is
the **latest reading at or before** the harvest.

That is <DocLink api="merge_asof" />: for each row of the left table it looks at the right table and
takes the last row whose key is not later than the left key. It is a left join, so every left row
survives. Two requirements:

- **Both sides are sorted** by the `on` key (here `left_on`/`right_on`, because the columns have
  different names). pandas does not sort for you and raises a `ValueError` when the order is wrong.
- **`by=`** limits the search to rows with the same value in another column. A harvest in KEP must
  not borrow the reading of ARI, so you pass `by="module_id"`.

The harvest log only knows the `planting_id`; the module lives in `plantings`. So first
an ordinary <DocLink api="DataFrame.merge" /> adds `module_id`, then both tables are sorted by time
(<DocLink api="DataFrame.sort_values" />) and the as-of join follows:

<PythonPanel code={examples.asof} />

All 15 harvests are still there. The readings cover 2041-03-08 to 2041-03-14, and the 10 harvests
inside that week found a reading of their own module. `harvested` is a date, so it means midnight,
and the match is the 00:00 reading of that day: an exact match counts as "at or before". The 5 harvests
before the week (harvest 1 to 5) have no earlier reading at all, so `taken_at` is `NaT` and `temp_c` is
`NaN`. Like any left join, an as-of join keeps rows without a partner.

Without `by`, the match would come from whichever module logged last at that moment: all five
modules write a row every hour, so a harvest would often get the reading of another module.

## How near is near enough

The defaults are `direction="backward"` (the last row at or before), exact matches allowed and no
limit on the distance. Three options change that, shown on harvests 1, 5, 6, 7 and 10:

<PythonPanel code={examples.options} />

`allow_exact_matches=False` makes "before" strict: harvest 6 (TYC, at 00:00 of the first day) now
has no earlier reading, and harvest 7 gets 23:00 of the day before. `direction="forward"` takes the
first reading at or after the harvest, and `tolerance=pd.Timedelta("2h")`
(see <DocLink api="Timedelta" />) refuses partners further away than two hours. Harvests 1 and 5 would
otherwise be matched forward to the first reading of the week, days later; with the tolerance they
get nothing. `direction="nearest"` picks whichever side is closer.

<TryThis>

- Add `direction="nearest"` and compare harvest 1: the match is the very first reading of KEP, days
  after the harvest.
- Add `tolerance=pd.Timedelta("2h")` to the main example. The 10 matches in the week stay, the 5
  early harvests were `NaN` already.
- Drop `by="module_id"` and compare `module_id_x` (the harvest's module) with `module_id_y` (the
  reading's module). For how many of the 10 matches do they differ?
- Replace `left.sort_values(["harvested", "harvest_id"])` by `left.sort_values("kg")` and read the error.

</TryThis>

SQL has no single keyword for this: you need a `LATERAL` join that takes the newest earlier row, or a
window function over the combined rows.

**Takeaway:** `pd.merge_asof(left, right, left_on=..., right_on=..., by=...)` joins each left row to the
latest right row at or before its time. Sort both sides by the time key, use `by=` to keep groups
apart, and expect `NaN` where nothing earlier exists. `direction`, `allow_exact_matches` and
`tolerance` decide what counts as a match.
