import { mdsvex } from 'mdsvex';
import { defineConfig } from 'vitest/config';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';

/**
 * Code blocks in module content: plain text (token colours aren't styled anyway) in a `<pre>` that a
 * keyboard can focus, so a long line that scrolls sideways stays reachable (axe:
 * scrollable-region-focusable).
 */
function codeBlock(code: string, lang: string | null | undefined): string {
	const cls = lang ? ` class="language-${lang}"` : '';
	const html = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
	return `<pre${cls} tabindex="0"><code${cls}>{@html ${JSON.stringify(html)}}</code></pre>`;
}

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter({ fallback: '404.html' }),
			paths: { base: (process.env.BASE_PATH ?? '') as '' | `/${string}` },
			prerender: { handleMissingId: 'warn' },
			preprocess: [mdsvex({ extensions: ['.svx', '.md'], highlight: { highlighter: codeBlock } })],
			extensions: ['.svelte', '.svx', '.md']
		})
	],
	// PGlite ships its own wasm + data files; pre-bundling would break their URLs.
	optimizeDeps: { exclude: ['@electric-sql/pglite'], include: ['sql.js'] },
	worker: { format: 'es' },
	test: {
		expect: { requireAssertions: true },
		// Module tests run real pandas (and the SQL engines) in subprocesses; with every file in
		// parallel a single test can take longer than vitest's default 5 s.
		testTimeout: 30_000,
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
});
