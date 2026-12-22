/// <reference lib="webworker" />
// Runs Python snippets with Pyodide in a Web Worker, so the page stays responsive.
// Pyodide (~10 MB plus pandas) is fetched from the CDN on the first run only.

import { datasetCsv } from '#lib/data/index.ts';

const PYODIDE_URL = 'https://cdn.jsdelivr.net/pyodide/v314.0.7/full/';
/** Where the dataset lives in Pyodide's file system; also the working directory. */
const DATA_DIR = '/home/pyodide/selene';

export interface RunRequest {
	id: number;
	code: string;
}

export type WorkerMessage =
	| { id: number; type: 'status'; status: 'loading' | 'packages' | 'running' }
	| { id: number; type: 'result'; stdout: string; images: string[] }
	| { id: number; type: 'error'; message: string; stdout: string };

interface Pyodide {
	runPythonAsync(code: string): Promise<unknown>;
	loadPackagesFromImports(code: string): Promise<void>;
	setStdout(options: { batched: (text: string) => void }): void;
	setStderr(options: { batched: (text: string) => void }): void;
	FS: {
		mkdirTree(path: string): void;
		writeFile(path: string, data: string): void;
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

/** (Re)writes the dataset CSVs, so every run starts from the original files. */
function writeDataset(py: Pyodide) {
	for (const [name, text] of Object.entries(datasetCsv()))
		py.FS.writeFile(`${DATA_DIR}/${name}`, text);
}

async function load(): Promise<Pyodide> {
	const { loadPyodide } = await import(/* @vite-ignore */ `${PYODIDE_URL}pyodide.mjs`);
	const py: Pyodide = await loadPyodide({ indexURL: PYODIDE_URL });
	await py.loadPackagesFromImports('import pandas, matplotlib');
	await py.runPythonAsync(SETUP);
	py.FS.mkdirTree(DATA_DIR);
	py.FS.chdir(DATA_DIR);
	return py;
}

const post = (message: WorkerMessage) => self.postMessage(message);

self.onmessage = async (event: MessageEvent<RunRequest>) => {
	const { id, code } = event.data;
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
		writeDataset(py);
		py.setStdout({ batched: (text) => (stdout += text + '\n') });
		py.setStderr({ batched: (text) => (stdout += text + '\n') });
		post({ id, type: 'status', status: 'running' });
		await py.runPythonAsync(code);
		const images = (await py.runPythonAsync('_lab_figures()')) as { toJs(): string[] };
		post({ id, type: 'result', stdout, images: images.toJs() });
	} catch (error) {
		post({
			id,
			type: 'error',
			message: error instanceof Error ? error.message : String(error),
			stdout
		});
	}
};
