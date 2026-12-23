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

The crew promised Earth 100 kg of fresh food by mid-March. On which day did the harvests reach
it? You need a **running total**: for each harvest, the sum of its kg and all the kg before it.

That is <DocLink api="Series.cumsum" />, the cumulative sum. It goes down the column from the top
and adds each value to the total so far. The harvests are in date order, so the running total
follows the calendar.

<StepPlayer code={frames.total} start="compute" />

The first row is just its own 9.6 kg; every later row is the row above plus its own value. A
`NaN` would stay `NaN` and be skipped, so the total after it carries on. For a running total by
date, the rows must be sorted by date first: `cumsum` adds in the order the rows have.

<PythonPanel code={examples.total} />

The total jumps from 90.5 to 103.1 kg with harvest 10. To find that row without reading the
table, compare the totals with 100 and ask <DocLink api="Series.idxmax" /> for the label of the
largest value. In a True/False column the largest value is `True`, and `idxmax` returns the
**first** row that has it: label 9, harvested on 2041-03-11.

That trick has a trap: if no value is `True`, the largest value is `False`, and `idxmax` returns
the first row, label 0, without any warning. Check `over.any()` before you trust it.

<TryThis>

- Find the heaviest harvest: `harvests["kg"].idxmax()` gives 5, the 41 kg of harvest 6. Its
  sibling <DocLink api="Series.idxmin" /> gives the label of the lightest one.
- Ask for 200 kg instead of 100: `(ledger["total_kg"] > 200).idxmax()` returns 0, because the
  total never gets there (it ends at 146.6 kg).
- Running totals per planting: `harvests.groupby("planting_id")["kg"].cumsum()`. The total
  starts again in each group: planting 3 (harvests 1, 4 and 11) goes 9.6, 18.0, 26.4.

</TryThis>

## The record so far

The method <DocLink api="Series.cummax" /> keeps the **largest value so far**: each row gets the maximum of
itself and everything above it, and <DocLink api="Series.cummin" /> does the same for the
smallest. On Aristarchus' week of hourly readings, that is the module's temperature record as it
was set.

<PythonPanel code={examples.record} />

The record stands at 26.9 °C until the heater spike at 03:00 on 2041-03-12 sets it to 33.1 °C,
and nothing beats that for the rest of the week. `idxmax` names the time of the spike, and the
record changes only 6 times in 168 hours.

`cummax` is a special case of an **expanding window**: <DocLink api="Series.expanding" /> works
like `rolling`, but the window always starts at the first row and grows by one row each time. So
`ari.expanding().max()` equals `ari.cummax()`, and `ari.expanding().mean()` is the running average,
26.21 °C at the end of the week.

<SqlCompare pair={sql.total}>

In SQL a running total is a window function: `SUM(kg) OVER (ORDER BY harvest_id)` adds up every
row up to the current one in that order. As with `cumsum`, the order decides what "so far" means;
here it comes from the `ORDER BY` inside `OVER`, not from the order of the rows in the table.

</SqlCompare>

**Takeaway:** `cumsum` gives a running total and `cummax`/`cummin` the record so far, in the order
the rows have, so sort first. `idxmax` returns the label of the first largest value, which on a
True/False column is the first `True`, or the first row if there is none.
