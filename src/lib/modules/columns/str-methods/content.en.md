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

The crew writes a short log entry for every event. You want only the entries about Aristarchus
(`ARI`). A plain `==` only matches a whole value, but you are looking for a piece of text inside
it.

Python strings have methods for that: `"ARI heater spiked".lower()`, `.startswith(…)`. A Series is
not a string, so `entry.lower()` doesn't exist. The <DocLink api="Series.str" /> accessor is the
bridge: `entry.str.lower()` calls the string method on **every value** and returns a Series.
`.str.contains("ARI")` asks each entry whether it contains the text, so it gives a boolean mask,
and a mask filters rows.

<StepPlayer code={frames.contains} start="compute" />

Two entries mention `ARI`: the heater spike at 06:52 and the reset at 07:05. The log is read from
`crew_log.csv`, one row per entry.

Many `.str` methods follow the Python names: <DocLink api="Series.str.lower" />, <DocLink api="Series.str.len" />,
`strip`, `startswith`, `replace`. Slicing works too:
`.str[:3]` keeps the first three characters of each entry.

<StepPlayer code={frames.slice} start="compute" />

The first five entries start with a module code, but the last one starts with `Harvested`, so
`.str[:3]` gives `Har`. A slice takes characters by position, whether they are a code or not.

<PythonPanel code={examples.contains} />

The second table shows the slice and the length of each entry (37, 39, 27, 34, 34, 33). The
last block shows two things about crop varieties: `.str.lower()` returns `lunar red`,
`butterhead`, `regolith gold`, and the check for `"("` finds only the last one, "Micro Tom (dwarf)".

That check needs `regex=False`. <DocLink api="Series.str.contains" /> reads its pattern as a
**regular expression** by default, and in a regular expression `(` opens a group. Without
`regex=False`, `crops["variety"].str.contains("(")` raises an error because the group is never
closed. Pass `regex=False` whenever you look for plain text with special characters like `(`, `.`
or `+`.

Missing values are not a problem: `.str` methods keep `NaN` where there is no text. For
`contains` and `startswith` the result for a missing value is `False`, so the mask still filters.
`len` of a missing value is `NaN`.

## Numbers out of text

The entries also carry numbers. <DocLink api="Series.str.extract" /> returns the part of each entry that a
regular expression matches, and the part in parentheses (a **group**) is what you get back.
`r"(\d+\.\d) C"` looks for digits, a dot, one digit, a space and a `C`, and returns the number without
the unit. `expand=False` gives a Series instead of a one-column table.

<PythonPanel code={examples.extract} />

Entries 0, 3 and 4 hold a temperature: 21.8, 31.8 and 26.5. The other three have no match and give
`NaN`. The harvest entry has a number too, 5.8, but it is followed by `kg`, not by `C`.

The extracted values are still text (`str`). <DocLink api="to_numeric" /> turns them into `float64`, and
only then can you compare them: `temp > 30` finds the ARI spike, logged by Wanjiru Kamau.

<TryThis>

- Search for `"ari"` in lower case. You get no match, because `contains` is case sensitive. Add
  `case=False` to match `ARI`.
- Replace the code by a name: `crew_log["entry"].str.replace("ARI", "Aristarchus")`.
- Take the first name of each author with
  `crew_log["author"].str.split(" ").str[0]`. <DocLink api="Series.str.split" /> returns a list per value, and `.str[0]` picks its first item.
- Use the mask as a filter for entries that mention `kg`: which one is it?

</TryThis>

<SqlCompare pair={sql.variety}>

Many `.str` methods have a SQL function of the same idea: `str.lower()` is `LOWER()`,
`str.len()` is `LENGTH()`, `str.replace()` is `REPLACE()`. Names and details differ between
databases, though.

</SqlCompare>

<SqlCompare pair={sql.contains}>

For `str.contains` SQL has `LIKE`, with `%` for "any text". Upper and lower case is where the
dialects part ways. `str.contains("tom")` matches case exactly and finds nothing here;
`case=False` finds the `Micro Tom (dwarf)`. In PostgreSQL, `LIKE` matches case exactly as well, and
`ILIKE` ignores it. In SQLite and MySQL, plain `LIKE` already ignores case. `LIKE` has no regular
expressions: `contains("ARI|KEP")` needs two `LIKE` conditions joined with `OR`.

</SqlCompare>

**Takeaway:** `.str` runs a string method on every value of a column. `contains` gives a boolean
mask, `NaN` stays missing, and the pattern of `contains` is a regular expression unless you pass
`regex=False`. See also the guide <DocLink guide="text" />.
