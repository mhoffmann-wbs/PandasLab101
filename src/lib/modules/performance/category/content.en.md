<script>
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

In the weekly sensor log, `module_id` holds one of five names, and it repeats them 837 times. A
`str` column stores every one of those texts separately. The `category` dtype stores each distinct
value once, in a list of _categories_, and keeps only a small integer _code_ per row that points
into that list. It is the right type for any column with few distinct values: modules, grades,
status words. It saves memory, and it can carry an order of your own (see
the <DocLink guide="categorical" label="categorical data guide" />).

Convert with <DocLink api="Series.astype" />. The accessor <DocLink api="Series.cat" /> then shows
the two parts: `.cat.categories` is the list of distinct values, `.cat.codes` the integer per
row. <DocLink api="Series.memory_usage" /> with `deep=True` counts the text itself, before and after:

<PythonPanel code={examples.memory} />

- `module_id` starts as `str` with 5 distinct values, and takes tens of kilobytes (the exact
  number depends on the Python build). As `category` it takes about 1 KB, more than 20 times less:
  five names plus one byte per row.
- `.cat.categories` lists the five names, sorted. `.cat.codes` is `int8`, one byte per row, and
  the first three rows have the codes 4, 1 and 2: the positions of `TYC`, `COP` and `KEP` in that
  list. pandas picks the smallest integer type that fits the number of categories.
- Everything else keeps working: `value_counts()`, `==`, `groupby` and `merge` see the labels, not
  the codes.

## An order you define

Plain text sorts alphabetically, which is rarely what a grade means. An _ordered_ category has the
order you give it, via <DocLink api="CategoricalDtype" />. Here the worst grade comes first, so
`C` is less than `B` is less than `A`:

<PythonPanel code={examples.ordered} />

- `sort_values("grade")` (<DocLink api="DataFrame.sort_values" />) now follows `C, B, A`, and the
  ungraded harvest 14 goes last, as always for `NaN`.
- `harvests["grade"] >= "B"` works, because the categories are ordered: 12 harvests are `B` or
  better. A harvest without a grade is `False` there, it is neither better nor worse.
- The missing grade stays `NaN` in a categorical column. It has no code of its own, it gets `-1`
  in `.cat.codes`.

## The gotcha: categories outlive their rows

Filtering removes rows, not categories. After `only_a` keeps the `A`
harvests, <DocLink api="Series.value_counts" /> still lists `C` and `B`, with a count of 0, as they are still
categories of the column. If you only want the values that occur, call
`.cat.remove_unused_categories()`.

`groupby` is a related trap. Older pandas versions listed the unused categories as empty groups
unless you wrote `observed=True`. In pandas 3, <DocLink api="DataFrame.groupby" /> uses
`observed=True` by default: the last print shows the group `A` only. Pass `observed=False` if you
want every category, with `0.0` for the empty ones.

<TryThis>

- Convert `harvests["grade"]` with `.astype("category")` instead of the ordered type. What does
  `>= "B"` do now? It raises a `TypeError`: an unordered category only compares for equality.
- Run `readings["module_id"].astype("category").cat.codes.nunique()`. It is 5, one code per
  category.
- In the second panel, group `only_a` with `observed=False`. `C` and `B` show up with `0.0`.

</TryThis>

**Takeaway:** a column with few distinct values becomes a `category` with `.astype("category")`:
the labels are stored once, and the rows hold `int8` codes. Pass a `CategoricalDtype` with
`ordered=True` to get sorting and comparisons that follow your order. Remember that filtering keeps
the categories: unused ones show up in `value_counts()` until you remove them.
