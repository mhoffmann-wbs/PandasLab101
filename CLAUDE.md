# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

PandasLab101 is an interactive, bilingual (EN/DE) web app that teaches pandas. It is a sister app of `../SQLLab101`,
`../ETLLab101` and `../StatLab101` and copies their stack, conventions and module pattern. Each concept is shown
visually and step by step; then you run real pandas in the browser (Pyodide). Missions, a sandbox and a pandas ↔ SQL
toggle let you practise. The app is deployed as a static site to GitHub Pages.

- `PLAN.md` holds the agreed decisions, the dataset, the target architecture, the chapter list and the phased
  roadmap. **Check it for the current phase before starting work, and tick off items when they're done.** For any
  shared piece (shell, ui, viz, sql engines, editor, python panel, scripts, missions, StepPlayer), the siblings are
  the reference. Copy it from there and adapt it; don't reinvent it.
- **Always link the official pandas documentation.** Every module links the docs page of each API it teaches:
  inline with `<DocLink api="DataFrame.merge" />` (or `guide="merging"`) where the text names it, and in `meta.ts`
  → `docs`, rendered as the "pandas documentation" box. Build URLs only through `src/lib/docs/pandas.ts`, never by
  hand; add a name to `pandasApis`/`pandasGuides` when a module needs it, then run `node scripts/check_doc_links.mjs`.
  `registry.test.ts` fails if a pandas call in a module's `examples.ts`/`python.ts` has no `meta.docs` entry.
- The dataset is **Selene Greenhouse**, a fictional research greenhouse on the Moon (`src/lib/data/selene.ts`; the
  edge cases are listed at the top of the file). The user chose it over a bike-share story because that is
  overused; keep new data in this storyline.

Content rules: the text addresses the reader as "you"/"du" and never names a target audience (no "students",
"bootcamp" etc.). Python basics are assumed. Every module ships with both `en` and `de` content. Identifiers, code
and data stay English in both languages. German conventions: decimal numbers keep the point, as pandas prints them (`41.0 kg`, also
in prose); `grade` is "Güteklasse", a crop "Kultur", "der DataFrame", "Index-Label", "Protokoll" for a log. Module text structure: short intuition → visual step-through → Python
panel → `<TryThis>` tasks → (SQL comparison) → short takeaway. Ship a module with **one** example first and put
further example ideas in the "Additional examples" backlog in PLAN.md. Every claim the text makes about pandas output
is pinned in a module test against real pandas (see `reading/read-csv/read-csv.test.ts`).

## Commands

```bash
npm run dev                     # dev server
npm run check                   # svelte-check (types)
npm run lint                    # prettier --check + eslint; `npm run format` fixes formatting
npm test                        # vitest, all tests once
npx vitest run src/lib/modules/registry.test.ts -t "pandas docs"   # single file / single test
BASE_PATH=/PandasLab101 npm run build && BASE_PATH=/PandasLab101 npx vite preview   # build as served on GitHub Pages
node scripts/check_doc_links.mjs   # every pandas docs URL exists (network; run after adding names)
```

Real pandas for the tests (once; tests that need it are skipped without it, so set it up):

```bash
python3 -m venv .venv && .venv/bin/pip install -r scripts/requirements.txt
```

`scripts/requirements.txt` pins pandas/numpy/matplotlib/pyarrow/python-calamine to the versions of the Pyodide build in
`python/pyodide.worker.ts` (currently pandas 3.0.2). When you bump Pyodide, bump both together. The tests' Python
imports pandas with pyarrow hidden (`scripts/pyodide-like/sitecustomize.py`), as in the browser, where pyarrow is
never loaded: text columns use Python storage and `to_parquet` can't run in a panel (show parquet as a plain code
block, pinned with `runSnippet(code, { pyarrow: true })`). The browser's Python is 32-bit: pointers, the `Index` and
strings are smaller there, so state memory sizes of text only as ranges or ratios that hold in both. Pyodide has no
openpyxl: Excel code in a panel passes `engine="calamine"` (the worker loads python-calamine for it). CI (`.github/workflows/deploy.yml`) sets up
`.venv`, then runs check, lint, test and build; on `main` it deploys `build/` to Pages.

## SvelteKit 3 specifics (differ from older docs and training data)

- Kit config lives in `vite.config.ts` inside `sveltekit({...})`. There is no `svelte.config.js`.
- The lib alias is `#lib` (Node subpath import, set in package.json), **not** `$lib`. Imports of `.ts` files need the
  extension: `import { t } from '#lib/i18n/index.ts'`. `.svelte` imports already have one.
- Param matchers are defined in one file, `src/params.ts`, via `defineParams` from `@sveltejs/kit/params`.
- `base` is gone from `$app/paths`. Use the helpers in `src/lib/paths.ts` (`homeHref`, `chapterHref`, `moduleHref`,
  `missionsHref`, `sandboxHref`, `switchLangHref`). They add the base path and the trailing slash
  (`trailingSlash = 'always'`). A new top-level route also needs a branch in `switchLangHref`.
- Every page is prerendered. Code that touches browser APIs (`localStorage`, `Worker`, WASM engines,
  `requestAnimationFrame`) must run in `$effect`/`onMount` or event handlers, never at component top level.
- mdsvex: a bare `<` or `>` in markdown prose breaks the compile; write `&lt;` / `&gt;`. Bare braces are Svelte
  expressions, so code inside content goes in JS strings (`String.raw` in `examples.ts`) passed as props. A source
  line that **starts** with a component (`<DocLink …`, also after indentation or a list marker) ends the paragraph and turns off markdown in that line, so
  inside a paragraph put at least one word before it on the line (a test checks `<DocLink`).
- Keep `package-lock.json` in step with the siblings' versions; a fresh lock pulls a newer Svelte that deprecates
  `class:` and `{@const}`, which the shared components use.

## Architecture

- **Shell (from SQLLab101)**: routes `[lang=lang]/` → home, `[chapter]/`, `[chapter]/[module]/`, `missions/`,
  `sandbox/`, `glossary/` (from StatLab101: `glossary/terms.ts`, each term with 1–3 modules and its pandas docs;
  the claims of the definitions are pinned in `terms.test.ts`); the root `/` redirects by browser language. `modules/registry.ts`
  discovers modules via `import.meta.glob`, so adding a module never touches routes. Chapters (numbered from 0) are
  fixed in `chapters.ts`. Shared UI strings go in `src/lib/i18n/{en,de}.ts`, which must have the same keys
  (`satisfies` enforces it). `ui/ChapterArt.svelte` draws one phased story per chapter id (vocabulary in
  `ui/art.css`); a new chapter needs a branch there and an entry in `PHASES`.
- **Modules**: a folder `src/lib/modules/<chapter>/<slug>/` with `meta.ts` (`order`, `title`, `summary`, `docs`,
  `related`), `content.{en,de}.md`, `examples.ts` (every Python snippet the content shows, as
  `export default { name: String.raw'…' }` with backticks), optional `frames.ts` (same shape: the expressions its
  `<StepPlayer code={frames.x} />` shows; the crosscheck runs each against pandas), optional `Lesson.svelte` (own
  state, local `{en,de}` strings) and `Art.svelte`, and a `<slug>.test.ts` that pins the text's claims with
  `runSnippet`. Optional `sql.ts`: `{ pandas, sql }` pairs (`sql/pair.ts`) shown with `<SqlCompare pair={sql.x}>`
  (explanation as children) before the takeaway; `sql/pairs.test.ts` checks that pandas, PGlite and SQLite return
  the same rows. A SQL claim the pair doesn't prove goes in the module test via `sqlRows` (`sql/engines/node.ts`). `selecting/boolean-masks` is the module to copy.
- **`src/lib/data/`**: the Selene tables as data (`selene.ts`, `TableDef` in `types.ts`, column types incl. `float`
  and `timestamp`; `readingsWeek.ts` generates the hourly week; `raw.ts` holds the messy raw files, CSV only; `files.ts` the JSON logger export and the Excel workbook, written by the
  minimal `xlsx.ts`) → `csv.ts` (`datasetCsv()`: what `pd.read_csv` reads; NULL → empty field → NaN; `datasetFiles()` adds
  the JSON/Excel files) and `render.ts`
  (`datasetScript(dialect)`: CREATE + INSERT for the SQL engines). Visuals, CSVs and SQL always agree because all
  three come from here. `data.test.ts` checks keys, FKs and that pandas reads every CSV with the expected shape.
- **`src/lib/python/`** (from ETLLab101): `PythonPanel` (`<PythonPanel code={examples.x} />`, open by default) + one
  shared Pyodide worker (created on the first Run, Pyodide and pandas from the jsDelivr CDN). Before each run the
  worker rewrites the dataset CSVs into its working directory, so `pd.read_csv("readings.csv")` works and runs
  unchanged on a local install. Variables persist between runs (one interpreter). Tests run the same code in
  `.venv` with `runSnippet(code)` from `python/testing.ts` (guard with `describe.skipIf(!hasVenvPython())`).
- **`src/lib/docs/pandas.ts`**: `pandasApis` (names as in the URL after `pandas.`; GroupBy methods are under
  `api.typing.`), `pandasGuides`, `pandasDoc`/`pandasGuide`, `usedMembers(code)` (the pandas calls in a snippet).
  `ui/DocLink.svelte` (inline) and `ui/DocsBox.svelte` (module footer) render them.
- **`src/lib/sql/`** (from SQLLab101, for the pandas ↔ SQL toggle): a common `Engine` interface over PGlite and
  sql.js in one Web Worker (`engines/engine.worker.ts`, started by `client.ts`), one engine per dialect and named
  database (`DbName`); each loads the Selene data. SQL errors come back as `ok: false`, never thrown.
  `dialects/features.ts` keeps only notes a pandas comparison needs; each claim is checked on both engines in
  `engines/engines.test.ts`, so add a check when you add a note. MySQL has no engine: it shows the `mysql` text and
  runs the PostgreSQL text. `editor/SqlPanel` is the one place where SQL runs; `/dev/sql` is its test bench. The
  pandas ↔ SQL toggle (`sql/view.svelte.ts`, header `ui/SqlToggle`) shows the dialect switch only while it is on.
- **`src/lib/frame/`**: the pure-TS teaching engine for a pandas subset. `parser.ts` (one Python expression,
  Python precedence) → `run.ts` (`runFrame(code)`: one `Step { kind, span, label, view, out }` per operation;
  rows keep a stable `id` for animation) on top of `ops.ts` (dtype rules, NaN, reductions, sorting),
  `methods.ts` (`.str`, where/mask, map/apply dtype inference, fillna, rank, astype, to_numeric,
  duplicates), `groupby.ts` (groups, aggregations with pandas' Kahan sums, transform), `merge.ts` (merge row order per
  `how`, NaN padding, concat), `reshape.ts` (melt, pivot, pivot_table, crosstab, stack/unstack), `time.ts`
  (datetimes as epoch µs, frequencies, resample bins, pandas' rolling-window algorithms) and `load.ts` (tables
  as `read_csv` reads them, the raw files too). A MultiIndex is tuple labels plus `levels` (name, dtype). `TeachError` kinds: `syntax`, `unsupported` (valid pandas the
  engine doesn't model; the UI says so), `runtime` (with `pyType`, the exception pandas raises). The engine is
  never the source of truth: `crosscheck.test.ts` runs `corpus.ts` and every module's `frames.ts` in `.venv`
  and compares values, dtypes, index, names and order. pandas' default sort is unstable (and differs per
  platform), so the engine sorts stably and flags ties; add a case to `corpus.ts` for every operation you add.
  `viz/FrameView` draws a step's table, `viz/StepPlayer` the whole step-through; `/dev/frames` is the bench.
- **Cells and missions**: `python/capture.ts` holds the Python (`_lab_run`) that runs code as a notebook cell in a
  named namespace and returns the last expression's value and the assigned variables as data (`Captured`); the
  worker uses it when a `PythonPanel` has a `scope` (missions, sandbox), tests via `runCells` (`python/testing.ts`).
  `missions/compare.ts` decides what counts as the same result (rules at the top of the file, pinned in
  `compare.test.ts`); `check.ts` picks reached goals and feedback. A mission file per chapter
  (`missions/<chapter>.ts`, `selecting.ts` is the reference): a goal is a reference `solution` run after the
  mission's `setup`; `missions.test.ts` plays all of them in `.venv`. The capstone (`missions/capstone.ts`, `chapter: 'capstone'`, no
  chapter of its own) chains five missions: each step's `setup` is the reference work of the steps before it. Mission routes: `missions/[id]/Mission.svelte`.
- **Theme**: CSS tokens in `src/app.css` (light/dark). Never use raw hex in components. Links inside inline-code
  chips use `--series-1-ink` (the link blue fails contrast on the chip).

## Verifying UI changes

Run `npm run dev` (or build + `vite preview`), then use the headless-Chrome helpers. **Restart `vite preview` after
every rebuild**: it indexes `build/` at startup, so new hashed files 404 and pages render unstyled.

- `node scripts/screenshot.mjs <url> <out.png> "<js>" [waitMs]`: runs JS in the page (inside an async function; it
  must `return` a value), saves a screenshot and prints the return value and console messages. Env: `W`/`H` window
  size, `HOVER=x,y`, `CDP_PORT` when running several at once. To check a Python panel, click `button.run` and poll
  for `.python pre.stdout` (the first run downloads Pyodide + pandas).
- `find build/en build/de -name index.html | sed -e 's#build##' -e 's#index.html##' | xargs node scripts/a11y-audit.mjs http://localhost:4173/PandasLab101 dark`
  (with a `BASE_PATH=/PandasLab101` build in `vite preview`): axe-core audit of all pages. Both helpers take `CDP_PORT`;
  set your own (e.g. 9577): the sibling apps' sessions use the same scripts, and on a shared default port two
  audits drive one Chrome and report each other's pages (blank pages: no title, no `main`). Run it for `light` and
  `dark`, and once with `SQL=on` (the SQL boxes open), and keep it at zero violations. In zsh an unquoted `$(…)` list is not word-split, hence `xargs`.

Check both languages, both themes and a narrow width (`W=500`).

## Subagents

Prefer cheaper models for delegated work: Sonnet for implementing a module that follows an existing sibling and for
EN/DE content; Haiku for boilerplate and consistency checks (i18n keys, doc links). Keep the design of the teaching
engine (`lib/frame/`), the crosscheck and the mission comparison, and any review of pandas semantics, in the main
session.

## Git

Commit after each finished step (a phase item or a module), once `check`, `lint` and `test` pass (with `.venv` set
up, so the pandas checks actually ran).
