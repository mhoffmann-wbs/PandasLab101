<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import SqlCompare from '#lib/editor/SqlCompare.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
	import sql from './sql.ts';
</script>

The planting report should list every planting together with its harvests, including plantings 9
and 10, which were sown recently and have not been harvested yet. A plain `merge`
(<DocLink api="DataFrame.merge" />) does not do that:

```python
plantings.merge(harvests, on="planting_id")
```

By default, `merge` is an **inner** join (`how="inner"`): a row survives only if its key has a
partner in the other table. Step through it and watch the match step: plantings 9 and 10 have 0
partners, so they are lost without any warning.

<StepPlayer code={frames.inner} start="match" />

The result has 15 rows, one per harvest. Ask for `how="left"` and every row of the left table
survives, with `indicator=True` adding a column `_merge` that says where each row came from:

```python
plantings.merge(harvests, on="planting_id", how="left", indicator=True)
```

<StepPlayer code={frames.left} start="merge" />

Things to notice:

- The result has 17 rows: the 15 matches plus plantings 9 and 10. Their harvest columns
  (`harvest_id`, `harvested`, `kg`, `grade`) are padded with `NaN`.
- `harvest_id` was `int64` and is now `float64`: an integer column cannot hold `NaN`, so pandas
  converts it. The text column `grade` stays `str`; only the integers change type.
- `_merge` is a `category` column. It says `both` for the 15 matches and `left_only` for the two
  unmatched plantings. It could also say `right_only`; here no harvest lacks a planting.
- The row order follows the left table: each planting appears in its original order, with its
  harvests in the order of the right table.

The four values of `how` differ only in which unmatched rows they keep:

| `how=`    | keeps                                                    |
| --------- | -------------------------------------------------------- |
| `"inner"` | only rows whose key is in both tables (the default)      |
| `"left"`  | all rows of the left table                               |
| `"right"` | all rows of the right table                              |
| `"outer"` | all rows of both tables; the result is sorted by the key |

Now in real pandas:

<PythonPanel code={examples.report} />

The shape is `(17, 10)`. Filtering on `_merge == "left_only"` finds exactly the two plantings
without a harvest, and <DocLink api="DataFrame.dtypes" /> shows the type change described above. After
reading the tables with <DocLink api="read_csv" />, this is the pattern for finding rows without a partner: merge with
`indicator=True`, then filter on `_merge`.

<TryThis>

- Change `how="left"` to `"right"`. Every harvest has a planting, so you get 15 rows and no
  `NaN` in the planting columns.
- Keep everyone: `crew.merge(rota, on="crew_id", how="outer", indicator=True)` (load `crew` and
  `rota` with `pd.read_csv`). The commander, crew_id 1, has no row in the rota, so that row is
  `left_only`.
- Swap the tables: `rota.merge(crew, on="crew_id", how="right")` has the same rows as
  `crew.merge(rota, on="crew_id", how="left")`; only the column order differs (the rota's columns come first).
- Which crop was never planted? `crops.merge(plantings, on="crop_id", how="left")` has 11 rows;
  the spinach row (crop 4) has `NaN` in `planting_id`, and that column is now `float64`.

</TryThis>

## A rota without gaps

Who works where this week? `crew` lists everyone, `rota` only the people with shifts. A left merge
keeps the whole crew. The commander has no rota row, so all of her rota columns are `NaN`, exactly like the
days off, which are empty in `rota`. <DocLink api="DataFrame.fillna" /> turns both into the same word:

<PythonPanel code={examples.rota} />

Things to notice:

- The result has 6 rows, one per crew member. The left table decides who is there; `rota` has only 5 rows.
- Before `fillna`, `NaN` meant two things: "no rota row at all" (the commander) and "day off" (a gap in a
  row that exists). After it, both read `off`. If you need to tell them apart, do it before filling, for
  example with `indicator=True`.
- `fillna("off")` filled every column, `shift` too. To fill only the weekdays, pass a dict
  with the columns you want: `fillna({"mon": "off", ...})`.

<SqlCompare pair={sql.left}>

The `how=` values map to SQL join types: `inner` is `INNER JOIN`, `left` is `LEFT JOIN`, `right` is
`RIGHT JOIN` and `outer` is `FULL OUTER JOIN`. SQL pads unmatched rows with `NULL` just as pandas
pads them with `NaN`. One difference: a SQL column keeps its declared type (`harvest_id` stays an
integer with `NULL`s in it), while pandas had to turn it into `float64`. SQL also needs the
`ORDER BY` to promise the order that pandas gives you.

</SqlCompare>

**Takeaway:** `merge` is an inner join by default and silently drops rows without a partner. Use
`how="left"`, `"right"` or `"outer"` to keep them; they come back padded with `NaN`, which turns
integer columns into `float64`. Add `indicator=True` to see which side each row came from.
