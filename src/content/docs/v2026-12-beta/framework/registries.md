---
title: "Registries"
sidebar:
  order: 7
---

Single list of the identifiers that the specifications use, so that two implementations write exactly the same thing. The other documents say **what** each element is; this one says **how it is written**.

## 1. Rules

1. **Form.** Almena's own identifiers are URNs with the form `urn:almena:<kind>:<name>`, in lower case and in English. They do not depend on any domain (self-sufficiency, [vision, 2.9](vision.md)). The `almena` namespace is not yet registered with IANA ([RFC 8141](https://www.rfc-editor.org/rfc/rfc8141)); its registration will be requested before this version is closed.
2. **Never reused.** An identifier that has been published is never reused for something else, even if it is withdrawn.
3. **Versions.** Each protocol and each type carries its version. A compatible change (an optional field is added) raises the minor version; an incompatible change raises the major version and is a new identifier (P9). A receiver MUST accept a higher minor version of a major version it supports, ignoring the fields it does not know.
4. **Additions.** New entries are added in a new version of the specification ([conventions, 4.1](../conventions.md)). Entities do not need to register their own types (section 3).

## 2. Message types

The `type` header of each DIDComm message ([protocols](../protocols/index.md)) and of each message between nodes ([node, 6](../node/index.md)) is `urn:almena:msg:<protocol>:<version>:<message>`.

| Protocol | Version | Messages |
|---|---|---|
| `exchange` | `1.0` | `request`, `presentation-request`, `ack`, `issue`, `result`, `cancel` |
| `relationship` | `1.0` | `close`, `mailbox-change` |
| `credentials` | `1.0` | `refill`, `revoke-notice`, `incident-notice` |
| `token` | `1.0` | `token-request`, `token-revoke`, `token-renew`, `token-redeem` |
| `management` | `1.0` | `approval-request`, `approval`, `session-end` |
| `migration` | `1.0` | `migrate-hello`, `migrate-key`, `migrate-data`, `migrate-done` |
| `push` | `1.0` | `push-set` |
| `node` | `1.0` | `heartbeat`, `entry`, `get`, `data`, `publish`, `publish-ack`, `publish-reject`, `challenge`, `challenge-response`, `evidence`, `relay-register`, `relay-registered`, `inventory`, `inventory-list`, `error` |

Example: `urn:almena:msg:exchange:1.0:request`.

**Between nodes.** The `node` messages travel over libp2p, each with the protocol identifier `/almena/node/1.0/<message>`, the HTTP traffic that a Relay Node forwards uses `/almena/relay-http/1.0.0` ([network, 6.3](network.md)), the DHT uses `/almena/kad/1.0.0` and the node directory is broadcast on the gossipsub topic `/almena/nodes/1.0.0` ([node, 2.4 and 6](../node/index.md)). That way the network never mixes with the public IPFS network.

Standard DIDComm v2 messages keep their own identifiers: problem report (`https://didcomm.org/report-problem/2.0/problem-report`), Discover Features 2.0, Coordinate Mediation 3.0 and Message Pickup 3.0.

**Problem reports.** The `code` of a problem report is `e.p.<code>`, with the codes of the [interface, 9](../interface/index.md). Example: `e.p.request_rejected`.

## 3. Credential types (`vct`)

**Types defined by Almena:**

| `vct` | What it is | Issued by |
|---|---|---|
| `urn:almena:vct:entity-identity:1` | Entity identity credential ([vision](vision.md)). | Almena Trust |
| `urn:almena:vct:conformance:1` | Conformance credential of an implementation ([conformance](conformance.md)). | Almena Trust |
| `urn:almena:vct:manager:1` | Manager credential ([client](../client/index.md)). | Each entity, to its managers |
| `urn:almena:vct:token:1` | Authorization token ([protocols](../protocols/index.md)). | A bank, to a merchant |
| `urn:almena:vct:representation:1` | Representation credential ([person life cycle, 3](person-lifecycle.md)). | Whoever has the authority, to the representative |

**Types defined by an entity:** `urn:almena:vct:<aid>:<name>:<version>`, where `<aid>` is the entity's KERI AID (its did:keri without the `did:keri:` prefix). Since the AID is unique, no registration is needed. Example: `urn:almena:vct:IKYLUMmNPZeEs77Zvclf0bSN5IN-mLfLpx2ySb-HDlk4:account:1`.

## 4. Field catalogue, version 1

Codes of the [field catalogue](../protocols/index.md). The value of each field is written as its standard says.

**Basic types** (for custom fields):

| Code | Value |
|---|---|
| `text` | UTF-8 text. |
| `number` | JSON number. |
| `date` | Date in ISO 8601 format (`YYYY-MM-DD`). |
| `boolean` | `true` or `false`. |
| `choice` | One of the options listed in the form. |
| `attachment` | A DIDComm attachment, with the formats and maximum size stated in the form. Formats: `application/pdf`, `image/jpeg` and `image/png`, recognised by the file's own bytes, not by its name or the type it declares. `max_size` is in bytes, and the `max_size` of all the attachment fields of a form add up to at most 700 KiB (716,800 bytes), so that any valid request fits in one message. |

**Predefined fields:**

| Code | Value | Standard |
|---|---|---|
| `country` | Two-letter code | ISO 3166-1 alpha-2 |
| `nationality` | Two-letter code | ISO 3166-1 alpha-2 |
| `region` | Subdivision code | ISO 3166-2 |
| `language` | Language tag | BCP 47 |
| `currency` | Three-letter code | ISO 4217 |
| `sex` | `0`, `1`, `2` or `9` | ISO/IEC 5218 |
| `phone_number` | Number with prefix | E.164 |
| `email` | Email address | RFC 5322 |
| `given_name`, `family_name`, `birthdate`, `address` | As in OpenID Connect | OpenID Connect Core, standard claims |
| `id_document` | Object with `type`, `number` and `issuing_country` (ISO 3166-1 alpha-2) | — |
| `iban` | Account number | ISO 13616 |
| `age_over_NN` | `true` or `false`, where `NN` is the age (for example, `age_over_18`) | — |

## 5. Algorithms

| Identifier | Where | What it is |
|---|---|---|
| `ES256` | JOSE `alg` | ECDSA over P-256 with SHA-256. |
| `ALM-MLDSA65-ES256` | JOSE `alg` | Composite ML-DSA-65 + ES256 signature: the construction of `ML-DSA-65-ES256` in *draft-ietf-jose-pq-composite-sigs-07*. Keys: JWK `AKP` ([cryptography, 4](../cryptography/index.md)). |
| `ALM-MLKEM768-P256` | JWE `alg` | Hybrid key encryption with HPKE and the KEM ML-KEM-768 + P-256: the construction of `HPKE-8-KE` in *draft-ietf-jose-hpke-pq-pqt-02*. Keys: JWK `AKP` ([cryptography, 3](../cryptography/index.md)). |
| `ECDH-ES+A256KW` | JWE `alg` | Classical key establishment over P-256, only for what is sent to the counter and sign-in QR codes and over the session's channel of the console's creation and recovery modes ([cryptography, 3](../cryptography/index.md)). |
| `A256GCM` | JWE `enc` | Content encryption. |

KERI events use the codes of the CESR specification: SHA-256 digests have the code `I`, so every AID starts with `I`. CESR does not yet define codes for ML-DSA ([cryptography, 4](../cryptography/index.md)). The `ALM-` identifiers are provisional: when the IETF ones are final, a new version adopts them ([cryptography, 7](../cryptography/index.md)).

## 6. Network data types

Each piece of data published on the network ([network, 2](network.md)) states its type, so that custodians know how to validate it ([node, 2.6](../node/index.md)): `urn:almena:data:<type>:<version>`. Data that never changes is located by its hash; data that changes, by a **name**: its type followed by `:` and what it describes, for example `urn:almena:data:directory-entry:1:<AID>` ([network, 1.2](network.md)). Each type also states its **expiry**: once it has passed, the network stops keeping that data ([network, 1.1.1](network.md)).

| Type | Content | Expiry |
|---|---|---|
| `directory-entry` | Entity directory entry. | Never (only the latest version is kept). |
| `entity-config` | A version of an entity configuration ([network, 6.4.2](network.md)). | Never. |
| `node-entry` | Node directory entry, or its withdrawal. | Never (only the latest version is kept). |
| `heartbeat` | Last heartbeat of a node ([node, 6.1](../node/index.md)). | Never (only the latest version is kept). |
| `form` | A form version. | Never. |
| `vct-metadata` | Metadata of a credential type. | Never (only the latest version is kept). |
| `status-list` | A revocation list (*Token Status List*). | Never (only the latest version is kept). |
| `record` | An activity record. | **10 years** after its `time` (provisional value). |
| `trust-credential` | A credential that Almena Trust publishes about an entity. | Never (only the latest version is kept). |
| `evidence` | Misbehaviour evidence about a node. | Never. |
| `incident` | Incident notice of an entity ([incidents, 6](incidents.md)). | Never. |

The KEL keeps its own KERI format and never expires: without it no earlier signature of the entity could be verified, not even a receipt.

## 7. Other codes

- **Error codes:** [interface, 9](../interface/index.md).
- **Manager approval** ([protocols, management messages](../protocols/index.md)): JWS `typ` `urn:almena:approval:1`.
- **Operation codes of the records:** [network, 7.1.1](network.md).
- **Where the holder keys are** ([client](../client/index.md)): `holder_key_storage`, in the issuance `request`, in `refill` and in each copy of a person's credential, with the values `hardware` (secure chip) and `software`.
- **Deep links** ([client](../client/index.md)): `almena://<action>?<parameters>`, with the parameters URL-encoded. Actions in v2026-12-beta:
  - `invite`: entity invitation. Parameters `entity` (its did:keri, required), `form` (the network hash of a form version, optional) and `manager` (the one-time code of an invitation to be a manager, optional, [client](../client/index.md)).
  - `signin`: console sign-in. Parameters `nonce`, `key` (the console's session key), `mailbox` (its temporary mailbox) and `exp` (its expiry), written as in `contact`. In creation and recovery modes it also carries `mode`, with the value `create` or `recover`.
  - `migrate`: QR code of the new device in a migration ([client](../client/index.md)). Parameters `key`, `mailbox` and `exp`, written as in `contact`.
  - `contact`: single-use contact code of the counter QR ([protocols](../protocols/index.md)). Parameters `key` (the temporary P-256 key, as a `did:key`), `mailbox` (the AID of the Mediator Node that hosts the temporary mailbox, whose URL is in its node entry, [network, 8.1](network.md)) and `exp` (expiry, in seconds since 1970 UTC).
  - `bridge`: single-use code with which a wallet without a connection pairs with the console at a counter, to use its connection ([protocols](../protocols/index.md)). Parameters `code` (128 random bits in base64url without padding) and `exp`, written as in `contact`.
  - Codes (`contact`, `migrate`, `signin`, `bridge`) live **5 minutes**: `exp` is at most 300 seconds after they are made, and a wallet or console refuses a code that has expired or that expires more than 6 minutes ahead. A link is at most **2,048 bytes**, and a QR code that carries one uses error correction level **M**.
  - **Temporary mailbox.** The `mailbox` of a code is obtained, like any mailbox, with Coordinate Mediation 3.0 ([interface, 3.2](../interface/index.md)) by an **ephemeral did:peer:4** that whoever shows the code creates for it, and the code's `did:key` is added to it as its only recipient (`recipient-update`). That did:peer:4 is discarded with the code.
  - A wallet MUST ignore the parameters it does not know.
- **Local link of the counter** ([protocols](../protocols/index.md)): Multipeer Connectivity, with service type `almena-bridge` and encryption required. The wallet advertises itself with the discovery value `t`, the first 16 bytes of SHA-256 of `almena-bridge:` followed by the code's 16 bytes, in base64url without padding; the console invites the device whose `t` matches, with the code's 16 bytes as context, and the wallet accepts only that invitation. It is the link of the platform of v2026-12-beta (Apple); a later version adds one for other platforms.
- **Binding code of an entity node** ([interface, 10](../interface/index.md)): `<AID of the node>.<code>`, where the code is 128 random bits in base64url without padding. The node generates it for its operator; it works only once and only while the node is not bound to any entity.

## 8. Open questions

None for now.
