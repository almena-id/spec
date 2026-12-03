// Published versions of the Almena Network specification, newest first.
// Format: vYYYY-MM (year and month of publication; not every month has one), with
// the suffix -beta while the version is still a draft open to changes (vYYYY-MM-beta).
// Each version is a folder: src/content/docs/v<id>/ (English) and
// src/content/docs/es/v<id>/ (Spanish). "latest" always points to the first.
export const versions = [
	{ id: '2026-12-beta', status: { en: 'Beta', es: 'Beta' }, date: '2026-12-03' },
];

export const latest = versions[0].id;
