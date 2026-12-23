// All missions in play order (chapter order, then the order in each chapter file).
import { chapters } from '#lib/modules/chapters.ts';
import frames from './frames.ts';
import reading from './reading.ts';
import selecting from './selecting.ts';
import columns from './columns.ts';
import cleaning from './cleaning.ts';
import sorting from './sorting.ts';
import groupby from './groupby.ts';
import combining from './combining.ts';
import reshaping from './reshaping.ts';
import timeSeries from './time-series.ts';
import performance from './performance.ts';
import output from './output.ts';
import type { Mission } from './types.ts';

export type { Goal, Mission } from './types.ts';

const all = [
	...frames,
	...reading,
	...selecting,
	...columns,
	...cleaning,
	...sorting,
	...groupby,
	...combining,
	...reshaping,
	...timeSeries,
	...performance,
	...output
];

export const missions: Mission[] = chapters.flatMap((c) => all.filter((m) => m.chapter === c.id));

export function getMission(id: string): Mission | undefined {
	return missions.find((m) => m.id === id);
}

export function missionsOf(chapter: string): Mission[] {
	return missions.filter((m) => m.chapter === chapter);
}
