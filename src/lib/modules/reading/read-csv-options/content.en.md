<script>
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Plain `pd.read_csv("readings.csv")` works, but it guesses: it reads every column, keeps dates as
text and turns a column with a gap into floats. <DocLink api="read_csv" /> has parameters for
exactly these cases, so you get the table you want right away instead of repairing it afterwards.
Four of them cover most files (see also the <DocLink guide="io" label="IO tools guide" />):

- `usecols` lists the columns to read. The others are skipped.
- `parse_dates` lists the columns to turn into real timestamps.
- `dtype` maps a column name to the type it should have, instead of the guessed one.
- `na_values` lists extra strings that mean "missing" and become `NaN`.

The example uses the first three on the sensor log. There is nothing to step through here, the
whole point is in the printed dtypes:

<PythonPanel code={examples.options} />

- `usecols`: only `reading_id`, `taken_at` and `co2_ppm` arrive. The temperature and humidity
  columns are gone, which saves memory on a big file.
- `parse_dates`: `taken_at` is `datetime64[us]` now, not `str`. The values print the same, but you
  can compute with them now (chapter 9).
- `dtype`, first entry: `reading_id` is `str`. An identifier is a label, not a quantity, so it
  shouldn't be something you could add up by accident.
- `dtype`, second entry: `co2_ppm` is `Int64`, with a capital I. This is pandas' nullable integer
  type: it keeps whole numbers _and_ allows a gap. The missing value prints as `<NA>`, and the
  values print as `832` instead of `832.0`. The last print selects the gap with
  <DocLink api="Series.isna" />: reading 17, Kepler at 06:40.

The fourth parameter, `na_values`, matters when a file writes "missing" in its own way. Mission
Control's `earth_manifest.csv` has `unknown` in its `Qty` column. pandas doesn't know that word, so
it stays text. Tell it: `pd.read_csv("earth_manifest.csv", na_values=["unknown"])`. By default,
pandas already treats the empty field, `NA`, `n/a` and a few more spellings as missing, which is why
the `Shipped` value `n/a` in the same file became `NaN` without any help.

<TryThis>

- Remove `usecols`. How many columns does the table have now? Which dtype does `reading_id` keep
  if you also drop its `dtype` entry?
- Remove the `dtype` entry for `co2_ppm`. The gap turns into `NaN` and the column back into
  `float64`.
- Read `earth_manifest.csv` with `na_values=["unknown"]`. Which row now has `NaN` in `Qty`? Print
  the column's dtype: it is still `str`, as the other values contain units like `25 kg`.

- Read `earth_manifest.csv` with `skipinitialspace=True` and print the `Item` column. The blank
  _after the comma_ in `, Potassium nitrate ` is gone, but the blank before the next comma stays:
  the option strips leading spaces only. Cleaning the rest is a job for chapter 4.

</TryThis>

## Peek at a big file

A log can have millions of lines, and you only want to see what is in it. Two more parameters
limit what <DocLink api="read_csv" /> reads: `nrows` stops after that many data rows, and `skiprows`
leaves lines out. The sensor log is small, but the calls work the same way:

<PythonPanel code={examples.peek} />

- `nrows=10` gives 10 rows and the header, `(10, 6)`. A side effect: pandas guesses the dtypes from
  what it reads, so `co2_ppm` is `int64` here. The gap is in row 16 (reading 17) and `nrows` never gets that far.
  The whole file gives `float64`. A peek tells you the columns, not the final dtypes.
- `skiprows=range(1, 11)` skips the lines 1 to 10 of the file and keeps line 0, the header, so
  the columns keep their names. With `nrows=3` you get readings 11 to 13.
- `skiprows=10` is the trap: it skips the **first** ten lines, header included. The next line,
  a data row, becomes the header, and the column names are now `'10'`, `'COP'`, `'2041-03-14 06:30:00'`, …

**Takeaway:** state your expectations in `read_csv`: `usecols` for the columns, `parse_dates` for
timestamps, `dtype` for ids and for whole numbers with gaps (`"Int64"`), and `na_values` for
homemade "missing" words. `nrows` and `skiprows` let you peek into a file before you read all of it, but
`skiprows=10` skips the header too. Check `dtypes` afterwards, as always.
