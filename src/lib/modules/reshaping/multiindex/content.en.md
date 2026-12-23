<script>
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

A <DocLink api="MultiIndex" /> has several labels per row, and `loc` reads them from the outside in. Here is
the harvest weight per module and grade: `harvests` merged with `plantings` to get the module, then
`groupby(["module_id", "grade"])["kg"].sum()`. The result is a Series with 10 rows and two index levels,
`module_id` (outer) and `grade` (inner). The previous module moved the inner level into the columns; here
you keep it in the index and select from it.

<PythonPanel code={examples.select} />

Three selections, and what each one gives back:

- **One label, the outer level.** `kg.loc["ARI"]` returns the three Aristarchus rows. The level you
  selected on is gone, and the inner level `grade` is now the index: A 18.1, B 14.8, C 4.9.
- **A tuple, one row per level.** `kg.loc[("ARI", "A")]` names a row completely and returns a single
  number, 18.1. `kg.loc["ARI", "A"]` (without the parentheses) is the same selection.
- **The inner level: `xs`.** <DocLink api="Series.xs" /> (cross-section,
  also <DocLink api="DataFrame.xs" /> for frames) selects on a level you name, here
  `kg.xs("A", level="grade")`. It returns the A harvest of every module that has one, indexed by
  `module_id`: ARI 18.1, COP 1.2, KEP 18.0, PLA 8.2. TYC delivered no A and is not in the result.

Selecting the inner level with plain `.loc` does not work. `kg.loc["A"]` looks for `"A"` in the
**outer** level, and there is no module of that name, so it raises `KeyError: 'A'`. The same goes for
a tuple with a label that does not exist: `kg.loc[("ARI", "D")]` raises `KeyError: ('ARI', 'D')`.

## Slicing with IndexSlice

`xs` takes one value. For several at once, or for a frame where you also want to pick columns,
write a tuple with one entry per level and `slice(None)` for "everything" on a level. <DocLink api="IndexSlice" />
(`pd.IndexSlice`) spells that out with the usual slice syntax:

<PythonPanel code={examples.slice} />

`kg.loc[pd.IndexSlice[:, "A"]]` is the same as `kg.loc[(slice(None), "A")]`: every module, grade A. On a
Series it gives what `xs` gave, with the same four rows. The second selection takes the modules
from `"ARI"` to `"KEP"` (a label range, end included) and the grades `A` and `C`: five rows. On a
DataFrame you write `df.loc[(slice(None), "A"), :]`, with the `:` for the columns.

To leave the MultiIndex altogether, call <DocLink api="Series.reset_index" /> (<DocLink api="DataFrame.reset_index" /> for frames), as you did in the groupby chapter: both
levels become ordinary columns, `module_id`, `grade` and `kg`, and the index is a plain 0 to 9. Then you
select with masks again.

<TryThis>

- `kg.xs("ARI", level="module_id")` is the same as `kg.loc["ARI"]`: `xs` also works on the outer level.
- `kg.xs("A", level="grade", drop_level=False)` keeps both levels in the result, so you still see
  which module each row belongs to.
- `kg.loc["ARI":"COP"]` slices the outer level and returns 5 rows (all of Aristarchus and Copernicus).
  Label slices need a sorted index; `groupby` sorts its keys, so `kg.index.is_monotonic_increasing` is `True`.
- `kg.loc[[("ARI", "A")]]` with a list of tuples returns a Series with one row and keeps the index,
  where `kg.loc[("ARI", "A")]` returns a bare number.
- Do the same on a DataFrame: `kg.to_frame()` and then `.loc[(slice(None), "A"), :]` gives the four A rows
  with both index levels.

</TryThis>

**Takeaway:** `loc` with one label selects on the **outer** level and drops it; a tuple names a full row.
For the inner level use `xs(value, level=...)`, or `pd.IndexSlice` for several values and ranges. A plain
`loc["A"]` on an inner-level label raises `KeyError`. `reset_index()` turns the levels back into columns.
