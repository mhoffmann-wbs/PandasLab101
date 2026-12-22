// Node-only: runs a Python snippet the way the Python panel does (the Selene CSVs in the working
// directory), in the project's .venv. Never import this from app code.
//
//   describe.skipIf(!hasVenvPython())('python', () => { … runSnippet(code) … })

import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { datasetCsv } from '#lib/data/index.ts';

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
