import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { docsLoader, i18nLoader } from '@astrojs/starlight/loaders';
import { docsSchema, i18nSchema } from '@astrojs/starlight/schema';

// Same as Starlight's default page ids, but keeps the dot in version folders,
// so `es/v2026-12-beta/framework/vision.md` is served at `/es/v2026-12-beta/framework/vision/`
// (the default would turn `v2026-12-beta` into `v01`).
function generateId({ entry, data }: { entry: string; data: Record<string, unknown> }) {
	if (typeof data.slug === 'string') return data.slug;
	const segments = entry
		.replace(/\.mdx?$/, '')
		.split('/')
		.map((s) => s.toLowerCase().replace(/[^a-z0-9.\-]+/g, '-'));
	if (segments.at(-1) === 'index') segments.pop();
	return segments.join('/') || 'index';
}

// Catalogue of node and client implementations (src/content/implementations/*.yaml).
const implementations = defineCollection({
	// _template.yaml is loaded too, so the collection is never empty (an empty catalogue is expected);
	// src/components/Catalogue.astro leaves out files whose name starts with "_".
	loader: glob({ pattern: '*.{yaml,yml}', base: './src/content/implementations' }),
	schema: z.object({
		name: z.string(),
		kind: z.enum(['node', 'client']),
		description: z.object({ en: z.string(), es: z.string().optional() }),
		maintainer: z.string(),
		platforms: z.array(z.string()).default([]),
		specVersion: z.string(),
		license: z.string(),
		repository: z.string().url(),
		website: z.string().url().optional(),
		conformance: z.enum(['self-declared', 'certified']).default('self-declared'),
	}),
});

export const collections = {
	implementations,
	// Starlight UI translations (src/content/i18n/<locale>.json).
	i18n: defineCollection({ loader: i18nLoader(), schema: i18nSchema() }),
	docs: defineCollection({ loader: docsLoader({ generateId }), schema: docsSchema() }),
};
