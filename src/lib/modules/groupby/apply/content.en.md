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

Mission Control asks how uneven each grade's harvests are: the gap between the heaviest and the
lightest harvest per grade. `agg` knows `"max"` and `"min"`, but there is no name for "max minus
min". You don't need one. Wherever `agg` takes a function name, it also takes a function of your
own, a `lambda` or a `def`.

## agg with your function: one value per group

pandas calls your function once per group and hands it that group's values as a Series. Whatever
single value it returns becomes the group's row of the result.

```python
harvests.groupby("grade")["kg"].agg(lambda s: s.max() - s.min())
```

Step through it: the table, the split by grade, the column, the function per group.

<StepPlayer code={frames.spread} start="aggregate" />

Things to notice:

- The lambda runs three times, once per grade. The ungraded harvest (14, 1.9 kg) is in no group, as
  with every groupby, so it is never passed to the function.
- `s` is a Series: the `kg` values of one grade, with their original index labels. Anything that
  works on a Series works inside the lambda.
- The function must return one value. Returning a whole Series, such as `lambda s: s * 2`, raises
  `ValueError: Must produce aggregated value`.
- Grade B has by far the widest spread, 39.6 kg: its harvests run from 1.4 kg to 41.0 kg. Grade C
  has two harvests, 3.5 kg apart.

Now in real pandas, also with a `def` and in a list or a named aggregation
(<DocLink api="api.typing.SeriesGroupBy.agg" />):

<PythonPanel code={examples.spread} />

In a list the column is named after the function, `spread`. A `lambda` has no name of its own:
alone in a list its column is `<lambda>`, and in a list of several functions pandas numbers the
lambdas, `<lambda_0>`, `<lambda_1>` and so on. Named aggregation (`spread=…`) avoids both.

pandas infers the result's dtype from the values your function returns, not from the column. A
lambda that returns the label of the heaviest harvest, `lambda s: s.idxmax()`, gives `int64` labels
(9, 5 and 10) even though `kg` is a float column.

## apply: the whole group, any result

Now Mission Control wants the two heaviest harvests of each grade, as full rows. That is not one
value per group, and `agg` can't return rows. The method that can is
`apply` (<DocLink api="api.typing.DataFrameGroupBy.apply" />). It hands your function each group
as a DataFrame and combines whatever comes back.

```python
harvests.groupby("grade").apply(lambda g: g.nlargest(2, "kg"))
```

<StepPlayer code={frames.top} start="apply" />

Things to notice:

- `g` is the group's rows with every column except the key. In pandas 3 the `grade` column is never
  passed to the function. The old `include_groups=True` raises a `ValueError`, and
  `include_groups=False` is just the default written out.
- Each call returns two rows. pandas stacks them group after group and puts the group key in front
  of each row's own label, so the index has two levels: `('A', 9)`, `('A', 0)`, `('B', 5)`,
  `('B', 11)`, `('C', 10)` and `('C', 12)`.
- The rows keep their order inside each group, heaviest first, because that is what `nlargest`
  returned.

<PythonPanel code={examples.top} />

With `groupby(..., group_keys=False)` the key isn't added, and the rows keep only their own labels:
9, 0, 5, 11, 10 and 12.

What `apply` builds depends on what your function returns. There are three cases:

<PythonPanel code={examples.shapes} />

1. **One value per group** gives a Series with the groups as its index, like `agg`. The function
   here reads two columns at once, the date of the row where `kg` is largest. A function on one
   column's values can't do that: B's heaviest harvest was on 2041-03-08.
2. **A Series with the same labels in every group**: the labels become columns, one row per group.
   `n` comes out as `7.0`, not `7`: the Series `{"n": 7, "kg": 45.5}` already holds floats, because
   one Series has one dtype.
3. **Rows** (a DataFrame, or a Series whose labels differ per group) are stacked with the key in
   front, as above. Grade C has no harvest over 10 kg and so contributes no rows.

## Why it is slow, and what to use instead

`sum`, `max` and the other built-in aggregations run over all groups at once in compiled code. Your
function is Python. pandas has to cut out each group, build a Series or DataFrame for it, and call
your function, once per group. With three grades you won't notice. With many groups you will:

<PythonPanel code={examples.fast} />

Both give the same 168 values, but the lambda version is many times slower (the exact numbers
depend on your machine). So reach for your own function only when no built-in does the job:

- `lambda s: s.max() - s.min()` is `by_grade["kg"].max() - by_grade["kg"].min()`: two built-in
  aggregations, then one subtraction of two Series.
- `apply(lambda g: g.nlargest(2, "kg"))` is close to
  `harvests.sort_values("kg", ascending=False).groupby("grade").head(2)`: the same six rows, but in
  the order of the sort (B's 41.0 kg first), with their own labels and the `grade` column kept.
- `apply(lambda g: len(g))` is `size()` (<DocLink api="api.typing.DataFrameGroupBy.size" />), and
  a per-row result is a job for `transform`.

<TryThis>

- Return the label of each grade's heaviest harvest, `agg(lambda s: s.idxmax())`. You get 9, 5 and
  10, with dtype `int64`.
- Return the whole Series, `agg(lambda s: s * 2)`, and read the `ValueError`.
- Put a lambda in a list with two names: `agg(["max", "min", lambda s: s.max() - s.min()])`. The
  third column is `<lambda_0>`.
- Pass `include_groups=True` to `apply` and read the `ValueError`.
- Check that `by_grade.apply(lambda g: len(g))` equals `by_grade.size()` with `.equals(...)`: it is
  `True` (7, 5 and 2 harvests).
- Change the top-two `apply` to `g.nlargest(1, "kg")`. You get the heaviest harvest of each grade,
  still with a two-level index.

</TryThis>

<SqlCompare pair={sql.spread}>

SQL writes the spread as an expression of two aggregates, `MAX(kg) - MIN(kg)`: that is the
vectorised pandas version, not the lambda. `WHERE grade IS NOT NULL` drops the ungraded harvest,
which pandas leaves out of every group, and `AS kg` keeps the column's name, as pandas does.

</SqlCompare>

<SqlCompare pair={sql.top}>

The top rows per group are a window function in SQL: `ROW_NUMBER()` numbers the harvests of each
grade from the heaviest, and the outer query keeps numbers 1 and 2. On the pandas side
`reset_index(level=0)` turns the grade back into a column, since SQL has no index.

</SqlCompare>

**Takeaway:** `agg(func)` calls your function once per group with the group's values and needs one
value back; `apply(func)` hands it the whole group as a DataFrame and combines what it returns: one
value, a Series that becomes columns, or rows stacked under the group key. Both run Python once per
group, so use a built-in aggregation or `transform` when one exists.
