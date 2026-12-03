// Kinds of resource drawn in the diagrams. Each kind has the same colour, shape and
// icon everywhere in the documentation (see Mermaid.astro and conventions §8).
//   colour  name of the CSS variable --al-kind-<colour> (src/styles/almena.css)
//   family  the shape of the node: person, wallet, console, entity, store or network
//   icon    line icon on a 24 × 24 grid, drawn with the stroke only

export type Family = 'person' | 'wallet' | 'console' | 'entity' | 'store' | 'network';

export interface ResourceKind {
	es: string;
	en: string;
	colour: string;
	family: Family;
	icon: string;
}

export const KINDS = {
	person: {
		es: 'Persona', en: 'Person', colour: 'person', family: 'person',
		icon: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.8 3.6-6 7-6s6.2 2.2 7 6"/>',
	},
	wallet: {
		es: 'Wallet (móvil)', en: 'Wallet (mobile)', colour: 'wallet', family: 'wallet',
		icon: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M10.5 5.5h3"/><circle cx="12" cy="18" r=".6"/>',
	},
	console: {
		es: 'Consola de entidad', en: 'Entity console', colour: 'console', family: 'console',
		icon: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8.5 20h7"/>',
	},
	entity: {
		es: 'Nodo de entidad', en: 'Entity node', colour: 'entity', family: 'entity',
		icon: '<path d="M3 9.5 12 4l9 5.5M5.5 11v7M10 11v7M14 11v7M18.5 11v7M3 20.5h18"/>',
	},
	trust: {
		es: 'Almena Trust', en: 'Almena Trust', colour: 'entity', family: 'entity',
		icon: '<path d="M12 3l7 3v5.5c0 4.3-2.9 7.7-7 9.5-4.1-1.8-7-5.2-7-9.5V6z"/><path d="M8.8 12.2l2.2 2.2 4.2-4.4"/>',
	},
	store: {
		es: 'Almacén de entidad', en: 'Entity store', colour: 'entity', family: 'store',
		icon: '<ellipse cx="12" cy="5.5" rx="7" ry="2.5"/><path d="M5 5.5v13c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-13M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5"/>',
	},
	base: {
		es: 'Nodo base', en: 'Base node', colour: 'network', family: 'network',
		icon: '<rect x="4" y="4" width="16" height="7" rx="1.5"/><rect x="4" y="13" width="16" height="7" rx="1.5"/><path d="M11 7.5h6M11 16.5h6"/><circle cx="7.5" cy="7.5" r=".7"/><circle cx="7.5" cy="16.5" r=".7"/>',
	},
	mediator: {
		es: 'Mediator Node (buzones)', en: 'Mediator Node (mailboxes)', colour: 'network', family: 'network',
		icon: '<rect x="3" y="5.5" width="18" height="13" rx="1.5"/><path d="M3.8 6.5 12 12.5l8.2-6"/>',
	},
	archive: {
		es: 'Archive Node', en: 'Archive Node', colour: 'network', family: 'network',
		icon: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10.5h14V9M10 13h4"/>',
	},
	push: {
		es: 'Push Node (avisos)', en: 'Push Node (notices)', colour: 'network', family: 'network',
		icon: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
	},
	relay: {
		es: 'Relay Node', en: 'Relay Node', colour: 'network', family: 'network',
		icon: '<path d="M4 8h15M15.5 4.5 19 8l-3.5 3.5M20 16H5M8.5 12.5 5 16l3.5 3.5"/>',
	},
	network: {
		es: 'Red Almena', en: 'Almena network', colour: 'network', family: 'network',
		icon: '<circle cx="12" cy="12" r="8.5"/><ellipse cx="12" cy="12" rx="3.6" ry="8.5"/><path d="M3.5 12h17"/>',
	},
} satisfies Record<string, ResourceKind>;

export type Kind = keyof typeof KINDS;
