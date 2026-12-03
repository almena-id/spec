// Turns ```mermaid code blocks into <pre class="al-mermaid"> placeholders, before
// Expressive Code sees them. src/components/Mermaid.astro draws them in the browser
// with the site's colours and redraws them when the theme changes.
import { visit } from 'unist-util-visit';

const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export default function remarkMermaid() {
	return (tree) => {
		visit(tree, 'code', (node, index, parent) => {
			if (node.lang !== 'mermaid' || !parent || index === undefined) return;
			// Optional caption: ```mermaid title="Issuance and verification"
			const title = /title="([^"]*)"/.exec(node.meta ?? '')?.[1];
			const caption = title ? `<figcaption>${escape(title)}</figcaption>` : '';
			const label = title ? ` role="img" aria-label="${escape(title).replace(/"/g, '&quot;')}"` : '';
			parent.children[index] = {
				type: 'html',
				value: `<figure class="al-diagram not-content"><pre class="al-mermaid"${label}>${escape(node.value)}</pre>${caption}</figure>`,
			};
		});
	};
}
