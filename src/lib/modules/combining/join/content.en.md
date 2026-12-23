<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import SqlCompare from '#lib/editor/SqlCompare.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
	import sql from './sql.ts';
</script>

`plantings` only knows a module by its code: `ARI`, `KEP`, `PLA`. What is the module's name, its
zone, its light? That lives in `modules`, a **lookup table** with exactly one row per `module_id`.
If you make `module_id` the index of that table, it behaves like a dictionary: give it a key, get
the row. <DocLink api="DataFrame.join" /> then does that lookup for every planting at once.

```python
plantings.join(modules.set_index("module_id"), on="module_id")
```

First <DocLink api="DataFrame.set_index" /> moves the `module_id` column into the index. Then
`join` takes the plantings' column named in `on=` and looks each value up in that index.

<StepPlayer code={frames.lookup} start="merge" />

Things to notice:

- After `set_index("module_id")` the key is the **index**, named `module_id`. It is no longer a
  column, so the lookup table has only `name`, `zone`, `light`, `area_m2`, `opened` left.
- `join` is a **left** join by default (`how="left"`). All 10 plantings stay. A planting whose key
  isn't in the lookup would get `NaN` in the new columns; here every key is found.
- The result keeps the **left table's index**, 0 to 9, and its columns: first the plantings'
  columns, then the lookup's. `merge` always builds a fresh index instead.
- `join` is a shortcut for a merge on the index: here it is the same as
  `plantings.merge(modules, on="module_id", how="left")`, see <DocLink api="DataFrame.merge" />.

Now in real pandas:

<PythonPanel code={examples.lookup} />

The first print is the lookup table: `module_id` sits left of the columns as the index, not as a
column. The second is the joined plantings. Plato's planting 4 and 8 both got `Plato`, `core`,
`light pipe`: one lookup row serves every planting of that module.

<TryThis>

- Index on index: `crew.set_index("crew_id").join(rota.set_index("crew_id"))` (load both with
  `pd.read_csv`). Without `on=`, `join` matches index against index. The commander (crew 1) has no
  rota row, so `shift` and all the weekdays are `NaN`.
- Join the crew onto the lookup: `crew.join(modules.set_index("module_id"))`. pandas raises a
  `ValueError`: columns overlap but no suffix specified. Both tables have a `name` column. Add
  `lsuffix="_crew"` and the crew's one becomes `name_crew`; `rsuffix` renames the right one.
- Keep only some plantings, for example `plantings[plantings["plants"] > 40]`, and join again. The
  result keeps those rows' original index labels. Do the same with `merge` and the index starts at 0.

</TryThis>

<SqlCompare pair={sql.lookup}>

`join` with a lookup table is a `LEFT JOIN` on the lookup table's primary key: `m.module_id` matches
`p.module_id`. SQL has no index to move the key into. `module_id` is an ordinary column on both
sides, and the join condition names it. Because both columns are named `module_id`, SQL would
return the key twice; the query picks the lookup's columns by name to avoid that.

</SqlCompare>

**Takeaway:** `set_index(key)` turns a lookup table into a dictionary, and
`left.join(lookup, on=key)` attaches its columns to every row of `left`. It is a left join that
keeps the left index; unmatched keys give `NaN`. Columns with the same name need `lsuffix` or
`rsuffix`. It is merge on the index, so reach for `merge` when both sides are plain columns.
