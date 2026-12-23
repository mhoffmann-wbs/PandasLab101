import type { RunRequest, WorkerMessage } from './pyodide.worker.ts';

// One shared worker for the whole site; created on the first "Run" click.
let worker: Worker | null = null;
let nextId = 1;
const listeners = new Map<number, (message: WorkerMessage) => void>();

function getWorker(): Worker {
	if (!worker) {
		worker = new Worker(new URL('./pyodide.worker.ts', import.meta.url), { type: 'module' });
		worker.onmessage = (event: MessageEvent<WorkerMessage>) =>
			listeners.get(event.data.id)?.(event.data);
	}
	return worker;
}

/**
 * Runs code in the shared Pyodide worker; `onMessage` receives status updates and the final result.
 * Every run starts in a fresh copy of the Selene CSVs, so a snippet that overwrites a file can't break
 * the next one. Variables do carry over between runs (one interpreter), as in a notebook.
 */
export function runPython(
	code: string,
	onMessage: (message: WorkerMessage) => void,
	options: Omit<RunRequest, 'id' | 'code'> = {}
): void {
	const id = nextId++;
	listeners.set(id, (message) => {
		onMessage(message);
		if (message.type !== 'status') listeners.delete(id);
	});
	getWorker().postMessage({ id, code, ...options } satisfies RunRequest);
}

export type RunResult = Exclude<WorkerMessage, { type: 'status' }>;

/** `runPython` as a promise of the final message (result or error). */
export function runPythonCell(
	code: string,
	options: Omit<RunRequest, 'id' | 'code'> = {}
): Promise<RunResult> {
	return new Promise((resolve) =>
		runPython(code, (m) => m.type !== 'status' && resolve(m), options)
	);
}
