<script>
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import Lesson from './Lesson.svelte';
	import examples from './examples.ts';
</script>

CSV is the plainest file for a table, but data also comes as JSON, from loggers and web services, and
as Excel workbooks, from people. pandas reads both into the same DataFrame. The greenhouse has one of
each: Kepler's logger export `kep_logger.json` and Mission Control's supply sheet
`supply_sheet.xlsx`. Both lie next to the CSVs in the panels' working directory.

## JSON: flat and nested

The function <DocLink api="read_json" /> reads JSON that already has the shape of a table: a list
of records, one object per row, or an object of columns, one inner object per column (the default
`orient` for an object). Kepler's logger wraps its records in a header, though. Step through what
pandas makes of it:

<Lesson which="json" />

<PythonPanel code={examples.readJson} />

`read_json` gives 6 rows and 5 columns. The header fields are repeated on every row, and each record
sits whole, as a dict, in the `readings` column: not the table you want. `exported_at` is already a
datetime because `read_json` converts columns whose names look like dates, such as names ending in
`_at`.

The function <DocLink api="json_normalize" /> builds the table from the records instead.
`record_path="readings"` says where the list is, and `meta=` copies header fields onto every row.
It works on Python objects, not on a file, so `json.load` reads the file first:

<PythonPanel code={examples.normalize} />

- Inner keys become columns joined with a dot: `air.humidity_pct` and `air.co2_ppm`.
- Only the 16:00 record has an `event`, the reboot after the logger's outage, so the other rows get
  `NaN`. The outage itself leaves no records at all: the export jumps from 12:00 to 16:00.
- `json_normalize` doesn't convert dates: `taken_at` comes out as text, and the panel turns it into
  datetimes with `pd.to_datetime`, which chapter 9 explains.

## Excel: sheets and title rows

The function <DocLink api="read_excel" /> reads a sheet of a workbook. pandas needs an extra package for that:
`openpyxl` is the default for `.xlsx`. The Python in your browser doesn't have it, but it has
`python-calamine`, a fast reader, so the panels pass `engine="calamine"`. On your own computer you
install one of the two (`pip install openpyxl`, then you can leave out `engine`). Without either,
`read_excel` raises an `ImportError`.

The sheet "Shipments" starts with two title rows and an empty row:

<Lesson which="excel" />

<PythonPanel code={examples.excel} />

- Without `skiprows`, pandas takes the first row as the header: the first column is then called
  "Selene Greenhouse – supplies from Earth", and the real header lands in the data. `header=3`
  does the same as `skiprows=3`.
- The cells keep their types: `eta` and `arrived` are `datetime64` without any `parse_dates`,
  `perishable` is `bool`, and the three shipments of run R-17 that haven't arrived get `NaT`.
- `sheet_name` picks the sheet by name or by position; the default `0` is the first sheet.

## Several sheets

`sheet_name=None` reads every sheet into a dict, sheet name → DataFrame. The other options apply to
every sheet: with `skiprows=3` as well, "Runs" would lose its header row, and its first column would be
called `R-16`. So read "Shipments" on its own:

<PythonPanel code={examples.sheets} />

The `run` column links the two sheets, so a <DocLink api="DataFrame.merge" /> (chapter 7) puts the
launch date and cargo of its run next to every shipment.

<TryThis>

- Read the sheet "Runs" with `sheet_name=1`. Is it the same as `sheet_name="Runs"`?
- Add `sep="_"` to `json_normalize`: the inner columns are now called `air_humidity_pct` and
  `air_co2_ppm`.
- Leave out `meta=` (or call `pd.json_normalize(doc["readings"])`): how many columns are left? (5)
- Read only the first three columns of the shipments with `usecols="A:C"`, the way Excel names
  columns.

</TryThis>

**Takeaway:** `read_json` reads JSON that is already a table; for records nested inside a header,
load the file with `json.load` and flatten it with `json_normalize(record_path=…, meta=…)`.
`read_excel` reads one sheet (`sheet_name`, by name or position, `None` for all), skips title rows
with `skiprows` and keeps dates and booleans as they are typed in the sheet; it needs `openpyxl`
or `python-calamine` installed.
