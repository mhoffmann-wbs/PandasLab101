import { describe, expect, it } from 'vitest';
import { langs } from '#lib/i18n/langs.ts';
import { apiMembers, usedMembers } from '#lib/docs/pandas.ts';
import { chapters } from './chapters.ts';
import { loadContent, modules } from './registry.ts';

// Every string in a module's examples.ts / python.ts / frames.ts is Python code the module shows.
const snippetFiles = import.meta.glob<Record<string, unknown>>(
	'./*/*/{examples,python,frames}.ts',
	{
		eager: true
	}
);
// In sql.ts only the `pandas` side is Python (the rest is SQL).
const sqlFiles = import.meta.glob<{ default: Record<string, { pandas: string }> }>('./*/*/sql.ts', {
	eager: true
});
const contentSources = import.meta.glob<string>('./*/*/content.*.md', {
	eager: true,
	query: '?raw',
	import: 'default'
});
function strings(value: unknown): string[] {
	if (typeof value === 'string') return [value];
	if (typeof value === 'function') return [];
	if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
	return [];
}

describe('module registry', () => {
	it('has unique chapter ids numbered 0..n-1', () => {
		expect(new Set(chapters.map((c) => c.id)).size).toBe(chapters.length);
		expect(chapters.map((c) => c.number)).toEqual(chapters.map((_, i) => i));
	});

	it('finds at least one module', () => {
		expect(modules.length).toBeGreaterThan(0);
	});

	it('has content in every language for every module', async () => {
		for (const m of modules) {
			for (const lang of langs) {
				await expect(loadContent(m, lang)).resolves.toBeTruthy();
			}
		}
	}, 60_000); // compiles every module; slow on CI

	it('links the pandas docs for every pandas call in a module’s code', () => {
		const missing: string[] = [];
		for (const m of modules) {
			expect(m.docs.length, `${m.chapter}/${m.slug} has no docs`).toBeGreaterThan(0);
			const documented = new Set(m.docs.flatMap((d) => ('api' in d ? apiMembers(d.api) : [])));
			const code = Object.entries(snippetFiles)
				.filter(([path]) => path.startsWith(`./${m.chapter}/${m.slug}/`))
				.flatMap(([, mod]) => strings(mod))
				.concat(
					Object.entries(sqlFiles)
						.filter(([path]) => path.startsWith(`./${m.chapter}/${m.slug}/`))
						.flatMap(([, mod]) => Object.values(mod.default).map((p) => p.pandas))
				);
			for (const name of new Set(code.flatMap(usedMembers)))
				if (!documented.has(name)) missing.push(`${m.chapter}/${m.slug} uses ${name}`);
		}
		// All at once, so one run lists every missing link.
		expect(missing, 'pandas calls without a docs link').toEqual([]);
	});

	it('never starts a content line with an inline DocLink (mdsvex would break the paragraph there)', () => {
		for (const [path, text] of Object.entries(contentSources)) {
			const bad = text.split('\n').filter((line) => /^\s*(?:[-*] |\d+\. )?<DocLink/.test(line));
			expect(bad, path).toEqual([]);
		}
	});
});
