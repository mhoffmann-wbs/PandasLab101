// Checking your run against a mission's goals. Pure functions, used by the mission page and the tests.
import type { Captured, CellRun } from '#lib/python/capture.ts';
import { compareCaptured, sortsResult, type CompareOptions, type Mismatch } from './compare.ts';
import type { Goal, Mission } from './types.ts';

/** The reference result per goal id. */
export type Expected = Record<string, Captured>;

export function optionsOf(goal: Goal): CompareOptions {
	return {
		ordered: goal.ordered ?? sortsResult(goal.solution),
		index: goal.index,
		dtypes: goal.dtypes
	};
}

/** The code whose last expression is the goal's reference result (run in a fresh namespace). */
export function referenceCode(mission: Mission, goal: Goal): string {
	return `${mission.setup.trimEnd()}\n${goal.solution.trim()}\n`;
}

/** What a run offers to the goals: its last expression's value, then the variables it assigned (latest first). */
export function candidates(run: CellRun): Captured[] {
	const vars = Object.values(run.vars).reverse();
	return run.value ? [run.value, ...vars] : vars;
}

/** Ids of the goals that the run reaches. */
export function reachedGoals(goals: Goal[], run: CellRun, expected: Expected): string[] {
	const offered = candidates(run);
	return goals
		.filter(
			(g) =>
				expected[g.id] &&
				offered.some((c) => compareCaptured(c, expected[g.id], optionsOf(g)) === null)
		)
		.map((g) => g.id);
}

export type Feedback = { kind: 'noResult' } | { kind: 'none' } | ({ goal: Goal } & Mismatch);

// How close a mismatch is: only the order wrong, …, a different kind of result.
const RANK: Record<Mismatch['kind'], number> = {
	order: 0,
	dtypes: 1,
	names: 2,
	rows: 3,
	rowCount: 4,
	columns: 5,
	value: 6
};

/**
 * Why your run reaches none of the open goals, for the goal its result comes closest to. The
 * result is the last expression's value, else the last variable the code assigned. Ties go to
 * the first open goal.
 */
export function feedback(openGoals: Goal[], run: CellRun, expected: Expected): Feedback {
	const result = run.value ?? Object.values(run.vars).at(-1);
	if (!result) return { kind: 'noResult' };
	const closest = openGoals
		.filter((g) => expected[g.id])
		.map((g, i) => ({ g, i, m: compareCaptured(result, expected[g.id], optionsOf(g)) }))
		.filter((x): x is typeof x & { m: Mismatch } => x.m !== null)
		.sort((a, b) => RANK[a.m.kind] - RANK[b.m.kind] || a.i - b.i)[0];
	return closest ? { goal: closest.g, ...closest.m } : { kind: 'none' };
}
