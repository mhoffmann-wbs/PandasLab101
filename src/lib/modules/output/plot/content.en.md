<script>
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Before you write any report, you want to look at the data. pandas has a one-line chart built in:
it is <DocLink api="DataFrame.plot" />, which draws a DataFrame or Series with matplotlib. It is made for a quick
look, not for a finished figure (the <DocLink guide="visualization" label="visualization guide" />
covers the rest). Two rules get you far:

- **The index becomes the x axis and every column becomes one series.** So you reshape first, then
  plot. A table with a timestamp index and one column per module gives one line per module.
- **The `kind` is a method:** `df.plot.line()`, `df.plot.bar()`, `df.plot.barh()`, `Series.plot.hist()`.
  Plain `df.plot()` means a line chart. Keyword arguments such as `title=`, `ylabel=` and `figsize=`
  are passed on to matplotlib.

`.plot` needs matplotlib installed, and the panels below have it. The charts appear under the code
after a run. In a script on your own machine you would add `import matplotlib.pyplot as plt` and
call `plt.show()` at the end.

## A line chart: one line per module

The hourly week has one row per module and hour. <DocLink api="DataFrame.pivot_table" /> turns it
into 168 rows (one per hour) and five columns (one per module), and `.plot()` draws them:

<PythonPanel code={examples.line} />

Two things stand out in the chart, and both are in the data. ARI is the warmest module (the mean
is 26.2 °C against 19.5 °C for KEP), and its line has a single spike up to 33.1 °C: the heater
fault on 2041-03-12 at 03:00. KEP's line breaks for a short while: its logger was offline for
three hours, so three values are `NaN`, and a line chart does not connect across `NaN`. PLA has two
such single missing hours, too short to see as gaps in a week.

## A bar chart: totals per group

For a bar chart the groups go on the index. The harvest table has no module column, so merge the
plantings in (<DocLink api="DataFrame.merge" />), then add up with
`groupby` (<DocLink api="DataFrame.groupby" />) and `sum`
(<DocLink api="api.typing.DataFrameGroupBy.sum" />). The result is a Series with one value per module, and `.plot.bar()` draws one bar for each:

<PythonPanel code={examples.bar} />

Sorting before you plot decides the order of the bars: TYC is the tallest bar with 41.0 kg, PLA the
shortest with 16.3 kg. The five bars add up to 146.6 kg.

## A histogram: how are the values spread?

A histogram does not need reshaping, it takes one column and counts how many values fall into each
bin. <DocLink api="Series.plot.hist" /> takes the number of bins:

<PythonPanel code={examples.hist} />

Most of the 835 temperatures sit between 19 and 26 °C, in a few humps with a dip between them. The
heater spike of 33.1 °C is the lone bar far to the right, with empty bins between it and the rest.

<TryThis>

- In the first panel, plot only one module: `temps["KEP"].plot()`. The gap of three hours is still
  there.
- Change `.plot.bar(...)` to `.plot.barh(...)` for horizontal bars, which read better with long
  labels. Or write `kind="bar"` into a plain `.plot(...)` call: it is the same chart.
- Set `bins=30` in the histogram. The bars get thinner and the count of bars is 30.
- Add `figsize=(8, 3)` to the line chart for a flat figure.

</TryThis>

**Takeaway:** `.plot` is for a quick look: shape the data so that the index is the x axis and each
column is a series, then call `.plot()`, `.plot.bar()` or `.plot.hist()`. Label it with `title=` and
`ylabel=`. When a chart has to be polished, you continue in matplotlib itself.
