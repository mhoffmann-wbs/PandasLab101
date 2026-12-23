// Every mission is playable: each goal's solution reaches that goal in .venv, the start code and a
// plain look at any table don't reach all goals, and the texts exist in both languages.
import { beforeAll, describe, expect, it } from 'vitest';
import { langs } from '#lib/i18n/langs.ts';
import { chapters } from '#lib/modules/chapters.ts';
import { selene } from '#lib/data/index.ts';
import { CAPTURE_LIMIT } from '#lib/python/capture.ts';
import {
	hasVenvPython,
	runCells,
	runSnippet,
	type CellJob,
	type CellOutcome
} from '#lib/python/testing.ts';
import { feedback, reachedGoals, referenceCode, type Expected } from './check.ts';
import { missions } from './index.ts';

describe('mission definitions', () => {
	it('have unique ids, known chapters and unique goal ids', () => {
		expect(new Set(missions.map((m) => m.id)).size).toBe(missions.length);
		for (const m of missions) {
			expect(
				chapters.some((c) => c.id === m.chapter),
				m.id
			).toBe(true);
			expect(m.id.startsWith(`${m.chapter}-`), m.id).toBe(true);
			expect(m.goals.length, m.id).toBeGreaterThan(0);
			expect(new Set(m.goals.map((g) => g.id)).size, m.id).toBe(m.goals.length);
			expect(m.hints.length, m.id).toBeGreaterThan(0);
			expect(m.start.startsWith(m.setup), `${m.id}: start begins with setup`).toBe(true);
		}
	});

	it('have every text in every language', () => {
		for (const m of missions) {
			const texts = [m.title, m.story, m.success, ...m.hints, ...m.goals.map((g) => g.label)];
			for (const text of texts) for (const l of langs) expect(text[l]?.trim(), m.id).toBeTruthy();
		}
	});
});

describe.skipIf(!hasVenvPython())('missions in .venv', () => {
	// One Python process for everything: per mission the references (each in a fresh namespace),
	// then each solution as you would type it, the start code and every plain table.
	const plain = selene.map((t) => t.name);
	type Plan = { refs: number[]; solutions: number[]; start: number; tables: number[] };
	const plans = new Map<string, Plan>();
	let out: CellOutcome[] = [];

	beforeAll(() => {
		const jobs: CellJob[] = [];
		const add = (job: CellJob) => jobs.push(job) - 1;
		for (const m of missions) {
			const scope = `play:${m.id}`;
			plans.set(m.id, {
				refs: m.goals.map((g) =>
					add({ code: referenceCode(m, g), scope: `ref:${m.id}:${g.id}`, fresh: true })
				),
				solutions: m.goals.map((g) =>
					add({ code: referenceCode(m, g), scope, fresh: true, display: true })
				),
				start: add({ code: m.start, scope, fresh: true, display: true }),
				tables: plain.map((t) =>
					add({ code: `${m.setup}\n${t} = pd.read_csv("${t}.csv")\n${t}`, scope, fresh: true })
				)
			});
		}
		out = runCells(jobs);
	}, 120_000);

	const ok = (i: number) => {
		const o = out[i];
		if (!o.ok) throw new Error(o.error);
		return o;
	};

	it.each(missions.map((m) => ({ id: m.id, m })))('$id', ({ m }) => {
		const plan = plans.get(m.id)!;
		const expected: Expected = {};
		m.goals.forEach((g, k) => {
			const ref = ok(plan.refs[k]);
			expect(ref.value, `${g.id}: the solution ends with an expression`).not.toBeNull();
			const v = ref.value!;
			if (v.kind !== 'scalar' && v.kind !== 'other') {
				expect(v.rows, `${g.id}: not empty`).toBeGreaterThan(0);
				expect(v.rows, `${g.id}: fits the capture`).toBeLessThan(CAPTURE_LIMIT);
			}
			expected[g.id] = v;
		});
		// Each solution reaches its goal (and possibly others).
		m.goals.forEach((g, k) => {
			expect(reachedGoals(m.goals, ok(plan.solutions[k]), expected), g.id).toContain(g.id);
		});
		// Goals are distinct: no single reference reaches two goals.
		m.goals.forEach((g, k) => {
			const run = { ...ok(plan.refs[k]), vars: {} };
			expect(reachedGoals(m.goals, run, expected), g.id).toEqual([g.id]);
		});
		// The start code and a plain table leave goals open, and they get feedback.
		for (const i of [plan.start, ...plan.tables]) {
			const run = ok(i);
			const reached = reachedGoals(m.goals, run, expected);
			expect(reached.length, run.expr ?? '').toBeLessThan(m.goals.length);
			const open = m.goals.filter((g) => !reached.includes(g.id));
			expect(feedback(open, run, expected).kind).not.toBe('noResult');
		}
	});
});

describe.skipIf(!hasVenvPython())('mission claims', () => {
	// What a mission's goals, hints and success text promise, checked on a wrong and a right attempt.
	const play = (id: string, attempts: string[]) => {
		const m = missions.find((x) => x.id === id)!;
		const out = runCells([
			...m.goals.map((g) => ({ code: referenceCode(m, g), scope: `ref:${g.id}`, fresh: true })),
			...attempts.map((code) => ({ code: `${m.setup}\n${code}`, scope: 'try', fresh: true }))
		]);
		const runs = out.map((o) => {
			if (!o.ok) throw new Error(o.error);
			return o;
		});
		const expected: Expected = {};
		m.goals.forEach((g, k) => (expected[g.id] = runs[k].value!));
		return runs.slice(m.goals.length).map((o) => reachedGoals(m.goals, o, expected));
	};

	it('selecting-warm-audit: the labels count; reset_index or a position slice misses the goal', () => {
		const [right, reset, iloc] = play('selecting-warm-audit', [
			'warm.loc[18:23]',
			'warm.loc[18:23].reset_index(drop=True)',
			'warm.iloc[18:23]'
		]);
		expect(right).toEqual(['labels']);
		expect(reset).toEqual([]);
		expect(iloc).toEqual([]);
	});

	it('columns-morning-log: " C" also matches KEP CO2; r"\\d C" finds the three temperatures', () => {
		const out = runSnippet(String.raw`import pandas as pd
c = pd.read_csv("crew_log.csv")
print(c.index[c["entry"].str.contains(" C")].tolist())
print(c.index[c["entry"].str.contains(r"\d C")].tolist())
print(c["author"].str.split(" ").str[0].tolist())`);
		expect(out.trim().split('\n')).toEqual([
			'[0, 2, 3, 4]',
			'[0, 3, 4]',
			"['Kenji', 'Priya', 'Jonas', 'Wanjiru', 'Ayla', 'Priya']"
		]);
	});
});
