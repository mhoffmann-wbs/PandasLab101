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

A computed Series is only useful once it sits in the table. There are two ways to put it there, and
they differ in one important point: does the original table change?

The first way is plain assignment: `crops["span_c"] = crops["temp_max_c"] - crops["temp_min_c"]`.
It adds the column to `crops` itself, in place. The second
is <DocLink api="DataFrame.assign" />: `crops.assign(span_c=…)` leaves `crops` alone and returns a new
table with the extra column. The name of the new column is the keyword.

<StepPlayer code={frames.span} start="assign" />

Because `assign` returns a table, you can call the next method on it right away. That is what
makes it good for chains: one step after the other, no temporary variables. When a step needs the
table **as it is at that point of the chain**, pass a function: `lambda d: …` gets the current table
as `d`.

<StepPlayer code={frames.chain} start="assign" />

The second `assign` uses `d["span_c"]`, a column that doesn't exist in `crops` itself. Only the
lambda sees it, because it receives the result of the first `assign`.

Run all three variants in real pandas:

<PythonPanel code={examples.assign} />

The first line prints `False`: after `crops.assign(…)` the original has no `span_c`. The table `wide`
has it, with 6.0, 6.0 and 7.0 for the first three crops. After the plain assignment the check
prints `True`: now `crops` itself changed. The chain ends with two new columns, and only Bloomsdale
and Tycho Early, both with a range of 8.0, are `wide`.

<TryThis>

- Build the chain on a fresh table and put both columns into a single call:
  `pd.read_csv("crops.csv").assign(span_c=lambda d: d["temp_max_c"] - d["temp_min_c"], wide=lambda d: d["span_c"] > 7)`.
  Keyword arguments are evaluated from left to right, so `wide` can use `span_c`.
- Assign a single value: `crops["unit"] = "C"` fills every row with it.
- Print `crops.columns.tolist()` before and after the plain assignment to see where the new column
  lands: always at the end.
- Filter first, then add the column: `crops.query("temp_min_c >= 18").assign(span_c=lambda d: d["temp_max_c"] - d["temp_min_c"])`.
  The lambda gets the 5 crops that passed the query, with their original labels 0, 4, 5, 6 and 7.
  `query` already returned a new table, so `assign` adds the column to that copy and the original
  `crops` is not touched.

</TryThis>

<SqlCompare pair={sql.span}>

`assign` is `SELECT *` plus one more expression with `AS`: all columns, and the new one at the end.
Neither changes the stored table. `assign` returns a new DataFrame, and a `SELECT` only reads.

</SqlCompare>

**Takeaway:** `df["col"] = …` changes the table you have, `df.assign(col=…)` gives you a new one.
Use `assign` with a `lambda d: …` in chains, so each step sees the table as it is at that point.
