import { error } from '@sveltejs/kit';
import { langs } from '#lib/i18n/langs.ts';
import { CAPSTONE, capstoneMissions, getMission, missions } from '#lib/missions/index.ts';
import { getChapter } from '#lib/modules/registry.ts';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () =>
	langs.flatMap((lang) => missions.map((m) => ({ lang, id: m.id })));

export const load: PageLoad = ({ params }) => {
	const mission = getMission(params.id);
	if (!mission) error(404);
	const capstone = mission.chapter === CAPSTONE;
	const chapter = capstone ? undefined : getChapter(mission.chapter);
	if (!capstone && !chapter) error(404);
	const i = missions.indexOf(mission);
	// The capstone's step number (1-based), or null for a chapter mission.
	const step = capstone ? capstoneMissions.indexOf(mission) + 1 : null;
	return { mission, chapter, step, steps: capstoneMissions.length, next: missions[i + 1] };
};
