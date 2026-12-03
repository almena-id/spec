// Checks that every internal link in the built site (dist/) points to a page
// that exists. Run after `astro build`.
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const DIST = 'dist';
const SKIP = /^\/(_astro|pagefind)\/|\.(svg|css|xml|js|png|ico)$/;

function htmlFiles(dir) {
	return readdirSync(dir).flatMap((name) => {
		const p = path.join(dir, name);
		return statSync(p).isDirectory() ? htmlFiles(p) : p.endsWith('.html') ? [p] : [];
	});
}

let checked = 0;
const broken = [];
for (const file of htmlFiles(DIST)) {
	for (const [, url] of readFileSync(file, 'utf8').matchAll(/href="(\/[^"#?]*)/g)) {
		if (SKIP.test(url)) continue;
		checked++;
		const target = path.join(DIST, url, url.endsWith('/') ? 'index.html' : '');
		if (!existsSync(target)) broken.push(`${file} -> ${url}`);
	}
}

console.log(`${checked} internal links checked, ${broken.length} broken`);
for (const b of broken) console.log(`  ${b}`);
process.exit(broken.length ? 1 : 0);
