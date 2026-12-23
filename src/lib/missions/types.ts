// Missions: a short story, goals checked against the DataFrames your code produces, progressive hints.
// UI-free; `missions.test.ts` plays every mission in .venv.
import type { Localized } from '#lib/i18n/langs.ts';

/**
 * A goal is reached when your code's last expression, or a variable it assigns, matches the
 * reference: the value of `solution`'s last expression, run after the mission's `setup` in a
 * fresh namespace (missions/compare.ts says what counts as matching). `solution` is also what the
 * page shows as the goal's solution.
 */
export interface Goal {
	id: string;
	label: Localized;
	solution: string;
	/** Compare the row order too. Default: only when `solution` sorts (sort_values, nlargest, …). */
	ordered?: boolean;
	/** Compare the row labels too (all index levels, named or not). */
	index?: boolean;
	/** Compare the dtypes exactly (for goals about dtypes). */
	dtypes?: boolean;
}

export interface Mission {
	/** Unique and stable (progress is stored under it): '<chapter>-<slug>'. */
	id: string;
	chapter: string;
	title: Localized;
	/** Paragraphs separated by a blank line; `code` and **bold** are allowed (see ui/RichText). */
	story: Localized;
	/** Runs before every goal's solution: the imports and the tables the mission reads. */
	setup: string;
	/** The code in the editor when the mission opens (usually `setup` plus a first look). */
	start: string;
	goals: Goal[];
	/** Shown one at a time, from a nudge to nearly the answer. */
	hints: Localized[];
	success: Localized;
}
