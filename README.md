# PandasLab101

An interactive, bilingual (English/German) web app for learning pandas. Each concept is shown step by step: a boolean
mask filtering rows, groups being split and combined, keys being matched in a merge. Then you run real pandas in the
browser (Pyodide), with nothing to install. Every page links the official pandas documentation.

All examples use one dataset: **Selene Greenhouse**, a fictional research greenhouse on the Moon. It has sensor
readings, modules, crops, plantings, harvests, crew, a duty rota and supply shipments, plus a few messy raw files
to clean up.

## What's inside

- **12 chapters, 61 modules**: Series & DataFrames, reading & inspecting, selecting, computing columns, missing
  data & cleaning, sorting & ranking, grouping, combining tables, reshaping, time series, copies & performance, and
  output & plotting.
- **Step-throughs**: a small TypeScript teaching engine computes each intermediate frame of an expression, so the
  page can animate it without loading Python first. Tests check it against real pandas.
- **Python panels**: editable cells that run pandas 3 in a Web Worker. The dataset's files (CSV, plus one JSON and
  one Excel file) are in the working directory, so `pd.read_csv("readings.csv")` works there and on a local install.
- **Missions and a sandbox**: small tasks whose results are compared with a reference DataFrame, and a free scratchpad
  with every table loaded.
- **Glossary**: every pandas term of the app in a few sentences, searchable, with the modules that explain it and
  its pandas documentation.
- **pandas ↔ SQL toggle**: shows the equivalent SQL next to the pandas code, run on PostgreSQL (PGlite) and SQLite
  (sql.js) in the browser.

## Development

Requires Node 22.17 or newer (CI uses 24) and Python 3.13.

```bash
npm ci
python3 -m venv .venv && .venv/bin/pip install -r scripts/requirements.txt   # real pandas for the tests
npm run dev       # dev server
npm run check     # svelte-check
npm run lint      # prettier + eslint
npm test          # vitest; the pandas checks run in .venv and are skipped without it
BASE_PATH=/PandasLab101 npm run build   # static site in build/
```

`scripts/requirements.txt` pins pandas, numpy, matplotlib, pyarrow and python-calamine to the versions in the Pyodide build the browser
loads, so the tests check the same pandas the readers run.

Built with SvelteKit (adapter-static, prerendered), mdsvex, Pyodide, PGlite and sql.js. Pushes to `main` are tested
and deployed to GitHub Pages by `.github/workflows/deploy.yml`.

`CLAUDE.md` and `PLAN.md` describe the architecture, the conventions for writing a module and the roadmap.
