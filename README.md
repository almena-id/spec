# Almena ID specification

Almena ID is the open specification of **Almena**, a decentralized, open-source platform, initially for identity. Almena lets people and organizations exchange data through verifiable credentials. The data is not copied into third parties' systems. Its founding principles are traceability, anonymity, security, and verifying without exposing the data.

This repository publishes two things on one site:

- **The specification**, versioned and technology-neutral. Its goal is that anyone can build a compatible component, such as a node, a wallet or an entity console, by reading these documents alone.
- **The Almena ID platform**: the documentation of our own implementation (the node and the wallet), under `/platform/`. It is not versioned with the specification and it does not define anything: when it and the specification differ, the specification prevails.

The implementation code lives in its own repositories.

## Status

| | |
|---|---|
| Current version | **v2026-12-beta** |
| Maturity | Beta: complete and open for review. It may change without notice until the `-beta` suffix is dropped. Numeric values stay provisional until the performance tests are done. |
| License | [Apache License 2.0](LICENSE) |

## Read the specification

The specification is published at **https://spec.almena.id**:

- **Latest version:** [spec.almena.id/latest/](https://spec.almena.id/latest/), which always points to the newest version.
- **A fixed version:** [spec.almena.id/v2026-12-beta/](https://spec.almena.id/v2026-12-beta/).
- **Spanish edition:** the same paths under `/es/`, for example [spec.almena.id/es/latest/](https://spec.almena.id/es/latest/).

English is the reference language. When the English and Spanish texts differ, the English one prevails.

## What the specification covers

| Section | What it defines |
|---|---|
| **Framework** | What is common to everything: vision and scope, principles, the network, the person lifecycle, governance, conformance and its tests, registries, threat model, incidents, regulatory frictions, use cases, glossary and references. |
| **Cryptography** | Algorithms, encryption, signatures, key derivation and the key inventory, including the transition to post-quantum cryptography. |
| **Node–client interface** | The transport that nodes and clients share (mailbox and message collection) and the management interface of the entity console. |
| **Protocols** | The messages between participants: exchange, authorization token and record receipts. |
| **Node** | The element the network lives on, including the protocol between nodes. |
| **Client** | The wallet (for persons) and the entity console (for entities). |
| **Conventions** | How the specification is written, versioned, translated and illustrated. |

What to read depends on what you build:

- **A client** (wallet or entity console): Framework, Cryptography, Node–client interface, Protocols and Client.
- **A node:** Framework, Cryptography, Node–client interface and Node. Add Protocols if the node acts as an entity node.

Requirement keywords (MUST, SHOULD, MAY) follow [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) and [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174).

## Versioning

- The specification as a whole is published in versions named after the year and month of publication: `vYYYY-MM`. Not every month has a version.
- While a version is still a draft open to changes, it carries the suffix `-beta`: `vYYYY-MM-beta`.
- A published version is never modified. Changes go into a new version.
- The previous version stays supported for at least 12 months after a new one is published.
- `/latest/` always redirects to the newest version.

## Implementations and conformance

Anyone may implement the specification without asking for permission. The site's **Ecosystem** page lists known implementations. Each one states the version it implements and whether it is **certified** (it passed the conformance suite and holds a conformance credential) or **self-declared** (its developer states that it follows the specification). Being listed is not an endorsement.

To add an implementation to the catalogue, copy `src/content/implementations/_template.yaml` to a new file in the same folder, fill it in, and open a pull request.

## Contributing

Anyone can propose a change.

1. **Open an issue** to report a problem, ask a question or propose a change. For larger changes, start with an issue before writing text, so the change can be discussed first.
2. **Open a pull request** with the proposed text.
3. **Discussion is public.** Each decision is recorded together with its reason.

For now, the project's lead maintainer makes the final decision. The governance model plans for decisions to move later to a committee or foundation. The **Governance** page of the specification describes the full process.

When writing, follow the **Conventions** page. In short:

- Keep the English and Spanish texts in sync: a change to one page goes into both locales (`src/content/docs/` and `src/content/docs/es/`).
- Keep the specification technology-neutral: describe behaviour and formats, not a particular implementation.
- Link between pages with relative `.md` links.
- Draw diagrams in Mermaid, marking each resource with its kind (person, wallet, console, entity, network…) so that it gets its colour, shape and icon.

Run `task build` and `task check-links` before opening a pull request.

## Building the site locally

The site is built with [Astro Starlight](https://starlight.astro.build/). You need Node.js 22 or later, and optionally [Task](https://taskfile.dev/).

| Task | npm equivalent | What it does |
|---|---|---|
| `task install` | `npm install` | Installs the dependencies. |
| `task dev` | `npm run dev` | Starts the development server at http://localhost:4321. |
| `task build` | `npm run build` | Builds the static site into `dist/`. |
| `task preview` | `npm run preview` | Serves the built site. |
| `task check-links` | | Builds the site and checks every internal link. |
| `task clean` | | Removes the build output and caches. |

## Repository layout

```
src/content/docs/v<version>/      Specification in English (reference language)
src/content/docs/es/v<version>/   Specification in Spanish
src/content/docs/index.mdx        Home page (es/index.mdx in Spanish)
src/content/docs/ecosystem.mdx    Ecosystem page (es/ecosystem.mdx in Spanish)
src/content/docs/platform/        Almena ID platform docs, not versioned (es/platform/ in Spanish)
src/content/implementations/      Ecosystem catalogue (one YAML file per implementation)
src/versions.mjs                  Published versions, newest first
src/components/, src/styles/      Site components and theme
plugins/                          Markdown plugins (links and Mermaid diagrams)
scripts/                          Maintenance scripts
astro.config.mjs                  Site configuration, sidebar and /latest/ redirects
Taskfile.yml                      Development tasks
```

### Publishing a new version

1. Copy the current version's folder in both locales to the new `v<version>` folder.
2. Add the version at the top of `src/versions.mjs`.
3. Build and check the links. `/latest/` and the version menu follow automatically.

## License

The specification is published under the [Apache License 2.0](LICENSE).
