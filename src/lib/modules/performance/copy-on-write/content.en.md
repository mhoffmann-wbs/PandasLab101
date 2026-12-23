<script>
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

In older pandas versions a filtered table might or might not be a copy, and the answer decided
whether your change reached the original. That is why `SettingWithCopyWarning` existed. pandas 3
has one simple rule, **Copy-on-Write** (see the <DocLink guide="copy_on_write" label="user guide" />):
every object you get from another one, be it a filtered subset, a selected column or the result of a
method, behaves like its own copy. Changing it never changes the original, and changing the original
never changes it.

pandas does not copy up front, which would be slow. The two objects share their memory until one of
them is written to, and only then is the data copied. You get the safety of a copy at the price of a
copy only when you write.

Take the ARI rows out of `readings` and overwrite their temperature. The `warnings` block records
any warning pandas raises:

<PythonPanel code={examples.subset} />

- `ari` has the six ARI rows and now holds `0.0` in `temp_c`.
- `readings` is untouched: the first values are still `21.8, 21.6, 21.7` and it contains no zero.
- No warning was raised. In older pandas this assignment printed a `SettingWithCopyWarning`, because
  nobody knew whether `ari` was a view of `readings`. Now it never is.

## Chained assignment does nothing

The old habit of writing two lookups in a row and assigning to the result is called chained
assignment. `readings[mask]["temp_c"] = 0.0` first creates a temporary object with `readings[mask]`,
and then assigns into that. Under Copy-on-Write the temporary object is a copy, so the write is lost.
pandas notices and warns you with a `ChainedAssignmentError`. The right way is a single <DocLink api="DataFrame.loc" /> on the original, with the rows and the column in one go:

<PythonPanel code={examples.chained} />

- The list of warnings is `['ChainedAssignmentError']`: one warning, and its class name says what
  went wrong.
- After the chained line `readings` still has `0` zeros. The assignment changed nothing.
- After `readings.loc[mask, "temp_c"] = 0.0` there are `6` zeros: the six ARI rows.

So if you want to change the original, say so in one step on the original. If you want a separate
table to change, take it out first, as in the previous example.

## Names are not copies

Copy-on-Write is about objects pandas creates. It does not change how Python names work:
`alias = readings` makes no new table, it gives the same one a second name. A change through one
name is visible through the other. When you really want an independent table, ask for it with <DocLink api="DataFrame.copy" />:

<PythonPanel code={examples.alias} />

- `alias is readings` is `True`, so writing to `alias` changed `readings`: `99.0` in row 0.
- `copied` is a separate table and still has the original `21.8`.

`.copy()` is for this case and for making your intent explicit. You don't need it to silence a
warning: there is none to silence any more, and you do not need it before every assignment.

## Sharing until the write

The sharing can be observed with `numpy.shares_memory`. A single column taken from a table points at
the same numbers. As soon as you write to it, it gets its own:

<PythonPanel code={examples.memory} />

- Before the write, `True`: `temps` and the column in `readings` are the same memory.
- After the write, `False`: the write triggered the copy of that one column.
- `temps` has `-1.0` in row 0, `readings` still `21.8`.

This is why a quick `readings[["temp_c"]]` or `readings.reset_index(drop=True)` costs hardly any
memory: nothing is copied until somebody writes.

<TryThis>

- In the first example, change `ari["temp_c"] = 0.0` to `ari.loc[ari.index[0], "temp_c"] = 0.0`.
  Does `readings` change? Does a warning appear?
- Replace `copied = readings.copy()` by `copied = readings` in the alias example. What does
  `copied.loc[0, "temp_c"]` show now?
- In the chained example, use `readings["temp_c"][readings["module_id"] == "ARI"] = 0.0` instead. It is chained too: the
  `readings` stay unchanged and the warning is the same.

</TryThis>

**Takeaway:** in pandas 3 a derived object is always independent, and pandas copies lazily, only
when you write. Change the original with one `.loc[mask, column] = value`, never with two lookups in
a row. A second name for a table is still the same table: use `.copy()` when you want a separate one.
