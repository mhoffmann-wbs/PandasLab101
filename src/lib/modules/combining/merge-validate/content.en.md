<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
</script>

You want each planting's module temperature, so you merge `plantings` with `readings` on
`module_id`. It runs without an error, but `readings` holds six rows per module. Every planting
now meets six partners and is repeated six times. A later `sum` over this table would count each
planting six times, and nothing warns you.

```python
plantings[["planting_id", "module_id"]].merge(readings[["module_id", "temp_c"]], on="module_id")
```

Step through it. The match step shows how many partners each planting finds.

<StepPlayer code={frames.explode} start="match" />

A merge multiplies rows whenever a key is duplicated on the side you look up. The rule: a key that
appears `a` times on the left and `b` times on the right yields `a × b` rows. Here every module
appears once or more on the left and 6 times on the right: 10 plantings become 60 rows.

Ask pandas to check the relationship you expect with `validate=` in <DocLink api="DataFrame.merge" />:

- `"one_to_one"` (or `"1:1"`): keys are unique on both sides.
- `"one_to_many"` (`"1:m"`): unique on the left, duplicates allowed on the right.
- `"many_to_one"` (`"m:1"`): duplicates allowed on the left, unique on the right.

If the data breaks the promise, pandas raises <DocLink api="errors.MergeError" /> instead of
quietly multiplying rows. `validate` only checks; it never changes the result. Pair it with the
habit of comparing `len()` before and after a merge.

<PythonPanel code={examples.check} />

The explosion goes from 10 to 60 rows. `plantings.merge(harvests, …, validate="one_to_one")`
fails with `MergeError`: "Merge keys are not unique in right dataset; not a one-to-one merge",
because a planting has several harvests. `"one_to_many"` passes and gives 15 rows. Swapped around,
`harvests.merge(plantings, …, validate="many_to_one")` passes and keeps all 15 rows of `harvests`.

The fix for the temperature story: reduce `readings` to one row per module first, with <DocLink api="DataFrame.groupby" /> and <DocLink api="api.typing.SeriesGroupBy.mean" />, turn the
result back into a table with <DocLink api="Series.reset_index" />, and then merge many-to-one.
The result has 10 rows again, one per planting.

## Notice it by the numbers

The harvest total is the number to guard. Merge the 15 harvests with their plantings (many-to-one) and
`kg` still adds up to 146.6. Now merge on `module_id` with `readings`, which has six rows per module,
and every harvest is repeated six times:

<PythonPanel code={examples.total} />

Things to notice:

- The merge runs without an error: 15 rows become 90, and the sum is 879.6 kg, six times too high.
  No `NaN`, no warning. Only a total that doesn't match the source table gives it away.
- Look at the keys before you merge. <DocLink api="Series.duplicated" /> with `keep=False` marks every
  row whose key occurs more than once, not only the later ones. In `readings`, all 30 rows are marked
  and `is_unique` is `False`: not a key you can look up in.
- `validate` and `indicator=True` work together. `validate` stops a wrong relationship, and `_merge`
  then confirms that every row found its partner.

<TryThis>

- Change the first merge to `validate="many_to_one"`. Which error do you get, and which side has
  the duplicates?
- Try `validate="1:m"` on `plantings.merge(harvests, on="planting_id")`: the short spelling works
  the same as `"one_to_many"`.
- In the fix, drop `validate` and print `len(fixed)`. The count is the same, but nothing would
  warn you if `per_module` ever gained a duplicate module.

</TryThis>

**Takeaway:** duplicated keys multiply rows (`a × b` per key). Pass `validate="one_to_one"`,
`"one_to_many"` or `"many_to_one"` to turn a silent explosion into a `MergeError`, compare
`len()` before and after, and aggregate to one row per key before merging when you only need a
summary.
