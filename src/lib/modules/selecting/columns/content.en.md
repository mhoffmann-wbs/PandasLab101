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

The readings table has six columns, but a botanist checking the heaters only needs two: which
module, and how warm. Square brackets on a table pick columns by name, and what you get back
depends on what you put between the brackets.

A single name gives one column as a **Series**: `readings["temp_c"]`. A **list** of names gives a
smaller **DataFrame**: `readings[["module_id", "temp_c"]]`. That is why you see double brackets:
the outer pair is the indexing, the inner pair is the list.

Step through both. The first player picks one column, the second a list.

<StepPlayer code={frames.one} start="columns" />

<StepPlayer code={frames.two} start="columns" />

The new table has only the columns you listed, in the order you listed them. Ask for
`readings[["temp_c", "module_id"]]` and the columns swap places. The index is untouched: still
labels 0 to 29.

Now run it in real pandas:

<PythonPanel code={examples.pick} />

The first two lines tell the two results apart: `Series (30,)` has one dimension, a length of 30;
`DataFrame (30, 2)` has 30 rows and 2 columns (<DocLink api="DataFrame.shape" />). A Series prints
with its name and dtype at the bottom, a DataFrame as a table. A list with just one name,
`readings[["temp_c"]]`, still gives a DataFrame with a single column.

**Attribute access.** You may also see `readings.temp_c`. It returns the same column, and it is
shorter. Brackets are the safer habit:

- A name must look like a Python variable. A column called `"temp c"` can only be written
  `readings["temp c"]`.
- A column name can clash with a method. The `rota` table has a column `shift`, but a DataFrame
  also has a method called `shift`. `rota.shift` gives you the method, `rota["shift"]` the column.
- Brackets take any expression, for example a variable that holds the name: `readings[name]`.

A name that doesn't exist raises a `KeyError`, with attribute access an `AttributeError`. Either
way it fails loudly. Watch for one more slip: `readings["module_id", "temp_c"]` without the inner
list is a `KeyError` too, because pandas takes the comma for a single key made of two parts.

<TryThis>

- Swap the order: `readings[["temp_c", "module_id"]]`. Which column comes first now?
- Pick three columns, and add <DocLink api="DataFrame.head" /> to see only a few rows:
  `readings[["module_id", "taken_at", "co2_ppm"]].head()`.
- Try `readings["temperature"]`. Which error do you get, and what does it name?
- Load `rota = pd.read_csv("rota.csv")` and print `rota.shift`, then `rota["shift"]`.

</TryThis>

<SqlCompare pair={sql.pick}>

The list in the double brackets is the column list after `SELECT`, in the same order.
`SELECT *` is the whole table, like `readings` on its own. The difference: pandas keeps the index
next to the columns you picked, SQL returns only what you name.

</SqlCompare>

**Takeaway:** `df["col"]` gives a Series, `df[["a", "b"]]` gives a DataFrame with the columns in
the order of your list. Use brackets rather than `df.col`: they work for every name and never
collide with a method.
