// Checks that every pandas docs URL the app can build exists (needs the network; not part of CI).
//   node scripts/check_doc_links.mjs
// Run it after adding names to src/lib/docs/pandas.ts.

import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/lib/docs/pandas.ts', import.meta.url), 'utf8');
const base = source.match(/PANDAS_DOCS = '([^']+)'/)[1];
const apis = [
	...source.match(/pandasApis = \[([\s\S]*?)\] as const/)[1].matchAll(/'([^']+)'/g)
].map((m) => `${base}reference/api/pandas.${m[1]}.html`);
const guides = [
	...source.match(/pandasGuides = \{([\s\S]*?)\} as const/)[1].matchAll(/^\t'?(\w+)'?:/gm)
].map((m) => `${base}user_guide/${m[1]}.html`);

let failed = 0;
for (const url of [...apis, ...guides]) {
	const res = await fetch(url, { method: 'HEAD', redirect: 'follow' });
	if (!res.ok) {
		failed++;
		console.log(`${res.status} ${url}`);
	}
}
console.log(`${apis.length + guides.length - failed} ok, ${failed} broken`);
process.exit(failed ? 1 : 0);
