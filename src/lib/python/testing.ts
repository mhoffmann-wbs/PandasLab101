// Node-only: runs a Python snippet the way the Python panel does (the Selene CSVs in the working
// directory), in the project's .venv. Never import this from app code.
//
//   describe.skipIf(!hasVenvPython())('python', () => { … runSnippet(code) … })

import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { datasetFiles } from '#lib/data/index.ts';
import { LAB_PY, type CellRun } from './capture.ts';

const PYTHON = resolve('.venv/bin/python');
/**
 * Makes .venv's pandas behave like Pyodide's: imported before pyarrow, so text is stored in Python
 * objects (see scripts/pyodide-like/sitecustomize.py).
 */
const ENV = { ...process.env, PYTHONPATH: resolve('scripts/pyodide-like') };

/** True when .venv exists with pandas (set up as in CLAUDE.md); tests skip otherwise. */
export function hasVenvPython(): boolean {
	if (!existsSync(PYTHON)) return false;
	try {
		execFileSync(PYTHON, ['-c', 'import pandas'], { env: ENV });
		return true;
	} catch {
		return false;
	}
}

/**
 * stdout of `code`, run in a fresh temporary directory that holds the dataset CSVs (as in the
 * browser), so a snippet that writes a file leaves the repo clean. `pyarrow: true` runs it as on a
 * local install with pyarrow (pandas stores text in pyarrow and can write parquet), which the
 * browser panel can't do.
 */
export function runSnippet(code: string, { pyarrow = false }: { pyarrow?: boolean } = {}): string {
	const cwd = mkdtempSync(resolve(tmpdir(), 'pandaslab-snippet-'));
	try {
		for (const [name, data] of Object.entries(datasetFiles())) writeFileSync(join(cwd, name), data);
		return execFileSync(PYTHON, ['-c', code], {
			cwd,
			env: pyarrow ? process.env : ENV,
			encoding: 'utf8',
			timeout: 60_000
		});
	} finally {
		rmSync(cwd, { recursive: true, force: true });
	}
}

export interface CellJob {
	code: string;
	/** Namespace to run in; jobs with the same scope share variables, as runs in the browser do. */
	scope?: string;
	/** Start the scope empty. */
	fresh?: boolean;
	/** Print the last expression's repr, as the mission and sandbox panels do. */
	display?: boolean;
}

export type CellOutcome =
	| ({ ok: true; stdout: string } & CellRun)
	| { ok: false; stdout: string; error: string; errorType: string };

const DRIVER = String.raw`
import contextlib, io, json, sys
jobs = json.loads(sys.stdin.read())
outcomes = []
for job in jobs:
    buf = io.StringIO()
    try:
        with contextlib.redirect_stdout(buf):
            ns = _lab_namespace(job.get("scope", "default"), job.get("fresh", False))
            result = json.loads(_lab_run(job["code"], ns, job.get("display", False)))
        outcomes.append({"ok": "error" not in result, "stdout": buf.getvalue(), **result})
    except Exception as e:
        outcomes.append({"ok": False, "stdout": buf.getvalue(), "error": f"{type(e).__name__}: {e}", "errorType": type(e).__name__})
print(json.dumps(outcomes))
`;

/**
 * Runs cells in one `.venv` Python process, the way the browser's mission and sandbox panels do
 * (`_lab_run` from capture.ts, the dataset CSVs in the working directory, a fresh copy per run).
 */
export function runCells(jobs: CellJob[]): CellOutcome[] {
	const cwd = mkdtempSync(resolve(tmpdir(), 'pandaslab-cells-'));
	try {
		const files = datasetFiles();
		for (const [name, data] of Object.entries(files)) writeFileSync(join(cwd, name), data);
		// Every run starts from the original files, as in the browser.
		const b64 = Object.fromEntries(
			Object.entries(files).map(([name, data]) => [name, Buffer.from(data).toString('base64')])
		);
		const rewrite = `import base64\ndef _lab_rewrite():\n    for name, data in ${JSON.stringify(b64)}.items():\n        open(name, "wb").write(base64.b64decode(data))\n`;
		const code = `${LAB_PY}\n${rewrite}\n${DRIVER.replace('buf = io.StringIO()', 'buf = io.StringIO()\n    _lab_rewrite()')}`;
		const out = execFileSync(PYTHON, ['-c', code], {
			cwd,
			env: ENV,
			input: JSON.stringify(jobs),
			encoding: 'utf8',
			timeout: 120_000,
			maxBuffer: 64 * 1024 * 1024
		});
		return JSON.parse(out);
	} finally {
		rmSync(cwd, { recursive: true, force: true });
	}
}
