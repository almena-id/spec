---
title: "Governance"
sidebar:
  order: 13
---

Who decides about the specification, Almena Trust and the conformance suite, and how. In v2026-12-beta governance is deliberately simple; it is a central point accepted for simplicity, and each section states its exit path (P4).

## 1. Who decides the specification

1. **For now, the Almena project**, through its lead maintainer, with the specification in a public repository.
2. **Anyone can propose** a change, by opening an issue or a change request in the repository.
3. Proposals are **discussed in the open**, and each decision is written down with its reason.
4. **Exit path.** When there are several independent implementations and active entities, decisions move to a committee or a foundation with representation of implementers, entities and node operators.

## 2. How the specification changes

1. Versions are named `vYYYY-MM`, and a published version is not modified ([conventions, 4.1](../conventions.md)).
2. Identifiers are never reused ([registries, 1](registries.md)).
3. **Support.** Each version states until when the previous one is maintained, **at least 12 months** after the new one is published, so that wallets and nodes have time to update.

## 3. Licence

1. The specification and everything in its repository (text and code) are published under the **Apache License 2.0**.
2. Anyone can implement it **without asking permission** and without paying anything.

## 4. Almena Trust

1. It is operated by the Almena project as **one more entity**, with its own managers and joint approval by several of them (M of N).
2. Its **criteria** for verifying an entity are public and versioned.
3. Each revocation of an identity credential can be **justified** with those criteria.
4. **Exit path.** Other verification entities, recognized from Almena Trust, as [vision](vision.md) already foresees.

## 5. Conformance suite

The Almena project maintains it, it is open, and its changes follow the same versions as the specification ([conformance tests](conformance-tests.md)).

## 6. Open questions

None for now.
