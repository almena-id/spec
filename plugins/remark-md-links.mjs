// Turns relative links between Markdown files (e.g. `../framework/vision.md#2-x`
// or `node/`) into the URLs Starlight generates, so the sources stay readable as
// plain Markdown and the site links still work.
import path from 'node:path';
import { visit } from 'unist-util-visit';

const DOCS_DIR = path.resolve('src/content/docs');

export default function remarkMdLinks() {
	return (tree, file) => {
		const source = file.path;
		if (!source || !source.startsWith(DOCS_DIR)) return;
		visit(tree, 'link', (node) => {
			const url = node.url;
			if (!url || /^[a-z]+:|^\/|^#/i.test(url)) return;
			const [target, hash] = url.split('#');
			if (!target.endsWith('.md') && !target.endsWith('/')) return;
			let resolved = path.relative(DOCS_DIR, path.resolve(path.dirname(source), target));
			resolved = resolved.split(path.sep).join('/');
			if (target.endsWith('/')) resolved += '/index.md';
			resolved = resolved.replace(/\.md$/, '').replace(/(^|\/)index$/, '').toLowerCase();
			node.url = '/' + (resolved ? resolved + '/' : '') + (hash ? '#' + hash : '');
		});
	};
}
