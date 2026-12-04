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
| `GET /1.0/identifiers/{did}` | An entity's DID document, with the KEL and the current configuration it is built from and, if there is any, the proof of duplicity ([network, 1.2 and 6.4.2](../framework/network.md)). |
| `GET /1.0/directory?q=…` | Search results in the entity directory. An Archive Node resolves it; other nodes forward it. |
| `GET /1.0/directory/{did}` | An entity's entry in the directory. |
| `GET /1.0/trust/{did}` | Almena Trust's credentials about that entity. |
| `GET /1.0/forms/{hash}` | A form version, by its network hash ([network, 1.1](../framework/network.md)). |
| `GET /1.0/status/{AID}/{number}` | An issuer's revocation list (*Token Status List*), its most recent version ([network, 1.2](../framework/network.md)). |
| `GET /1.0/vct/{vct}` | The metadata of a credential type, its most recent version. |
| `GET /1.0/records/{did}/{hash}` | An activity record, with its custodians' acknowledgements (which show whether it arrived late). |
| `GET /1.0/records/{did}/{node}/{seq}` | Every distinct record that the custodians of that position of the chain keep ([network, 7.1](../framework/network.md)): one, or more than one if the entity committed duplicity. |
| `GET /1.0/info` | The versions the node supports and its complementary function (section 8). |
| `GET /1.0/nodes` | The node directory, from the node's local copy ([network, 8.1](../framework/network.md)), including Mediator Nodes for random assignment. Each entry comes with its custodians' first acknowledgements and the evidence about that node ([network, 6.2.2 and 8.1](../framework/network.md)). |

- **From a reference to a route.** Credentials and links cite network data by its hash or its name ([network, 1.2](../framework/network.md)), and the wallet turns them into a route: the hash of a form goes to `forms/{hash}`; the `status.uri` of a credential, `urn:almena:data:status-list:1:<AID>:<number>`, goes to `status/{AID}/{number}`; and a `vct` goes to `vct/{vct}`, URL-encoded.
- **Publishing a record.** As the only exception to read-only access, every node MUST accept `POST /1.0/records` with an activity record signed by an entity, deliver it to its custodians and return their acknowledgements or the rejection with its reason. The wallet uses it to publish a receipt that the entity did not publish ([network, 7.1](../framework/network.md)).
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
  - When registering the URL, the wallet tells its push service which Mediator Node can use it. The service MUST only accept notices **signed with that node's key**, in the style of VAPID in Web Push.
  - The service SHOULD limit notices to **one per mailbox and minute**, and group any extra ones.
  - If a mediator abuses it, the wallet withdraws its URL and the service invalidates it.
- Push is **optional**. A wallet without push is still conformant: it collects its messages when it is opened.

## 8. Version and capabilities

Wallet and node announce the version and capabilities they support (principle P9):

1. **Version in the route.** Routes carry the version (`/1.0/…`). An incompatible change uses a new route (`/2.0/…`), and a node SHOULD keep serving the previous one during a transition period.
2. **Information route.** Every node MUST offer `GET /1.0/info`, public and signed with the node's key, with the versions it supports, the signature and encryption algorithms it supports and its complementary function if it has one.
3. **Messaging.** Wallet and mediator discover the DIDComm protocols the other supports with **Discover Features 2.0**.

## 9. Errors

1. **Formats.** Read routes return errors as HTTP *Problem Details* ([RFC 9457](https://www.rfc-editor.org/rfc/rfc9457)). Messages use **DIDComm v2 problem reports**.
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
5. **Live changes.** `GET /1.0/manage/events` opens a WebSocket; the upgrade request is signed like any other. Each message the node sends through it is a JWE for the reply key with one change: an operation that changes state, a request received or a new record.
6. **Errors.** Problem Details ([RFC 9457](https://www.rfc-editor.org/rfc/rfc9457)) with the codes of section 9. Before there is a session the error travels in the clear and carries only the code; within a session it is encrypted like any other response.

### 10.2. Management routes

They hang from the node's read URL, like the read routes (section 6).

| Route | What it does |
|---|---|
| `POST /1.0/manage/sessions` | Opens a session (below). It is the only management route that does not need a session. |
| `DELETE /1.0/manage/sessions/current` | Ends the session. |
| `GET /1.0/manage/entity` | The entity's state: its KEL, its current configuration and its managers. |
| `GET /1.0/manage/{collection}` | Reads the entity store, paged with `?after=<id>`. Collections: `requests` (requests received and their state), `relationships`, `credentials` (issued and held), `forms`, `records` (its activity records with their receipts) and `audit` (the internal audit log). Each item carries its id, its state and the original object (the DIDComm message, the SD-JWT VC, the record JWS…). |
| `POST /1.0/manage/operations` | Prepares an operation of 10.3. The node answers with its id and, if it needs approval, sends the `approval-request` messages ([protocols](../protocols/index.md)). |
| `GET /1.0/manage/operations/{id}` | The state of an operation: `pending`, `done`, `rejected` or `expired`, with the approvals received. |
| `GET /1.0/manage/events` | WebSocket of live changes (10.1). |

**Opening a session.** The body of `POST /1.0/manage/sessions` carries `mode` (`manager`, `create` or `recover`), the public `session_key` and `reply_key` and:

- in `manager` mode, the presentations of the manager credential that the wallet delivered (item 2 of this section), whose Key Binding JWT has the `did:key` of the session key as `aud`;
- in `create` mode, and to bind a new node, the node's `binding_code`;
- in `recover` mode, nothing else: the node only accepts the `kel.recover` operation (item 3).

The node MUST check that the `session_key` of the body is the key that signs the request. It answers with the session id, the entity (if there is one yet) and the inactivity expiry.

### 10.3. Management operations

The `type` of `POST /1.0/manage/operations` and what its `content` carries. The same code goes in the `approval-request` that the managers receive ([protocols, entity management](../protocols/index.md)). Which operations need approval, and from whom, depends on the entity's approval flow, kept in its configuration; `config.update`, `kel.rotate`, `kel.recover`, `manager.remove` and `entity.create` are KEL events and always need the KEL threshold ([client, Approvals](../client/index.md)).

| Code | Operation | `content` |
|---|---|---|
| `form.publish` | Publishes a new version of a form. | The form document, without the signature. |
| `form.withdraw` | Removes a form from the directory entry. | The form code. |
| `vct.publish` | Publishes a version of credential type metadata. | The metadata. |
| `request.respond` | Responds to a holder's request. | The thread of the request and the response: `issue` (with the claims of the credential), `result` or `reject` (with an optional reason). |
| `counter.contact` | Starts an exchange at a counter. | The `almena://contact` link scanned and the hash of the form. |
| `credential.revoke` | Revokes a credential or a token permission. | The reference to the issuance or to the permission, and an optional reason. |
| `manager.invite` | Creates a manager invitation. | An optional name or role; the node returns the `almena://invite` link. |
| `manager.remove` | Removes a manager. | The manager's key in the KEL. |
| `config.update` | New version of the entity configuration. | The changes: nodes, daily-use keys, mediators and approval flow. |
| `kel.rotate` | KERI rotation (managers or backup key). | The new keys, thresholds and digests of the next keys. |
| `kel.recover` | Recovery rotation with the backup key (only in `recover` mode). | The rotation event, signed with the backup key. |
| `entity.create` | Entity sign-up (only in `create` mode). | The mediators and the digest of the backup key; the node prepares the inception event and the event that seals the first configuration ([client, entity sign-up](../client/index.md)). |
| `incident.publish` | Publishes an incident notice. | The notice ([incidents, 6](../framework/incidents.md)). |

## 11. Security and privacy considerations

- **Content.** The node cannot read the messages (end-to-end encryption).
- **Metadata at the person's mediator.** It sees when and how much each mailbox is used, and the wallet's IP address. It does not see the content, but it does see which mailboxes the same wallet collects from, so it could link the relationships it hosts. To limit this, the person hosts each relationship on only one of their 3 mediators, chosen at random ([network, 6.1](../framework/network.md)).
- **Several relationships on the same mediator node.** A mediator node can serve several entities. If the wallet collects the mailboxes of two relationships from the same IP and at the same time, that node could deduce that the two did:peer belong to the same person. It is network metadata, which F2 asks to mitigate where it is cheap ([principles, F2](../framework/principles.md)). That is why the wallet MUST use a **separate connection per mailbox** and SHOULD NOT synchronize in time the collection of different mailboxes (for example, with random delays). Anonymity towards the network (for example, with a network relay) is out of v2026-12-beta.
- **Reading the network.** The queried node knows which entity DIDs are queried. The wallet SHOULD spread its queries across nodes or use a cache so as not to reveal which entities it deals with.
- **Push.** An opaque push URL that differs per relationship prevents two entities from correlating the person through it. The push service does know that the wallet has several relationships and when it receives messages, but not with whom or what. The person places that trust when choosing the wallet.
- **Quantum computer.** Message content uses hybrid encryption, so storing it now does not allow it to be decrypted later. The exceptions are the first message at the counter and the sign-in presentation, which carry nothing secret ([cryptography](../cryptography/index.md)).
- **Console.** It keeps nothing after the session, so a lost or shared computer exposes no keys or entity data. What the entity can do is limited by the approvals, which are always signed in the managers' wallets.
- **Wallet brand.** The push URL is known only to the person's mediators, not to entities. It reveals which push service, and therefore which wallet brand, the person uses. It is minor metadata; it can be mitigated with a neutral domain or a push service shared among several wallets.

## 12. Open questions

None for now.
