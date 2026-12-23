<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
</script>

Earth wants to know how many kilograms the last shipment weighed. The answer is in
`earth_manifest.csv`, behind every snag this chapter has met: odd column names, item names with
stray spaces and capitals, a duplicated row and quantities written as text. You know a fix for each.
Written as separate lines, each fix needs a new variable (`m1`, `m2`, `m3`, …), and soon you can't
tell which one is clean.

Instead, write the steps as **one chain**. Every method here returns a new DataFrame and leaves the
old one alone, so you can call the next method directly on the result. Put the whole chain in
parentheses: then Python lets you break it into one step per line.

<StepPlayer code={frames.chain} start="rename" />

Read it from top to bottom: rename the columns, tidy the item names, drop the duplicate yeast row,
turn `"25 kg"` into the number 25, and drop what isn't in kg. The two `assign` calls use a
**lambda**: `lambda d: d["item"]…` gets the frame **as it is at that point of the chain**. You need
that because the column `item` only exists after `rename`; the original table has no such column.

<PythonPanel code={examples.chain} />

Three of the seven rows are left, and they weigh 31.5 kg. Look at what dropped out, though: the seed
pack is `80g`, in grams, without a space. `str.replace(" kg", "")` doesn't touch it, so
`to_numeric` makes it `NaN` and `dropna` removes it. A chain is short, but it does what it says, so
count the rows before you trust the sum.

<TryThis>

- Comment out the `dropna` line (put `#` in front of it). Now 6 rows are left, and you see the `NaN`
  of the seed pack, the gloves and the test strips.
- Replace the first lambda by the original table: `.assign(item=manifest["item"].str.strip().str.lower())`.
  You get a `KeyError`: `manifest` is the table before `rename`, and its column is still called
  `Item`. The lambda always sees the frame of its own step.
- Move `.drop_duplicates(subset=["item", "qty"])` up before the `assign` that lowercases the names.
  Now both yeast rows survive, because `yeast` and `Yeast` are still different, and the sum becomes
  32.0 kg.

</TryThis>

## Your own steps with pipe

Not every step is a pandas method. For a step of your own, write a function that takes a DataFrame
and returns one, and call it in the chain with <DocLink api="DataFrame.pipe" />: `df.pipe(f)` is
the same as `f(df)`, and `df.pipe(f, "qty")` is `f(df, "qty")`. The chain keeps reading from top to
bottom instead of from the inside out.

<PythonPanel code={examples.pipe} />

The two functions name what the steps are for, `tidy_items` and `in_kg`, and you can reuse them for
the next manifest. The result is the same 31.5 kg, and the last line prints `True`: the `pipe` chain
equals the nested call `in_kg(tidy_items(manifest), "qty")`, which you have to read backwards.

**Takeaway:** a chain of methods in parentheses reads like a recipe and needs no intermediate
variables. Inside it, use a lambda to refer to the frame as it is at that step, and `pipe` to put
your own functions into the chain.
