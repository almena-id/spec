// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { unified } from '@astrojs/markdown-remark';
import fs from 'node:fs';
import path from 'node:path';
import remarkMdLinks from './plugins/remark-md-links.mjs';
import remarkMermaid from './plugins/remark-mermaid.mjs';
import { versions, latest } from './src/versions.mjs';

// Versions: one path segment per version, vYYYY-MM (src/content/docs/<locale>/v2026-12-beta/...),
// listed newest first in src/versions.mjs. The sidebar shows only the version being read
// (src/route-middleware.ts); the "All versions" menu in the header switches between them
// (src/components/VersionMenu.astro).
// Languages: English is the reference language (root locale, no prefix);
// Spanish lives under /es/. A page missing in Spanish falls back to English.

// One sidebar group per version. Starlight prefixes the locale to `link`
// items (`/v2026-12-beta/` becomes `/es/v2026-12-beta/` in Spanish).
const sidebar = versions.map(({ id }) => ({
	label: `v${id}`,
	items: [
		{ label: 'Introduction', translations: { es: 'Introducción' }, link: `/v${id}/` },
		{ label: 'Framework', translations: { es: 'Marco' }, items: [{ autogenerate: { directory: `v${id}/framework` } }] },
		{ label: 'Cryptography', translations: { es: 'Criptografía' }, items: [{ autogenerate: { directory: `v${id}/cryptography` } }] },
		{ label: 'Node–client interface', translations: { es: 'Interfaz nodo–cliente' }, items: [{ autogenerate: { directory: `v${id}/interface` } }] },
		{ label: 'Protocols', translations: { es: 'Protocolos' }, items: [{ autogenerate: { directory: `v${id}/protocols` } }] },
		{ label: 'Node', translations: { es: 'Nodo' }, items: [{ autogenerate: { directory: `v${id}/node` } }] },
		{ label: 'Client', translations: { es: 'Cliente' }, items: [{ autogenerate: { directory: `v${id}/client` } }] },
		{ label: 'Conventions', translations: { es: 'Convenciones' }, link: `/v${id}/conventions/` },
	],
}));

// Documentation of the Almena ID platform (our implementation: node and wallet).
// It is not versioned with the specification; src/route-middleware.ts shows this
// group, and only this group, on its pages.
sidebar.push({
	label: 'Platform',
	translations: { es: 'Plataforma' },
	items: [{ autogenerate: { directory: 'platform' } }],
});

// Versions that were renamed: the old path segment redirects to the new one,
// so old links and bookmarks keep working.
const renamed = { '2026-12': '2026-12-beta' };

// "latest" aliases: /latest/... and /es/latest/... redirect to the newest version.
// The redirects are temporary (302), so that browsers do not keep them when
// "latest" moves to a new version.
function latestRedirects() {
	/** @type {Record<string, { status: 302, destination: string }>} */
	const redirects = {};
	for (const prefix of ['', '/es']) {
		const dir = path.join('src/content/docs', prefix, `v${latest}`);
		const walk = (d) => {
			for (const f of fs.readdirSync(d, { withFileTypes: true })) {
				const p = path.join(d, f.name);
				if (f.isDirectory()) walk(p);
				else if (/\.mdx?$/.test(f.name)) {
					let rel = path.relative(dir, p).replace(/\.mdx?$/, '').replace(/(^|\/)index$/, '');
					rel = rel ? `${rel.toLowerCase()}/` : '';
					const to = (id) => ({ status: 302, destination: `${prefix}/v${id}/${rel}` });
					redirects[`${prefix}/latest/${rel}`] = to(latest);
					for (const [from, id] of Object.entries(renamed)) redirects[`${prefix}/v${from}/${rel}`] = to(id);
				}
			}
		};
		walk(dir);
	}
	return redirects;
}

export default defineConfig({
	site: 'https://spec.almena.id',
	markdown: { processor: unified({ remarkPlugins: [remarkMdLinks, remarkMermaid] }) },
	redirects: latestRedirects(),
	// Mermaid's chunks (up to ~1.5 MB for the optional ELK layout) are only downloaded on pages with diagrams, and only those a diagram needs
	// (dynamic import in src/components/Mermaid.astro).
	vite: { build: { chunkSizeWarningLimit: 1600 } },
	integrations: [
		starlight({
			title: 'Almena ID',
			disable404Route: true,
			defaultLocale: 'root',
			locales: {
				root: { label: 'English', lang: 'en' },
				es: { label: 'Español', lang: 'es' },
			},
			components: {
				SocialIcons: './src/components/SocialIcons.astro',
				SiteTitle: './src/components/SiteTitle.astro',
				LanguageSelect: './src/components/LanguageSelect.astro',
				ThemeSelect: './src/components/ThemeSelect.astro',
				Footer: './src/components/Footer.astro',
				Head: './src/components/Head.astro',
			},
			routeMiddleware: './src/route-middleware.ts',
			customCss: ['./src/styles/almena.css'],
			social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/almena-id/spec' }],
			sidebar,
		}),
	],
});
