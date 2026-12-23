/// <reference lib="webworker" />
// Runs Python snippets with Pyodide in a Web Worker, so the page stays responsive.
// Pyodide (~10 MB plus pandas) is fetched from the CDN on the first run only.

import { datasetFiles } from '#lib/data/index.ts';
import { LAB_PY, type CellResult, type CellRun } from './capture.ts';

const PYODIDE_URL = 'https://cdn.jsdelivr.net/pyodide/v314.0.7/full/';
/** Where the dataset lives in Pyodide's file system; also the working directory. */
const DATA_DIR = '/home/pyodide/selene';

export interface RunRequest {
	id: number;
	code: string;
	/**
	 * Run as a cell in this namespace (capture.ts): the result then carries the last expression's
	 * value and the assigned variables. Without a scope the code runs in Pyodide's globals.
	 */
	scope?: string;
	/** Empty the scope first. */
	fresh?: boolean;
	/** Print the last expression's repr, as a notebook does. */
	display?: boolean;
}

export type WorkerMessage =
	| { id: number; type: 'status'; status: 'loading' | 'packages' | 'running' }
	| { id: number; type: 'result'; stdout: string; images: string[]; cell?: CellRun }
	| { id: number; type: 'error'; message: string; stdout: string };

interface Pyodide {
	runPythonAsync(code: string): Promise<unknown>;
	loadPackagesFromImports(code: string): Promise<void>;
	globals: { set(name: string, value: unknown): void };
	setStdout(options: { batched: (text: string) => void }): void;
	setStderr(options: { batched: (text: string) => void }): void;
	FS: {
		mkdirTree(path: string): void;
		writeFile(path: string, data: string | Uint8Array): void;
		chdir(path: string): void;
	};
}

let pyodide: Promise<Pyodide> | null = null;

// Make matplotlib render off-screen and hand back every open figure as a PNG.
const SETUP = `
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
plt.show = lambda *args, **kwargs: None

def _lab_figures():
    import base64, io, warnings
    images = []
    for num in plt.get_fignums():
        buffer = io.BytesIO()
        # Agg in Pyodide emits deprecation warnings for fractional sizes – not the reader's problem.
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            plt.figure(num).savefig(buffer, format="png", dpi=110, bbox_inches="tight")
        images.append(base64.b64encode(buffer.getvalue()).decode())
    plt.close("all")
    return images
`;

/** (Re)writes the dataset files, so every run starts from the original files. */
function writeDataset(py: Pyodide) {
	for (const [name, data] of Object.entries(datasetFiles()))
		py.FS.writeFile(`${DATA_DIR}/${name}`, data);
}

async function load(): Promise<Pyodide> {
	const { loadPyodide } = await import(/* @vite-ignore */ `${PYODIDE_URL}pyodide.mjs`);
	const py: Pyodide = await loadPyodide({ indexURL: PYODIDE_URL });
	await py.loadPackagesFromImports('import pandas, matplotlib');
	await py.runPythonAsync(SETUP);
	await py.runPythonAsync(LAB_PY);
	py.FS.mkdirTree(DATA_DIR);
	py.FS.chdir(DATA_DIR);
	return py;
}

/**
 * Packages pandas loads on demand, which `loadPackagesFromImports` can't see in the code: the zone
 * database for time zones, and python-calamine for `read_excel(…, engine="calamine")` (Pyodide has
 * no openpyxl, pandas' default reader for .xlsx). (Not pyarrow for parquet: pandas is imported before it, and pandas 3
 * then can't use it. It would also be a 10 MB download.)
 */
function implicitImports(code: string): string {
	return [
		/\btz_(?:localize|convert)\b|\btz=|ZoneInfo/.test(code) && 'import tzdata',
		/\bcalamine\b/.test(code) && 'import python_calamine'
	]
		.filter(Boolean)
		.join('\n');
}

const post = (message: WorkerMessage) => self.postMessage(message);

self.onmessage = async (event: MessageEvent<RunRequest>) => {
	const { id, code, scope, fresh = false, display = false } = event.data;
	let stdout = '';
	try {
		if (!pyodide) {
			post({ id, type: 'status', status: 'loading' });
			pyodide = load();
		}
		const py = await pyodide.catch((error) => {
			pyodide = null; // allow a retry after a network failure
			throw error;
		});
		post({ id, type: 'status', status: 'packages' });
		await py.loadPackagesFromImports(code);
		const implicit = implicitImports(code);
		if (implicit) await py.loadPackagesFromImports(implicit);
		writeDataset(py);
		py.setStdout({ batched: (text) => (stdout += text + '\n') });
		py.setStderr({ batched: (text) => (stdout += text + '\n') });
		post({ id, type: 'status', status: 'running' });
		let cell: CellRun | undefined;
		if (scope === undefined) await py.runPythonAsync(code);
		else {
			py.globals.set('_lab_code', code);
			py.globals.set('_lab_scope', scope);
			const json = await py.runPythonAsync(
				`_lab_run(_lab_code, _lab_namespace(_lab_scope, ${fresh ? 'True' : 'False'}), ${display ? 'True' : 'False'})`
			);
			const parsed: CellResult = JSON.parse(json as string);
			if ('error' in parsed) {
				post({ id, type: 'error', message: parsed.error, stdout });
				return;
			}
			cell = parsed;
		}
		const images = (await py.runPythonAsync('_lab_figures()')) as { toJs(): string[] };
		post({ id, type: 'result', stdout, images: images.toJs(), cell });
	} catch (error) {
		post({
			id,
			type: 'error',
			message: error instanceof Error ? error.message : String(error),
			stdout
		});
	}
};
