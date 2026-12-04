import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { latest } from './versions.mjs';

// Show only one sidebar group: the platform docs on /platform/ pages, otherwise
// the version being read (latest elsewhere).
export const onRequest = defineRouteMiddleware((context) => {
	const route = context.locals.starlightRoute;
	const path = context.url.pathname;
	const isPlatform = /^(\/es)?\/platform(\/|$)/.test(path);
	const match = path.match(/\/v(\d{4}-\d{2}(?:-beta)?)\//);
	const current = match ? match[1] : latest;
	const wanted = isPlatform ? ['Platform', 'Plataforma'] : [`v${current}`];
	const group = route.sidebar.find((e) => e.type === 'group' && wanted.includes(e.label));
	if (group && group.type === 'group') route.sidebar = group.entries;
});
