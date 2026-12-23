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

The columns of `earth_manifest.csv` are awkward to work with: `Shipment No` has a space and capitals,
so you can't write `manifest.Shipment No`, and you have to remember the exact spelling in every
`["…"]`. The usual fix is to rename them to short lowercase names, and to drop columns you don't
need.

The method <DocLink api="DataFrame.rename" /> takes `columns=` and a dict from old name to new name. It
returns a new frame and leaves the original alone. <DocLink api="DataFrame.drop" /> with `columns=`
does the same for removal. Step through a rename followed by a drop:

<StepPlayer code={frames.tidy} start="rename" />

The renamed columns are marked in the first step, the dropped `Notes` column in the second. The rows
don't change. Run it in pandas:

<PythonPanel code={examples.tidy} />

- `rename` changes only the names in the dict (the other columns, `Shipped` and `Notes`, keep their
  names). A name that doesn't exist is **ignored silently**: renaming `Colour` changes nothing and
  raises no error. Check the result if a rename seems to do nothing: it is usually a typo or a stray
  space in the old name.
- To clean all names at once, work on <DocLink api="DataFrame.columns" /> directly:
  `manifest.columns.str.lower().str.replace(" ", "_")` lowercases every name and swaps spaces for
  underscores. Assign the result back to `manifest.columns`.
- `drop(columns=["notes"])` gives back a frame without `notes`, shown here with `head(3)`
  (see <DocLink api="DataFrame.head" />). The original keeps its five columns: like `rename`, `drop`
  returns a new frame and leaves yours alone until you assign the result.

<TryThis>

- Rename a single column with `manifest.rename(columns={"qty": "quantity"})` and print the columns.
- Drop a column that doesn't exist: `manifest.drop(columns=["colour"])`. Unlike `rename`, this
  raises a `KeyError`. Add `errors="ignore"` to silence it.
- Drop two columns at once by listing both: `manifest.drop(columns=["notes", "shipped"])`.
- With the cleaned names you can write `manifest.item` instead of `manifest["item"]`. Why could
  you never do that with the original `Shipment No`?
- Pass a function instead of a dict: `pd.read_csv("earth_manifest.csv").rename(columns=str.lower)`
  lowercases every name, but `Shipment No` becomes `shipment no`: the space stays.
- With <DocLink api="DataFrame.add_prefix" /> you put text in front of every name: `manifest.add_prefix("m_").columns`
  starts with `m_shipment_no`. `add_suffix` adds it at the end.
- With <DocLink api="DataFrame.set_axis" /> you replace all names by position:
  `manifest.set_axis(["no", "item", "qty", "date", "note"], axis=1)`. A list of the wrong length raises a
  `ValueError`, unlike a typo in `rename`.

</TryThis>

<SqlCompare pair={sql.tidy}>

SQL renames with `AS` in the column list, and dropping a column means leaving it out. So
where pandas names what goes away, SQL names what stays. Like `rename` and `drop`, the query leaves
the stored table as it is.

</SqlCompare>

**Takeaway:** `rename(columns={old: new})` fixes names, silently skipping unknown ones, and
`columns.str.lower().str.replace(" ", "_")` cleans them all at once. `drop(columns=[...])` removes
columns and raises for names that don't exist. Both return a new frame.
