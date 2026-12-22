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

Once you know where the gaps are, you have two choices: throw the affected rows away, or put
something sensible in. Both depend on what the data means.

The method <DocLink api="DataFrame.dropna" /> removes every row that has a gap. By default one gap anywhere in
the row is enough. The `subset` argument limits which columns count, so
`readings.dropna(subset=["temp_c"])` only looks at the temperature. Step through it:

<StepPlayer code={frames.drop} start="dropna" />

The row for Plato at 06:20 is gone, and the index skips from 25 to 27, because dropping never
renumbers. The other gap, Kepler's missing CO2, doesn't matter here, so that row stays.

The other choice is to fill. <DocLink api="DataFrame.fillna" /> takes a single value, or a dict that
gives one value per column. For a sensor log there is often a better fill than a constant: the
previous reading. <DocLink api="Series.ffill" /> ("forward fill") carries the last value forward, and <DocLink api="Series.bfill" /> ("backward fill") takes the next one instead.

<StepPlayer code={frames.ffill} start="fill" />

Plato's missing 06:20 temperature takes the 06:10 value, 20.8. Run it in pandas, together with
the other options:

<PythonPanel code={examples.fix} />

- `readings.dropna()` with no arguments drops 2 rows (30 → 28), because it counts a gap in any
  column. With `subset=["temp_c"]` only 1 row goes (30 → 29). Add `how="all"` to drop only rows where
  every column is empty.
- `ffill` fills row 26 with 20.8. The mean of the whole column (via
  <DocLink api="Series.mean" />) would put 23.0 there, a value that fits Plato's cool module much
  worse than its own neighbours. Forward fill only makes sense when the order means something, as it
  does in a time series. It would be nonsense on a table of unrelated harvests.
- `fillna` with a dict fills per column: after filling `temp_c` and `humidity_pct`, only the `co2_ppm`
  gap is left.
- Fill with something of the wrong type and the column changes type: `harvests["grade"].fillna(0)`
  turns the `str` column into `object`, a mix of letters and a number. `fillna("n/a")` stays `str`.

<TryThis>

- Use `bfill()` instead of `ffill()`. Does Plato's 06:20 value change? Why or why not?
- Run `readings.dropna(how="all").shape`. How many rows survive, and why?
- Fill all three gaps with one dict:
  `readings.fillna({"temp_c": 0, "humidity_pct": 0, "co2_ppm": 0})`. What does that do to the
  averages? Is 0 a good stand-in for "unknown"?

</TryThis>

<SqlCompare pair={sql.fill}>

`fillna` is `COALESCE`: it returns the first argument that isn't `NULL`. SQL has no way to
say "all columns, but this one filled", so you list every column and wrap the one to fill.
`dropna(subset=["temp_c"])` is simply `WHERE temp_c IS NOT NULL`.

</SqlCompare>

**Takeaway:** `dropna` removes rows with gaps (`subset` and `how` decide which), `fillna` puts a value
in (a dict fills per column), and `ffill`/`bfill` carry a neighbour over, which only suits ordered
data. Pick the fill so it doesn't invent something the data never said.
