// The steps the engine records for the visuals (the crosscheck covers the results).
import { describe, expect, it } from 'vitest';
import { runFrame, TeachError, parse } from './index.ts';

const kinds = (code: string) => runFrame(code).steps.map((s) => s.kind);
const labels = (code: string) => runFrame(code).steps.map((s) => s.label);
function fails(code: string): TeachError {
	try {
		runFrame(code);
	} catch (e) {
		if (e instanceof TeachError) return e;
		throw e;
	}
	throw new Error(`no error for ${code}`);
}

describe('steps', () => {
	it('a mask filter: the table, the comparison, the filter', () => {
		const code = 'readings[readings["temp_c"] > 22]';
		const run = runFrame(code);
		expect(run.steps.map((s) => s.kind)).toEqual(['source', 'compute', 'filter']);
		const [, mask, filter] = run.steps;
		expect(mask.label).toBe('> 22');
		expect(mask.view.columns.map((c) => [c.name, c.role])).toEqual([
			['readings["temp_c"]', 'used'],
			['readings["temp_c"] > 22', 'new']
		]);
		expect(code.slice(filter.span.start, filter.span.end)).toBe('[readings["temp_c"] > 22]');
		// NaN > 22 is False: PLA's dropout row (index 26) is dropped
		const nan = filter.view.rows.find((r) => r.label === 26)!;
		expect([nan.verdict, nan.state]).toEqual([false, 'dropped']);
		expect(filter.view.rows.filter((r) => r.state === 'kept')).toHaveLength(15);
		// ids stay the source positions, so rows can animate
		expect(run.result.kind === 'frame' && run.result.ids).toEqual(
			filter.view.rows.filter((r) => r.state === 'kept').map((r) => r.id)
		);
	});

	it('a combined mask has a step per comparison and one for &', () => {
		expect(labels('readings[(readings["temp_c"] > 22) & (readings["humidity_pct"] < 70)]')).toEqual(
			[
				'readings',
				'> 22',
				'< 70',
				'&',
				'[(readings["temp_c"] > 22) & (readings["humidity_pct"] < 70)]'
			]
		);
	});

	it('a chain: one step per operation, in order', () => {
		const code = `(readings
    [readings["temp_c"] > 22]
    .sort_values("temp_c", ascending=False)
    .head(3))`;
		expect(kinds(code)).toEqual(['source', 'compute', 'filter', 'sort', 'head']);
		const sort = runFrame(code).steps[3];
		expect(sort.label).toBe('.sort_values("temp_c", ascending=False)');
		expect(sort.view.columns.find((c) => c.role === 'key')).toMatchObject({
			name: 'temp_c',
			ascending: false
		});
	});

	it('column access is a step only on the chain itself', () => {
		expect(kinds('readings["temp_c"].mean()')).toEqual(['source', 'columns', 'reduce']);
		expect(kinds('readings["temp_c"] > readings["temp_c"].mean()')).toEqual(['reduce', 'compute']);
	});

	it('head marks the rows it keeps', () => {
		const head = runFrame('readings.head(3)').steps[1];
		expect(head.view.rows.map((r) => r.state).slice(0, 4)).toEqual([
			'kept',
			'kept',
			'kept',
			'dropped'
		]);
	});

	it('flags ties a default sort may order differently', () => {
		expect(runFrame('readings.sort_values("module_id")').ties).toBe(true);
		expect(runFrame('readings.sort_values("module_id", kind="stable")').ties).toBe(false);
		expect(runFrame('readings.sort_values("reading_id")').ties).toBe(false);
	});

	it('assign marks the new columns, lambdas see the frame', () => {
		const step = runFrame('readings.assign(temp_f=lambda d: d["temp_c"] * 1.8 + 32)').steps.at(-1)!;
		expect(step.kind).toBe('assign');
		expect(step.view.columns.at(-1)).toMatchObject({ name: 'temp_f', role: 'new' });
	});

	it('loc marks rows and columns', () => {
		const step = runFrame('readings.loc[3:5, ["module_id", "temp_c"]]').steps[1];
		expect(step.label).toBe('.loc[3:5, ["module_id", "temp_c"]]');
		expect(step.view.rows.filter((r) => r.state === 'kept').map((r) => r.label)).toEqual([3, 4, 5]);
		expect(step.view.columns.filter((c) => c.role === 'used').map((c) => c.name)).toEqual([
			'module_id',
			'temp_c'
		]);
	});
});

describe('errors', () => {
	it('syntax', () => {
		expect(fails('readings[').kind).toBe('syntax');
		expect(fails('readings[["a"]').kind).toBe('syntax');
		expect(fails('"open').kind).toBe('syntax');
	});

	it('unsupported: valid pandas the engine does not model', () => {
		for (const code of [
			'readings.groupby("module_id")',
			'readings.shape',
			'pd.read_csv("readings.csv", sep=";")',
			'pd.to_datetime(readings["taken_at"]).dt.tz_localize("UTC")',
			'x = readings',
			'readings\nreadings',
			'readings["temp_c"].clip(20, 25)',
			'readings.nlargest(3, ["humidity_pct", "temp_c"])',
			'readings["temp_c"].map(str)',
			'readings[readings["temp_c"] > 22] if True else 0',
			'pd.cut(readings["temp_c"], 3)',
			'pd.cut(readings["temp_c"], [15, 20, 35], include_lowest=True)',
			'pd.cut(readings["temp_c"], [15, 20, 35]).value_counts()',
			'pd.cut(readings["temp_c"], [15, 20, 35]).sort_values()',
			'readings.assign(b=pd.cut(readings["temp_c"], [15, 20, 35])).groupby("b").size()',
			'pd.cut(readings["temp_c"], [15, 20, 35], labels=["a", "b"]) > "a"',
			'pd.cut(readings["temp_c"], [15, 20, 35], labels=["a", "b"]).max()'
		])
			expect(fails(code).kind, code).toBe('unsupported');
	});

	it('runtime errors carry the pandas exception class', () => {
		expect(fails('readings["nope"]')).toMatchObject({ kind: 'runtime', pyType: 'KeyError' });
		expect(fails('readings["temp_c"] > 22 & readings["humidity_pct"] < 70').pyType).toBe(
			'TypeError'
		);
	});
});

describe('parser', () => {
	it('follows Python precedence: & binds tighter than >', () => {
		const e = parse('a > 1 & b < 2');
		expect(e.type).toBe('compare');
		if (e.type === 'compare') {
			expect(e.ops.map((o) => o.op)).toEqual(['>', '<']);
			expect(e.ops[0].right.type).toBe('binop');
		}
	});

	it('keeps parentheses in spans', () => {
		const code = '(a > 1) & (b < 2)';
		const e = parse(code);
		if (e.type !== 'binop') throw new Error();
		expect(code.slice(e.left.span.start, e.left.span.end)).toBe('(a > 1)');
	});
});

describe('format (as pandas prints, see the .venv output pinned here)', () => {
	it('float columns share their decimals', async () => {
		const { formatColumn, formatScalar } = await import('./format.ts');
		expect(formatColumn([21.8, 21.6, null, 22.0], 'float64')).toEqual([
			'21.8',
			'21.6',
			'NaN',
			'22.0'
		]);
		expect(formatColumn([832, 809, 782], 'float64')).toEqual(['832.0', '809.0', '782.0']);
		const r = runFrame('readings["temp_c"] - readings["temp_c"].mean()').result;
		if (r.kind !== 'series') throw new Error();
		expect(formatColumn(r.values.slice(0, 3), 'float64')).toEqual([
			'-1.234483',
			'-1.434483',
			'-1.334483'
		]);
		expect(formatColumn([1e-7, 2.5, 1234567.0], 'float64')).toEqual([
			'1.000000e-07',
			'2.500000e+00',
			'1.234567e+06'
		]);
		expect(formatScalar(23.034482758620687, 'float64')).toBe('23.034482758620687');
		expect(formatScalar(25211, 'float64')).toBe('25211.0');
		expect(formatScalar(465, 'int64')).toBe('465');
	});
});

describe('steps', () => {
	it('records an assign argument once', () => {
		const run = runFrame('crew.assign(initial=crew["name"].str[0])');
		expect(run.steps.map((s) => s.kind)).toEqual(['source', 'compute', 'assign']);
	});
});
