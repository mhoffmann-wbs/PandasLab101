<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
</script>

`rolling(5)` gives the last five rows the same weight and drops everything older at once. An
**exponentially weighted** mean has no hard edge: every row so far counts, the newest one most, and
each step back in time weighs less by the same factor. <DocLink api="Series.ewm" /> sets up these
weights, and <DocLink api="api.typing.ExponentialMovingWindow.mean" /> computes the mean.

```python
readings.query("module_id == 'TYC'")["temp_c"].ewm(span=3).mean()
```

`span=3` sets the factor: alpha = 2 / (span + 1) = 0.5, so one row further back the weight halves.
Step through it, and use the arrows under the table to pick a row: the weight column shows how
much each row counts in that row's mean.

<StepPlayer code={frames.tyc} start="window" />

Two things to notice:

- At row 3 the weights are 0.533, 0.267, 0.133 and 0.067: each is half of the one below it, and
  together they make 1. By default (`adjust=True`) pandas divides by the sum of the weights the rows
  really have, so the first rows are not pulled towards zero.
- No row is `NaN`. `min_periods` defaults to 0, so even row 0 gets a value: its own, 21.8.

<PythonPanel code={examples.tyc} />

`rolling(3, min_periods=1)` and `ewm(span=3)` agree on row 0 and stay close. At row 3, where the
temperature jumps to 22.2, the weighted mean (21.96) follows faster than the moving mean (21.83),
because the newest row alone weighs more than half.

## A spike in the window

On 12 March at 03:00 the Aristarchus heater spiked to 33.1 °C in the hourly week. Watch what each
mean does with it over the next hours:

<PythonPanel code={examples.spike} />

- `rolling(5)` holds the spike for exactly five rows: from 03:00 to 07:00 the mean stays at 26.9 or
  above. At 08:00 it drops by 1.28 °C to 26.18, although the reading at 08:00 (26.7) is ordinary:
  the spike has just fallen out of the window. A moving window jumps twice, when a value comes in
  and when it leaves.
- `ewm(span=5)` reacts more at 03:00 (28.07) and then lets the spike fade: 27.15 at 04:00, 26.6 at
  05:00. It never drops out all at once, so there is no second jump.

The step-through shows the weights behind it. Here the `loc` slice comes before `ewm`, so the mean
starts at midnight and its values differ from the panel's, which has the whole week behind it. Pick
row 03:00: the spike weighs 0.415 in its own mean. At 09:00, six hours later, it still weighs 0.030.

<StepPlayer code={frames.spike} start="window" />

## span, alpha, com, halflife

The decay is one number, and you give it in exactly one of four ways:

- `alpha=0.5`: the factor itself. Each step back multiplies the weight by 1 − alpha.
- `span=3`: alpha = 2 / (span + 1). The number reads like the size of a window.
- `com=1`: the centre of mass, alpha = 1 / (1 + com).
- `halflife=1`: the number of rows after which a weight has halved.

All four of these examples give alpha = 0.5 and, on the Tycho series, the same means. Pass two of
them and pandas raises a `ValueError`.

## adjust=False: the recursive form

Many textbooks define the exponential moving average step by step: the new mean is alpha × the
new value + (1 − alpha) × the previous mean. That is `adjust=False`:

<PythonPanel code={examples.adjust} />

At row 1 the recursive form gives 0.5 × 21.6 + 0.5 × 21.8 = 21.7. The default gives 21.67: it weighs
row 1 with 0.667 and row 0 with 0.333. With `adjust=False`, row 0 stands in for everything before
it and keeps its larger weight. The two forms come closer with every row: at row 5 they differ by
less than 0.01.

## Rows or time

Like `rolling(3)`, `ewm` counts rows. Kepler's logger was offline on 11 March from 13:00 to 15:00,
so the reading at 16:00 comes right after the one at 12:00. With `times=` and a `halflife` given as
a duration such as `"2h"`, the weights decay with the time that has passed instead:

<PythonPanel code={examples.times} />

At 16:00 the row-based mean treats 12:00 as one row back and gives 19.85. The time-based one knows
that 12:00 is four hours back, two half-lives, so the older readings count less there and the mean, 19.75, is
closer to the new reading of 19.6. With `times=` the `halflife` must be a duration; a plain number
raises a `ValueError`.

<TryThis>

- Smooth the Aristarchus series with `ewm(span=10)` and with `ewm(span=2)`. How high does the mean go
  at 03:00? (27.14 and 30.55: a smaller span reacts more.)
- Check that `alpha=0.5`, `com=1` and `halflife=1` give the same means as `span=3` on the Tycho series,
  e.g. with `(tyc.ewm(span=3).mean() == tyc.ewm(com=1).mean()).all()`.
- Compute `ari.ewm(span=5).mean() - ari.rolling(5).mean()`. At 03:00 the weighted mean is 1.17
  higher; at 08:00, once the spike has left the window, it is 0.5 higher.

</TryThis>

**Takeaway:** `ewm(…).mean()` weights every row so far, the newest most, with weights that shrink by
1 − alpha per row. It follows changes quickly, and a spike fades instead of dropping out of a window.
Set the decay with exactly one of `span`, `alpha`, `com` or `halflife`; `adjust=False` is the
recursive textbook form, and `times=` with a `halflife` like `"2h"` lets the weights decay with time
instead of rows.
