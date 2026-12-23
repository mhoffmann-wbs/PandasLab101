# PandasLab101 – Implementation Plan

An interactive, bilingual (EN/DE) web app that teaches pandas. Each concept is shown visually and step by step: a
boolean mask filtering rows, groups being split and combined, keys being matched in a merge. Then you run real pandas
in the browser. Every page links to the official pandas documentation. Missions, a sandbox and a pandas ↔ SQL toggle
let you practise. Sister app of `../SQLLab101`, `../ETLLab101` and `../StatLab101` (same stack and conventions).

## Decisions

| Topic       | Decision                                                                                                                                                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Framework   | SvelteKit 3 + adapter-static, mdsvex, d3 for scales only. The shell is copied from SQLLab101, the Python panel from ETLLab101                                                                                                  |
| Routing     | Prerendered `/{lang}/{chapter}/{module}`, `/{lang}/missions/`, `/{lang}/missions/{id}/`, `/{lang}/sandbox/`                                                                                                                    |
| Languages   | EN/DE. Identifiers, code and data stay English. The text never names a target audience                                                                                                                                         |
| Readers     | Python basics assumed (variables, lists, dicts, functions, `import`). No Python chapter                                                                                                                                        |
| Visuals     | A pure-TS **teaching engine** for a pandas subset (`lib/frame/`) produces the intermediate frames per operation, which the UI animates. Pages prerender and visuals are instant                                                |
| Truth       | Real pandas. Vitest cross-checks the teaching engine against **pandas in `.venv`** (CPython, same version as Pyodide). The Python panel runs **Pyodide** pandas on Run                                                         |
| pandas      | 3.0.2 (what Pyodide v314.0.7 ships); `scripts/requirements.txt` pins the same version. Content follows pandas 3 behaviour (Copy-on-Write, the `str` dtype)                                                                     |
| Docs links  | **Every module links the official pandas docs** for each API it teaches: inline `<DocLink>` in the text plus the `meta.docs` box. URLs only via `lib/docs/pandas.ts`; a test requires a link for every pandas call in the code |
| Data        | **Selene Greenhouse**, a fictional research greenhouse on the Moon (see Dataset). One storyline that grows over the chapters                                                                                                   |
| Practice    | Result-checked **missions** (story, goals = reference DataFrames, hints) + a **sandbox** (all CSVs, history) + a **pandas ↔ SQL toggle** (the SQL equivalent next to the pandas code, run on PGlite/SQLite, dialect switch)    |
| Module text | Short intuition → visual step-through → Python panel → `<TryThis>` → (SQL comparison) → short takeaway                                                                                                                         |
| Tests       | Vitest: teaching engine vs real pandas, module claims (`runSnippet`), docs coverage, dataset, SQL engines + dialect notes, missions played in `.venv`                                                                          |
| Deploy      | GitHub Actions → Pages (base path `/PandasLab101`); CI sets up `.venv` so the pandas checks run there too                                                                                                                      |

Assumptions (change them if you like): repo `PandasLab101` on GitHub Pages; `/` redirects by browser language; light/
dark theme follows the OS with a toggle; PostgreSQL is the default dialect of the SQL toggle.

## Dataset: Selene Greenhouse

A research greenhouse on the Moon. Grow modules are named after craters; sensors log every module every 10 minutes.
Tables stay small enough to show whole in the visuals; deliberate edge cases are listed in `src/lib/data/selene.ts`.

| Table           | Content                                                          | Teaches                                                       | Status |
| --------------- | ---------------------------------------------------------------- | ------------------------------------------------------------- | ------ |
| `modules`       | grow modules: zone, light, area, opening date                    | selecting, categories, merge target                           | ✅     |
| `readings`      | sensor log per module every 10 min: temp, humidity, CO₂          | dtypes, NaN (dropouts), outliers, time series                 | ✅     |
| `crops`         | species, variety, days to harvest, ideal temperature range       | merge, `between`, text methods                                | ✅     |
| `plantings`     | crop × module × sown date (some modules grow several crops)      | many-to-one merges, dates, groupby                            | ✅     |
| `harvests`      | planting, date, kg, quality grade (A/B/C)                        | groupby/agg, pivot_table, categoricals, ranking               | ✅     |
| `crew`          | crew members, role, home country, arrival date                   | merge, text, dates                                            | ✅     |
| `rota`          | who tends which module on which shift (wide: one column per day) | melt / pivot (wide ↔ long)                                    | ✅     |
| `shipments`     | supplies from Earth: item, quantity, unit, ETA, arrived          | cleaning, units, dates                                        | ✅     |
| `readings_week` | hourly sensor log for a week (generated)                         | resample, rolling, shift/diff, gaps, time zones               | ✅     |
| raw files       | an Earth-side CSV with mixed date formats and units; a crew log  | cleaning chapter: `to_datetime`, `to_numeric`, `.str`, dedupe | ✅     |

Time series need more rows than the visuals can show, so `readings` stays small and **`readings_week`** (hourly for
2041-03-08 to 03-14, 837 rows: KEP's logger missed 3 hours) is generated deterministically in `readingsWeek.ts` and
written to CSV and SQL like the rest. Its 2041-03-14 06:00 rows equal `readings`' (tested). The raw files
(`earth_manifest.csv`, `crew_log.csv`) are text in `raw.ts`: CSV only, no SQL table, not in the schema diagram.

## Architecture (target)

- **Shell** (done, from SQLLab101): routes, `paths.ts`, i18n, `ui/`, viz basics, registry, `sql/` (engines,
  dialects, compare), `editor/SqlPanel`, `scripts/`, `deploy.yml`.
- **`lib/data/`** (done): `selene.ts` (tables as data, the single source) → `csv.ts` (what pandas reads) and
  `render.ts` (SQL per dialect). Components that draw tables import the rows from here.
- **`lib/docs/pandas.ts`** (done): typed API and User Guide names → URLs; `DocLink`, `DocsBox`.
- **`lib/python/`** (done): Pyodide worker with the CSVs in its working directory; `testing.ts` runs the same code in
  `.venv`. Later: an editable panel (CodeMirror + `@codemirror/lang-python`) and returning a DataFrame as data
  (`to_json(orient="split")` + dtypes) for missions and the result grid.
- **`lib/frame/`**: the teaching engine, pure TS.
  - `Frame`: index (labels), columns, dtypes (`int64`, `float64`, `str`, `bool`, `datetime64[us]`, `category`, the
    nullable ones only if a chapter needs them), rows with a stable id.
  - A parser for a pandas **expression subset**: method chains on a named frame (`readings[readings["temp_c"] > 22]
.sort_values("temp_c").head(3)`), with spans for highlighting. `TeachError` `syntax` / `unsupported` (valid
    pandas the engine doesn't model: the UI says "can't show this yet") / `runtime` (worded like pandas' error).
  - `run` → one `Step` per operation, each with an annotated `view` (mask column, used/new columns, groups, merge
    key matches and `_merge`-style indicator, padded NaN rows, sort keys) and the `out` frame it passes on.
  - pandas semantics to model exactly: NaN propagation and skipna, int → float on NaN, index alignment, label vs
    position, groupby sorting and dropna, merge row order, stable sort.
- **Invariant**: `frame/crosscheck.test.ts` runs `corpus.ts` and every module's `examples.ts` through the engine and
  through pandas in `.venv` (one Python process per file, results as JSON); values, dtypes, index and order must
  match.
- **viz/**: `FrameView` (one step table, rows keyed by id with `animate:flip`) and `StepPlayer` (code highlight,
  step chips, explanation, back/next/play, live editing), modelled on SQLLab's.
- **SQL toggle** (done): a global store (`sql/view.svelte.ts`). A module's `sql.ts` holds `{ pandas, sql }` pairs (the
  `sql` a `SqlSnippet`); `sql/pairs.test.ts` compares the SQL result on PGlite and SQLite with pandas'. Dialect notes
  in `sql/dialects/features.ts`, each checked in `engines.test.ts`. The header shows the dialect switch only while
  the toggle is on.
- **Missions**: `{ id, story, goals, hints, success, start }`; a goal is a reference pandas expression; your code's
  last expression (or a named variable) is compared with it (a port of `sql/compare.ts` to frames: index, columns,
  dtypes, order only when the reference sorts). `missions.test.ts` plays every mission in `.venv`.
- **Sandbox**: Pyodide page with all CSVs, `SchemaDiagram`, history in localStorage.

## Chapters

0. **Series & DataFrames**: a Series is values + an index; a DataFrame is columns sharing an index; dtypes; creating
   from dicts/lists
1. **Reading & inspecting**: ⭐ `read_csv` and dtypes (built), `head`/`tail`/`info`/`describe`, `value_counts`,
   `read_csv` options (`parse_dates`, `dtype`, `na_values`, `usecols`)
2. **Selecting rows & columns**: `[]` for columns, boolean masks (the reference module for the engine), `&`/`|`/`~`,
   `loc` vs `iloc`, `query`, `isin`/`between`
3. **Computing columns**: vectorised arithmetic, `assign`, `where`/`np.where`, `.str` methods, `map`/`apply` (and
   why to avoid `apply`), binning with `pd.cut`/`pd.qcut`
4. **Missing data & cleaning**: NaN vs None vs `pd.NA`, `isna`, `dropna`/`fillna`/`ffill`, `to_numeric`/
   `to_datetime` with `errors="coerce"`, `drop_duplicates`, renaming, a cleaning chain with `pipe`
5. **Sorting & ranking**: `sort_values` (several keys, NaN position), `nlargest`, `rank` methods, `sort_index`
6. **Grouping**: split-apply-combine, `agg` (named aggregation), `transform`, `filter`, `size` vs `count`, `as_index`
7. **Combining tables**: `merge` (how, on, suffixes, `indicator`, `validate`), lost and duplicated rows, `concat`,
   `join` on the index
8. **Reshaping**: `pivot_table`, `pivot`, `melt`, `stack`/`unstack`, `crosstab`, selecting from a MultiIndex
   (`xs`, `IndexSlice`)
9. **Time series**: `to_datetime`, `.dt`, `DatetimeIndex`, `resample` (+ `pd.Grouper`), `rolling`, `shift`/`diff`,
   running totals (`cumsum`, `expanding`, `idxmax`), `merge_asof`, time zones (lunar base time vs Earth time)
10. **Copies & performance**: Copy-on-Write in pandas 3 (no more SettingWithCopyWarning), views vs copies, vectorise
    vs loop, `category` dtype, memory usage
11. **Output & plotting**: `to_csv`/`to_json`/`to_parquet`, `.plot` (matplotlib in the panel)

## Phases

### Phase 0 – Setup ✅ (2026-12-22)

- [x] git init; shell copied from SQLLab101 without `teach/`, the SQL modules, missions, StepPlayer, TableView and
      the bookshop; `python/` from ETLLab101 without the `requests` shim (the worker writes the CSVs instead)
- [x] `lib/data/` with the first cut of Selene (`modules`, `readings`), CSV + SQL rendering, `float`/`timestamp`
      column types
- [x] Docs links: `lib/docs/pandas.ts`, `DocLink`, `DocsBox`, `meta.docs`, registry test (every pandas call in a
      module's code has a docs link), `scripts/check_doc_links.mjs` (27/27 URLs ok)
- [x] `.venv` with pandas 3.0.2 (= Pyodide), `runSnippet`; CI sets it up
- [x] Dialect notes trimmed to 10 that a pandas comparison needs, re-pinned on the Selene data
- [x] i18n, brand, chapters 0–11, placeholder missions/sandbox pages; chapter art borrowed from SQLLab as a placeholder
- [x] First module `reading/read-csv` (claims pinned in `read-csv.test.ts`; panel output identical in Pyodide)
- [x] CLAUDE.md, PLAN.md; check / lint / test / build green; a11y audit light + dark at zero violations

### Phase 1 – Dataset ✅ (2026-12-22)

- [x] The remaining tables and raw files (see Dataset); `readings_week` generated (see above). `csv.ts` writes whole
      floats as `21.0`, so a `float` column reads as float64
- [x] `SchemaDiagram` default layout for all tables; the sandbox placeholder previews the data (diagram, raw files,
      first lines of each CSV) until Phase 6
- [x] Dataset tests in `.venv`: dtypes per column as pandas reads them, pinned (they're teaching points), plus the
      snags of the raw files

### Phase 2 – Teaching engine core ✅ (2026-12-22)

- [x] `lib/frame/`: Frame/Series/Scalar, dtypes, parser (Python expression subset, Python precedence incl. the
      `a > 1 & b < 2` pitfall), `runFrame` with steps for the table, `[]`, masks (comparisons, `& | ^ ~`, `isna`,
      `notna`, `between`, `isin`), `loc`/`iloc` (labels, positions, slices, masks, rows as Series), `head`/`tail`,
      `assign` (incl. lambdas), arithmetic, `sort_values`, reductions (`sum` bit-exact via numpy's pairwise sum)
- [x] Crosscheck harness vs `.venv` + `corpus.ts` (one Python process; values, dtypes, index, names, order, and
      the exception class for error cases). Finding: pandas' default sort is unstable and platform-dependent, so
      the engine sorts stably, flags ties (`Step.ties`, explained in the UI), and the crosscheck compares tied
      rows as a set
- [x] `FrameView` (index column, dtypes under headers, pandas number formatting), `StepPlayer` (editing via a
      textarea until the CodeMirror Python editor of Phase 3), `/dev/frames` bench
- [x] ⭐ Reference module `selecting/boolean-masks`: `frames.ts` (step-player expressions, cross-checked) next to
      `examples.ts` (panel code, claims pinned in the module test)

### Phase 3 – Chapters 0–2 (+ editable Python panel) ✅ (2026-12-22)

- [x] Editable `PythonPanel`: CodeMirror + `@codemirror/lang-python` (shared theme with the SQL editor), Ctrl/⌘+Enter
      runs, "Reset code" restores the example, Copy copies what you wrote; the highlighted `<pre>` stays as the
      prerendered fallback until the editor loads
- [x] Engine for chapters 0–2: `value_counts` (first-appearance order, then pandas' stable sort by count;
      `normalize`, `sort`, `ascending`, `dropna`; a `count` step colours the rows by the value they count
      towards) and `query` (the string parsed in query mode: names are columns, `&`/`|` mean `and`/`or`, chains
      and `in`/`==` with a list; steps highlight inside the string). Series/Frame carry `indexName`, compared in
      the crosscheck. `shape`/`columns`/`dtypes` and the constructors stay in the Python panels (not frames or
      Series of values, nothing to step through)
- [x] Chapter 0 `frames/`: `series` (values + index), `dataframe` (columns sharing an index, one dtype per column),
      `creating` (from dicts and lists)
- [x] Chapter 1 `reading/`: `inspect` (`head`/`tail`/`info`/`describe`), `value-counts`, `read-csv-options`
      (`parse_dates`, `dtype`, `na_values`, `usecols`)
- [x] Chapter 2 `selecting/`: `columns` (`[]`, `[[…]]`, attribute access), `combining-masks` (`&`/`|`/`~`, brackets),
      `loc-iloc`, `query`, `isin-between`
- [x] Check both languages, both themes, `W=500`; a11y audit light + dark at zero violations

### Phase 4 – Chapters 3–5 (engine: `.str`, `where`, NaN handling, `rank`) ✅ (2026-12-22)

- [x] Engine: dict literals; the raw files as tables; `.str` (case, strip, len, contains/startswith/endswith,
      replace, slice/get/`[]`; NaN stays NaN, False for the tests), `where`/`mask`, `map`/`apply` (a Python
      call per value, then pandas' dtype inference), `round` (half to even), `abs`, `astype`, `pd.to_numeric`;
      `isna`/`notna` and reductions on frames (`df.isna().sum()`), `dropna`, `fillna` (scalar or dict),
      `ffill`/`bfill`, `drop_duplicates`/`duplicated`, `rename(columns=…)`, `drop`; `nlargest`/`nsmallest`,
      `rank`, `sort_index`, `reset_index`. New step kinds with explanations; FrameView marks filled cells and
      removed columns. Multi-column `nlargest` with NaN stays unsupported (pandas orders those rows oddly)
- [x] Chapter 3 `columns/`: `arithmetic`, `assign`, `where` (`np.where` in the panel only), `str-methods`, `map-apply`
- [x] Chapter 4 `cleaning/`: `missing`, `dropna-fillna`, `coerce` (`to_datetime` in the panel only: pandas 3 takes the
      format of the first value; `format="mixed"` reads `03/02/2041` month first), `duplicates`, `rename-drop`
- [x] Chapter 5 `sorting/`: `sort-values`, `nlargest`, `rank`, `sort-index`. Finding: `nlargest` keeps NaN rows
      when n exceeds the values (last, in original order); the engine now does the same
- [x] Check both languages, both themes, `W=500`; a11y audit light + dark at zero violations (long step-player
      code now wraps instead of scrolling)

### Phase 5 – pandas ↔ SQL toggle ✅ (2026-12-23)

- [x] `sql/view.svelte.ts` (toggle, persisted), header `SqlToggle`; the dialect switch shows only while it is on
      (below 640 px it moves into each SQL box, the header has no room)
- [x] A module's `sql.ts` holds `{ pandas, sql, index?, ordered? }` pairs (`sql/pair.ts`); `<SqlCompare>` shows the
      pandas expression, the explanation and a runnable `SqlPanel` while the toggle is on, else one button that
      turns it on. `sql/pairs.test.ts` evaluates the pandas side in `.venv` and runs the SQL on PGlite, SQLite and
      the MySQL equivalent; rows, column names and (with ORDER BY) order must match. The registry test covers the
      pandas side's docs links
- [x] One comparison in 20 modules of chapters 1–5 (not chapter 0, `read-csv`, `read-csv-options`, `coerce`,
      `sort-index`: no honest SQL counterpart). SQL claims the pair doesn't prove are pinned in the module tests
      (`sqlRows` from `sql/engines/node.ts`): `NOT` drops a NULL row, `GROUP BY` keeps a NULL group, `= NULL`
      matches nothing, `LIKE` case in SQLite vs PostgreSQL
- [x] Python panel buttons wrap at narrow widths; a11y audit light + dark, toggle off and on (`SQL=on`), zero
      violations

### Phase 6 – Missions + sandbox ✅ (2026-12-23)

- [x] Results as data: `python/capture.ts` runs code as a notebook cell in a named namespace (`_lab_run`, the same
      Python in the Pyodide worker and in `.venv` via `runCells`): the last expression's value and every top-level
      variable it assigns, serialised (values, dtypes, index levels); errors come back with only the cell's frames
- [x] Frame compare (`missions/compare.ts`, pinned on real pandas results in `compare.test.ts`): named index levels
      count as columns (`groupby` result = `reset_index()` = `as_index=False`), unnamed row labels ignored unless a
      goal sets `index`, columns by name in any order, a Series' name free, `75 == 75.0`, order only when the
      reference sorts; feedback names the closest goal and what differs (columns, names, rows, order, dtype)
- [x] Missions (`{ id, story, setup, start, goals, hints, success }`, a goal = reference `solution` code), list and
      mission pages, progress in localStorage, "step through your last expression" with the teaching engine when it
      only uses the original tables. 11 missions for chapters 0–5; `missions.test.ts` plays every one in `.venv`
- [x] Sandbox: Python panel in its own namespace (variables carry over, "Clear variables"), the data browser,
      "Load in the editor", history in localStorage. Python output scrolls sideways instead of wrapping
- [x] Check both languages, both themes, `W=500`; a11y audit light + dark at zero violations

### Phase 7 – Chapters 6–8 (engine: groupby, merge, pivot/melt) ✅ (2026-12-23)

- [x] Engine: a MultiIndex (tuple labels + level names; `reset_index` splits it into columns); `groupby` (one or
      several keys, `as_index`, `dropna`, `sort`) with `sum`/`mean`/`min`/`max`/`count`/`median`/`size`/`nunique`/
      `first`/`last`, `agg` (a name, a list, named aggregation, a dict), `transform`, `filter` (a lambda over each
      group, `len`); new step kinds `group` (rows coloured by group) and `aggregate` (rows ordered by group next to
      the result)
- [x] Chapter 6 `groupby/`: `split-apply-combine`, `agg`, `size-count`, `transform`, `filter`, `multiple-keys`
- [x] Engine: `merge` (`pd.merge` and the method; `on`/`left_on`/`right_on`, `how`, `suffixes`, `indicator`
      with the `category` dtype, `validate` → `MergeError`), `pd.concat` (frames, `ignore_index`), `set_index`, `join` (left/inner); a
      `match` step (each left row's number of partners, lost rows) before the `merge` step
- [x] Chapter 7 `combining/`: `merge`, `merge-how`, `merge-validate`, `concat`, `join`
- [x] Engine: `melt`, `pivot`, `pivot_table` (`aggfunc`, `fill_value`), `pd.crosstab`, `stack`/`unstack`, column-index
      names (`columnsName`); one `reshape` step
- [x] Chapter 8 `reshaping/`: `melt`, `pivot`, `pivot-table` (+ `crosstab` in the panel), `stack-unstack`
- [x] SQL comparisons where honest (GROUP BY, JOIN, UNION ALL, conditional aggregation); missions for chapters 6–8
- [x] Check both languages, both themes, `W=500`; a11y audit light + dark (+ `SQL=on`) at zero violations (code blocks are now focusable `<pre tabindex="0">`, see `vite.config.ts`)

### Phase 8 – Chapters 9–11 (time series, CoW, plotting) ✅ (2026-12-23)

- [x] Engine (`frame/time.ts` + run.ts): dtypes `datetime64[us]` / `timedelta64[us]` (values as epoch µs,
      printed as pandas prints them, NaT) and `int32` (what `.dt.hour` gives); `pd.to_datetime` (ISO text, one
      shape per column), `pd.Timestamp` / `pd.Timedelta` scalars, `pd.read_csv(file, parse_dates=…,
index_col=…)`; comparisons with a date string; `.dt` (`year` … `minute`, `dayofweek`, `day_name()`,
      `floor`, `normalize`, `total_seconds`); a DatetimeIndex (`.loc` by date text: a coarser text is a period,
      as fine as the index a label; slices to the end of the stop's period; unsorted index → KeyError unless
      both bounds are labels); `shift`/`diff` (Series and per group, step `transform`); `resample(rule, on=…)`
      as a groupby over time bins (origin start_day, empty bins: NaN, or 0 for sum/count/size); `rolling(n |
"3h", min_periods, center)` with pandas' Kahan add/remove window sums (bit-exact) and a `window` step
      whose UI moves the window row by row. 111 corpus cases
- [x] Chapter 9 `time-series/`: `to-datetime` (+ `.dt`), `datetime-index`, `shift-diff` (+ LAG), `resample`,
      `rolling` (+ AVG OVER ROWS), `time-zones` (panel only; the worker loads `tzdata` for tz code; the week
      crosses the US DST switch on 2041-03-10)
- [x] Chapter 10 `performance/` (panel only): `copy-on-write`, `vectorise` (timings pinned best-of-5),
      `category`, `memory` (text sizes as ranges: the browser's Python is 32-bit)
- [x] Chapter 11 `output/`: `to-csv-json` (parquet as a plain block: pandas is imported before pyarrow in the
      browser, which breaks `to_parquet`, and pyarrow is 10 MB), `plot` (matplotlib figures in the panel)
- [x] SQL comparisons where honest: LAG for shift/diff, a window frame for rolling (both exact on PGlite and
      SQLite)
- [x] SQL for resample (`date_trunc('day', …)` / `datetime(…, 'start of day')`; both engines return the same
      timestamp text as pandas' bin labels; GROUP BY skips empty bins, pinned in the module test); missions
      `time-series-heater-spike`, `performance-lighter-log`, `output-report-to-earth` (played in the browser too)
- [x] Check both languages, both themes, `W=500`; a11y audit light + dark (+ `SQL=on`) at zero violations

### Phase 9 – Polish ✅ (2026-12-23)

- [x] Chapter art: one pandas story per chapter in `ui/ChapterArt.svelte` (the SQLLab placeholders are gone)
- [x] Module art: an `Art.svelte` for all 54 modules
- [x] README
- [x] GitHub repo + Pages: https://github.com/mhoffmann-wbs/PandasLab101, live at
      https://mhoffmann-wbs.github.io/PandasLab101/ (deployed by `.github/workflows/deploy.yml` on every push to `main`)

### Phase 10 – Second examples from the backlog ✅ (2026-12-23)

Rule used: per module the strongest idea became a `## …` section with its own Python panel (after the main
`<TryThis>`, before the SQL box), small ideas became pinned TryThis bullets, and ideas the module already showed,
that would spoil a later chapter, or that the data can't show honestly were dropped. Every new claim is pinned in
the module test against real pandas.

- [x] Sections in 34 modules of chapters 0–8 (e.g. `frames/series` a Series from a dict, `reading/inspect` a
      skewed column, `columns/where` capping and the `where(temp <= 30, 30)` NaN trap, `cleaning/dropna-fillna`
      `interpolate`, `groupby/describe`, `combining/merge-validate` the six-times sum, `reshaping/pivot` the
      Kepler week as a grid). TryThis bullets only: `cleaning/missing`, `cleaning/rename-drop`,
      `columns/arithmetic`, `columns/assign`, `groupby/filter`, `reading/read-csv`, `sorting/nlargest`;
      `selecting/columns` unchanged (it already showed `rota.shift` vs `rota["shift"]`)
- [x] Dropped on purpose: `na_values` for `-999` (no Selene file has a sentinel), kg per plant before chapter 7,
      the lowercase sort key (all names are capitalised; a surname key instead), `readings` by module and time
      (already in that order), `diff(axis=1)` across modules (alphabetical neighbours mean nothing),
      `pd.Grouper` before chapter 9, `unstack(fill_value=0).astype(int)` (cuts kg decimals), suffixes `_x`/`_y`
      (no natural clash in the data)
- [x] Missions `selecting-warm-audit` (labels count, `index: true`) and `columns-morning-log` (`crew_log` with
      `.str.contains`, the `" C"` trap that also matches `CO2`); claims pinned in `missions.test.ts`
- [x] Second SQL pairs: `str.contains(case=False)` ↔ `ILIKE`/`LIKE` (new dialect note `like`), `np.where` ↔
      `CASE … ELSE` (NaN lands in the else branch on both sides), `rank(method="dense")` ↔ `DENSE_RANK()`,
      `describe`'s count/mean/min/max ↔ aggregates
- [x] `registry.test.ts` lists every missing docs link at once instead of stopping at the first
- [x] a11y: the full audit (174 pages, light/dark/SQL) had been passing only because a sibling session drove the
      same Chrome; `a11y-audit.mjs` now takes `CDP_PORT`. Real findings fixed: the static code `<pre>` of
      `PythonPanel` and `SqlCompare` no longer carry `role="region"` with one shared label (landmark-unique on
      every page with two panels), and German hyphenation no longer splits highlighted code (`hyphens: auto`
      on the root only). Known: two run outputs on one page share the label "Output" (only after Run)

### Phase 11 – Gaps from the review of 2026-12-23

- [x] a11y: the run outputs of `PythonPanel` (stdout and error) no longer carry `role="region"` with the shared
      label "Output", as the static code blocks in Phase 10 (two run panels on one page were landmark-duplicates)
- [x] Engine: `pd.cut` with explicit edges (`labels=[…]`/`False`, `right=`; interval labels printed as pandas
      prints them: int edges as written, float edges rounded to 3 digits); category results refuse the
      operations that depend on the order of the categories (`value_counts`, sorting, groupby, `<`, min/max)
      as `unsupported`. The crosscheck compares category values as pandas prints them (iterating a category of
      int intervals gives float ones)
- [x] Module `columns/binning`: `pd.cut` (right edge included, NaN outside the bins, ordered category), `cut(…, 3)`
      vs `qcut(…, 3)` on the harvests (12/2/1 vs 5/5/5), SQL `CASE` pair
- [x] Glossary page (as in StatLab101): 53 searchable terms, each with 1–3 modules, its pandas docs links and
      related terms; sidebar and home link; the definitions' claims about pandas pinned in `terms.test.ts`
- [x] Engine: `cumsum`/`cummax`/`cummin` (Series in order like numpy; per group with Kahan compensation like
      pandas' group_cumsum), `expanding(min_periods)` on the rolling machinery, `idxmax`/`idxmin`, `pipe(lambda)`
      (its body runs on the spine, so its steps show in the chain). Labels drop the closing paren of a
      `(chain…)`. The crosscheck now passes the tables as globals, so lambdas in an expression see `pd`
- [x] Module `time-series/cumulative`: running total of the harvests (100 kg reached on 2041-03-11), the
      `idxmax`-on-a-mask trap (no True → label 0), `cummax` as the record so far (ARI's spike), `expanding`;
      SQL `SUM(…) OVER (ORDER BY …)`
- [x] Module `time-series/merge-asof` (panel only): each harvest with its module's latest reading at or before
      it (`by=`), unsorted keys raise, `allow_exact_matches`/`direction`/`tolerance`
- [x] Module `cleaning/pipe`: the chapter's fixes on `earth_manifest` as one chain (lambdas see the frame of
      their step; the 80g seed pack drops out silently), own steps with `pipe(f, arg)`
- [x] Module `reshaping/multiindex` (panel only): `loc` on the outer level, tuples, `xs(level=)`, `IndexSlice`,
      the `loc["A"]` KeyError
- [x] `pd.Grouper` section in `time-series/resample` (no empty bins, unlike `resample`)
- [x] One more mission for chapters 0 and 7–11 (`frames-nutrient-tanks`, `combining-crew-roster`,
      `reshaping-climate-grid`, `time-series-kepler-gap`, `performance-recalibration`, `output-crew-sheets`)
- [x] `reading/read-csv`: a step-through of `pd.read_csv` and a section on `shipments.csv` (bool column,
      floats written as `40.0`, empty dates)

### Phase 12 – Capstone: the first harvest report ✅ (2026-12-23)

One story across the chapters, as a chain of missions: Mission Control wants the report on the greenhouse's
first season. Each step's `setup` is the work of the steps before it (read as the reference solutions wrote
it), so every step can be played on its own. The capstone is its own track (`chapter: 'capstone'`,
`missions/capstone.ts`), not a chapter: listed after the chapters on the missions page, with "step n of 5" in
the mission eyebrow instead of a chapter link.

- [x] Step 1 `capstone-harvest-table`: `parse_dates`, the harvest log merged with plantings, crops and modules,
      days from sowing to harvest (chapters 1, 7, 9)
- [x] Step 2 `capstone-yield`: kg per module, kg per m² ranked (ARI ahead of TYC, which has the most kg), the
      whole greenhouse's kg per m² (trap: summing `area_m2` over the harvest rows) (chapters 3, 5, 6)
- [x] Step 3 `capstone-on-schedule`: first harvest per planting against `days_to_harvest` (trap:
      `late != 0` keeps the strawberries' NaN) (chapters 4, 6)
- [x] Step 4 `capstone-climate`: `readings_week` against each crop's temperature range, hours with a value per
      module, the plantings below 90 % (trap: NaN temperatures count as out of range) (chapters 4, 7, 9)
- [x] Step 5 `capstone-report`: weekly kg with a running total, the report table (yield and worst climate share
      per module) and its CSV text (chapters 7, 9, 11)
- [x] Missions page section, mission eyebrow, i18n; claims pinned in `missions.test.ts`; a11y audit

### Phase 13 – Review pass ✅ (2026-12-23)

The app grew by a third in Phases 10–12; Phase 12 audited only the pages it changed.

- [x] a11y: axe audit of every page in light, dark and with `SQL=on`, back to zero violations
- [x] Content: all 59 modules in both languages against the content rules (addressing, no target audience,
      structure, EN/DE saying the same, German quality, mdsvex pitfalls), and every claim about pandas output
      checked for a pin in the module test. Language fixes from Sonnet reviewers; pandas claims judged here
- [x] Glossary and missions: definitions, stories and success texts read the same way
- [x] Fixes committed, `check`/`lint`/`test` green
- [x] Found: 50 lines in 25 content files started with `<DocLink` inside a list item or a wrapped sentence, so
      mdsvex dropped markdown there (raw backticks on the page); `registry.test.ts` now checks indented and
      list lines too. Wrong or too broad: the `value_counts` tie order (stable in pandas 3), `shift-diff`'s
      NaN count, "only UTC has no gaps", a machine-dependent speed ratio, the ARI log time in `where`.
      German conventions settled and written into CLAUDE.md

### Phase 14 – Window functions ✅ (2026-12-23)

Centred and time-based windows were already in the engine and in `time-series/rolling` since Phase 8 (centred
median against ARI's spike, `"3h"` over Kepler's gap); what was missing was `ewm`.

- [x] Engine: `Series.ewm(com|span|halflife|alpha, min_periods, adjust, ignore_na).mean()` with pandas' recursion
      (`time.ts` `ewmMean`), validation errors as pandas raises them, and per row the weight of every row
      (`ewmWeights`, the same recursion). The step's player shows a weight column for the selected row. 21 corpus
      cases. pandas on arm64 is built with fused multiply-add and V8's `Math.exp` can be an ulp off libm's, so the
      crosscheck compares runs with an ewm step to a relative 1e-13; against Pyodide in the browser the engine is
      bit-exact except with `halflife=`
- [x] Module `time-series/ewm`: weights on the Tycho series (span=3 halves them), the ARI spike (rolling(5) jumps
      twice, ewm fades), span/alpha/com/halflife, `adjust=False` as the recursive form, `times=` with
      `halflife="2h"` over Kepler's gap (panel only); glossary term `ewm`
- Not done: `center=True` with a time window (stays `unsupported` in the engine), `ewm(times=…)` in the engine,
  `ewm().std()/var()/sum()`

### Phase 15 – More file formats ✅ (2026-12-23)

- [x] Pyodide (v314.0.7) has no openpyxl, but python-calamine 0.6.2: Excel panels pass `engine="calamine"` (the
      worker loads the package when the code names it; pinned in `scripts/requirements.txt`). openpyxl via micropip
      from PyPI was the alternative; rejected so the CDN stays the only download source
- [x] Data (`data/files.ts`): `kep_logger.json`, Kepler's logger export of 11 March 10:00–18:00 from `readings_week`
      (header around nested records, the outage gap, an `event` only at the 16:00 reboot), and `supply_sheet.xlsx`
      (sheets "Shipments" from `shipments` under two title rows, plus the run of each shipment, and "Runs"), written by
      a minimal deterministic `.xlsx` writer (`data/xlsx.ts`). `datasetFiles()` puts them next to the CSVs in the
      worker, `runSnippet` and `runCells`; the sandbox lists them with a load button
- [x] Module `reading/json-excel`: `read_json` (orient, date columns by name) on the nested file, `json_normalize`
      (`record_path`, `meta`, `sep`), `read_excel` (`skiprows`/`header`, types kept, `sheet_name` by name, position or
      `None`, the `skiprows`-for-every-sheet trap), merge of the two sheets. A `Lesson.svelte` steps through file →
      read_json → json_normalize and sheet grid → read_excel; its tables (`stages.ts`) are checked against pandas.
      Glossary terms `json-normalize` and `excel`
- [x] Found on the way: CodeMirror hyphenated code in German panels at narrow width; `.cm-editor` now gets
      `hyphens: manual` like `code` and `pre`

### Phase 16 – groupby with your own function ✅ (2026-12-23)

- [x] Engine: `agg` with a lambda (alone, on every column of a DataFrameGroupBy, in a list as `<lambda>` or
      `<lambda_0>`, `<lambda_1>`, in a dict, in named aggregation); the dtype is inferred from the returned values,
      not kept from the column (`idxmax` on a float column gives int64), a returned Series raises "Must produce
      aggregated value". `groupby().apply(lambda)`: one value per group → a Series on the keys; a Series with the
      same labels in every group → those labels as columns (numpy's common dtype, `columns.name` from a common
      Series name); rows → stacked with the key levels in front of each label; `group_keys=False` keeps the own
      labels and, if every result kept its group's rows, the table's order. In pandas 3 the group never holds
      the key columns and `include_groups=True` raises ValueError. A new `apply` step records the group of
      every result row, so the result keeps the groups' colours. 55 corpus cases. A `def` stays panel-only (the
      engine reads one expression), as do `apply` with `as_index=False` and stacked object rows (`g.iloc[0]`)
- [x] Module `groupby/apply`: the spread per grade with `agg(lambda)` (also as `def`, list, named), the two
      heaviest harvests per grade with `apply` (two-level index, `group_keys=False`), the three shapes `apply`
      builds, why it is slow (`timeit` over 168 hours of `readings_week`; only the order is pinned) and the
      built-ins that replace it; SQL pairs `MAX - MIN` and `ROW_NUMBER() OVER (PARTITION BY …)`; glossary term
      `group-apply`
- [x] Found on the way: the step player showed the code twice on its Result stage after a step with a
      highlighted span (Svelte left the bare "before" text node behind when the `{#if}` switched); the parts
      are spans now. SQLLab101's StepPlayer has the same markup

## Additional examples (backlog)

_(Ideas for further examples inside existing modules go here. Empty: everything from the first backlog is done or
dropped above.)_
