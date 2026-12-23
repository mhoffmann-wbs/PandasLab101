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

Warm alone is not a problem. Warm and dry at the same time is: plants lose water fast. One mask
can't say that, but two masks can be combined into one, row by row, with three operators:

- `a & b` is **and**: `True` only where both masks are `True`.
- `a | b` is **or**: `True` where at least one mask is `True`.
- `~a` is **not**: flips every `True` to `False` and back.

Step through the filter for "warmer than 22 °C and below 70 % humidity". The two comparisons give
two masks, `&` merges them, and the merged mask filters the table.

<StepPlayer code={frames.both} start="compute" />

A row passes only if both masks say `True`. Reading 8 (Copernicus at 06:10) is warm, but its
humidity is 71.4 %, so the second mask stops it. And the index jumps again: the row labels are
those of the original table.

Run the same idea in real pandas, with each mask in a variable:

<PythonPanel code={examples.combine} />

The table shows the 8 rows that are warm and dry. The last line counts the other combinations:
29 rows are warm **or** dry, and `~warm` keeps 15 rows, the ones that are not warm. That is one
more than `readings["temp_c"] <= 22` gives (14). The Plato row with the missing temperature is
not warm, so `~` keeps it. A comparison can't tell "cool" from "unknown", and neither can the
negation.

**Why the brackets?** `&` and `|` bind tighter than `>` and `<`. Without brackets, Python reads
`readings["temp_c"] > 22 & readings["humidity_pct"] < 70` as
`readings["temp_c"] > (22 & readings["humidity_pct"]) < 70` and pandas raises a `TypeError`: it
can't do a bitwise "and" between a number and a column of floats. When you write the masks in
variables, or put every comparison in its own brackets, the problem doesn't arise:
`(readings["temp_c"] > 22) & (readings["humidity_pct"] < 70)`.

**Why not `and` / `or`?** They want a single `True` or `False`, and a Series with 30 values
isn't one. pandas refuses with `ValueError: The truth value of a Series is ambiguous`. The same
goes for `not`. Use `&`, `|`, `~` whenever a Series is involved.

<TryThis>

- Add a third condition: `readings[warm & dry & (readings["co2_ppm"] > 900)]`. Which rows are
  left? Why do the brackets matter around the last comparison but not around the variables?
- Count the rows with <DocLink api="Series.sum" />: `(warm & dry).sum()`.
- Select Copernicus or Aristarchus with `|`:
  `readings[(readings["module_id"] == "COP") | (readings["module_id"] == "ARI")]`. How many rows?
- Remove the brackets in `readings["temp_c"] > 22 & readings["humidity_pct"] < 70` and read the
  error. Then replace `&` with `and`: a different error.

</TryThis>

## One module, one glitch

Masks of different columns often answer a question about one module: the heater of Aristarchus
(`ARI`) is suspected of a glitch. Aristarchus runs at about 26 °C, so a reading above 30 °C is not
normal. "Module ARI **and** above 30 °C" is one mask for the module, one for the value, joined
with `&`.

A fourth operator is `^`, **exclusive or**: `True` where exactly one of the two masks is `True`.
Warm xor dry leaves the rows that are warm but humid, or cool but dry.

<PythonPanel code={examples.glitch} />

The first table is a single row: Aristarchus at 06:50 with 31.8 °C, label 23, after five readings
between 25.6 and 26.8 °C. The second line shows three counts: 21 rows for `^`, 8 for `&`, and 29 for
`|`. The numbers add up, because `|` is "exactly one" plus "both": 21 + 8 = 29.

The last line is the trap from above, with the masks in variables. `warm & readings["humidity_pct"] < 70`
is read as `(warm & readings["humidity_pct"]) < 70`. pandas doesn't raise an error here: it turns the
humidity into `True` and `False`, and a comparison of that mask with 70 is `True` everywhere. The
filter keeps all 30 rows. When a filter returns more than you expect, check the brackets first.

<TryThis>

- Which readings does `readings[ari | spike]` return? Compare the count with the `&` version.
- Replace `^` by `!=` between the two masks: `warm != dry`. Is it the same mask?

</TryThis>

Listing many values with `|` gets long. The next module has a shorter way for the "one of these
values" case.

<SqlCompare pair={sql.notWarm}>

`&`, `|` and `~` are `AND`, `OR` and `NOT`, and SQL needs no extra brackets: its comparisons bind
more tightly than `AND`. Watch the `NOT`, though. pandas answers `NaN > 22` with `False`, so
`~` turns it into `True` and Plato's dropout is among the 15 rows. In SQL, `NULL > 22` is unknown,
and `NOT` unknown is still unknown, so `WHERE NOT (temp_c > 22)` alone returns only 14 rows. The
`OR temp_c IS NULL` brings the missing row back.

</SqlCompare>

**Takeaway:** combine masks with `&`, `|` and `~`, and put each comparison in its own brackets,
because `&` and `|` bind tighter than comparisons. `and`, `or` and `not` raise a `ValueError` on
a Series.
