---
title: "Almena ID"
sidebar:
  order: 0
  label: "Introduction"
---

Almena is a decentralized, open-source platform, initially for identity, that allows data to be exchanged through verifiable credentials without it being replicated in third parties' systems. Its purpose is for its members to work by exchanging as little data as possible, or by making it visible and usable only by whoever is authorized. Its foundational principles are traceability, anonymity, security and verifying without exposing the data.

**Almena ID** is the name of the platform and of its specifications; "Almena" alone is its short form (Almena Trust, the Almena network). The specifications form its public standard and contain no code. Implementations are developed separately. The goal of the specifications is that anyone can build a compatible component (a node, a wallet or an entity console) by reading these documents alone.

> Status: v2026-12-beta proposal: complete and open for review; numeric values are provisional until the performance tests.

## Platform elements

| Element | What it is | Specification |
|---|---|---|
| **Node** | The element on which the network lives. | [`node/`](node/) |
| **Client** | The elements that let users interact with the network: the wallet (mobile, for persons) and the entity console (desktop, for entities). | [`client/`](client/) |
| **Node–client interface** | The transport both share (mailbox and message collection) and the management interface of the entity console. It is the only thing one side needs to know about the other. | [`interface/`](interface/) |
| **Protocols** | The messages between participants: exchange, authorization token, record receipts. | [`protocols/`](protocols/) |
| **Cryptography** | The algorithms, encryption, signatures and key derivation that every component uses, including the transition to post-quantum cryptography. | [`cryptography/`](cryptography/) |

Whoever implements a client only needs to read `framework/`, `cryptography/`, `interface/`, `protocols/` and `client/`. Whoever implements a node only needs `framework/`, `cryptography/`, `interface/` and `node/` (which includes the protocol between nodes), plus `protocols/` if the node is configured as an entity node.

## Repository structure

```
framework/ What is common to everything: vision, principles, network, conformance,
           glossary, use cases, registries, threat model, incidents, regulation,
           person life cycle, governance and references
interface/ Transport between node and client
protocols/ Messages between participants (persons and entities)
cryptography/ Algorithms, encryption, signatures and key inventory
node/ Node specification, including the protocol between nodes
client/ Client specification
conventions.md How the specifications are written, versioned and translated
```

## Where to start

1. [Vision and scope](framework/vision.md)
2. [Principles](framework/principles.md)
3. [Glossary](framework/glossary.md)
4. [The network](framework/network.md)
5. [Conformance and verification](framework/conformance.md) and its [list of tests](framework/conformance-tests.md)
6. [Reference use cases](framework/use-cases.md)
7. [Cryptography](cryptography/index.md) and its [key inventory](cryptography/keys.md) (informative annex)
8. [Registries](framework/registries.md) of identifiers
9. [Threat model](framework/threat-model.md) and [key compromise and incidents](framework/incidents.md)
10. [Regulatory frictions](framework/regulation.md)
11. [Person life cycle](framework/person-lifecycle.md)
12. [Governance](framework/governance.md)
13. [References](framework/references.md)
14. [Conventions](conventions.md)
