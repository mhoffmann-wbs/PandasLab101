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

The packing list has two yeast lines for shipment S-0008: same quantity, same date, same note. Someone
typed the line twice. You want it once, or the totals count the yeast double.

pandas has two tools. <DocLink api="DataFrame.duplicated" /> gives a boolean mask, `True` for every
row that repeats an earlier one. <DocLink api="DataFrame.drop_duplicates" /> removes those rows.
Try it on the file as it was typed:

<StepPlayer code={frames.typed} start="dedupe" />

Nothing happens. The two lines are not duplicates as typed: one says `yeast`, the other `Yeast`, and
pandas compares text exactly. (There is also a stray space around `Potassium nitrate`.) You have to
clean the text first. <DocLink api="DataFrame.assign" /> replaces the `Item` column with a cleaned
copy, built with <DocLink api="Series.str.strip" /> and <DocLink api="Series.str.lower" />:

<StepPlayer code={frames.clean} start="dedupe" />

Now the rows match on every column, and the second one is dropped. In pandas:

<PythonPanel code={examples.dupes} />

- `manifest.duplicated().sum()` is 0 for the raw data. After cleaning, `duplicated()` is `True` only
  for row 3, the second yeast line. The first occurrence is never marked.
- `drop_duplicates()` returns the 6 remaining rows, with the original labels (0, 1, 2, 4, 5, 6).
- By default every column has to match. With `subset` you name the columns that define a duplicate.
  `harvests.drop_duplicates(subset="planting_id")` keeps one harvest per planting: 15 rows become 8,
  and the harvests kept are the first of each planting (1, 2, 3, 5, 6, 7, 8, 12).
- `keep` decides which one survives: `"first"` (default), `"last"`, or `False` to drop every row that
  has a twin.

<TryThis>

- Use `keep="last"` in the harvest example. Which harvest ids are left now?
- With `keep=False`, `harvests.drop_duplicates(subset="planting_id", keep=False)` leaves only the
  plantings that have a single harvest. How many rows, and which ids?
- Count how many shipment numbers repeat: `clean.duplicated(subset="Shipment No").sum()`.
- Look at the removed rows instead of dropping them: `clean[clean.duplicated(keep=False)]` shows both
  yeast lines.

</TryThis>

## Keep the biggest

`keep="first"` keeps the first row in the table's current order, not the best one. Say you want only
the biggest harvest of each planting. Before you delete anything, look at what would go: with
`duplicated("planting_id", keep=False)`, 13 of the 15 harvests share their planting with another one.
Then sort so that the row you want comes **last** in every group, and keep the last. The second sort
key, `harvest_id`, makes the order the same on every machine when two harvests weigh the same.

<PythonPanel code={examples.biggest} />

The result has one row per planting, 8 in total. Planting 7 shows the difference: its biggest harvest
is 9 (1.4 kg), while `drop_duplicates(subset="planting_id")` from above kept harvest 2 (1.2 kg), the
first one in the table.

<SqlCompare pair={sql.planting}>

`drop_duplicates` on the selected columns is `SELECT DISTINCT`: the 15 harvests come from 8
plantings. The difference: `drop_duplicates` keeps whole rows and their index (with `keep` you
choose which one of the duplicates), `DISTINCT` keeps only the columns you select.

</SqlCompare>

**Takeaway:** `duplicated()` marks repeats and `drop_duplicates()` removes them. Text must match
exactly, so clean case and spaces first. `subset` picks the columns that count, and `keep` picks
which row of a group survives.
