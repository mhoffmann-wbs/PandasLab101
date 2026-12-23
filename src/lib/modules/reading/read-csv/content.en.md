<script>
	import Lesson from './Lesson.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
</script>

Every 10 minutes, each grow module of the Selene greenhouse sends one line to the sensor log:
temperature, humidity and CO₂. The log is a CSV file, plain text with one row per line and commas
between the values. To pandas, all of it is just text at first.

<Lesson />

The function <DocLink api="read_csv" /> reads that text and turns it into a **DataFrame**, a table
with named columns. While reading, it looks at the values of each column and picks a **dtype** for it, a type that
fits every value in that column.

Step through it on the table. The column headers show the dtype that `read_csv` picked, and the gap in
`co2_ppm` is the reason for its float type:

<StepPlayer code={frames.readings} />

Now in real pandas, with a look at the first rows and the types:

<PythonPanel code={examples.first} />

Look at the output. <DocLink api="DataFrame.head" /> shows the first five rows, and the
attribute <DocLink api="DataFrame.dtypes" label="dtypes" /> shows the type pandas picked for each
column:

- `reading_id` holds whole numbers only: `int64`.
- `module_id` and `taken_at` are text: `str`. The time stamps are **not** dates yet. pandas only
  parses dates when you ask it to (chapter 9).
- `co2_ppm` holds whole numbers, yet pandas made it `float64`, and `head()` shows `832.0`. One
  reading has no CO₂ value, and the missing value `NaN` is a float. A column with a gap can't stay
  `int64`.

The attribute <DocLink api="DataFrame.shape" label="shape" /> says how big the table is: 30 rows,
6 columns.

<TryThis>

- Add `print(readings.tail())` to see the last five rows. Which module do they belong to?
- Print `readings["co2_ppm"]` on its own. Which row has the gap (it shows `NaN`)?
- Read the file with `pd.read_csv("readings.csv", parse_dates=["taken_at"])`. What dtype does
  `taken_at` get now?
- Read it with `dtype={"co2_ppm": "Int64"}`. The column keeps whole numbers, the gap prints as `<NA>`
  and `832.0` becomes `832`. The next module explains the options of `read_csv`.

</TryThis>

## Another file, other surprises

`read_csv` works the same for every file. What changes is what the values make of it. Try the
`shipments` table, supplies from Earth, eight rows:

<PythonPanel code={examples.shipments} />

Three things stand out in the `dtypes`:

- `perishable` is `bool`. The file contains the words `True` and `False`, and `read_csv` recognises them,
  so you can count with the column: <DocLink api="Series.sum" /> adds up the `True` values and gives 2.
- `quantity` is `float64` although most amounts are whole numbers. The file writes every amount with a
  decimal point (`40.0`, `3.5`), and a number with a point reads as a float, even `40.0`.
- `eta` and `arrived` are `str`, again not dates. Three shipments have not arrived yet: their `arrived`
  field is empty and reads as `NaN`. <DocLink api="Series.isna" /> marks the gaps, and summing that mask counts them: 3.

The shape check matters here as well: `shipments.shape` is `(8, 7)`. Eight rows and seven columns are
quick to compare with what you expect from the file.

**Takeaway:** `pd.read_csv` guesses a dtype for every column. Check `dtypes` right after reading:
numbers that turned into floats and dates that stayed text are the most common surprises.
