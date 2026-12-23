/**
 * syntax: not valid Python. unsupported: valid pandas the engine doesn't model (the UI says it can't
 * show this yet; the code still runs in the Python panel). runtime: pandas would raise; `pyType` is
 * the exception class pandas raises (checked in the crosscheck), `message` is worded like pandas'.
 */
export class TeachError extends Error {
	constructor(
		public kind: 'syntax' | 'unsupported' | 'runtime',
		message: string,
		public pyType?:
			| 'KeyError'
			| 'TypeError'
			| 'ValueError'
			| 'IndexError'
			| 'IndexingError'
			| 'AttributeError'
			| 'NameError'
			| 'UndefinedVariableError'
			| 'PatternError'
			| 'IntCastingNaNError'
			| 'MergeError'
			| 'FileNotFoundError'
	) {
		super(message);
		this.name = 'TeachError';
	}
}

export const runtime = (pyType: NonNullable<TeachError['pyType']>, message: string) =>
	new TeachError('runtime', message, pyType);
