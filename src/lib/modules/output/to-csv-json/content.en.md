<script>
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

A result that only lives in your notebook is not finished. Somebody wants the harvest totals as a
file, a web page wants them as JSON, a later script wants them back exactly as they were. Each
format has its own habits, and most surprises come from two things: what happens to the **index**,
and what happens to the **dtypes**. The overview is in the <DocLink guide="io" label="IO tools guide" />.

The example summarises the harvests per planting: total kilograms, the date of the last harvest and
its grade, with `grade` as a `category`:

<PythonPanel code={examples.csv} />

The method <DocLink api="DataFrame.to_csv" /> writes what `print` shows, one line per row, and `open(...).read()`
prints the file back so you see the exact text.

- The default writes the **index as the first column**. After the `groupby` the index is
  `planting_id`, so it is data and belongs in the file. It lands there under its name, which is
  fine.
- Use <DocLink api="DataFrame.reset_index" /> first when you want `planting_id` as an ordinary
  column, and then `index=False` to keep the file free of a second copy. Without `index=False` a
  plain row-number index is written too, with an **empty header**: the first line starts with a
  comma (`,planting_id,kg,...`) and the first row with `0`.
- `index=False` alone, on `totals`, would drop the ids and leave only the values. Check what the
  index holds before you throw it away.

Reading such a file back shows the second habit. A CSV is plain text, so it has no dtypes:

<PythonPanel code={examples.roundtrip} />

The first `read_csv` brings `last_harvest` and `grade` back as `str`: the `datetime64` and the
`category` are gone. An index written without `index=False` would also come back as a column
called `Unnamed: 0`. The second read gives the types back by hand with `parse_dates` and `dtype`
(see <DocLink api="read_csv" />), but you have to know them. That is the price of a format anybody
can open.

For web tools, <DocLink api="DataFrame.to_json" /> writes JSON. `orient="records"` gives a list of
objects, one per row, which is what most JavaScript code expects:

<PythonPanel code={examples.json} />

- `date_format="iso"` writes timestamps as text like `2041-03-11T00:00:00.000`. Leave it out and
  pandas warns that the default is deprecated and writes milliseconds since 1970, a long number
  such as `2246572800000`.
- `orient="records"` drops the index, so reset it first if it holds data. Other orients keep it:
  the default `"columns"` nests the values under each column name and index label, `"split"` and
  `"index"` and `"table"` arrange them differently.
- Its counterpart <DocLink api="read_json" /> reads it back. JSON has numbers and text only, so `last_harvest`
  returns as `str` and `grade` as `str`, the same loss as with CSV (`read_json` can convert date
  columns, but only for column names it recognises, and `last_harvest` is not one of them).

**Parquet** is the format that keeps the dtypes: the types are stored in the file, next to the
values, and the file is compact. It needs the `pyarrow` package, which the browser panel does not
have, so this one is code for your own machine (`pip install pyarrow`):

```python
import pandas as pd

harvests = pd.read_csv("harvests.csv", parse_dates=["harvested"])
harvests["grade"] = harvests["grade"].astype("category")
totals = harvests.groupby("planting_id").agg(
    kg=("kg", "sum"), last_harvest=("harvested", "max"), grade=("grade", "last")
).round({"kg": 1})
totals.to_parquet("totals.parquet")

back = pd.read_parquet("totals.parquet")
print(back.dtypes)
print(back.index.name)
```

Together, <DocLink api="DataFrame.to_parquet" /> and <DocLink api="read_parquet" /> give you `kg` as
`float64`, `last_harvest` as a datetime and `grade` as a `category`, and the index
`planting_id` comes back as the index. The file is binary, so you cannot read it in a text editor.
That is the trade: use CSV to hand a table to a person or a spreadsheet, JSON to hand it to a web
tool, Parquet to hand it to another pandas job.

<TryThis>

- In the first panel, write `flat` with `index=False` removed and print the first two lines. Where
  is the leading comma from?
- Write `totals` (not `flat`) with `index=False`. Which column is missing, and why can you no
  longer tell which planting a row belongs to?
- Read `flat.csv` with `pd.read_csv("flat.csv", index_col="planting_id")` and compare with the
  original `totals`: which dtypes are different?
- Change the JSON panel to `orient="split"` and look at the text.

</TryThis>

**Takeaway:** `to_csv` writes the index too, so decide: `reset_index()` when it holds data, then
`index=False`. CSV and JSON forget `datetime64` and `category`; restore them with `parse_dates` and
`dtype`. `to_json(orient="records", date_format="iso")` is the usual shape for web tools. Parquet
keeps the dtypes and is the format for passing a frame to your next pandas step.
