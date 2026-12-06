---
title: "Node"
description: "almena: the Almena ID node for macOS, with a command-line and terminal interface, and its implementation decisions."
sidebar:
  order: 1
tableOfContents:
  maxHeadingLevel: 4
---

The `almena` binary (`id.almena.node`, crate `almena`) is the node of the Almena ID platform. This page records its implementation decisions with respect to the specification: which version it implements, on which platform, and how it meets the specification there.

It contains no specification content. Requirements, protocols, formats and parameters live only in the specification and are referenced here by link. When in doubt, the specification prevails.

> **Status:** early development, before the first release.

## Target specification

| | |
|---|---|
| Specification | Almena ID |
| Version | **v2026-12-beta** (pinned; it does not follow `latest` automatically) |
| English (reference) | [v2026-12-beta](/v2026-12-beta/) |
| Spanish | [v2026-12-beta](/es/v2026-12-beta/) |
| Component | Node |

Moving to a newer version of the specification is a deliberate change: update this page and review every decision below against the new version.

### Sections that apply

| Topic | Reference |
|---|---|
| What a node must do | [Node specification](/v2026-12-beta/node/) |
| The network and its parameters | [Network](/v2026-12-beta/framework/network/) |
| Read routes and mediation for clients | [Node–client interface](/v2026-12-beta/interface/) |
| Algorithms and keys | [Cryptography](/v2026-12-beta/cryptography/), [key inventory](/v2026-12-beta/cryptography/keys/) |
| Conformance | [Conformance](/v2026-12-beta/framework/conformance/), [conformance tests](/v2026-12-beta/framework/conformance-tests/) |
| Terms | [Glossary](/v2026-12-beta/framework/glossary/) |

## Form

A single Rust binary (edition 2024, Rust 1.88 or newer) with two ways to operate it:

- a **CLI** built with clap, for scripting and automation;
- a **TUI** built with ratatui, for interactive use.

```sh
almena                 # open the terminal UI (default)
almena info            # print version and language
almena --lang es info  # use Spanish
almena init            # first start: create the node identity
almena run             # run the node (QUIC and TCP on port 4710)
almena status          # ask the running node how it is doing
almena service install # run at login as a LaunchAgent
almena clock           # synchronize once with NTS and show the result
almena identity        # show AID, PeerId, KEL and keys
almena identity rotate # rotate the AID's key (AID and PeerId stay)
almena identity export FILE  # export, encrypted with a passphrase
almena identity import FILE  # recover an exported identity
almena entity code     # issue a binding code for an entity
almena entity          # show the binding and the entity keys
```

The identity lives in the data directory, by default `~/Library/Application Support/id.almena.node`.

## Platform

| Platform | Minimum version | Architecture |
|---|---|---|
| **macOS** | macOS 27 | **Apple Silicon only** (arm64, `aarch64-apple-darwin`) |

- **Latest version only.** The baseline is the current major release of macOS. When Apple ships a new major release, we move the baseline up after checking that nothing we depend on breaks.
- **No Intel Macs**, no universal binaries.
- **Out of scope for now:** Linux, Windows and containers. The code stays portable (macOS-only APIs only in isolated modules), because Linux servers are a likely next target, but we do not build or test for them yet.
- **Versions and releases.** Versions are `year.month.sequence` (`2026.12.1`; the sequence starts at 1 every month), tagged `v<version>`. Each release publishes the binary for `aarch64-apple-darwin`, signed with a Developer ID certificate (hardened runtime) and notarized by Apple, with its SHA-256, on the [node repository's releases](https://github.com/almena-id/node/releases), built by a workflow run by hand.
- **Form.** A single Rust binary, `almena`, with a CLI (clap) and a TUI (ratatui) to operate it. It runs in the background as a **launchd** user agent.

## Implementation decisions

How the node meets the specification's requirements on a Mac. All specification parameters live in a single configuration module (`params`), so that a change of specification version does not touch the logic.

### Running on a Mac

#### Availability

Specification: [network](/v2026-12-beta/framework/network/).

The node runs as a user LaunchAgent (`~/Library/LaunchAgents/id.almena.node.plist`, label `id.almena.node`): it starts at login, launchd starts it again 30 s after a failure, and it logs to `logs/node.log` in the data directory. A user agent, not a system daemon, because the identity's encryption key is in the login Keychain. While it runs, `caffeinate -i -w <pid>` keeps the Mac from idle sleep. An identity in use elsewhere ends the service with a successful exit, so launchd does not start it again.

#### Resources

Specification: [network](/v2026-12-beta/framework/network/).

The node refuses to start below the minimums, and if the data directory's free disk plus what custody uses is below the declared disk; it checks again every hour and warns. Upload is declared by the operator, not measured.

#### Resources declared in the entry

The operator declares disk and upload (`disk_gb`, `upload_mbps` in `config.toml`, or `--disk-gb`, `--upload-mbps`; defaults at the minimums).

#### First start and configuration

Outside the specification. The node's settings live in `config.toml` in the data directory (mode 0600): language, disk and upload, how it is reached (`direct`, or `relays`: the ones listed or two at random from the directory), listening and announced addresses, read URL, gateway address and TLS, peers to start from, the complementary function (`none`, `mediator`, `push`, `relay` or `archive`) with its relay capacity or APNs key. `almena run` reads it and its flags take precedence; the LaunchAgent runs `almena run` with no arguments. A missing file is the configuration `almena run` has without flags.

Opening the TUI on a data directory without an identity starts an assistant in seven steps (language, identity created or imported, resources, reach, function, peers, summary) that writes the identity and `config.toml` and installs the service. Each step says what can be changed later and how. `almena init` stays non-interactive, for scripts. The assistant checks what each function needs: Mediator, Push and Archive a read URL (so direct reach for now), Push the APNs key, Relay direct reach with an HTTPS read URL and a capacity.

Afterwards, the TUI's Settings and `almena config [show|set|unset]` change it; a running service starts again (`launchctl kickstart -k`) to apply a change. Three kinds of setting: **any time** (language, resources, reach, addresses, URL, TLS, peers), never lowering the disk below what custody already uses; **asks first**, the function: leaving one that serves others (mailboxes of a Mediator, nodes registered with a Relay, Push registrations) shows how many and needs a confirmation (`--yes`); **once connected**, the binding to an entity: Settings issues the binding code only when the node runs with its entry published. The AID and the data directory are **fixed**: the identity's key rotates, the AID is never replaced.

#### Operation

The running node answers on a Unix socket, `control.sock` in the data directory (mode 0600), with its status as JSON; `almena status` and the TUI read it. It is local only and outside the specification. One node per data directory.

#### Health indicators

Specification: [node, 2.9](/v2026-12-beta/node/).

The control socket's `status` adds `health` (functions, own entry, clock with NTS sources, connectivity, the network seen from the node), `disk_free` and `metrics`: counters per minute kept 24 h (`minute`, `hour`, `day` and the last 60 minutes), the last 1,000 gateway latencies (p50, p95), values kept minute by minute for an hour (NTS offset, connections, heartbeat acks, custody bytes, archive nodes, entity messages left unconfirmed), seconds since the last heartbeat and archive round, and what each function reports (`mediator`, `push`, and `entity` after each round). All in memory, lost on restart. The traffic light (`almena::health`) is computed by the TUI from that status with the provisional thresholds `HEALTH_*` in `params`: clock beyond 50 % of the 1 s margin warns and beyond it fails; NTS sources that agree equal to 3 warn and fewer fail; fewer than 5 neighbours warn and none fails; entry missing fails and expiring within 1 h warns; heartbeat with no acks fails and fewer than k/2 warns; evidence warns and exclusion fails; free disk below 10 % of the declared warns and 2 % fails; custody above 90 % of the declared warns and above 100 % fails; 1 unanswered storage challenge in 24 h warns and 3 fail; more than 5 % 5xx in the last hour warns; behind relays, 1 relay warns and none fails; mailboxes past 80 % of a limit, mediator or relay above 90 % of capacity, refused relay registrations, push failures not fewer than sends, an archive round older than 3 h, replication with another entity node older than 5 min, a record waiting over 1 h, mediators not reachable and revocation lists within a quarter of their validity warn; no mediator reachable and an expired list fail. The TUI has no side menu: a header (brand, node AID, the light, uptime and language) and its sections as tabs along the top (`1`–`5` or `Tab`). Dashboard: a row of tiles (light, free disk, custody, entry period, heartbeat acks), clock and connectivity with their last hour beside the reasons of the light, and custody and gateway with their charts. Network: six counts, bars per function, diversity, and the node directory as a table. Functions: one tab per active function and the entity (`←`/`→`), each with four tiles and its detail and chart. Colours follow the Almena ID identity (orange `#eb7229`) and need a 24-bit colour terminal; each function keeps one colour everywhere (mediator orange, relay cyan, push violet, archive green, entity pink). Relay bytes and open circuits are not measured.

#### Identity recovery

Specification: [node, 2.1](/v2026-12-beta/node/).

An imported identity waits up to 2 minutes for the directory, then asks every custodian of its heartbeat name except itself. It needs at least one answer (data or `not_found`); if the newest heartbeat is less than T old it does not start, otherwise it clears the check and suggests rotating the key. A running node that sees a valid heartbeat of its own AID with a counter above any it emitted (its counters are milliseconds, so one newer than its start) stops and marks the identity for the check again.

#### Reachability

Specification: [network](/v2026-12-beta/framework/network/).

Macs behind NAT use relays as the specification describes; direct exposure is optional configuration.

### Clock and keys

#### Clock

Specification: [node, 2.2](/v2026-12-beta/node/).

macOS's time service is not enough for the specification's clock requirements, so the node runs its own NTS client (RFC 8915, AES-SIV-CMAC-256) against at least three servers of different operators (by default Cloudflare, Netnod, PTB and SIDN Labs). It keeps its own time as the system time plus the median offset of the servers that agree, and never changes the system clock.

#### Clock against neighbours

Specification: [node, 2.2](/v2026-12-beta/node/).

Each heartbeat also goes to up to 8 connected neighbours. A neighbour's offset is its signed time minus the own time at reception, corrected by half the ping round trip; the median uses neighbours heard in the last 3 minutes. After drifting, the node needs 3 consecutive heartbeats within the margin to recover, and meanwhile rejects `publish` with `clock_skew`.

#### Node key storage

Specification: [key inventory, 3](/v2026-12-beta/cryptography/keys/).

The node's own keys (AID, PeerId, management) are software keys, so that the owner can recover the identity with its files ([network, 6.2.1](/v2026-12-beta/framework/network/)). They are kept in `identity.json`, encrypted with AES-256-GCM under a key held in the macOS Keychain, and can be exported encrypted with a passphrase (Argon2id).

#### Entity keys

Specification: [key inventory, 2](/v2026-12-beta/cryptography/keys/).

Protected key storage for the entity node: the Mac's Secure Enclave through CryptoKit, which keeps the ML-DSA-65, ML-KEM-768 and P-256 keys the entity node needs ([binding and keys](#binding-and-keys)).

### Cryptography

#### KERI

Specification: [cryptography, 4](/v2026-12-beta/cryptography/).

Our own minimal implementation of the subset the specification uses (P-256 keys, SHA-256 digests, `icp`/`rot`/`ixn`, counted thresholds and flat lists of fractional weights), tested against vectors from keripy. A rotation is checked by matching each signing key to a next-key digest of the prior establishment event, whatever its position, so that the backup key can stay in reserve and later rotate alone ([client](/v2026-12-beta/client/)).

#### Composite signatures

Specification: [cryptography, 2](/v2026-12-beta/cryptography/).

`ALM-MLDSA65-ES256` is built as `id-MLDSA65-ECDSA-P256-SHA512` of RFC 10073 with the RustCrypto `ml-dsa` and `p256` crates, and tested against the vectors of the lamps working group. The node signs ML-DSA deterministically.

#### DIDComm encryption

Specification: [cryptography, 3](/v2026-12-beta/cryptography/).

HPKE base mode with KEM `0x0050`, KDF SHAKE256 (`0x0011`) and AES-256-GCM, tested against the draft-ietf-hpke-pq vectors that Go ships; JWE key encryption as draft-ietf-jose-hpke-encrypt (`ek` per recipient, `Recipient_structure` as `info`), tested against the `HPKE-8-KE` vector of draft-ietf-jose-hpke-pq-pqt. We write `alg` `ALM-MLKEM768-P256` and also accept `HPKE-8-KE`. did:peer:4 is tested against the specification's vector. `ECDH-ES+A256KW` (for QR keys) uses the Concat KDF with empty `apu`/`apv` and AES Key Wrap, tested against RFC 7518 Appendix C and RFC 3394 4.6, with A256GCM content and the `epk` in the protected header.

### Network and custody

#### Networking

Specification: [node, 2.4](/v2026-12-beta/node/).

rust-libp2p for the peer-to-peer layer, with the transports the specification fixes (QUIC v1, TCP + TLS 1.3 + yamux; `X25519MLKEM768` through rustls with aws-lc-rs). The node listens by default on port 4710 (UDP for QUIC and TCP) on all interfaces.

#### Messages between nodes

Specification: [node, 6](/v2026-12-beta/node/).

One libp2p request-response behaviour per request type, because libp2p picks the protocol per behaviour; the request and the response are the raw bytes of the JWS (at most 16 MiB), and an empty response is zero bytes. A `get` is served without first fetching the requester's KEL. A missing KEL is asked with `get` to the peer that sent the message or, for an entry, to the node it describes.

#### Heartbeat counter and entry version

Specification: [node, 2.3](/v2026-12-beta/node/).

Milliseconds since 1970 by the node's clock, so they keep growing across restarts without a stored counter.

#### Directory and custodians

Specification: [network, 4 and 8.1](/v2026-12-beta/framework/network/).

The node downloads the directory from its first three neighbours and again every 24 h, follows the gossipsub topic, and computes custodians locally from it, with the entry period (from the `seniority` acks, checked with the signers' KELs; the signers must be in the directory), the small-network rule and exclusion by evidence.

#### Custody store

Specification: [node, 2.6](/v2026-12-beta/node/).

One JSON file per key in `custody/` under the data directory (name: SHA-256 of the key in hex), written atomically; the own entry's seniority acks in `seniority.json`. Fetched data is cached in memory: heartbeats 1 minute, named data and KELs 10 minutes, data located by hash 24 h. A custodian of a key does not forward a `get` for it, so a request travels at most one hop.

#### Custody types

Heartbeats, node entries, evidence (kept with the entry of the node concerned), KELs (first-seen, duplicity kept as proof, recovery rotation over interactions), entity configurations and the data entities publish (milestone 5b). Expired records are dropped in the hourly maintenance and never served.

#### Entity data

Specification: [network, 6.4.2, 6.4.3 and 7.1](/v2026-12-beta/framework/network/).

To check entity data, the node resolves the entity's KEL and every sealed configuration version from the network and keeps them in memory, refreshing them once when a key is not found. The custodians of a record position keep the first record in `data` and every other distinct record in `duplicity`, and serve them all. A record on time needs its previous record on the network; a late one is accepted and its acknowledgement carries `late`. Quotas per entity and day are counted, without limit until the specification sets their values. Almena Trust credentials are refused until its did:keri ships with the bootstrap list. The entity nodes of the current configuration are left out of the custodians of that entity's data.

#### Rebalancing and re-replication

Specification: [network, 4](/v2026-12-beta/framework/network/).

Every hour, for each key kept, the node computes the k closest custodians skipping those silent for 1 h (by their last heartbeat on the network, read at most every 5 minutes) and delivers the data to each one that has not acknowledged a copy yet. A node no longer in the set deletes its copy once all of them acknowledged and none failed to answer a challenge. Acknowledgements do not travel with the copy yet.

#### Storage challenges

Specification: [node, 6.5](/v2026-12-beta/node/).

Once a day, for up to 64 random keys kept, one random other active custodian is challenged. A wrong proof for the version the custodian signed is `custody` evidence; a different valid version is reconciled (the newer one is kept on both sides). Two heartbeats with the same counter or two entries with the same version seen by a custodian are `duplicity` evidence.

#### Gateway

Specification: [node, 2.5](/v2026-12-beta/node/), [interface, 6](/v2026-12-beta/interface/).

axum on the node's tokio runtime, by default on `0.0.0.0:4711`. HTTPS with rustls when the operator gives a certificate and key (`--tls-cert`, `--tls-key`, PEM; HTTP/2 and HTTP/1.1), otherwise plain HTTP for a reverse proxy or relay that ends TLS. Data routes look up the node's custody and cache and otherwise fetch from the custodians, checking what they fetch. `GET /1.0/directory?q=` answers `not_found` until there is an Archive Node function to forward it to. `POST /1.0/records` takes at most 64 KiB.

### Complementary functions

#### Mediator Node

Specification: [node, 3.1](/v2026-12-beta/node/), [interface, 2 to 5](/v2026-12-beta/interface/).

Enabled with `almena run --mediator`; the DIDComm URL is the first `--read-url` plus `/1.0/didcomm`. The mediator's encryption key is generated with the identity (and added to older stores on load), kept and exported with it. Mailboxes live in `mailboxes/` (one directory per owner, one file per message). Caps pending performance tests, as provisional values in `params`: 1,000 pending messages and 100 MB per mailbox, 4 MiB per message (room for a request with 700 KiB of attachments, which are base64 three times over), at most 16 MiB of messages per delivery (at least one), 10,000 mailboxes per node, 20 mailboxes per address and day, 600 messages per address and minute, proof-of-work difficulty 20 bits, mailbox removed after a year without pickups. No proof of work is asked per message yet. Live delivery only over the WebSocket.

#### Push notices

Specification: [interface, 7](/v2026-12-beta/interface/).

`push_url` must be `https://`. Each notice is an empty `POST` over HTTP/1.1 with `TTL: 86400`, `Urgency: normal` and `Authorization: vapid t=<JWT>, k=<key>`; the JWT is ES256 with `kid` `<AID>#<s>`, `exp` 12 hours ahead, `aud` the URL's origin and `sub` the mediator's DID. At most one notice per mailbox per minute; messages inside the window are merged into one notice at its end. A `404` or `410` removes the URL; other failures are only logged (no retry). Web PKI roots, 10 s timeout.

#### Push Node

Specification: [node, 3.3](/v2026-12-beta/node/), [interface, 7.2](/v2026-12-beta/interface/).

Enabled with `almena run --push --apns-key <.p8> --apns-key-id <id> --apns-team <id> --apns-topic <bundle id>` and at least one `--read-url` (the `push_url` hangs from the first); it cannot be combined with `--mediator`, and the entry declares `function` `push`. Only APNs is supported. Registrations are kept one file per id in `push/` (0600); the `token` must be hex (at most 200 characters) and the `mediator` a Mediator Node in the directory, otherwise `not_found`. A notice is checked against the mediator's current key in its KEL (cached, read again from the network once if it does not match) and the token's `aud` must be the origin of the `push_url`; failures answer `401` (bad token) or `403` (another node or key). At most one notice per URL per minute (`429` `rate_limited`). Delivery opens an HTTP/2 connection to APNs per notice (provider token ES256 reused 40 min, `apns-push-type` `alert`, priority 10, expiration 24 h, `apns-collapse-id` `almena`) with payload `{"aps": {"alert": {"loc-key": "ALMENA_NEW_MESSAGES"}, "mutable-content": 1}}`: the wallet localises the text and its notification extension collects the mailboxes. APNs `410`, `BadDeviceToken` or `DeviceTokenNotForTopic` remove the registration and the notice answers `410`; other failures still answer `201`. Registration has no rate limit yet.

#### Relay Node

Specification: [network, 6.3](/v2026-12-beta/framework/network/), [node, 3.4 and 6.8](/v2026-12-beta/node/).

A Relay Node is enabled with `almena run --relay-capacity <nodes>` and an `https://` `--read-url` (its domain; `read_url` given to nodes is the first one plus `/n/<AID>`); the circuit address it gives is its first declared address plus `/p2p/<its PeerId>/p2p-circuit`. libp2p's Circuit Relay v2 runs with its default limits. A registration is kept in memory while the node stays connected; a node already registered does not count twice against `capacity`. The relay forwards `/n/<AID>` and everything under it, any method, opening one stream per request; it answers `502` when the stream cannot be opened. A node behind relays is started with `--relay <multiaddr>/p2p/<PeerId>` (repeat): those relays are fixed by the operator. With `--behind-relays` the node also chooses relays at random from the current directory entries that declare `relay` until it has 2, preferring one whose address range (IPv4 /16, IPv6 /32) none of its relays is in; it dials the entry's first non-circuit address, tries at most 4 a minute, and leaves a relay that fails or answers `relay_full` aside for an hour. A lost relay is replaced in the next round. Every minute it reserves a circuit and registers with each relay it is not registered with (up to 5 tries of `relay-register`, 1 s apart); its entry then declares only the circuit addresses and its read URLs plus those of the relays, and is renewed whenever a relay is gained or lost. It only accepts relay streams from its registered relays, strips `/n/<own AID>` from the path and takes the client address from `Forwarded`.

#### Archive Node

Specification: [node, 3.2, 2.5 and 6.9](/v2026-12-beta/node/), [interface, 6](/v2026-12-beta/interface/).

Enabled with `almena run --archive` and a `--read-url` (where it answers searches); it cannot be combined with another function. It keeps its copy in the custody store and never hands it over in the hourly maintenance. A minute after starting, and then every hour, it asks every current node in the directory for its inventory and fetches with `get` every key it lacks or whose hash differs; each item goes through the same checks as a publication (KEL first-seen and duplicity included) and keeps the custodians' acknowledgements and the `duplicity` that came with it. Every node answers `inventory` (signed message, checked like any other) with its non-expired custody keys in key order. The search reads the directory entries in custody on each request (no separate index yet), matching every word of `q` in the folded (lower case, common Latin accents removed) `legal_name`, `trade_name`, `domain`, `sector` and `country`; an empty `q` answers `400`. Other nodes forward a search over HTTPS to the first read URL of a random Archive Node (15 s) and answer `not_found` on any failure.

### The entity node

#### Binding and keys

Specification: [node, 4](/v2026-12-beta/node/), [network, 6.4](/v2026-12-beta/framework/network/).

Everything of the entity lives in `entity/` in the data directory. `almena entity code` issues the binding code; only its SHA-256 is kept (`entity/binding.json`, mode 0600), a new code replaces an unused one, and codes do not expire. Protected key storage is the Mac's **Secure Enclave** through CryptoKit (macOS 26 or later), reached through a Swift bridge (`swift/Enclave.swift`, built by `build.rs`): a composite signing key is an enclave ML-DSA-65 key plus an enclave P-256 signing key, and the hybrid encryption key is an enclave ML-KEM-768 key plus an enclave P-256 key-agreement key; the composite representative and the KEM combiner are computed outside, over what the enclave returns. The node keeps only the enclave's opaque blobs (`entity/keys/`), usable on that Mac alone, so the keys cannot be recovered elsewhere: a lost node is replaced as the spec says, removing its keys with M of N. All signing keys (issuing, record, holder) are composite. Builds without `swiftc` (tests, other systems) fall back to software keys, which are not protected key storage and are reported as such. Each key records the storage it was made in and is always used through it, so software keys still open in a build with the enclave.

#### Entity store and collection

Specification: [network, 6.4 and 6.4.1](/v2026-12-beta/framework/network/).

The node is its own entity store: `entity/store/`, one file per record (named by the SHA-256 of its id), AES-256-GCM with a random nonce and the collection and file name as AAD; the 32-byte store key is sealed with HPKE to the node's entity encryption key (`store.key`), so only this node's Secure Enclave recovers it. While bound, `almena run` reads the entity's current configuration every 60 s, finds its own encryption and holder keys in it, opens the entity's mailbox at each configured mediator (Coordinate Mediation with proof of work, the did:keri as recipient), signs its requests with its `#holder-<n>` key, picks messages up 50 at a time and stores each decrypted message under its attachment id (an id already stored is not stored again). Each stored message notes the node that took it (`by`). The entity's only bound node confirms (deletes) what it stores; with several, a node confirms only the messages whose copy came from another node through replication, so a message leaves the mailbox once it is on two nodes. While another node is down, the first 10 messages it has not taken hold the mailbox's delivery. A message it cannot decrypt is stored with the error, so it is not picked up forever. HTTPS client: HTTP/1.1 over rustls with Web PKI roots.

#### Activity records and audit anchor

Specification: [network, 7](/v2026-12-beta/framework/network/).

Each entity node writes its own chain, signed with its `#record-<n>` key (composite). A record is kept in the entity store (`records`) before the chain head moves, and republished every minute until the network acknowledges it. The salt and details of each record stay in the store (`salts`) until erased. The internal audit log is an append-only chain in the store: entries `{seq, prev, time, action, actor, details, approval}`, hash = SHA-256 of the JCS text in CESR, `actor` the manager key or `node`; the node logs `node.bound` itself the first time. It anchors the log (`audit.anchored` with `audit_seq` and `audit_hash`) when there is no anchor yet, 24 h after the last one and after any change in the entity's KEL, checked every minute.

#### Management channel

Specification: [interface, 10](/v2026-12-beta/interface/).

The routes under `/1.0/manage/` are served by the same gateway as the read routes. `session_key` and `reply_key` in the body that opens a session are public JWKs (`EC` P-256 and `AKP` `ALM-MLKEM768-P256`). A request's `@target-uri` must be one of the declared read URLs plus the path and query (or, with none declared, `https://` or `http://` plus `Host`). Sessions live in memory (a restart ends them), keyed by the `did:key` of the session key, at most 64 at once; a key that already has a session cannot open another. Creation mode spends the binding code (an invalid one answers `nonce_invalid`, a bound node `request_rejected`). Manager mode takes `presentations` and `nonce`: the node uses the presentation its entity issued (issuer key from the configuration in force at its `iat`), refuses it if revoked in its status lists (those of the other nodes arrive by replication), checks the Key Binding JWT (`aud` the session `did:key`, `nonce` the body's, `iat` within 5 minutes) and maps `manager_key` to the current KEL (directly or through `next_digest`). Each nonce opens one session (remembered for 10 minutes). With a `session.open` rule the session waits (202) for that operation. Opening and closing manager sessions are logged in the audit log (`session.opened`, `session.closed` with `by` `console` or `wallet`); `session-end` from the wallet ends a session only if it was opened with a credential issued over that relationship. Recovery mode needs a node bound to an entity whose KEL has a backup key; its session reads only `GET /1.0/manage/entity` and its own operations, prepares only `kel.recover` and is logged as `session.opened` with actor `recover`. Prepared operations live in memory and belong to the session that prepared them; approval requests expire after 1 hour (provisional). Status codes: 401 for `unauthorized` and `invalid_signature`, 403 `request_rejected`, 404 `not_found`, 429 `rate_limited`, 400 otherwise. Collections: `requests` are the stored DIDComm messages (state `received`, or `unreadable` when they could not be decrypted), `records` carry the record JWS with its salt and details (state `published` or `pending`), `audit` the log entries (state `logged`), `forms` every form version published, by hash (state `active` or `inactive`, object `{code, version, jws}`); `relationships` and `credentials` are empty until those collections are exposed. Inactivity timeout 15 minutes and 100 items per page, provisional values in `params`. `GET /1.0/manage/events` follows the store's change feed, so changes replicated from the entity's other nodes are told too; an open socket does not keep its session alive. It pings every 30 seconds and checks every 5 seconds that its session is still open, not waiting for approval and still using it (provisional values in `params`).

#### Entity sign-up

Specification: [client, entity sign-up](/v2026-12-beta/client/), [interface, 10.3](/v2026-12-beta/interface/).

In a creation-mode session, `entity.create` makes the node generate its four daily-use keys (or reuse those it already has while unbound), take each mediator's `endpoint_sig` from its current entry, and prepare the inception (`kt` 1, `nt` `["1","1"]` over the manager's next key and the backup key), the first configuration (version 1, `n` 0 for each key, no approval rules) and the `ixn` that seals it. When the founding manager's approval arrives, it checks the JWS and the two indexed signatures, binds itself, opens the entity store, logs `entity.create` in the audit log with the approval and its request, and publishes the KEL and the configuration. Until both are acknowledged it keeps them in `entity/sign-up.json` (public data) and retries every minute.

In a recovery-mode session, `kel.recover` checks that `backup_key` is the key the KEL's last next digest commits to, that the keys to remove are signers, and that the new manager key and the two new digests are new; it prepares the rotation of [interface, 10.3](/v2026-12-beta/interface/) and answers with the `approval-request`. The approval arrives at `POST …/operations/{id}/approvals` with `backup_signature`: the node checks the JWS, the new manager's `event_signature` and the backup key's signature (each at its key's index in `k`), keeps the new KEL in `published/entity`, as `config.update` does, and the operation, done, in `operations` with the keys removed in `revoke`, and logs `kel.recover` in the audit log with the new manager's key as actor. The service round publishes it and, until the network has it, uses the signed KEL to answer the new manager's credential `request` (matched by `manager_key`); the credentials of the keys removed are revoked.

#### Credentials and revocation lists

Specification: [protocols](/v2026-12-beta/protocols/), [network, 6.4.3](/v2026-12-beta/framework/network/).

SD-JWT VC (`typ` `dc+sd-jwt`, SHA-256 digests sorted in `_sd`, only top-level claims selectively disclosable), signed with the node's composite issuing key and `kid` `<did>#issuing-<n>`; Key Binding JWT with `typ` `kb+jwt`, `iat`, `aud`, `nonce` and `sd_hash`. Revocation lists use 1 bit per credential and 131,072 entries per list; each credential takes a random free entry, and a new list starts when the current one is half full. The list JWT has `exp` 24 h after `iat` and `ttl` 1 h (provisional). Allocation and statuses are kept in the entity store (`status`). zlib via `miniz_oxide`.

#### Relationships and manager credentials

Specification: [protocols](/v2026-12-beta/protocols/).

Every minute, after collecting, the node checks the signature of each new message against the sender's did:peer:4 (long form in the first message, then the stored relationship). A `request` with `manager` is answered by the node itself: the first message creates the relationship (`relationships`, with its `relationship.created` record), and the node issues the manager credential (single copy, `holder_key_storage` `hardware` required) with its `credential.issued` record, or answers a problem report that carries the relationship receipt. A `request` whose `manager` carries `code` (an invitee) needs an open, unexpired invitation, a key not yet in the KEL and a `next` digest; the node spends the invitation, answers an `ack` (`urn:almena:msg:exchange:1.0:ack`, with the relationship receipt if it was just created; message state `accepted`) and prepares the `kel.rotate` that adds the key, owned by the manager who created the invitation. The manager credential is issued over that relationship, with the invitee's `next` as `next_digest`, once the rotation is signed. A `request` with a form and a `cancel` follow [form requests, responses and the counter](#form-requests-responses-and-the-counter); any other message waits for the console as `pending`. Replies are signed with `#holder-<n>`, encrypted for the relationship's `keyAgreement` key and forwarded through the person's mediator, whose URI must be the one its entry signs. The `ref` in the details of `credential.issued` is `{uri, idx}` of the status list entry; the `issue` body carries `credentials`, `issuance` (the issuance reference) and `receipts`. Revocation lists are published when they change and when half their validity has passed.

#### Form requests, responses and the counter

Specification: [protocols, exchange](/v2026-12-beta/protocols/), [interface, 10.3](/v2026-12-beta/interface/).

Every form version published is kept by hash in `forms`, so requests made with an older version are still answered. A person without a relationship is kept in `peers` (long did:peer:4 and mailbox) until the final response, which creates the relationship. One request per thread: a complete request replaces the one that waited for presentations (state `replaced`). Attachments are checked against the form before anything else is answered: each attachment field's value names one attachment of the body, whose bytes are in a format the field takes (the declared `media_type` must match them), whose `byte_count` is its length and whose size is within `max_size`; an attachment no field names, or any of these failing, is refused with `invalid_format`. Any node refuses to keep a form whose attachment fields lack formats of the closed list or a `max_size`, or add up to more than 700 KiB. The node answers on its own: a protocol error is a problem report (state `refused`); a form or path that asks for credentials and came without presentations gets a `presentation-request` with a random 16-byte nonce valid 10 minutes, kept in `nonces` by thread (state `waiting`); otherwise an `ack` (state `pending`, with the disclosed claims of each presentation in `verified`). A presentation is checked with the issuer's `#issuing-<n>` key at its `iat`, its `exp`, a Key Binding JWT whose `aud` is the entity's did:keri and `nonce` the thread's (a token whose `cnf.kid` is this entity goes without one); a holder key (`cnf.jwk`) is ES256 or composite `ALM-MLDSA65-ES256` (`kty` `AKP`), and the Key Binding JWT is checked with its algorithm, and its revocation list (own lists from the store, others read from the network and checked with the issuer's configuration); a list that cannot be read refuses it with `not_found`. DCQL coverage only checks `meta.vct_values` per credential query or per required `credential_sets` option; claim paths are not matched yet. `request.respond` issues 10 copies with one status entry, each bound to one holder key in order, with `holder_key_storage` and `exp` disclosed and every claim of `claims` behind a disclosure; the store keeps the claims for `refill`, which reissues 10 copies with the same status entry, `exp` and claims (new `iat`), only over the relationship where it was issued and only for credentials issued with a form (a manager credential answers `not_found`). `counter.contact` needs a `link` that has not expired and an active form; the `presentation-request` is addressed to the QR's `did:key`, encrypted with `ECDH-ES+A256KW` (`kid` `<did:key>#<multibase>`) and forwarded with `next` set to that `did:key` through the QR's mediator; the operation's `result` is `{thid}`.

#### Closing a relationship and changing its mailbox

Specification: [protocols, simple messages 3 and 4](/v2026-12-beta/protocols/).

The node answers a person's `close` and `mailbox-change` itself, in the round that collects them; on an unknown relationship the message is `rejected`. `close`: with `revoke`, every credential issued over the relationship and not yet revoked is revoked (status list entry, `credential.revoked` record with `{parties, ref}`); then the `relationship.ended` record with `{parties, thid}`; an `ack` with `receipts` (those of the revocations and of `relationship.ended`) goes to the relationship's mailbox; with `erase`, the salts whose `details.parties` include the person's did:peer:4 are deleted (the records stay, unprovable); the relationship leaves `relationships` for `ended-relationships` (`{created, ended, by, erased, revoked}`), so a later first message from the same did:peer:4 opens a new relationship. With `revoke`, the token permissions granted over the relationship are revoked too ([authorization tokens](#authorization-tokens)). `mailbox-change`: `mailbox.uri` must be the `didcomm_url` the named mediator signs in the directory, or the message is `rejected`; without `from`, or with a `from` already past, the mailbox changes at once; otherwise it is kept as `mailbox_change {mailbox, from}` and applied by the first round after `from`.

#### Authorization tokens

Specification: [protocols, authorization token](/v2026-12-beta/protocols/), [interface, 10.3](/v2026-12-beta/interface/).

**As the bank.** A person's `token-request` is answered in the round that collects it, with no manager approving it: the merchant must be a did:keri other than the entity's own whose configuration resolves, `credential` an issuance of this entity over the same relationship (not a manager credential) that is not revoked, and `until`, if present, a future date (`YYYY-MM-DD`, the permission ends at the end of that day UTC) or RFC 3339 time; otherwise a problem report (`invalid_format`, `not_found` or `credential_revoked`). The permission is kept in `token-permissions` under a random reference, with the person, the merchant, the credential and `until`; each token has its own status list entry and a random `ref` (`{iss, iat, exp, vct, cnf: {kid: <merchant>}, ref, status}`, no disclosures), lasts 30 days, never past `until`, and is answered with an `issue` carrying `credentials`, `permission` and the receipt of `token.issued` (`{parties, ref: <token ref>, thid}`). Revoking a permission, from the person (`token-revoke`, answered with an `ack` that carries `permission` and the receipts), from a manager (`credential.revoke` with `permission`, which sends a `revoke-notice` with `permission`) or by `close` with `revoke`, revokes every token of it in the status list and writes `token.revoked` with `{parties, ref: <permission>}`. Messages from an entity (`from` a did:keri) are checked against the sender's `#holder-<n>` key current at `created_time`; the first `token-renew` or `token-redeem` opens the relationship between entities, with `relationship.created` in the first answer. `token-renew` gets a new token while the permission is in force, `credential_revoked` otherwise. `token-redeem` is answered with a `result` and the receipt of `token.redeemed` (`{parties, ref, thid}`), or `request_rejected`; each message id is kept in `token-charges`, and a repeated id is dropped without an answer. Executing the payment is outside the node.

**As the merchant.** A token received in a form `request` (its `cnf.kid` is the entity) is checked like any presentation without the Key Binding JWT and kept in `tokens` (state `held`), together with the bank. Each service round renews, through the bank's mediators, every token with less than 7 days left, at most once an hour, and marks `expired` one 30 days past its expiry. `token.redeem` sends the charge and keeps it in the token's `redeems` (`sent`, then `done` or `rejected` with the bank's receipts); a `credential_revoked` answer to a renewal marks the token `revoked`. Messages to another entity are encrypted for every `#enc-<node>` key of its configuration and given to its mediators, as for a person.

#### Incidents

Specification: [incidents, 2 and 6](/v2026-12-beta/framework/incidents/), [protocols](/v2026-12-beta/protocols/), [interface, 6 and 10.3](/v2026-12-beta/interface/).

Each issuance in `credentials` and each token in `token-permissions` keeps `kid`, the issuing key that signed its copies; a refill updates it. `incident.publish` leaves `reissue` out of the notice and, when it is `true`, keeps a job in `incident-reissue` under the notice's hash. In each round, once the network has acknowledged the notice, the node assigned that hash sends, once, an `incident-notice` `{notice, issuances}` to each open relationship with credentials that are not revoked, not expired and not manager credentials, whose `kid` names one of the notice's `keys` (compared by `<use>-<n>`; an issuance without `kid` counts as signed with a compromised key), and `{notice, tokens}` to each merchant whose newest token of a permission in force was signed that way, with the `ref` of each token. The job keeps how many relationships and merchants got one. As the merchant, a bank's `incident-notice` marks the listed tokens it holds from that bank, and the next round renews them with `token-renew` whatever is left of them. The gateway serves the notices at `GET /1.0/incidents/{hash}`.

#### Approvals

Specification: [protocols, entity management](/v2026-12-beta/protocols/), [interface, 10.3](/v2026-12-beta/interface/).

Operations prepared in a manager session are kept in the store's `operations` collection (they survive a restart). In each service round (every minute) the node sends each `approval-request` once to the relationships of the current managers that the rule allows, taken from the manager credentials it issued and has not revoked (a manager is matched to the current KEL by `manager_key` or by `next_digest`). The message's `thid` is the `approval_id`; an `approval` counts only if it comes over the relationship of the manager whose key signs it, once per manager. A failed execution leaves the operation `failed`. Operations executed so far: `session.open`, `credential.revoke`, `kel.rotate` and `manager.remove` (two rounds: the second `approval-request` has `approval_id` `<id>.2` and goes to those who took part; `kel.rotate` content is `{remove, add: [{key, next}], kt, backup}` with `kt` a count and `backup` absent (kept), a new digest (replaced) or `null` (removed), `manager.remove` the key; the managers are the KEL's signers (the keys of `k` without the trailing weight-`"0"` keys, which the rotation drops) and the KEL has one next digest per signer, plus the backup digest last if it has one; the new `nt` gives `1/kt` to each manager's next key and `1` to the backup; a removed manager's credentials are revoked once the event is signed; once the event is signed, each manager who revealed a key in the first round gets a new manager credential for it (same holder key, read from the previous credential's `cnf`; new thread), and issuing any manager credential over a relationship revokes the earlier ones there, with their `credential.revoked` receipts in the same `issue`), `config.update` (approving it requires the `event_signature` over the interaction event; the new KEL and configurations are kept in `published/entity` until the network acknowledges both), `request.respond` and `counter.contact` ([form requests, responses and the counter](#form-requests-responses-and-the-counter)), `manager.invite` (content `{name?, role?}`, approval-flow rule; once approved the operation's view carries `result.link`, the `almena://invite` link whose `manager` parameter is a random 16-byte code, base64url; the store keeps only its SHA-256 in `invites`, open for 7 days and spent by the first request that uses it), `directory.update`, `form.publish`, `form.withdraw`, `vct.publish` and `incident.publish` (`credential.revoke`: status list, `credential.revoked` record with `{parties, ref}` and a `revoke-notice` with `issuance`, `reason` and `receipts`; with `permission`, the token permission, as in [authorization tokens](#authorization-tokens)), `token.redeem` (`{token, amount, concept}`, result `{thid}`); the others answer `request_rejected`. Published entity data is signed with this node's issuing key and kept in the store's `published` collection (`directory`, `form:<code>`, `vct:<vct>`, `incident:<hash>`); each service round publishes what has no acknowledgement yet. The node checks each document with the same validator any node uses before keeping it. Done operations go to the audit log with the request and every approval JWS.

#### Several bound nodes

Specification: [network, 6.4.1](/v2026-12-beta/framework/network/), [node, 6.7](/v2026-12-beta/node/), [interface, 10.3](/v2026-12-beta/interface/).

The nodes of an entity talk over the libp2p stream protocol `/almena/entity/1.0.0`, apart from the network protocols: one request and one answer per stream, each a frame of a 4-byte big-endian length (at most 16 MiB) and a compact JWE (`ALM-MLKEM768-P256`) of a compact JWS, 30 s at most. `config.update` with `bind {node, code}`: the entity node finds the node's entry in the directory, dials its addresses and sends `{type: "bind", entity, from, node, code, iat}` signed with its `#holder-<n>` key and encrypted for the node's `management_key`. The node accepts it only from a node listed in the entity's configuration with that holder key, within 5 minutes of `iat`, while it is not bound, and with its pending binding code (spent whatever the outcome); it then generates a fresh set of daily-use keys and answers `{type: "bound", entity, node, keys: {encryption, issuing, record, holder}}` signed with its new holder key and encrypted for the sender's encryption key; a refusal is unsigned JSON `{type: "error", code}` (`invalid_format`, `request_rejected`, `nonce_invalid`). The code is not kept in the operation. The new configuration adds the node to `nodes` and its keys with the next free `n` of each use; `unbind` removes the node and its keys and is refused if no node would remain. A joining node binds itself in its next round once the configuration in force lists it, and gives up after 24 h. A bound node remembers the last version that listed it; when a later version leaves it out it unbinds itself and moves everything it kept for the entity (keys, store, records) to `entity/retired/<AID>-<seconds>/`.

#### Store replication and message assignment

Specification: [network, 6.4.1](/v2026-12-beta/framework/network/), [node, 6.7](/v2026-12-beta/node/).

Every record of the entity store carries the time of its last change (milliseconds) and a local change number; a deletion leaves a mark. The store keeps a change feed (`store/changes/<number>`, encrypted like the records) and an epoch (random, `store/seq`) that changes when the store starts again. Each round, a node with others in the configuration asks each of them, over `/almena/entity/1.0.0`, for `{type: "changes", entity, from, node, epoch, since, iat}` (signed with its holder key, encrypted for the other's encryption key); the answer `{type: "changes", entity, node, epoch, changes, last, more}` carries up to 200 changes or 8 MiB, at most 20 pages per node and round, and the node keeps its cursor per node in `entity/cursors.json` (another epoch starts from 0). The later change wins (by time, then by the SHA-256 of the value); revocation lists merge their revoked and allocated entries. What a node writes on its own chain (`meta`, `records`, `salts`, `audit`) stays its own: the others keep a copy in `<collection>-of` under `<AID>:<id>`. Each node keeps its own audit log and anchors it in its own record chain; the `audit` collection shows every node's entries by time (others' with id `<AID>:<seq>`). A thread (`thid`, or the message id) is handled by the live node (this one, or one with a current directory entry) with the highest SHA-256 of `<thread> 0x00 <AID>`; operations use their `approval_id`, where their approvals arrive. Before handling a message the node marks it `taken {by, at}`; a message taken by another node is left to it for 10 minutes.
## Order of work

1. The base node, then the protocol between nodes. Done.
2. The complementary functions. Done: Mediator, Push, Relay and Archive ([complementary functions](#complementary-functions)).
3. The entity node. Done ([the entity node](#the-entity-node)).

## Languages

- **English is the default language; Spanish is the second.** Every text the CLI and TUI show to the operator goes through `src/i18n/`; nothing is hardcoded in one language. The language comes from `--lang`, `ALMENA_LANG` or the system locale, falling back to English.
- Protocol messages, error codes, API responses, configuration keys and machine logs are never translated.
- Code, identifiers, comments and docs are in English.

## Conformance

- Every requirement we implement is covered by tests that link to the specification section they check.
- We aim to pass the public conformance test suite for nodes and, once stable, to request a conformance credential for a specific version of this implementation ([conformance](/v2026-12-beta/framework/conformance/)).
- When published in the specification's implementations catalogue, the entry will declare `kind: node`, `platforms: [macOS]` and `specVersion: "2026-12-beta"`.

## Deviations and open decisions

1. **Post-quantum keys in the Secure Enclave.** Resolved: CryptoKit keeps ML-DSA-65 and ML-KEM-768 keys in the Secure Enclave on macOS 26 or later, so the entity node's keys live there ([binding and keys](#binding-and-keys)). The node's own keys are software keys ([node key storage](#node-key-storage)).
2. **First complementary function.** Resolved: the Mediator Node came first, followed by Push, Relay and Archive; all four are implemented.
