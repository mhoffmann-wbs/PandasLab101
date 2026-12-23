<script>
	import Lesson from './Lesson.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Every 10 minutes, each grow module of the Selene greenhouse sends one line to the sensor log:
temperature, humidity and CO₂. The log is a CSV file, plain text with one row per line and commas
between the values. To pandas, all of it is just text at first.

<Lesson />

The function <DocLink api="read_csv" /> reads that text and turns it into a **DataFrame**, a table
with named columns. While reading, it looks at the values of each column and picks a **dtype** for it, a type that
fits every value in that column.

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

**Takeaway:** `pd.read_csv` guesses a dtype for every column. Check `dtypes` right after reading:
numbers that turned into floats and dates that stayed text are the most common surprises.
