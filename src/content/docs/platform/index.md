---
title: "Almena ID platform"
description: "Our implementation of the Almena ID specification: components, status and how they relate."
sidebar:
  order: 0
  label: "Overview"
---

The **Almena ID platform** is our own implementation of the [Almena ID specification](/latest/). These pages document how it is built and which decisions it takes. They do not define anything: requirements, protocols, formats and parameters live only in the specification, and when the two differ, the specification prevails. Like any other implementation, the platform has no privilege over others ([vision](/latest/framework/vision/)).

## Components

| Component | Identifier | Role in the specification | Platforms | Status |
|---|---|---|---|---|
| [Node](node/) | `id.almena.node` | Node | macOS 27, Apple Silicon | Early development |
| [Wallet](wallet/) | `id.almena.wallet` | Client, wallet role | iOS 27, macOS 27 (Apple Silicon) | Early development |

The **entity console**, the other client the specification defines, does not have an implementation yet.

## Target version

Every component pins **v2026-12-beta** of the specification. It does not follow `latest` automatically: moving to a newer version is a deliberate change, reviewed against every implementation decision.

## How the components relate

The wallet and the node only know each other through the [node–client interface](/v2026-12-beta/interface/): the wallet keeps its mailboxes on Mediator Nodes and reads the network through the `/1.0/…` routes of any node. Neither component depends on the other being ours: our wallet works with any conformant node, and our node serves any conformant client.

## Common rules

- **Languages.** English is the default language and Spanish the second. Every text shown to a user goes through a translation layer. Code, identifiers, comments, logs and protocol messages are in English and are never translated.
- **Conformance.** Every requirement implemented is covered by tests that link to the section of the specification they check. Each component aims to pass the public conformance suite and, once stable, to request a conformance credential ([conformance](/v2026-12-beta/framework/conformance/)).
- **Apple first.** The first targets are Apple platforms on their latest major version, Apple Silicon only. The code stays portable so that other platforms can follow.
- **License.** Apache License 2.0.
