---
title: "Node–client interface"
sidebar:
  order: 0
  label: "Specification"
---

Contract between a **node** and a **client**. It is the only thing each side needs to know about the other. For the **wallet**, it defines how a mailbox is obtained, how messages are left and collected, how the network's information is read and how a wallet is notified that it has messages. For the **entity console**, it defines how it connects to the entity's nodes to manage it (section 10).

The **content** of the messages (issuance, presentation, tokens, receipts) is not defined here, but in [`protocols/`](../protocols/). This interface is the transport.

## 1. Overview

| Function | With which node | Mechanism |
|---|---|---|
| Messaging with an entity | The person's mediators (to receive) and the entity's (to deliver) | DIDComm v2 over HTTPS and WebSocket (sections 2 to 5) |
| Reading the network | Any node | HTTPS query in the style of DID Resolution (section 6) |
| Notice of new messages | The person's mediator, through the wallet's push service | Optional empty notice (section 7) |
| Managing an entity (console) | The entity's nodes | Management interface over HTTPS and WebSocket (section 10) |

gRPC is not used between client and node.

## 2. Messaging

- Every message between a wallet and an entity MUST be a **DIDComm Messaging v2** message, end-to-end encrypted between the two parties to the relationship.
- The node acts as a **mediator**: it stores and delivers messages, but MUST NOT be able to read their content. It only sees what it needs to route them.
- The signature and encryption algorithms, including the DIDComm encryption profile with hybrid ML-KEM-768 + P-256 keys, are specified in [cryptography, 3](../cryptography/index.md). A participant MUST support that profile.

## 3. Obtaining the mailbox

- The wallet obtains its mailbox for each relationship at **its own** mediators ([network, 6.1](../framework/network.md)) through **Coordinate Mediation 3.0**, when establishing the pairwise relationship. It delivers messages for the entity at the entity's mediators.
- The mailbox is **per relationship**: each relationship has its own, at one of the person's 3 mediators chosen at random ([network, 6.1](../framework/network.md)).
- After obtaining the mailbox, the wallet MAY declare the notification data of section 7 with a `push-set` message.

### 3.1. First contact

Normally **the holder starts the relationship**, because it needs a credential to prove something. Since an entity's DID document is public, no prior invitation is needed:

1. **Find the entity.** The wallet obtains the entity's did:keri from the network's **public entity directory**, or from a **deep link** or a **QR code** containing that same link.
2. **Resolve it.** The wallet resolves the did:keri through a gateway (section 6) and obtains its mediators, published as `DIDCommMessaging` services ([network, 6.1](../framework/network.md)).
3. **Check its identity.** The wallet SHOULD check the **identity credential** that Almena Trust has published on the network about that entity, and SHOULD warn the person if it does not exist or is revoked.
4. **Choose the form** published by the entity for what it needs ([protocols](../protocols/index.md)).
5. **Create the relationship.** The wallet MUST derive the **did:peer:4 for this entity** from the seed and the entity's did:keri ([cryptography, 5](../cryptography/index.md)), and request its mailbox from its own mediators with Coordinate Mediation 3.0. The did:peer:4 document contains only keys; the mailbox is sent in the first message and updated with `mailbox-change` ([protocols](../protocols/index.md)).
6. **Send the request**, encrypted for the entity and citing the exact version of the form.

When it is the entity that takes the first step, it uses an `almena://invite` link carrying its did:keri ([registries, 7](../framework/registries.md)); from there the process continues in the same way from step 2. At a counter it is the other way round: the person shows a QR code and the entity writes first ([protocols](../protocols/index.md)).

### 3.2. Mailboxes at a Mediator Node

1. **The mediator's DID.** A Mediator Node is addressed as `did:keri:<its AID>`. Its DID document is built from its current node entry ([network, 8.1](../framework/network.md)): its `encryption_key` as the only `keyAgreement` key, with `id` `#enc-<AID>`, and one `DIDCommMessaging` service whose `serviceEndpoint.uri` is its `didcomm_url`. Every node serves it at `GET /1.0/identifiers/{did}` (section 6). It is the `routing_did` that the mediator returns in `mediate-grant`.
2. **What a mailbox is.** A mailbox is a mediation that the mediator grants to one DID, its **owner**: the did:peer:4 of the relationship for a person, the did:keri for an entity. The owner adds and removes the DIDs whose messages go into it with `recipient-update`; a `forward` whose `next` is one of them is placed in that mailbox.
3. **Signed requests.** Messages to the mediator are encrypted for it without authenticating the sender ([cryptography, 3](../cryptography/index.md)), so the messages of Coordinate Mediation 3.0, Message Pickup 3.0 and `push-set` MUST be **signed** (JWS) before being encrypted, with a key of the owner's DID: an `authentication` key of the did:peer:4 for a person, and a key of the entity's current configuration for an entity ([network, 6.4.2](../framework/network.md)). The mediator MUST reject any other. A `forward` needs no signature.
4. **Proof of work** ([network, 10](../framework/network.md)). A `mediate-request` without a proof receives a problem report `pow_required` whose body carries `challenge` (32 random bytes) and `difficulty`. The sender repeats the request with `"pow": {"challenge", "nonce"}` in its body, both in base64url, and the mediator checks that SHA-256 of the bytes of `challenge` followed by those of `nonce` begins with at least `difficulty` zero bits. A challenge is valid once and for 5 minutes. Under load, a `forward` may receive the same answer and carry `pow` in its body in the same way.
5. **Replies.** A message that carries `return_route: all` in its header receives the mediator's reply in the same HTTP response or WebSocket connection, encrypted for the owner's `keyAgreement` keys; otherwise the mediator answers `202 Accepted` with an empty body.

## 4. Collecting messages

- The wallet collects its messages with **Message Pickup 3.0**, in its two modes:
  - **Batch:** the wallet asks for pending messages and confirms the ones received.
  - **Live:** while the connection is open, the node delivers messages as soon as they arrive.
- The wallet delivers its messages for the entity at the entity's mediators, not in its own mailbox (see [vision, 2.6](../framework/vision.md)).

**Expiry.** An uncollected message MUST be kept in the mailbox for at least **30 days** and MAY be deleted afterwards. A collected message is deleted when its recipient confirms receipt.

```mermaid title="Mailbox, delivery, notice and collection of a message"
sequenceDiagram
    %% kinds: W=wallet MP=mediator PS=push ME=mediator E=entity
    participant W as Wallet
    participant MP as Person's mediator
    participant PS as Wallet's push service
    participant ME as Entity's mediator
    participant E as Entity node
    W->>MP: Coordinate Mediation: mailbox for this relationship (+ optional push URL)
    MP-->>W: Mailbox
    W->>ME: Request for the entity (encrypted end to end)
    E->>ME: Collects with Message Pickup
    E->>MP: Response for the person (encrypted end to end)
    MP->>PS: Empty notice, signed by the mediator
    PS->>W: Operating system notice: "there are messages"
    W->>MP: Message Pickup: collects and confirms
    MP->>MP: Deletes the confirmed message (uncollected: kept at least 30 days)
```

## 5. Transport

- A mediator node MUST offer **HTTPS** for sending and collecting messages.
- A mediator node SHOULD offer **WebSocket** over TLS for live collection while the wallet application is open.
- **Routes.** Messages are sent with `POST /1.0/didcomm` and the type `application/didcomm-encrypted+json`; that URL is the `didcomm_url` of the mediator's entry ([network, 8.1](../framework/network.md)). The WebSocket is at `/1.0/didcomm/ws`, with the same messages, one per frame. A message refused before it is read (too large, a full mailbox, a missing proof of work) is answered over HTTP with Problem Details and its code (section 9).
- TLS connections SHOULD use a **hybrid key exchange** that combines ML-KEM-768 with X25519 or P-256. DIDComm content is already protected end to end (section 2); this also protects the metadata.
- The service URLs of an entity's mediators are published in its DID document; those of a person's mediators are only sent to the other party inside the relationship (first message and `mailbox-change`).

## 6. Reading the network

- The wallet MAY query the network's information (entity DID documents, attestations, records) from **any gateway**.
- The wallet MUST ship with a **bootstrap list** with gateways from several operators, SHOULD update it from the node directory and SHOULD spread its queries and switch gateway if one fails (see [network, 8](../framework/network.md)).
- The query is **REST over HTTPS** in the style of HTTP DID resolution (DIF DID Resolution), for example `GET /1.0/identifiers/{did}`.
- **Base URL.** The routes hang from the read URL that each node declares in the node directory ([network, 8.1](../framework/network.md)). For a node behind a Relay Node, it is the address the relay gives it, for example `https://relay.example.org/n/<AID>/1.0/identifiers/{did}` ([network, 6.3](../framework/network.md)).
- **Routes.** Every node MUST offer these read-only routes:

| Route | Returns |
|---|---|
| `GET /1.0/identifiers/{did}` | An entity's DID document, with the KEL and the current configuration it is built from and, if there is any, the proof of duplicity ([network, 1.2 and 6.4.2](../framework/network.md)); for a Mediator Node, the document built from its entry (3.2). |
| `GET /1.0/directory?q=…` | Search results in the entity directory. An Archive Node resolves it; other nodes forward it ([node, 2.5](../node/index.md)). |
| `GET /1.0/directory/{did}` | An entity's entry in the directory. |
| `GET /1.0/trust/{did}` | Almena Trust's credentials about that entity. |
| `GET /1.0/forms/{hash}` | A form version, by its network hash ([network, 1.1](../framework/network.md)). |
| `GET /1.0/incidents/{hash}` | An entity's incident notice, by its network hash ([incidents, 6](../framework/incidents.md)). |
| `GET /1.0/status/{AID}/{number}` | An issuer's revocation list (*Token Status List*), its most recent version ([network, 1.2](../framework/network.md)). |
| `GET /1.0/vct/{vct}` | The metadata of a credential type, its most recent version. |
| `GET /1.0/records/{did}/{hash}` | An activity record, with its custodians' acknowledgements (which show whether it arrived late). |
| `GET /1.0/records/{did}/{node}/{seq}` | Every distinct record that the custodians of that position of the chain keep ([network, 7.1](../framework/network.md)): one, or more than one if the entity committed duplicity. |
| `GET /1.0/info` | The versions the node supports and its complementary function (section 8). |
| `GET /1.0/nodes` | The node directory, from the node's local copy ([network, 8.1](../framework/network.md)), including Mediator Nodes for random assignment. Each entry comes with the node's KEL, its custodians' first acknowledgements and the evidence about that node ([network, 6.2.2 and 8.1](../framework/network.md)). |

- **Responses.** They are JSON (`application/json`) except `GET /1.0/info`:
  - **Data** (`directory/{did}`, `trust/{did}`, `forms/{hash}`, `incidents/{hash}`, `status/…`, `vct/…` and `records/{did}/{hash}`): `{"key", "data", "acks"}`, the same body as the `data` message between nodes ([node, 6.3](../node/index.md)). `data` is the JWS exactly as published, and `acks` are its custodians' `publish-ack`s, which for a record say whether it arrived late. In `records/{did}/{node}/{seq}`, `data` is the list of every distinct record of that position.
  - **`identifiers/{did}`:** a DID Resolution Result (DIF DID Resolution) with `didDocument`, `didDocumentMetadata` and `didResolutionMetadata`. The document follows the Almena resolution profile ([network, 6.4.2](../framework/network.md)): the signing keys of the KEL, and the keys of the current configuration with their `id`s, all of type `JsonWebKey`; and one `DIDCommMessaging` service for each mediator, with its `endpoint` as `serviceEndpoint.uri`. The metadata carry `kel` (the KEL as a CESR stream), `configuration` (the JCS text of the current version) and, if there is any, `duplicity`, so that whoever resolves checks the document against them.
  - **`directory?q=…`:** `{"results": [{"key", "data", "acks"}], "next"}`, at most 50 results per page; `after=<next>` asks for the next page. It searches the current entries' `legal_name`, `trade_name`, `domain`, `sector` and `country`, ignoring case and accents; every word of `q` must appear.
  - **`nodes`:** `{"entries": [{"data", "kel", "acks", "evidence"}]}`, where `kel` is the node's KEL as a CESR stream and `acks` are the first acknowledgements of each entry ([network, 6.2.2](../framework/network.md)). The KELs of the nodes that signed the acknowledgements and the evidence are those of their own entries in the same list; an acknowledgement or a piece of evidence whose signer is not in the list does not count.
- **From a reference to a route.** Credentials and links cite network data by its hash or its name ([network, 1.2](../framework/network.md)), and the wallet turns them into a route: the hash of a form goes to `forms/{hash}`; that of an incident notice, listed in the entity's directory entry, to `incidents/{hash}`; the `status.uri` of a credential, `urn:almena:data:status-list:1:<AID>:<number>`, goes to `status/{AID}/{number}`; and a `vct` goes to `vct/{vct}`, URL-encoded.
- **Publishing a record.** As the only exception to read-only access, every node MUST accept `POST /1.0/records` with an activity record signed by an entity, deliver it to its custodians and return their acknowledgements or the rejection with its reason. The body of the request is the JWS of the record (`application/jose`); the node publishes it by its hash and by its position, and answers `{"key", "acks"}` with the acknowledgements of the custodians of its hash, or a Problem Details with the reason the custodians gave. The wallet uses it to publish a receipt that the entity did not publish ([network, 7.1](../framework/network.md)).
- Entities' internal audit logs and mailboxes have **no** public route.
- The wallet MUST verify what it receives, by hash and signature (see [network, 1.1](../framework/network.md)). It does not trust the node that answers.

## 7. Notices of new messages (push)

A wallet on a mobile phone is not always connected. Waking it up requires an operating system notice. That external dependency is **accepted** (see [vision, 2.9](../framework/vision.md)), limited to waking the wallet up.

- The notice is sent by the **wallet's push service**, run by **whoever publishes that wallet** with an Almena Push Node ([network, 6](../framework/network.md)).
- The wallet MAY declare a **push URL** to its mediator with a **`push-set`** message (protocol `push`, [registries, 2](../framework/registries.md)), signed and encrypted like any DIDComm message for the mediator. Its body carries the `mailbox` and the `push_url`, or no `push_url` to remove it. Coordinate Mediation 3.0 has no field for it, so it is not sent inside `mediate-request`. The wallet sends it after obtaining the mailbox and again every time the URL changes (for example, when the operating system renews its notification token); the mediator keeps only the last one. The URL SHOULD be an **opaque URL, unique to each relationship**, in the style of Web Push ([RFC 8030](https://www.rfc-editor.org/rfc/rfc8030)), which already identifies the destination without revealing anything else.
- The wallet MUST only declare URLs of push services of **its own publisher**.
- The push URL is known only to the **person's mediators**. When a message arrives in the mailbox, the mediator SHOULD send a notice to that URL.
- The entity **does not see the push URL** or know which wallet the person uses.
- The notice MUST be **empty**: it only means "there are messages". It carries no content, sender or message type.
- The mediator node that hosts the mailbox MUST NOT know the operating system token. Only the wallet's push service knows it.
- **Against fake notices.**
  - When registering the URL, the wallet tells its push service which Mediator Node can use it. The service MUST only accept notices **signed with that node's key**, with VAPID ([RFC 8292](https://www.rfc-editor.org/rfc/rfc8292)) as described in 7.1.
  - The mediator MUST send at most **one notice per mailbox and minute**; messages that arrive inside that minute are merged into **one notice at its end**. The service SHOULD apply the same limit.
  - If a mediator abuses it, the wallet withdraws its URL and the service invalidates it.
- Push is **optional**. A wallet without push is still conformant: it collects its messages when it is opened.

### 7.1 Notice format

- The `push_url` MUST be `https://`. The mediator MUST reject any other with `invalid_format`.
- The notice is a `POST` to the `push_url` with an **empty body** and these headers:
  - `TTL`: seconds the service keeps the notice if the device is not reachable (for example `86400`).
  - `Urgency` (RFC 8030): `normal`.
  - `Authorization: vapid t=<JWT>, k=<key>` (RFC 8292).
- The JWT is a compact JWS with `alg` `ES256`, signed with the **current key of the node's AID**, with `kid` `<AID>#<s>` as in any data signed by a node ([network, 1.1](../framework/network.md)). Claims:
  - `aud`: origin of the `push_url` (scheme, host and port if not the default one).
  - `exp`: expiry, at most **24 hours** after it is signed.
  - `sub`: the mediator's DID, `did:keri:<AID>` (3.2).
- `k` is that same P-256 public key, uncompressed and in base64url.
- The service MUST check that `k` is the current key of the AID registered for that URL, reading its KEL from the network, and that the JWT is valid for it, not expired and with its own origin as `aud`. Otherwise it answers `401` or `403`.
- A `404` or `410` answer means the URL no longer exists: the mediator MUST remove it from the mailbox. Other failures do not change it.

### 7.2 Registering a push URL

The wallet obtains each push URL from its publisher's Push Node ([node, 3.3](../node/index.md)), at the read URL that node declares in the node directory. The routes take and return JSON, with errors as in section 9.

| Route | Result |
|---|---|
| `POST /1.0/push/registrations` | Registers a destination. Body: `platform` (the operating system's notification service; `apns` in this version), `token` (the device's notification token), `environment` (`production` or `development`) and `mediator` (the AID of the only Mediator Node allowed to send notices to it). Answers `201` with `push_url` and `secret`. |
| `DELETE <push_url>` | Removes the registration, with `Authorization: Bearer <secret>`. Answers `204`. |
| `POST <push_url>` | Receives a notice (7.1). Answers `201` when it accepts it, `401` or `403` when the `Authorization` is not valid (7.1), `404` or `410` when the URL does not exist, and `429` beyond one notice per minute. |

- The wallet registers **one URL per relationship** (7), so each one is opaque and unique. The `push_url` is `https://<Push Node read URL>/1.0/push/<id>`, with `id` 16 random bytes in base64url; the node keeps only the hash of the `secret`.
- The notice the Push Node hands to the operating system **carries no content** either: it only wakes the wallet up so that it collects its mailboxes.
- When the operating system says the token is no longer valid, the Push Node removes the registration, and the notices to that URL get `410`, so the mediator removes it (7.1).
- When the operating system renews the token, the wallet registers again, sends the new URL to the mediator with `push-set` and removes the old registration.

## 8. Version and capabilities

Wallet and node announce the version and capabilities they support (principle P9):

1. **Version in the route.** Routes carry the version (`/1.0/…`). An incompatible change uses a new route (`/2.0/…`), and a node SHOULD keep serving the previous one during a transition period.
2. **Information route.** Every node MUST offer `GET /1.0/info`, public and signed with the node's key, with the versions it supports, the signature and encryption algorithms it supports and its complementary function if it has one. It is a compact JWS (`application/jose`) signed as in [network, 1.1](../framework/network.md) (*Signed by a node*), whose payload is `{"type": "urn:almena:data:node-info:1", "aid", "spec": <version of the specification>, "versions": ["1.0"], "algorithms": {"sign": [...], "encrypt": [...]}, "function": <its complementary function, or null>, "time": <RFC 3339 in UTC>}`.
3. **Messaging.** Wallet and mediator discover the DIDComm protocols the other supports with **Discover Features 2.0**.

## 9. Errors

1. **Formats.** Read routes return errors as HTTP *Problem Details* ([RFC 9457](https://www.rfc-editor.org/rfc/rfc9457)), with `type` `urn:almena:error:<code>` and the code of the catalogue also in `code`. Messages use **DIDComm v2 problem reports**.
2. **A single catalogue** of codes for both channels, in English ([conventions, 6](../conventions.md)). The wallet translates the text for the person. The catalogue is versioned and can grow.

| Code | Meaning |
|---|---|
| `invalid_signature` | The signature is not valid. |
| `invalid_format` | The message or data does not have the expected format. |
| `not_found` | The data does not exist or was not found. |
| `unsupported_version` | The requested version is not supported (section 8). |
| `quota_exceeded` | The entity's daily quota has been exceeded ([network, 10](../framework/network.md)). |
| `pow_required` | The mediator asks for a proof of work; the error carries the `challenge` and the difficulty ([network, 10](../framework/network.md)). |
| `mailbox_full` | The mailbox has reached its maximum size or number of pending messages ([network, 10](../framework/network.md)). |
| `rate_limited` | Too many requests in a short time. |
| `mailbox_full` | The mailbox has reached its capacity. |
| `clock_skew` | The time deviates more than allowed ([network, 6.2.3](../framework/network.md)). |
| `form_version_inactive` | The form version is not the current one ([protocols](../protocols/index.md)). |
| `nonce_invalid` | The one-time code has already been used or has expired. |
| `relay_full` | The Relay Node already serves as many nodes as it declares ([node, 6.8](../node/index.md)). |
| `credential_revoked` | The credential is revoked. |
| `token_not_for_holder` | The token does not belong to whoever presents it. |
| `request_rejected` | The entity rejects the request; it MAY include a reason. |
| `unauthorized` | There is no valid console session for the requested operation. |
| `outdated_version` | There is already a more recent version of that data ([network, 1.2](../framework/network.md)). |

## 10. Entity console and entity node

The console is stateless ([client](../client/index.md)): it keeps no keys or data and works through the **management interface** that every entity node offers.

1. **Finding the nodes.** The console resolves the entity's did:keri, reads in its configuration which nodes are bound to it and obtains their addresses from the node directory ([network, 8.1](../framework/network.md)). A node behind a Relay Node is reached at the address the relay gives it ([network, 6.3](../framework/network.md)). A node that is not yet bound is found by the AID in its **binding code** ([registries, 7](../framework/registries.md)), which its operator gives to whoever creates the entity or adds the node.
2. **Sign-in.** The sign-in QR code carries the console's ephemeral session key and a **temporary mailbox**, which the console requests from a Mediator Node chosen at random and abandons at the end of the session. The wallet delivers there the presentation of the manager credential ([protocols](../protocols/index.md)).
3. **Session.** The console presents that presentation to the entity node, which MUST check it (signature of the entity, not revoked, `nonce`, audience) and opens a session bound to the console's session key. Each request of the console MUST be signed with that key. In the console's **recovery mode** ([client](../client/index.md)) there is no presentation: the node MUST only accept in that session a recovery rotation that is valid in the entity's KEL. **Binding a node.** To bind a node that is not yet bound (in **creation mode**, or a new node for an existing entity), the console also presents the node's binding code, which is its operator's consent; in creation mode it is the only thing it presents. The node MUST accept each code only once and only while it is not bound to any entity ([network, 6.4](../framework/network.md)). If the entity requires approval to open sessions ([client](../client/index.md)), the node opens the session only when that approval arrives, and otherwise answers `request_rejected`.
4. **Transport.** HTTPS for requests and WebSocket over TLS for live changes, with every request signed and every body encrypted end to end with the hybrid profile, so that neither a Relay Node nor anything that ends TLS can read or alter them (10.1).
5. **What it allows.** Reading the entity's data and **preparing** operations. The node MUST NOT execute an operation that requires approval until it has the managers' signatures, which it requests from their wallets ([protocols](../protocols/index.md)).
6. **Routes.** The management routes hang from `/1.0/manage/` (10.2) and have **no** public access: without a valid session the node answers `unauthorized`.
7. **Several nodes.** The console MAY use any of the entity's bound nodes that responds; if one does not respond, it tries another. How the nodes coordinate among themselves is internal to the entity ([network, 6.4.1](../framework/network.md)).

### 10.1. Management channel

The channel uses only HTTP, JOSE and HTTP Message Signatures; it adds no cryptography of its own.

1. **Management key of the node.** Every node MUST generate on its first start a hybrid encryption key ML-KEM-768 + P-256 (`ALM-MLKEM768-P256`, [cryptography, 3](../cryptography/index.md)) and publish it in its node entry as `management_key` ([network, 8.1](../framework/network.md)). It is how a console reaches a node, also one that is not yet bound to any entity. It does not depend on any entity and is rotated with a new version of the entry.
2. **Console keys.** For each session the console generates two ephemeral keys, kept only in memory: the **session key** (ES256), which is the one in the sign-in QR code, signs every request and is written as a `did:key`; and the **reply key** (`ALM-MLKEM768-P256`), for which the node encrypts its responses ([key inventory](../cryptography/keys.md)).
3. **Encrypted bodies.** Every request and response body is a JWE in compact serialization, with `alg` `ALM-MLKEM768-P256`, `enc` `A256GCM` and media type `application/jose`: requests are encrypted for the node's management key and responses for the console's reply key. The plaintext is JSON.
4. **Signed requests.** Every request is signed with the session key with HTTP Message Signatures ([RFC 9421](https://www.rfc-editor.org/rfc/rfc9421)) and the algorithm `ecdsa-p256-sha256`. The signature covers at least `@method`, `@target-uri` and `content-digest` ([RFC 9530](https://www.rfc-editor.org/rfc/rfc9530), over the encrypted body), and carries the parameters `created`, `nonce` and `keyid` (the `did:key` of the session key). The node MUST reject, with `invalid_signature`, a signature whose `created` differs from its clock by more than 5 minutes or whose `nonce` it has already seen in that session.
5. **Live changes.** `GET /1.0/manage/events` opens a WebSocket; the upgrade request is signed like any other. Each message the node sends through it is a JWE for the reply key with one change, which only points to it: `{"kind": "operation", "id", "state"}` for an operation of the session that changes state, `{"kind": "request", "id"}` for a request received or updated and `{"kind": "record", "id"}` for a new or published record. The console reads the rest with the routes of 10.2 and ignores kinds it does not know. Changes that reach the node from the entity's other nodes count too. One socket per session: a new one closes the previous one, and it closes when the session ends.
6. **Errors.** Problem Details ([RFC 9457](https://www.rfc-editor.org/rfc/rfc9457)) with the codes of section 9. Before there is a session the error travels in the clear and carries only the code; within a session it is encrypted like any other response.

### 10.2. Management routes

They hang from the node's read URL, like the read routes (section 6).

| Route | What it does |
|---|---|
| `POST /1.0/manage/sessions` | Opens a session (below). It is the only management route that does not need a session. |
| `DELETE /1.0/manage/sessions/current` | Ends the session. |
| `GET /1.0/manage/entity` | The entity's state: its KEL, its current configuration and its managers. |
| `GET /1.0/manage/{collection}` | Reads the entity store, paged with `?after=<id>`. Collections: `requests` (requests received and their state), `relationships`, `credentials` (the credentials it issued, the token permissions it granted and the tokens it holds, each with its `kind`), `forms`, `records` (its activity records with their receipts) and `audit` (the internal audit log). Each item carries its id, its state and the original object (the DIDComm message, the SD-JWT VC, the record JWS…). |
| `POST /1.0/manage/operations` | Prepares an operation of 10.3. The node answers with its id and, if it needs approval, sends the `approval-request` messages ([protocols](../protocols/index.md)). |
| `GET /1.0/manage/operations/{id}` | The state of an operation: `pending`, `done`, `rejected`, `expired` or `failed` (approved, but its execution failed), with the approvals received and, for an operation that produces one, its `result`. |
| `POST /1.0/manage/operations/{id}/approvals` | Delivers an `approval` ([protocols](../protocols/index.md)) that the console relays, as `{"approval": …}`. Only in `create` and `recover` modes, where the founding or new manager has no relationship with the entity yet: the console hands the `approval-request` to the wallet over the session's channel ([protocols](../protocols/index.md), signing in to the console) and relays the answer. In `recover` mode the body also carries `backup_signature`: the backup key's indexed signature over the recovery rotation, in CESR. |
| `GET /1.0/manage/events` | WebSocket of live changes (10.1). |

**Opening a session.** The body of `POST /1.0/manage/sessions` carries `mode` (`manager`, `create` or `recover`), the public `session_key` and `reply_key` and:

- in `manager` mode, `presentations` (the presentations of the manager credential that the wallet delivered, item 2 of this section, one per chosen entity) and `nonce` (the one in the sign-in QR code). The node uses the presentation its own entity issued and MUST check: the entity's signature with its `#issuing-n` key, the type `urn:almena:vct:manager:1`, that it is not revoked, and a Key Binding JWT with the `did:key` of the session key as `aud`, the body's `nonce` and an `iat` no more than 5 minutes from its clock. Each `nonce` opens a single session. The credential's `manager_key` MUST be a current key of the KEL or, after an ordinary rotation, the key its `next_digest` committed to. If the approval flow has a `session.open` rule (10.3), the node sends the `approval-request` and opens the session only when that rule is met: meanwhile it answers `202` with `"state": "pending"` and `"operation"` (the id of the `session.open` operation), and the session can only read that operation (`GET /1.0/manage/operations/{id}`) or end; any other route answers `request_rejected`. If the operation is rejected or expires, the session ends. Opening and ending a session go to the internal audit log;
- in `create` mode, and to bind a new node, the node's `binding_code`;
- in `recover` mode, nothing else. The node opens it only if the KEL of the entity it is bound to commits to a backup key. The session can only read `GET /1.0/manage/entity`, prepare `kel.recover`, read that operation, deliver its approval and end; any other route, the entity store included, answers `request_rejected`.

The node MUST check that the `session_key` of the body is the key that signs the request. It answers `{"session": <id>, "entity": <did:keri or null>, "expires": <UTC time>}`: the session id, the entity (if there is one yet) and the inactivity expiry, which each request of the session moves forward.

**Reading a collection.** `GET /1.0/manage/{collection}` answers `{"items": [...], "next": <id or null>}`. Each item is `{"id", "state", "object", "time"}`; the node decides the page size, and `?after=<next>` asks for the next page; `next` is `null` on the last one.

### 10.3. Management operations

The `type` of `POST /1.0/manage/operations` and what its `content` carries. The same code goes in the `approval-request` that the managers receive ([protocols, entity management](../protocols/index.md)). Which operations need approval, and from whom, depends on the entity's approval flow, kept in its configuration; `config.update`, `kel.rotate`, `kel.recover`, `manager.remove` and `entity.create` are KEL events and always need the KEL threshold ([client, Approvals](../client/index.md)).

In what it publishes ([network, 6.4.3](../framework/network.md)), the node writes `type`, `entity`, `time` and `version` itself: the version is the previous one plus one, per directory entry, per form code and per `vct`. The `content` brings the rest of the document. Publishing a form sets its `{code, hash}` in the directory entry and publishing an incident adds its hash to `incidents`. Until the entity has a directory entry (`directory.update`), the node answers `request_rejected` to `form.publish`, `form.withdraw` and `incident.publish`.

| Code | Operation | `content` |
|---|---|---|
| `directory.update` | Publishes a new version of the entity's directory entry ([network, 6.4.3](../framework/network.md)). | `legal_name`, `trade_name` (optional), `country`, `sector`, `domain`, `languages` and `tokens` (optional). The node keeps `forms`, `trust` and `incidents`. |
| `form.publish` | Publishes a new version of a form. | The form document, without the signature. |
| `form.withdraw` | Removes a form from the directory entry. | The form code. |
| `vct.publish` | Publishes a version of credential type metadata. | The metadata. |
| `request.respond` | Responds to a holder's request. | `{thid, response, claims, exp, reason}`: the thread of a request in state `pending` and the response, `issue` (with `claims`, the claims of the credential, and an optional `exp`, in seconds since 1970 UTC), `result` or `reject` (with an optional `reason`). `issue` needs a form with `receives`. Before a request reaches `pending`, the node has answered on its own: the `presentation-request` with the nonce if presentations were missing, the protocol errors, the verification of the presentations (issuer signature, Key Binding JWT with the nonce and the entity as `aud`, expiry, revocation and the `vct` asked for in the DCQL) and the `ack`. The result carries `thid` and `state` (`issued`, `accepted` or `rejected`) and, with `issue`, `issuance`. |
| `counter.contact` | Starts an exchange at a counter. | `{link, form}`: the `almena://contact` link scanned, not expired, and the hash of an active form of the entity. The result carries `thid`, the thread in which the wallet answers. |
| `credential.revoke` | Revokes a credential or a token permission. | The reference to the issuance or to the permission, and an optional reason. |
| `token.redeem` | Collects a charge with a token the entity holds ([protocols, Authorization token](../protocols/index.md)). | `{token, amount: {value, currency}, concept}`: the token's id in `credentials`, the amount as a decimal string with its ISO 4217 currency, and the concept. The node sends the `token-redeem` to the bank; the result carries `thid`, and the bank's answer appears on the token in `credentials`. |
| `manager.invite` | Creates a manager invitation. | An optional name or role; once approved, the node returns the `almena://invite` link in the operation's `result` (`{link}`), with a one-time code that expires after 7 days. When the invitee's `request` arrives with `code`, `key` and `next`, the node prepares the rotation that adds that key (`kel.rotate`, protocols). |
| `manager.remove` | Removes a manager. | The manager's key in the KEL. |
| `config.update` | New version of the entity configuration. | `mediators` (AIDs of Mediator Nodes), `approvals` (the new rules), `bind` and/or `unbind`. `bind` is `{node, code}`: the AID of a node and the binding code its operator gave; the entity node asks that node, over the channel between nodes of the entity ([node, 6.7](../node/index.md)), to accept the code and generate its daily-use keys, and adds the node and its keys to `nodes` and `keys` (each key with the next free `n` of its use). `unbind` is the AID of a bound node, which leaves `nodes` with its keys; the entity MUST keep at least one bound node. The node binds itself once it sees itself in the configuration in force, and unbinds itself when a newer version leaves it out. The node prepares the new version and the interaction event that seals it, and sends them together as in `entity.create` (`content.configuration` and `event`); the managers sign with their current keys until `kt` is met. |
| `kel.rotate` | KERI rotation (managers or backup key). | The change: keys to remove, keys to add (with the digest of their next key) and the new `kt`, and optionally `backup`: the digest of a new backup key, which replaces the current one, or `null`, which removes it. Without `backup` the current backup key stays in reserve. The new event leaves out of `k` the used backup key that a recovery left with weight `"0"`. It is approved in two rounds (protocols, management messages). |
| `kel.recover` | Recovery rotation with the backup key (only in `recover` mode). | `backup_key` (the public key of the backup sheet, in CESR, whose digest MUST be the last of the KEL's next keys), `remove` (current manager keys to remove, possibly empty), `manager_key` (the new manager's key, in CESR), `next_digest` (the commitment to their next key) and `backup_digest` (the commitment to a new backup key). The node prepares the rotation: `k` carries the managers kept, then the new manager, then the backup key, last; `kt` is `"1"` for each manager and `"0"` for the backup key, so the used sheet signs nothing more and any one manager meets it (M = 1); `n` carries the managers' next digests and, last, the new backup digest, with `nt` `"1"` for each. It answers as `entity.create`, with the `approval-request` for the new manager. The backup key alone meets the previous `nt` and the new manager's signature the new `kt`: the console relays the `approval` with `backup_signature` (10.2). When it publishes the event, the node revokes the manager credentials of the keys removed. |
| `entity.create` | Entity sign-up (only in `create` mode). | `mediators` (the AIDs of the assigned Mediator Nodes), `manager_key` (the founding manager's key, in CESR), `next_digest` (the commitment to their next key) and `backup_digest` (the commitment to the backup key). The node generates its daily-use keys, takes each mediator's `endpoint_sig` from its node entry and prepares the inception event (`kt` `"1"`, `nt` `["1", "1"]` over the next key and the backup key), the first configuration and the interaction event that seals it ([client, entity sign-up](../client/index.md)). It answers `{"operation", "state": "pending", "approval_request"}`: the `approval-request` whose `content` also carries `configuration` (the document to seal) and whose `event` carries both events in one CESR stream. When the `approval` arrives (10.2), it publishes the KEL and the configuration and binds itself to the entity. |
| `incident.publish` | Publishes an incident notice and, with `reissue`, gives the holders new copies. | The notice ([incidents, 6](../framework/incidents.md)) and, optionally, `reissue` (`true`), which is not part of the notice. With `reissue`, once the network acknowledges the notice, the node sends an `incident-notice` to each holder of credentials or tokens in force signed with one of the notice's `keys` ([protocols](../protocols/index.md); [incidents, 2](../framework/incidents.md)). |
| `session.open` | Opens a console session in `manager` mode (only as an approval rule; the node prepares it when the session is requested, 10.2). | `manager_key` (the key of the manager signing in, as in the KEL) and `session` (the `did:key` of the session key). |

## 11. Security and privacy considerations

- **Content.** The node cannot read the messages (end-to-end encryption).
- **Metadata at the person's mediator.** It sees when and how much each mailbox is used, and the wallet's IP address. It does not see the content, but it does see which mailboxes the same wallet collects from, so it could link the relationships it hosts. To limit this, the person hosts each relationship on only one of their 3 mediators, chosen at random ([network, 6.1](../framework/network.md)).
- **Several relationships on the same mediator node.** A mediator node can serve several entities. If the wallet collects the mailboxes of two relationships from the same IP and at the same time, that node could deduce that the two did:peer belong to the same person. It is network metadata, which F2 asks to mitigate where it is cheap ([principles, F2](../framework/principles.md)). That is why the wallet MUST use a **separate connection per mailbox** and SHOULD NOT synchronize in time the collection of different mailboxes (for example, with random delays). Anonymity towards the network (for example, with a network relay) is out of v2026-12-beta.
- **Reading the network.** The queried node knows which entity DIDs are queried. The wallet SHOULD spread its queries across nodes or use a cache so as not to reveal which entities it deals with.
- **Push.** An opaque push URL that differs per relationship prevents two entities from correlating the person through it. The push service does know that the wallet has several relationships and when it receives messages, but not with whom or what. The person places that trust when choosing the wallet.
- **Quantum computer.** Message content uses hybrid encryption, so storing it now does not allow it to be decrypted later. The exceptions are the first message at the counter, the sign-in presentation and the session's channel of the console's creation and recovery modes, which carry nothing secret ([cryptography](../cryptography/index.md)).
- **Console.** It keeps nothing after the session, so a lost or shared computer exposes no keys or entity data. What the entity can do is limited by the approvals, which are always signed in the managers' wallets.
- **Wallet brand.** The push URL is known only to the person's mediators, not to entities. It reveals which push service, and therefore which wallet brand, the person uses. It is minor metadata; it can be mitigated with a neutral domain or a push service shared among several wallets.

## 12. Open questions

None for now.
