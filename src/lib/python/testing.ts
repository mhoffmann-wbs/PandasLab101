// Node-only: runs a Python snippet the way the Python panel does (the Selene CSVs in the working
// directory), in the project's .venv. Never import this from app code.
//
//   describe.skipIf(!hasVenvPython())('python', () => { … runSnippet(code) … })

import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { datasetCsv } from '#lib/data/index.ts';
import { LAB_PY, type CellRun } from './capture.ts';

const PYTHON = resolve('.venv/bin/python');

/** True when .venv exists with pandas (set up as in CLAUDE.md); tests skip otherwise. */
export function hasVenvPython(): boolean {
	if (!existsSync(PYTHON)) return false;
	try {
		execFileSync(PYTHON, ['-c', 'import pandas']);
		return true;
	} catch {
		return false;
	}
}

/**
 * stdout of `code`, run in a fresh temporary directory that holds the dataset CSVs (as in the
 * browser), so a snippet that writes a file leaves the repo clean.
 */
export function runSnippet(code: string): string {
	const cwd = mkdtempSync(resolve(tmpdir(), 'pandaslab-snippet-'));
	try {
		for (const [name, text] of Object.entries(datasetCsv())) writeFileSync(join(cwd, name), text);
		return execFileSync(PYTHON, ['-c', code], { cwd, encoding: 'utf8', timeout: 60_000 });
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
		for (const [name, text] of Object.entries(datasetCsv())) writeFileSync(join(cwd, name), text);
		// Every run starts from the original files, as in the browser.
		const rewrite = `def _lab_rewrite():\n    for name, text in ${JSON.stringify(datasetCsv())}.items():\n        open(name, "w", encoding="utf-8").write(text)\n`;
		const code = `${LAB_PY}\n${rewrite}\n${DRIVER.replace('buf = io.StringIO()', 'buf = io.StringIO()\n    _lab_rewrite()')}`;
		const out = execFileSync(PYTHON, ['-c', code], {
			cwd,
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
