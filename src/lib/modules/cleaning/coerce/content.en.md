<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
</script>

Mission Control typed the packing list `earth_manifest.csv` by hand. `Qty` holds text like
`"25 kg"`, `"80g"` and `"unknown"`, and `Shipped` mixes date formats. pandas reads all of that as
text (`str`), so you can't add the quantities or sort by date yet. Two functions convert: <DocLink api="to_numeric" /> and <DocLink api="to_datetime" />.

By default they are strict. One value that can't be converted stops everything with a `ValueError`.
The argument `errors="coerce"` changes that: every value that doesn't convert becomes `NaN` instead.

First try it on the raw `Qty` column, then after stripping the unit with <DocLink api="Series.str.replace" />:

<StepPlayer code={frames.plain} start="compute" />
<StepPlayer code={frames.clean} start="compute" />

The raw column turns into 7 NaN, even for the clean-looking `"25 kg"`, because a number followed by a
unit is not a number. Only after `.str.replace(" kg", "")` do `25`, `0.5` and `6` survive. Run it in
pandas:

<PythonPanel code={examples.numbers} />

`coerce` never complains, so it is your job to check what it swallowed. Look at the rows that are
`NaN` after the conversion but had text before: `80g` (no space, so the replace missed it),
`200 pcs` and `unknown`. The first two are fixable by cleaning further. `unknown` really is a gap.
Count the new NaN before and after with `isna().sum()`.

Dates work the same way, but need more care:

<PythonPanel code={examples.dates} />

- Without arguments, `to_datetime` takes the format of the first value (`2041-03-02`) and raises
  `ValueError` at `03/02/2041`, which doesn't match.
- With `errors="coerce"` alone, only the values in that first format survive. The `03/02/2041` and
  both `2 Mar 2041` rows are `NaT` ("not a time", the datetime NaN), even though they are perfectly
  good dates.
- `format="mixed"` guesses the format of each value separately, so all but `n/a` parse. Beware that
  `03/02/2041` is ambiguous: pandas reads it month first, as 2 March. If your source writes day
  first, that is wrong, and no error tells you.

The result has dtype `datetime64[us]`, a real date type you can sort, subtract and group by.

<TryThis>

- Strip the unit more generally: `pd.to_numeric(manifest["Qty"].str.extract(r"([\d.]+)", expand=False))`
  pulls out the leading number with <DocLink api="Series.str.extract" />. How many gaps are left?
  Is the result for `80g` right (that is grams, not kg)?
- Combine `format="mixed"` with `errors="coerce"`. Does the result change for this file? When would it?
- Run `pd.to_numeric(manifest["Qty"], errors="coerce").isna().sum()` and compare with the 3 gaps
  after cleaning. What is the lesson for checking a coerce?

</TryThis>

## Units inside the text

The first `str.extract` task read `80g` as 80, which is wrong: the unit decides what the number means.
Extract the number and the unit **separately** with two groups, then convert by the unit. The pattern
`r"([\d.]+)\s*([a-zA-Z]+)"` takes digits and dots, optional spaces, then letters. With two groups,
the method <DocLink api="Series.str.extract" /> returns a table with two columns. Divide the number by 1 for `kg`
and by 1000 for `g`, with <DocLink api="Series.map" /> looking the divisor up from the unit.

<PythonPanel code={examples.units} />

`80g` becomes 0.08 kg, `25 kg` stays 25.0. `200 pcs` has a number, but its unit is not in the dict, so
`map` gives `NaN` and so does the division: pieces are not kilograms, and `NaN` is the right answer.
`unknown` has no digits at all, so both groups are `NaN`. Only 2 of 7 rows are left without a weight,
not 3, and the weights add up to 32.08 kg (`sum` skips `NaN`).

**Takeaway:** `to_numeric` and `to_datetime` raise on the first bad value. `errors="coerce"` turns bad
values into `NaN` / `NaT` instead, so count the new gaps to see what you lost. For dates in more
than one format, use `format="mixed"` and watch out for ambiguous ones like `03/02/2041`.
