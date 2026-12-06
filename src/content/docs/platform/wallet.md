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
| End-to-end encrypted synchronization | iCloud Keychain (seed, snapshot key, active device) and the app's private CloudKit database (sealed snapshot) |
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
- **Seed.** The seed lives in the Keychain, `WhenUnlockedThisDeviceOnly`, and is read only after the device key's signature verifies. A copy goes to the iCloud Keychain for the synchronization (below).
- **Recovery kit screen.** The words are hidden while the screen is being recorded or mirrored and dropped when the app goes to the background; a cover hides the app in the app switcher's snapshot.
- **Gateways.** The bootstrap list is `src-tauri/bootstrap.json`: HTTPS gateways of several operators, and the gateways of a development network, which may use plain HTTP and are used only in debug builds. The node directory is read from every gateway that answers, at least two, and each entry, acknowledgement and piece of evidence is verified with its signer's KEL, which `GET /1.0/nodes` carries. A development network must serve its read routes over TLS too, because a Mediator Node's `didcomm_url` is built from its HTTPS read URL; its certificate authority has to be trusted by the simulator or the phone.
- **Relationships and mailboxes.** A relationship exists once its mailbox is open: its did:peer:4 is derived from the seed for the entity, and its mailbox is obtained at one of the person's 3 mediators chosen at random, with Coordinate Mediation 3.0 and the proof of work. Only the record is kept; the keys are derived again each time.
- **Outbox and inbox.** A message for an entity is signed with the relationship's key, encrypted for the entity's nodes and kept in the outbox until one of the entity's mediators takes it, retried after 30 s, doubling up to an hour, for 7 days. Collected messages are decrypted and checked against a holder key of the entity's current configuration before they go into the inbox; only then are they confirmed to the mediator. The entity's did:keri is resolved at the gateways and its KEL, configuration and any proof of duplicity are verified; the DID document a gateway sends is not used.
- **Collection.** The wallet collects every mailbox when it opens and when it comes back to the foreground, and keeps a WebSocket per mediator with live delivery while it is open and unlocked.
- **Push.** The publisher's Push Node is `push` in `bootstrap.json`. For each relationship the wallet registers the APNs token there, naming the mailbox's mediator, and declares the URL to that mediator with `push-set`; when the token changes it registers again and removes the old registration. The notice has no content: its text comes from the app's `Localizable.strings` (`ALMENA_NEW_MESSAGES`), and opening it opens the wallet, which collects its mailboxes once unlocked.
- **Links and QR codes.** `almena://` links reach the wallet from the system (the scheme is registered with the deep-link plugin), the camera (the barcode-scanner plugin, QR codes only) or a field where a link is pasted, which is the way that never needs a camera. `wallet-core` reads them (`links`): unknown parameters are ignored, a repeated one or a broken escape is refused, links are at most 2,048 bytes, and a code (`contact`, `migrate`, `signin`) must not have expired and must not expire more than 6 minutes ahead (codes live 5). Nothing is shown as true until it is checked: for an invitation the entity is resolved and its Almena Trust credential (`GET /1.0/trust/{did}`) is verified against the did:keri of Almena Trust, `trust` in `bootstrap.json` (`development_trust` in debug builds), and its `status` entry is read in Almena Trust's own revocation list (`GET /1.0/status/{AID}/{number}`, the newest list that checks out among every gateway's answer). Without an Almena Trust, or if the credential is missing, revoked, does not hold or its list cannot be read, the person sees a warning.
- **Counter code.** The wallet makes a P-256 key, opens a mailbox at one of its mediators chosen at random for an ephemeral did:peer:4 with that key's `did:key` as recipient, and shows the `almena://contact` link as a QR code (level M, drawn in `src/lib/qr.ts`) with the link next to it. It looks at the mailbox every 3 seconds; the entity's `presentation-request` is decrypted (`ECDH-ES+A256KW`), checked against a holder key of the entity and shown with the entity's identity for the person to accept or reject. Everything is kept only in memory and discarded afterwards; an accepted request becomes a request for the person to fill in.
- **Manager keys.** For each entity it manages, the wallet makes three Secure Enclave keys with user verification on every use: the manager key, its pre-rotation key and the holder key of the manager credential, kept apart from the manager key. One verification covers every signature of one step (`signMany` in the enclave plugin reuses the authentication context): the `jws` and the `event_signature` of an approval, for example. In the first round of a rotation the wallet reveals its next key and makes a new one; the keys move forward when the rotation is in the KEL.
- **Approvals.** `approval-request`s leave the inbox for their own collection. Each is checked again when shown and when answered (`digest`, `expires`, the rule names the manager's key, and for `config.update` and rotations that the event is the one the content describes and extends the KEL); what the person reads comes from `operation`, `content` and `event`, with the node's `summary` shown apart. `kel.recover` is not received as a message: it comes over the channel of a console session in recovery mode (below).
- **Console sign-in.** The wallet answers a `signin` code with a plaintext DIDComm `request` (`thid` the code's `nonce`, `body.presentations` one SD-JWT with Key Binding JWT per chosen entity) encrypted with `ECDH-ES+A256KW` for the session key's `did:key` and forwarded to the code's mailbox, as the entity writes to a counter code. A `recover` code is answered like a `create` code (below): the wallet makes the new manager's three keys and opens the session's channel. Over it comes the `approval-request` for `kel.recover`; the wallet checks that the content carries its new key and next digest and a backup key the KEL commits to, that the rule names its key, and that the event is exactly the recovery rotation the content describes over the entity's KEL (managers kept, its key, the backup key last with weight `"0"`, the new backup digest last in `n`, no seals). Approving signs the approval, the event and the manager credential request with one verification.
- **Founding an entity.** A `create` code makes the founding manager's three keys and opens the session's channel: a temporary mailbox at one of the wallet's mediators (`reply_to`, kept at most one hour, only in memory). The `request` carries `body.manager {key, next}` and `body.reply_to`. The console hands the node's `approval-request` for `entity.create` over that channel; the wallet checks that the inception has its key, its next digest and the backup digest, that the second event seals the configuration and that the mediators are the ones asked for. Approving signs both events, the approval and the proof of the manager credential request with one verification; the request waits in the outbox until the network has the entity.
- **Holder keys.** Each copy of a credential is bound to its own holder key, made in the Secure Enclave with user verification on every use: a composite `ALM-MLDSA65-ES256` key (CryptoKit `SecureEnclave.MLDSA65` and a P-256 key, JWK `AKP`), or ES256 when the device cannot make an ML-DSA key. The Key Binding JWT is signed over the composite representative `M'` (empty context): ML-DSA-65 with the label as context, then ECDSA. Every Key Binding JWT of a request is signed with one verification.
- **Forms.** An entity's forms are read from its directory entry (`GET /1.0/directory/{did}`) and each one by hash (`GET /1.0/forms/{hash}`), checked against the entity's issuing key and read with the field catalogue, version 1: predefined fields, the basic types and `age_over_NN`. An attachment field is filled in with the system's chooser (photos, camera or files); the format is read from the file's bytes, and a photo too large for the field is made smaller, as JPEG, when the field takes JPEG. The files travel inside the signed request; until the thread's request is complete (it waits for presentations, or was refused) they stay in the encrypted store, because every request of the thread carries them again; then only their name, format, size and SHA-256 remain in the history. The form sheet shows the entity, the title, each field's purpose, the path chosen, what the person will receive and the time to answer; nothing leaves before the person consents.
- **Requests.** The first `request` carries the fields, the `mailbox` and, when the form names what the person receives, ten new holder keys with `holder_key_storage`. A form that asks for credentials is answered by the entity with a `presentation-request`; the wallet plans the DCQL query against the credentials it holds (`meta.vct_values`, claim paths and values, `claim_sets`, required `credential_sets`), shows what each presentation discloses and sends one copy per query, each with a Key Binding JWT whose `aud` is the entity's did:keri and `nonce` the thread's. A request is followed through `ack`, `pending`, `issue`, `result`, problem report and `cancel`; one without an `ack` for 24 hours is flagged. A `presentation-request` from a counter code, or that opens a thread, becomes a request for the person to fill in.
- **Credentials.** An `issue` is accepted only if every copy is signed by the entity's issuing key, has its `vct`, the `holder_key_storage` asked for, is bound to the holder key sent in the same position and holds the same claims. A presentation uses a copy not used before; when every copy has been used, the person is asked before one is used again. Below 3 unused copies the wallet sends `refill` with ten new holder keys; a `revoke-notice` or a refill refused with `credential_revoked` marks the credential revoked. Names and claim labels come from the type metadata the issuer publishes (`GET /1.0/vct/{vct}`), checked against the entity that the `vct` names and kept for 24 hours.
- **Incidents.** An `incident-notice` (`{notice, issuances}`) leaves the inbox for the `incidents` collection. In the next round the wallet resolves the entity, reads its directory entry and the notice (`GET /1.0/incidents/{hash}`) and checks that the notice is listed in `incidents`, has that hash and is signed by an issuing key of the entity; a notice the gateways answer for but that does not check out is dropped, and one no gateway answers for waits for the next round. Each listed issuance the person holds, in force and from an open relationship, is marked once and refilled in that same round whatever copies are left; the new copies replace the old ones. Once a day the wallet also reads the directory entry of each entity it has a relationship with and keeps the notices it did not know. The history shows each notice signed since the relationship began, with the entity's text in the person's language, the estimated start if there is one, and either that their credentials were renewed or that there is nothing to do.
- **Receipts and history.** Each receipt in a message is checked (record signed by a `#record-<n>` key of the entity, its commitment `SHA-256(salt ‖ JCS(details))`, the person's did:peer:4 among the parties) and kept; the history lists them. From 24 hours after the record's time the wallet checks that the record is published (`GET /1.0/records/{did}/{hash}`, again every 6 hours) and publishes it itself (`POST /1.0/records`) when it is not.
- **Changing device by QR code.** The new device, before it has a profile, opens a temporary mailbox at a mediator of the directory chosen at random and shows the `almena://migrate` code; the old device scans it from Profile, asks for verification and opens its own temporary mailbox at one of its mediators. Both look at their mailbox every 2 to 3 seconds and show the 6-digit code (`SHA-256(JCS({new, old, qr}))`, first 4 bytes big-endian, modulo 10⁶, where `new` and `old` are the two hybrid public keys and `qr` the code's `did:key`); the data goes only when the person confirms on the old device that both match. `migrate-data` carries `{seed, mediators, relationships}`: per relationship `{entity, mailbox {did, mediator, created} | null, credentials, receipts, token_permissions}`, the credentials without copies or holder keys (issuance reference, type, claims, status, validity), so the wallet can show them until the new copies arrive; `token_permissions` is empty until tokens exist. The new device makes the profile with the same seed and mediators and a new device key, marks every relationship as already introduced, and its next round asks each issuer for new copies with `refill`. When `migrate-done` arrives, the old device removes its push registrations and deletes the store (with the Secure Enclave key handles it keeps), the seed and its session. The exchange lives only in memory, 10 minutes at most. Manager keys do not move; both screens warn about it.
- **iCloud synchronization.** On iPhone and iPad, when a profile is created, restored or moved in, the seed and a random 32-byte snapshot key go to the iCloud Keychain as synchronizable items (`kSecAttrSynchronizable`, accessible when unlocked); the device's own store key and device key never do. The data to move, in the same format as `migrate-data` but without the seed, is sealed with AES-256-GCM (AAD `almena-wallet-snapshot-1`, nonce first) and saved as one `CKAsset` (record `wallet`, type `WalletSnapshot`) in the app's private database of the container `iCloud.id.almena.wallet` (Swift plugin `plugins/cloud`); it is sent again after a round of the mailboxes when it changed. On a new device, the welcome screen offers "Restore from iCloud" when the iCloud Keychain has a seed: the wallet reads the snapshot, makes the profile as a migration does and asks for new copies; without a snapshot it starts as with the recovery kit.
- **Active device.** The iCloud Keychain also keeps the id of the active device (32 random bytes kept on each device, never synchronized). A device that creates, restores or receives the wallet writes its id; on unlock and after each round of the mailboxes a device whose id is not the one written stops, removes its push registrations, deletes its store and seed and tells the person that the wallet is now on another device. A wallet from before this mark takes it on its next unlock.
- **Closing relationships.** Profile lists the open relationships. Closing one (with verification) sends `close` with `erase` and `revoke` as the person chose; with `revoke` the credentials of that entity stop being usable at once. The relationship's mailbox is collected until the entity's `ack` arrives, whose receipts are kept, or for 30 days, and is then forgotten with its push registration; credentials of a closed relationship are not refilled. "Close everything and delete the wallet" sends `close` to every entity once, deletes everything here and the iCloud items and snapshot, and returns to the welcome screen; a `close` that cannot be delivered then is lost, and so are the receipts of the `ack`s.
- **Charge authorizations (tokens).** When a form's query asks for `urn:almena:vct:token:1` and the wallet has no token for that merchant, the form offers to ask for one: the person picks a bank among the entities of their usable credentials whose directory entry has `tokens` (read with `GET /1.0/directory/{did}`, kept 24 hours), and optionally an end date, and approves with verification; the wallet sends `token-request` over that relationship (new thread) and keeps the permission in `token_permissions` (`requested`, then `active` or `refused`). The token from the bank's `issue` is checked (the bank's issuing key, the token `vct`, `cnf.kid` the merchant) and offered in that merchant's form, where it is sent as it came, without a Key Binding JWT, once. Profile lists the permissions and revokes one with `token-revoke` (`revoking` until the `ack`); a `revoke-notice` with `permission`, or closing the bank's relationship with `revoke`, marks it `revoked`. A device change carries the active permissions, not the tokens.
- **Mailbox change.** After each pickup the wallet checks its mediators against the directory: one that is no longer there, or no longer a mediator, is replaced in the profile by another chosen at random and kept as retired for 30 days, during which its mailboxes are still collected. Each relationship whose mailbox was there gets a new mailbox at one of the profile's mediators and a `mailbox-change` with `mailbox {mediator, uri}` and no `from` (it applies at once); its push registration is removed and made again for the new mediator. A relationship the entity does not know yet only moves its record.
- **Sessions.** The wallet lists the console sessions it opened in the last 24 hours, noting that they may have ended (the entity sets the inactivity limit), and ends one with `session-end`.

### The console (Mac)

- **Nothing kept.** The session key (ES256, also the sign-in code's key), the reply key (`ALM-MLKEM768-P256`) and every view live in memory only; signing out ends each node session (`DELETE …/sessions/current`).
- **Management channel.** Each request is signed with HTTP Message Signatures (RFC 9421, `ecdsa-p256-sha256`, covering `@method`, `@target-uri` and `content-digest`, with `created`, `nonce` and the session `did:key` as `keyid`); each body is a compact JWE for the node's management key from its node entry, and each answer one for the reply key. Errors before a session are read in the clear.
- **Sign-in.** The code (QR level M and link, renewed when it expires) has a temporary mailbox at a random mediator. Each presentation is checked (issuer's issuing key, `vct`, Key Binding with `aud` the session key, `nonce`, `iat` within 5 minutes, `sd_hash`, the manager key current or pre-rotated, status list) before a `manager` session is opened on a node bound to that entity. The console asks the node again while the entity asks other managers to approve the session.
- **Panel.** Per entity: managers, threshold and backup key from the KEL (the signers are the keys of `k` without the trailing weight-`"0"` keys, a used sheet; there is a backup key when `n` has one digest more than there are signers); configuration (nodes, mediators, approval rules); the store's collections with paging. Operations prepared here: `directory.update`, `manager.invite`, `manager.remove`, `kel.rotate`, `config.update`, `credential.revoke`, `token.redeem`, `request.respond`, `counter.contact`, `form.publish`, `form.withdraw`, `vct.publish` and `incident.publish`; the console follows each one with its rule until it is done and shows the invitation link as a QR code. It follows them over the management WebSocket, one per entity session: it reads again only what changed, and polls only while the socket is down (and once a minute, for expiries). A lost socket is opened again, waiting longer each time, until the session ends.
- **Forms and credential types.** `form.publish` and `vct.publish` are written as JSON (with a template) and checked with the same code the wallet reads them with, before they are prepared: the node's members (`type`, `entity`, `time`, `version`) are left out, an attachment field needs formats of the closed list and a `max_size` (700 KiB for all of them together), a field cannot appear twice, and the `vct` a form promises or a type describes must be one of this entity's (`urn:almena:vct:<AID>:<name>:<version>`). A preview shows the form as the person will read it. A published form can be opened again as the draft of a new version, or withdrawn (`form.withdraw`).
- **Answering requests.** A pending request shows the fields the person filled in, from the message the node keeps, and the claims of each presentation the node verified. Attached files are shown in the console (images and PDF) and can be saved where the manager chooses ("Save as…"); they are untrusted content and are never run, and they stay out of the claims prefilled for issuing. `request.respond` issues the credential the form promises (claims prefilled from the fields, optional `exp`), answers with a `result` or rejects with an optional reason.
- **Tokens.** The directory entry editor has a `tokens` checkbox (the entity issues tokens). In the `credentials` collection, a held token has a charge form (amount, ISO 4217 currency and concept) that prepares `token.redeem`, and an issued credential or granted token permission can be revoked with `credential.revoke` (`issuance` or `permission`).
- **Incidents.** The incident notice form takes the KEL event, the compromised keys, the estimated start (optional) and the text, and has a "Give holders new copies" checkbox, ticked by default, which sends `reissue`.
- **Counter.** The manager picks an active form and reads the person's `almena://contact` QR code with the Mac's camera (`getUserMedia` in the webview, decoded with jsQR; the app declares `NSCameraUsageDescription` and the camera entitlement) or pastes its link; the console shows how long the code has left and prepares `counter.contact`. Without a rule for `counter.contact` in the approval flow each one would need the KEL threshold, so the console warns and offers a `config.update` that adds the rule "any manager, 1 approval".
- **Creation.** After the wallet answers a `create` code, the console takes the node's binding code, opens a `create` session, assigns three random mediators and makes the backup key: 32 random bytes as a P-256 scalar, shown as 24 BIP39 words and a QR code with the entity's AID. The sheet is shown once; the key is forgotten when the person confirms they kept it. The console then hands the `approval-request` to the wallet's channel and relays its approval to the node.
- **Backup key and recovery.** The panel's backup card prepares a `kel.rotate` with `backup` that replaces the sheet (a new sheet, shown once as at creation) or removes it, warning first; after a recovery, while M is 1 with several managers, it proposes raising M. In recovery mode the console reads the sheet by camera (the QR code: the AID and the 24 words) or typed (the words alone ask for the AID), checks with `GET /1.0/manage/entity` that the last next digest of the KEL is the sheet's, lets the person choose the manager keys to remove (all of them by default), makes the new sheet and asks for `kel.recover`. It shows the new sheet once, hands the `approval-request` to the wallet and relays the approval with the old sheet's indexed signature over the event (`backup_signature`); both sheets are forgotten as soon as they are used.

## Languages

- **English is the default language; Spanish is the second.** Every user-facing text goes through the translation layer; nothing is hardcoded in one language. Adding a language must not require code changes outside that layer.
- The wallet follows the system language, falling back to English.
- How forms and data from entities are translated is defined by the specification ([protocols](/v2026-12-beta/protocols/)); we follow it.
- Code, identifiers, comments, docs and logs are in English.

## Accessibility

Specification: [client, accessibility](/v2026-12-beta/client/) (WCAG 2.2 AA).

- **Text size.** Every font size is in `rem`. On iPhone and iPad the root takes the system body font (`font: -apple-system-body`), so the whole wallet follows the text size chosen in Settings, Dynamic Type included; the console keeps 16 px. Text-bearing badges use a minimum height, not a fixed one.
- **Contrast.** The identity colour (`--brand`) is decoration only. Where it has to be read there are two derived tokens per palette: `--brand-fill`, the background of a control with `--brand-ink` on it, and `--brand-text`, the colour as ink and focus ring, one shade for light and one for dark. Muted text, danger, warning and the state dots are set for 4.5:1 (text) or 3:1 (marks). `src/styles/contrast.test.ts` reads `tokens.css` and checks every palette in both themes.
- **Essential screens.** Consent, approval, permissions and history name entities by their verified legal name and credentials by their type's display name; without one they say so in words ("an unverified entity", "a credential without a published name"). DIDs and `vct`s appear only under "Technical details". `src/a11y.test.tsx` renders these four screens in jsdom and checks them with axe-core (WCAG 2.0, 2.1 and 2.2 A and AA, without colour contrast) and that no DID or `vct` is written outside the technical details.
- **Never a single way.** Each QR code has its link beside it; the device and holder keys ask for Face ID or Touch ID with the passcode as the alternative (`userPresence`); a warning is always written, with an icon, never only a colour.
- **Screen reader.** Checked on a device with VoiceOver following the script in the repository (`wallet/docs/voiceover.md`).

## Conformance

- Every requirement we implement is covered by tests that link to the specification section they check.
- We aim to pass the public conformance test suite for wallets and, once stable, to request a conformance credential for a specific version of this implementation ([conformance](/v2026-12-beta/framework/conformance/)).
- When published in the specification's implementations catalogue, the entry will declare `kind: client`, `platforms: [iOS, macOS]` and `specVersion: "2026-12-beta"`.

- Unit tests are in `core` (Rust), the app's in `src` (vitest); the interop runs, kept outside the repositories, check the wallet against the entity node and the mediator (`exchange`, `counter`, `manager`, `console`, `migration`, `tokens`, `network`, `push`). P-06 and P-07 are checked by the entity, not by the wallet.
- How each test of the [conformance suite](/v2026-12-beta/framework/conformance-tests/) is covered today (`script`: by a person following the VoiceOver script; `gap`: not implemented):

| Test | How | Where | Status |
|---|---|---|---|
| [W-01](/v2026-12-beta/framework/conformance-tests/) | unit | `keys::relationship::keys_and_did_match_the_spec_vectors`, `keys::slip10` vectors | pass |
| [W-02](/v2026-12-beta/framework/conformance-tests/) | unit | `keys::relationship` (spec vectors; derivation does not depend on the relationship's state), `keys::peer4::round_trip_and_tamper` | pass |
| [W-03](/v2026-12-beta/framework/conformance-tests/) | design | Relationships are kept by entity (`mailboxes::relationships`); a later request reuses the stored one and sends the short form | not automated |
| [W-04](/v2026-12-beta/framework/conformance-tests/) | unit + design | `store::content_is_not_in_the_clear`; keys made in the Secure Enclave, seed in the Keychain this device only | pass |
| [W-05](/v2026-12-beta/framework/conformance-tests/) | manual | VoiceOver script, steps 3 and 5: every signature asks for Face ID or the passcode (`userPresence`) | script |
| [W-06](/v2026-12-beta/framework/conformance-tests/) | unit + interop | `sdjwt::a_composite_holder_key_binds_the_presentation`, `exchange::tests::request_bodies`; interop `exchange` | pass |
| [W-07](/v2026-12-beta/framework/conformance-tests/) | unit | `keys::relationship` (same did:peer:4 from the seed); entity side in the interop `migration` | pass |
| [W-08](/v2026-12-beta/framework/conformance-tests/) | unit | `links::tests::what_is_refused`, `trust::verified_revoked_and_invalid`, `temporary::sealed_to_the_code_opens_only_there` | pass |
| [W-26](/v2026-12-beta/framework/conformance-tests/) | unit + manual | `trust::verified_revoked_and_invalid`; the warning on the entity check (script step 2) | pass |
| [W-09](/v2026-12-beta/framework/conformance-tests/) | unit | `links::tests::invite_of_the_spec_example`, `unknown_parameters_are_ignored` | pass |
| [W-10](/v2026-12-beta/framework/conformance-tests/) | app + interop | `a11y.test.tsx` consent; interop `exchange` | pass |
| [W-11](/v2026-12-beta/framework/conformance-tests/) | unit | `network::directory::tests::entries_verify_and_bad_ones_do_not`, `exchange::tests::a_form_is_checked_and_filled`, `statuslist` tests, `keri` tests | pass |
| [W-12](/v2026-12-beta/framework/conformance-tests/) | configuration | `src-tauri/bootstrap.json` has no production gateways until operators exist | open |
| [W-13](/v2026-12-beta/framework/conformance-tests/) | unit + design | `exchange::tests::receipts_are_checked`; publication after 24 h in the app | partial |
| [W-14](/v2026-12-beta/framework/conformance-tests/) | app | `a11y.test.tsx` history | pass |
| [W-15](/v2026-12-beta/framework/conformance-tests/) | app + interop | `a11y.test.tsx` permissions; interop `tokens` (revocation) | pass |
| [W-16](/v2026-12-beta/framework/conformance-tests/) | design | Push URLs only from the Push Node in `bootstrap.json` | not automated |
| [W-17](/v2026-12-beta/framework/conformance-tests/) | unit + app | `manager::tests::plain_operations_are_described_from_their_content`, `manager_removal_warns_the_removed`; `a11y.test.tsx` approval | pass |
| [W-18](/v2026-12-beta/framework/conformance-tests/) | manual | Script step 7 (sessions listed and ended) | script |
| [W-19](/v2026-12-beta/framework/conformance-tests/) | manual | iCloud active device: needs two devices | script |
| [W-20](/v2026-12-beta/framework/conformance-tests/) | unit + interop | `migration::the_two_devices_agree_and_the_data_moves`, `a_device_in_the_middle_changes_the_short_code`; interop `migration` | pass |
| [W-21](/v2026-12-beta/framework/conformance-tests/) | unit + app + interop | `exchange::tests` (incident notice read and checked, refill whatever copies are left), `incidents::tests::notices_are_kept_and_mark_the_credentials_once`; `a11y.test.tsx` history; interop `exchange` (the node's notice, then the refill) | pass |
| [W-22](/v2026-12-beta/framework/conformance-tests/) | manual | Profile, close everything and delete (script step 8) | script |
| [W-23](/v2026-12-beta/framework/conformance-tests/) | app + manual | `a11y.test.tsx`; VoiceOver script | pass |
| [W-24](/v2026-12-beta/framework/conformance-tests/) | app + manual | `contrast.test.ts`; passcode instead of Face ID (script step 5) | pass |
| [W-25](/v2026-12-beta/framework/conformance-tests/) | unit | `entity::tests::resolves_the_current_configuration`; only the current configuration is used (deviation 2) | partial |
| [C-01](/v2026-12-beta/framework/conformance-tests/) | design | Session keys and views live in memory only; signing out ends each node session | not automated |
| [C-02](/v2026-12-beta/framework/conformance-tests/) | unit + interop | `console::tests::creation_mode_sign_in_and_the_session_channel`, `manager::tests::the_console_checks_the_sign_in_presentation`; interop `console` | pass |
| [C-03](/v2026-12-beta/framework/conformance-tests/) | unit | `console::tests::requests_are_signed_and_sealed_for_the_node`, `console::httpsig` tests | pass |
| [C-04](/v2026-12-beta/framework/conformance-tests/) | unit | `console::tests::requests_are_signed_and_sealed_for_the_node` (JWE `ALM-MLKEM768-P256`) | pass |
| [C-05](/v2026-12-beta/framework/conformance-tests/) | manual | Counter page with the Mac's camera | script |
| [C-06](/v2026-12-beta/framework/conformance-tests/) | configuration | As W-12 | open |
| [C-07](/v2026-12-beta/framework/conformance-tests/) | unit + interop | `console::tests::backup_sheet_words_give_back_the_key`, `manager::tests::recovery_with_the_backup_sheet`; interop `console` | pass |
| [P-01](/v2026-12-beta/framework/conformance-tests/) | unit | `links::tests::invite_of_the_spec_example`, spec vectors in `keys`; every message in the interop runs | partial |
| [P-02](/v2026-12-beta/framework/conformance-tests/) | unit | `didcomm::tests::sign_verify_encrypt_decrypt`, `forward_wraps_the_inner_message` | pass |
| [P-03](/v2026-12-beta/framework/conformance-tests/) | unit | `crypto::composite` (RFC vector), `crypto::jws`, `crypto::es256` | pass |
| [P-04](/v2026-12-beta/framework/conformance-tests/) | interop | Interop `exchange` (first `request` with long form and mailbox) | pass |
| [P-05](/v2026-12-beta/framework/conformance-tests/) | interop | Interop `exchange` (nonce and audience in the Key Binding JWT) | pass |
| [P-08](/v2026-12-beta/framework/conformance-tests/) | unit + interop | `exchange::token::a_token_is_checked` (`cnf.kid`); interop `tokens` | pass |
| [P-09](/v2026-12-beta/framework/conformance-tests/) | unit | `exchange::tests::receipts_are_checked` (commitment) | pass |
| [P-10](/v2026-12-beta/framework/conformance-tests/) | unit + interop | `counter::the_entity_writes_to_the_code`; interop `counter` | pass |
| [P-11](/v2026-12-beta/framework/conformance-tests/) | unit | `crypto::hybrid_kem::keys_match_the_draft_vectors`, `crypto::jwe::decrypts_the_draft_vectors`, `crypto::cesr` | pass |
| [P-12](/v2026-12-beta/framework/conformance-tests/) | unit | `exchange::tests::a_form_is_checked_and_filled` (paths) | pass |

## Deviations and open decisions

1. **Post-quantum keys in the Secure Enclave.** Resolved: CryptoKit keeps ML-DSA-65 keys in the Secure Enclave on iOS 26 or later, so holder keys are composite `ALM-MLDSA65-ES256` with both halves there ([the wallet](#the-wallet-iphone-ipad)). Manager keys and the device key are still P-256 only.
2. **Rotated entity keys.** The wallet checks forms, credentials, receipts and messages with the keys of the entity's current configuration only; something signed with a key a later configuration removed does not verify.
3. **DCQL.** Optional `credential_sets` and `trusted_authorities` are not supported yet: an optional set is left out and a query with `trusted_authorities` is matched without it.
4. **Problem codes.** The node sends problem report codes without the `e.p.` prefix of the registries; the wallet reads both.
5. **iCloud without the Keychain.** If the person turned off the iCloud Keychain, the synchronizable items stay on the device: there is no restore from iCloud and no active-device mark across devices, and the wallet moves by migration or with the recovery kit.
6. **Closing everything offline.** "Close everything and delete the wallet" tries to deliver each `close` once; an entity that cannot be reached then is not told, and the relationship stays open on its side.
