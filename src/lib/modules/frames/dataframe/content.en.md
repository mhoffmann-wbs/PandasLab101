<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
</script>

The `modules` table of Selene Greenhouse lists the five grow modules: an id, a name, a zone, the
kind of light, the area and the opening date. In pandas such a table is a **DataFrame**. Think of
it as several Series standing side by side:

- every column is a Series with its own **name** and its own **dtype**: `area_m2` holds decimals,
  `name` holds text,
- all columns share **one index**, the row labels on the left. That is what keeps a row together:
  the values on one row belong to the same module,
- the table has a **shape**, rows by columns, and a list of **column labels**.

Pick one column and the table turns into a Series. Pick a list of columns and it stays a table.

<StepPlayer code={frames.zone} />

Two brackets, `modules[["name", "area_m2"]]`, ask for a list of columns, and the result is again a
DataFrame:

<StepPlayer code={frames.pair} />

Now ask real pandas about the table:

<PythonPanel code={examples.modules} />

The call to <DocLink api="read_csv" /> builds the DataFrame from `modules.csv`. Then the example
prints its parts:

- The attribute <DocLink api="DataFrame.dtypes" /> is itself a Series, with one dtype per column: `area_m2` is
  `float64`, the other five columns are text and show as `str`.
- The attribute <DocLink api="DataFrame.shape" /> is `(5, 6)`: five rows, six columns.
- The attribute <DocLink api="DataFrame.columns" /> is an index of its own, with the column names as labels.
- The attribute <DocLink api="DataFrame.index" /> is the row index, the labels 0 to 4.
- The last print is the column `zone`: a Series named `zone` that carries the row labels 0 to 4 of
  the table.

<TryThis>

- Print `modules["area_m2"].sum()`. <DocLink api="Series.sum" /> adds up one column: the total area
  is 154.0 m².
- Compare `modules["name"].shape` with `modules[["name"]].shape`. One bracket gives a Series,
  `(5,)`. Two brackets give a DataFrame with one column, `(5, 1)`.
- Print `modules.dtypes["area_m2"]`. A Series of dtypes can be indexed by column name like any other
  Series.

</TryThis>

## One gap changes a column's dtype

The `crops` table lists the crops that Selene grows, and how many days each needs until harvest. The
numbers are whole, but one crop has none: strawberries are everbearing, so the field is empty.

<PythonPanel code={examples.crops} />

`days_to_harvest` is `float64`, not `int64`, and the other numeric columns (`temp_min_c`,
`temp_max_c`) are floats anyway. The list shows why: the whole numbers print as `75.0`, `45.0`, … and
the strawberry is `nan`. A column has one dtype, and a whole number column can't hold a `NaN`, so pandas
took the dtype that can. <DocLink api="Series.isna" /> marks the missing values and `sum()` counts them: 1, the strawberry (crop 6). `crop_id` and the two text columns keep their dtypes; only the column with the gap changed.
Reading `dtypes` right after `read_csv` is how you spot this.

**Takeaway:** a DataFrame is columns that share one index, and each column has its own dtype.
`df.shape`, `df.columns`, `df.index` and `df.dtypes` describe it, `df["col"]` gives a Series that keeps
the index, and `df[["a", "b"]]` gives a smaller DataFrame.
