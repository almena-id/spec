---
title: "Node"
description: "almena: the Almena ID node for macOS, with a command-line and terminal interface."
sidebar:
  order: 1
---

The `almena` binary (`id.almena.node`) is the node of the Almena ID platform. It implements the [node specification](/v2026-12-beta/node/) of v2026-12-beta.

> **Status:** early development, before the first release. The binary has its command-line and terminal interfaces; the node itself lands as the implementation of the specification progresses.

## Form

A single Rust binary (edition 2024, Rust 1.88 or newer) with two ways to operate it:

- a **CLI** built with clap, for scripting and automation;
- a **TUI** built with ratatui, for interactive use, with sections for status, identity, peers and settings.

```sh
almena                 # open the terminal UI (default)
almena info            # print version and language
almena --lang es info  # use Spanish
almena init            # first start: create the node identity
almena run             # run the node (QUIC and TCP on port 4710)
almena clock           # synchronize once with NTS and show the result
almena identity        # show AID, PeerId, KEL and keys
almena identity rotate # rotate the AID's key (AID and PeerId stay)
almena identity export FILE  # export, encrypted with a passphrase
almena identity import FILE  # recover an exported identity
```

The identity lives in the data directory, by default `~/Library/Application Support/id.almena.node`.

The language comes from `--lang`, then `ALMENA_LANG`, then the system locale, falling back to English.

## Platform

| Platform | Minimum version | Architecture |
|---|---|---|
| macOS | macOS 27 | Apple Silicon only (`aarch64-apple-darwin`) |

Linux, Windows and containers are out of scope for now. macOS-only APIs stay in isolated modules, because Linux servers are a likely next target. It runs in the background as a launchd user agent.

## Meeting the specification on a Mac

| Concern | Decision |
|---|---|
| Availability ([network](/v2026-12-beta/framework/network/)) | `almena service install` runs the node as a user LaunchAgent: it starts at login, launchd starts it again after a failure, and it logs to `logs/node.log` in the data directory. While it runs, the node keeps the Mac from idle sleep with `caffeinate`. |
| Resources ([network](/v2026-12-beta/framework/network/)) | The node does not start below the minimums, or if the free disk plus what custody uses is below the declared disk; it checks again every hour. The operator declares the upload. |
| Operation | `almena status` and the TUI read the running node's status from a local socket in its data directory, readable only by its owner. |
| Identity recovery ([node, 2.1](/v2026-12-beta/node/)) | An imported identity starts only after reading its last heartbeat from the network and finding it older than 24 h. A node that sees a newer heartbeat signed with its own identity stops. |
| Reachability ([network](/v2026-12-beta/framework/network/)) | Macs behind NAT use relays as the specification describes; direct exposure is optional configuration. |
| Clock ([node](/v2026-12-beta/node/)) | macOS's time service is not enough for the clock requirements, so the node runs its own NTS client against at least three servers of different operators. It keeps its own time as the system time plus the median offset of the servers that agree, and never changes the system clock (`almena clock` shows each server and the result). |
| Node keys ([key inventory](/v2026-12-beta/cryptography/keys/)) | Software keys, so the owner can recover the identity with its files ([network, 6.2.1](/v2026-12-beta/framework/network/)): encrypted with AES-256-GCM under a key held in the macOS Keychain, and exportable encrypted with a passphrase. |
| Entity keys ([key inventory](/v2026-12-beta/cryptography/keys/)) | Secure Enclave through the Keychain where the algorithm allows it; decided when the entity node is built. |
| KERI ([cryptography](/v2026-12-beta/cryptography/)) | Own minimal implementation of the subset the specification uses, with weighted thresholds and the backup key kept in reserve, tested against keripy vectors. |
| Composite signatures ([cryptography](/v2026-12-beta/cryptography/)) | `ALM-MLDSA65-ES256` as in RFC 10073, tested against the vectors of its authors. |
| Networking ([node](/v2026-12-beta/node/)) | rust-libp2p with QUIC v1 and TCP + TLS 1.3 + yamux, with hybrid key agreement. `almena run` listens by default on port 4710 (UDP and TCP). |
| Directory, heartbeats and entry ([node, 2.3 and 6](/v2026-12-beta/node/)) | The running node downloads the node directory from its neighbours, publishes its entry and a heartbeat every minute, and checks its clock against its neighbours. The entry declares the disk and upload the operator contributes (`--disk-gb`, `--upload-mbps`). |
| Custody ([node, 2.6](/v2026-12-beta/node/)) | The node keeps the heartbeats, node entries, evidence and KELs it is custodian of in `custody/` in its data directory, so custody survives restarts. Every hour it hands copies to new custodians and replaces silent ones; once a day it challenges other custodians. |
| Gateway ([node, 2.5](/v2026-12-beta/node/), [interface, 6](/v2026-12-beta/interface/)) | Every node serves the read routes and `POST /1.0/records`, by default on port 4711: over HTTPS with the certificate the operator gives it (`--tls-cert`, `--tls-key`), or over plain HTTP behind a proxy or relay that ends TLS. The operator declares the public URL with `--read-url`. |
| Mediator Node ([node, 3.1](/v2026-12-beta/node/), [interface, 2 to 5](/v2026-12-beta/interface/)) | `almena run --mediator` turns the node into a Mediator Node: it hosts DIDComm mailboxes at its public URL over HTTPS and WebSocket, asks for a proof of work to open one, keeps an uncollected message 30 days and deletes it once its recipient confirms it. It cannot read the messages. |
| Push notices ([interface, 7](/v2026-12-beta/interface/)) | When a wallet has given its mailbox a push URL, each new message sends an empty notice there, signed with the node's key (VAPID), at most one per minute per mailbox. A URL the push service reports as gone is removed. |
| Entity node: binding and keys ([node, 4](/v2026-12-beta/node/), [network, 6.4](/v2026-12-beta/framework/network/)) | `almena entity code` gives the operator a one-time binding code, their consent to bind the node to one entity; `almena entity` shows the binding and the keys. The entity's encryption, issuing, record and holder keys are generated and used inside the Mac's Secure Enclave (macOS 26 or later), so they never leave it. |
| Entity store and message collection ([network, 6.4 and 6.4.1](/v2026-12-beta/framework/network/)) | Once bound, the node picks up the entity's messages from its mediators every minute, decrypts them with its own key and keeps them in the entity store, on the node itself, encrypted at rest with a key that only its Secure Enclave can recover. It deletes them from the mailbox once stored if it is the entity's only node; coordination between several entity nodes is not available yet. |
| Management channel ([interface, 10](/v2026-12-beta/interface/)) | The entity console reaches the node through the routes under `/1.0/manage/` on the same port as the read routes. Every request is signed with the console's session key and every body is encrypted end to end, so a relay or proxy in front cannot read them. Sessions end after 15 minutes without requests and when the node restarts. Available now: opening a session in creation mode with the node's binding code, reading the entity's state and store, creating the entity (the node prepares its first KEL events and configuration, and publishes them once the founding manager approves from their wallet) and closing the session. Manager sign-in, recovery and the other operations come later. |
| Entity data ([network, 6.4.2, 6.4.3 and 7.1](/v2026-12-beta/framework/network/)) | Before keeping entity data, the node resolves the entity's KEL and sealed configurations from the network and checks the signature with the key that applied at the data's time. It keeps every distinct record of a record position, accepts late records and marks them, drops records once they expire, and never keeps custody of data of an entity it is an entity node of. |

All specification parameters live in a single configuration module, so that a change of specification version does not touch the logic.

## Order of work

1. The base node, then the protocol between nodes.
2. One complementary function (not decided yet).
3. The entity node.

## Open decisions

1. **Post-quantum keys in the Secure Enclave.** Whether the algorithms the specification asks for can be kept in the Secure Enclave is to be confirmed before implementing the entity node's key storage. The node's own keys are software keys.
2. **First complementary function.** Not decided yet.
