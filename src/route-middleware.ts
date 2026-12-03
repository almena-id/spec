import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { latest } from './versions.mjs';

// Show only the sidebar of the version being read (latest elsewhere).
export const onRequest = defineRouteMiddleware((context) => {
	const route = context.locals.starlightRoute;
	const match = context.url.pathname.match(/\/v(\d{4}-\d{2}(?:-beta)?)\//);
	const current = match ? match[1] : latest;
	const group = route.sidebar.find((e) => e.type === 'group' && e.label === `v${current}`);
	if (group && group.type === 'group') route.sidebar = group.entries;
});
