---
title: "Wallet"
description: "The Almena ID wallet for iPhone and iPad and the entity console for the Mac, and their implementation decisions."
sidebar:
  order: 2
---

The Almena ID client (`id.almena.wallet`) is one codebase with two interfaces: the **wallet** on iPhone and iPad and the stateless **entity console** on the Mac. This page records its implementation decisions with respect to the specification: which version it implements, on which platforms, and how it meets the specification there.

It contains no specification content. Requirements, protocols, formats and parameters live only in the specification and are referenced here by link. When in doubt, the specification prevails.

> **Status:** early development, before the first release.

## Target specification

| | |
|---|---|
| Specification | Almena ID |
| Version | **v2026-12-beta** (pinned; it does not follow `latest` automatically) |
| English (reference) | [v2026-12-beta](/v2026-12-beta/) |
| Spanish | [v2026-12-beta](/es/v2026-12-beta/) |
| Component | Client: wallet role (iPhone, iPad) and entity console role (Mac) |

Moving to a newer version of the specification is a deliberate change: update this page and review every decision below against the new version.

### Sections that apply

| Topic | Reference |
|---|---|
| The wallet as a client | [Client specification, "Wallet"](/v2026-12-beta/client/) |
| Communication with nodes | [Node–client interface](/v2026-12-beta/interface/) |
| Issuance, presentation and other flows | [Protocols](/v2026-12-beta/protocols/) |
| Algorithms and keys | [Cryptography](/v2026-12-beta/cryptography/), [key inventory](/v2026-12-beta/cryptography/keys/) |
| Accessibility | [Client specification, "Accessibility"](/v2026-12-beta/client/) |
| Conformance | [Conformance](/v2026-12-beta/framework/conformance/), [conformance tests](/v2026-12-beta/framework/conformance-tests/) |
| Terms | [Glossary](/v2026-12-beta/framework/glossary/) |

## Platforms

The initial platforms are Apple only, on their latest versions.

| Platform | Minimum version | Architecture | Devices |
|---|---|---|---|
| **iOS / iPadOS** | 27 | arm64 | iPhone, iPad |
| **macOS** | macOS 27 | **Apple Silicon only** (arm64) | Mac with an M-series chip |

**One codebase, two clients.** The mobile build (iPhone, iPad) is the **wallet**. The desktop build (Mac) is the **entity console** ([client, "Entity console"](/v2026-12-beta/client/)): stateless, signed in to with a QR code from the wallet, and never a device of the wallet. The front end picks its interface from the `platform_info` command, answered from the build's compile-time target.

**The console in the menu bar.** On the Mac the app also puts an icon in the menu bar: closing the window hides it and the app keeps running in the background; the menu bar icon brings the window back and its menu quits. Being stateless still holds: whatever a session holds lives only in memory and is gone on quit or sign-out.

- **Latest versions only.** The baseline is the current major release of each system. When Apple ships a new major release, we move the baseline up after checking that nothing we depend on breaks.
- **No Intel Macs.** macOS builds target `aarch64-apple-darwin` only; no universal binaries.
- **Out of scope for now:** Android, Windows, Linux and the web. The code should not block them, but we do not build or test for them.

## Stack

- **Tauri 2** for both targets, with the backend in Rust.
- **React 19 + TypeScript** frontend, built with Vite, dependencies with pnpm.
- Platform features that Tauri does not cover are **native Swift plugins** behind a Rust interface.
- The protocol and cryptography live in the `wallet-core` crate, free of Tauri ([shared code](#shared-code)).

## Platform capabilities on Apple

The client specification lists generic platform capabilities ([client, "Platform capabilities"](/v2026-12-beta/client/)). We implement them with:

| Capability | Apple technology |
|---|---|
| Hardware key store | Secure Enclave, through Keychain and CryptoKit |
| Local user verification | LocalAuthentication: Face ID / Touch ID, device passcode as fallback |
| End-to-end encrypted synchronization | iCloud Keychain |
| System push notifications | APNs |
| Proximity communication | Network framework / Multipeer Connectivity |
| Camera | AVFoundation |

Before using any Apple service, check it against what the specification allows about the platform provider's access to data.

## Implementation decisions

### Shared code

- **Own code.** The wallet does not depend on the node's crate. Its protocol and cryptography live in `core/` (crate `wallet-core`), pure Rust with RustCrypto, free of Tauri so it builds for iOS and macOS and is tested on its own. It is checked against the same published test vectors as the node (keripy, draft-irtf-cfrg-concrete-hybrid-kems, draft-ietf-hpke-pq, draft-ietf-jose-hpke-pq-pqt, RFC 10073).
- **Keys in the hardware store stay there.** `wallet-core` reaches them through its `Signer` and `Decapsulator` traits; the app implements them over its platform plugin.

### The wallet (iPhone, iPad)

- **Local store (wallet only).** One file per collection in the app's data directory, each encrypted with AES-256-GCM under a random store key bound to the collection's name. The store key lives in the iOS Keychain, `AfterFirstUnlockThisDeviceOnly` and never synchronized, so messages can be collected while the phone is locked and a restored backup cannot open the store: the wallet moves to a new device by migration, never by copying files. The console keeps no store.
- **Device key and unlocking.** The device key is a P-256 key created in the Secure Enclave (Swift plugin `plugins/enclave`) with user verification on every use (`userPresence`: Face ID, Touch ID or the passcode). The wallet is unlocked by signing a fresh challenge with it, when the app opens and after 5 minutes in the background; showing the recovery kit asks again. In a debug build on the simulator, which has no enclave, the key is made in software; a release build refuses.
- **Seed.** The seed lives in the Keychain, `WhenUnlockedThisDeviceOnly` and never synchronized (until the platform's synchronization is added, milestone W9), and is read only after the device key's signature verifies.
- **Recovery kit screen.** The words are hidden while the screen is being recorded or mirrored and dropped when the app goes to the background; a cover hides the app in the app switcher's snapshot.
- **Gateways.** The bootstrap list is `src-tauri/bootstrap.json`: HTTPS gateways of several operators, and the gateways of a development network, which may use plain HTTP and are used only in debug builds. The node directory is read from every gateway that answers, at least two, and each entry, acknowledgement and piece of evidence is verified with its signer's KEL, which `GET /1.0/nodes` carries. A development network must serve its read routes over TLS too, because a Mediator Node's `didcomm_url` is built from its HTTPS read URL; its certificate authority has to be trusted by the simulator or the phone.
- **Relationships and mailboxes.** A relationship exists once its mailbox is open: its did:peer:4 is derived from the seed for the entity, and its mailbox is obtained at one of the person's 3 mediators chosen at random, with Coordinate Mediation 3.0 and the proof of work. Only the record is kept; the keys are derived again each time.
- **Outbox and inbox.** A message for an entity is signed with the relationship's key, encrypted for the entity's nodes and kept in the outbox until one of the entity's mediators takes it, retried after 30 s, doubling up to an hour, for 7 days. Collected messages are decrypted and checked against a holder key of the entity's current configuration before they go into the inbox; only then are they confirmed to the mediator. The entity's did:keri is resolved at the gateways and its KEL, configuration and any proof of duplicity are verified; the DID document a gateway sends is not used.
- **Collection.** The wallet collects every mailbox when it opens and when it comes back to the foreground, and keeps a WebSocket per mediator with live delivery while it is open and unlocked.
- **Push.** The publisher's Push Node is `push` in `bootstrap.json`. For each relationship the wallet registers the APNs token there, naming the mailbox's mediator, and declares the URL to that mediator with `push-set`; when the token changes it registers again and removes the old registration. The notice has no content: its text comes from the app's `Localizable.strings` (`ALMENA_NEW_MESSAGES`), and opening it opens the wallet, which collects its mailboxes once unlocked.
- **Links and QR codes.** `almena://` links reach the wallet from the system (the scheme is registered with the deep-link plugin), the camera (the barcode-scanner plugin, QR codes only) or a field where a link is pasted, which is the way that never needs a camera. `wallet-core` reads them (`links`): unknown parameters are ignored, a repeated one or a broken escape is refused, links are at most 2,048 bytes, and a code (`contact`, `migrate`, `signin`) must not have expired and must not expire more than 6 minutes ahead (codes live 5). Nothing is shown as true until it is checked: for an invitation the entity is resolved and its Almena Trust credential (`GET /1.0/trust/{did}`) is verified against the did:keri of Almena Trust, `trust` in `bootstrap.json` (`development_trust` in debug builds), and its `status` entry is read in Almena Trust's own revocation list (`GET /1.0/status/{AID}/{number}`, the newest list that checks out among every gateway's answer). Without an Almena Trust, or if the credential is missing, revoked, does not hold or its list cannot be read, the person sees a warning. Sign-in, migration and manager invitations are recognised and come in later milestones.
- **Counter code.** The wallet makes a P-256 key, opens a mailbox at one of its mediators chosen at random for an ephemeral did:peer:4 with that key's `did:key` as recipient, and shows the `almena://contact` link as a QR code (level M, drawn in `src/lib/qr.ts`) with the link next to it. It looks at the mailbox every 3 seconds; the entity's `presentation-request` is decrypted (`ECDH-ES+A256KW`), checked against a holder key of the entity and shown with the entity's identity for the person to accept or reject. Everything is kept only in memory and discarded afterwards; an accepted request waits for its form.
- **Manager keys.** For each entity it manages, the wallet makes three Secure Enclave keys with user verification on every use: the manager key, its pre-rotation key and the holder key of the manager credential, kept apart from the manager key. One verification covers every signature of one step (`signMany` in the enclave plugin reuses the authentication context): the `jws` and the `event_signature` of an approval, for example. In the first round of a rotation the wallet reveals its next key and makes a new one; the keys move forward when the rotation is in the KEL.
- **Approvals.** `approval-request`s leave the inbox for their own collection. Each is checked again when shown and when answered (`digest`, `expires`, the rule names the manager's key, and for `config.update` and rotations that the event is the one the content describes and extends the KEL); what the person reads comes from `operation`, `content` and `event`, with the node's `summary` shown apart. `kel.recover` is approved from the console in recovery mode (W5b).
- **Console sign-in.** The wallet answers a `signin` code with a plaintext DIDComm `request` (`thid` the code's `nonce`, `body.presentations` one SD-JWT with Key Binding JWT per chosen entity) encrypted with `ECDH-ES+A256KW` for the session key's `did:key` and forwarded to the code's mailbox, as the entity writes to a counter code. Codes in `recover` mode come later (W5b).
- **Founding an entity.** A `create` code makes the founding manager's three keys and opens the session's channel: a temporary mailbox at one of the wallet's mediators (`reply_to`, kept at most one hour, only in memory). The `request` carries `body.manager {key, next}` and `body.reply_to`. The console hands the node's `approval-request` for `entity.create` over that channel; the wallet checks that the inception has its key, its next digest and the backup digest, that the second event seals the configuration and that the mediators are the ones asked for. Approving signs both events, the approval and the proof of the manager credential request with one verification; the request waits in the outbox until the network has the entity.
- **Sessions.** The wallet lists the console sessions it opened in the last 24 hours, noting that they may have ended (the entity sets the inactivity limit), and ends one with `session-end`.

### The console (Mac)

- **Nothing kept.** The session key (ES256, also the sign-in code's key), the reply key (`ALM-MLKEM768-P256`) and every view live in memory only; signing out ends each node session (`DELETE …/sessions/current`).
- **Management channel.** Each request is signed with HTTP Message Signatures (RFC 9421, `ecdsa-p256-sha256`, covering `@method`, `@target-uri` and `content-digest`, with `created`, `nonce` and the session `did:key` as `keyid`); each body is a compact JWE for the node's management key from its node entry, and each answer one for the reply key. Errors before a session are read in the clear.
- **Sign-in.** The code (QR level M and link, renewed when it expires) has a temporary mailbox at a random mediator. Each presentation is checked (issuer's issuing key, `vct`, Key Binding with `aud` the session key, `nonce`, `iat` within 5 minutes, `sd_hash`, the manager key current or pre-rotated, status list) before a `manager` session is opened on a node bound to that entity. The console asks the node again while the entity asks other managers to approve the session.
- **Panel.** Per entity: managers, threshold and backup key from the KEL; configuration (nodes, mediators, approval rules); the store's collections with paging. Operations prepared here: `directory.update`, `manager.invite`, `manager.remove`, `kel.rotate`, `config.update`, `credential.revoke`, `request.respond` and `incident.publish`; the console follows each one with its rule until it is done and shows the invitation link as a QR code. Forms and types come in W6, the counter in W7. The node does not offer the management WebSocket yet, so the console polls.
- **Creation.** After the wallet answers a `create` code, the console takes the node's binding code, opens a `create` session, assigns three random mediators and makes the backup key: 32 random bytes as a P-256 scalar, shown as 24 BIP39 words and a QR code with the entity's AID. The sheet is shown once; the key is forgotten when the person confirms they kept it. The console then hands the `approval-request` to the wallet's channel and relays its approval to the node.

## Languages

- **English is the default language; Spanish is the second.** Every user-facing text goes through the translation layer; nothing is hardcoded in one language. Adding a language must not require code changes outside that layer.
- The wallet follows the system language, falling back to English.
- How forms and data from entities are translated is defined by the specification ([protocols](/v2026-12-beta/protocols/)); we follow it.
- Code, identifiers, comments, docs and logs are in English.

## Conformance

- Every requirement we implement is covered by tests that link to the specification section they check.
- We aim to pass the public conformance test suite for wallets and, once stable, to request a conformance credential for a specific version of this implementation ([conformance](/v2026-12-beta/framework/conformance/)).
- When published in the specification's implementations catalogue, the entry will declare `kind: client`, `platforms: [iOS, macOS]` and `specVersion: "2026-12-beta"`.

## Deviations and open decisions

1. **Post-quantum keys in the Secure Enclave.** Whether the algorithms the specification asks for can be kept in the Secure Enclave on iOS 27 / macOS 27 is to be confirmed before implementing key storage.
