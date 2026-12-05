---
title: "Node specification"
sidebar:
  order: 0
  label: "Specification"
---

Requirements that a conformant node must meet. It does not depend on anything in `client/`.

This document **gathers as requirements** what has already been decided in [network](../framework/network.md), the [interface](../interface/index.md) and [conformance](../framework/conformance.md). The reason for each decision is in those documents; here it only says what a node must do. It also includes the **protocol between nodes** (section 6), because only nodes implement it.

## 1. What a conformant node is

A conformant node:

1. Meets **all** the functions of the *base node* (section 2).
2. MAY enable **a single** complementary function: Mediator, Archive, Push or Relay (section 3). It MUST NOT enable more than one.
3. MAY also be configured as an *entity node* (section 4), independently of the above.
4. Implements the protocol between nodes (section 6) and the interface's read routes.

## 2. Base node (Almena Node)

### 2.1. Identity

1. On its first start, the node MUST generate its key and its identity: a **transferable KERI AID** ([network, 6.2](../framework/network.md)).
2. It MUST keep that identity between starts and MAY rotate its key without changing identifier.
3. Its network identifier (*PeerId*) comes from its own libp2p key, an **ECDSA P-256** key that the node MUST generate on its first start and keep with its identity, separate from the AID's key. It MUST be bound to its AID with a **cross-signed** association, which it publishes in its entry (2.3): the entry, signed by the AID, carries the PeerId, and also carries `peer_sig`, a JWS signed with the PeerId key over the AID and the PeerId ([network, 8.1](../framework/network.md)). That key does not rotate: replacing it gives a new PeerId. The PeerId is its position in the DHT: if it changes, the entry period starts again ([network, 1.1.1 and 6.2](../framework/network.md)).
4. **Recovery with the same identity files** ([network, 6.2.1](../framework/network.md)): before operating, the node MUST read from the network the last heartbeat of that identity (6.1), from several nodes, and check that it is older than **T** (5.1). If it is active, it MUST NOT start. If a node sees more recent heartbeats signed with its own identity, it MUST stop. After a recovery it SHOULD rotate the key.

### 2.2. Clock

1. The node MUST synchronize its clock with **NTS** against at least **3 independent sources**, with the goal of being within **100 ms** of real time ([network, 6.2.3](../framework/network.md)).
2. It MUST compute its drift with respect to the **median of at least 5 neighbours**, from the signed time of their heartbeats.
3. If it drifts more than **1 s** from that median, it MUST stop writing records and keeping custody until it is back within the margin for several consecutive heartbeats.
4. It MUST treat the time of each new record as [network, 6.2.3](../framework/network.md) says: within the margin, a normal record; earlier, a **late record**, accepted even if previous records are missing and marked as late in the acknowledgement; later, rejected. Copies from other custodians are not checked again.

### 2.3. Heartbeats and entry

1. An active node MUST emit a signed **heartbeat** with an increasing counter and its time **every minute**, publish it to the custodians of its name and send it to the neighbours that measure its clock (6.1).
2. It MUST publish its signed **entry** in the DHT (PeerId; disk and upload it contributes; address and read URL, one of each per relay if it is behind relays; management key ([interface, 10.1](../interface/index.md)); complementary function if it has one and, for a Mediator Node, its DIDComm URL and its encryption key; entry date; and implementation and version for information only) and renew it before it expires after **24 h** ([network, 8.1](../framework/network.md)).
3. To leave, it SHOULD publish a signed **withdrawal entry**.
4. During the **entry period** (7 days, counted from its custodians' acknowledgements, [network, 6.2.2](../framework/network.md)) it works, but it is neither a custodian nor a mediator.

### 2.4. DHT and queries

1. The node MUST take part in the DHT with **libp2p** and **Kademlia**, under the protocol identifier `/almena/kad/1.0.0` ([network, 1.1.1](../framework/network.md), [registries, 2](../framework/registries.md)). It locates each piece of data by its hash or, if it changes, by its name ([network, 1.2](../framework/network.md)). It MUST keep a full local copy of the node directory, kept up to date through the gossipsub topic `/almena/nodes/1.0.0` ([network, 8.1](../framework/network.md)).
2. It MUST answer any network query: if it does not have the data, it locates it, fetches it and serves it. It MAY keep it in cache for at most **24 h**.
3. It MUST verify by hash and signature everything it receives, whether from a custodian, a cache or a wallet, and MUST reject whatever is not valid ([conformance, layer 1](../framework/conformance.md)).

### 2.5. Public read access (gateway)

1. The node MUST offer the **read routes** of the [interface, 6](../interface/index.md), including `GET /1.0/info` ([interface, 8](../interface/index.md)), and its only write route, `POST /1.0/records`, for publishing an activity record, directly or, if it is behind relays, at the address each relay gives it ([network, 6.3](../framework/network.md)).
2. A directly exposed node SHOULD use its own domain and TLS certificate.
3. A search in the entity directory is resolved by an Archive Node; other nodes MUST forward it over HTTPS to an Archive Node chosen at random from the directory, and answer `not_found` if there is none ([interface, 6](../interface/index.md)).
4. Entities' internal audit logs and mailboxes MUST NOT have a public route.

### 2.6. Custody

1. The node MUST accept the custody the network assigns to it: it is a custodian of a piece of data if it is among the **k** eligible nodes closest to its hash (for data that changes, to its name, such as the AID of a KEL, [network, 1.2](../framework/network.md)), skipping those in the same network or behind the same relay and the entity nodes of the entity itself. It computes eligibility only with public, signed data, like every node ([network, 4](../framework/network.md)).
2. It MUST contribute the v2026-12-beta **minimums**: 10 GB of disk, 2 Mbps upload and 95 % availability ([network, 5.1](../framework/network.md)), and declare in its entry the disk and upload it contributes (2.3).
3. If one of the k custodians of a piece of data has had **no heartbeats for 1 hour** and this node is the next closest, it MUST copy the data from the others (**re-replication**). Every hour it MUST also recompute the k custodians of each piece of data it keeps and send it to any eligible node that has entered that set; if it drops out of the set itself, it keeps its copy until the new custodian acknowledges it ([network, 4](../framework/network.md)).
4. It MUST answer **storage challenges** (6.5).
5. Before storing a new activity record it MUST check its signature with the record key that the entity configuration gave when it was signed (not only the current one, [network, 6.4.2](../framework/network.md)), the continuity of its hash chain (a late record is accepted even if the previous one is missing, 2.2), its time (2.2) and the entity's quota (2.8). If anything fails, it MUST reject it.
6. For each KEL in its custody it MUST apply KERI's **first-seen** rule: keep the first version it sees of each event and not replace it, except with a recovery rotation as KERI allows. If another version signed by the entity arrives for the same position, it MUST keep it too as proof of **duplicity** and serve it with the KEL ([network, 1.2](../framework/network.md)). As custodian of a record position, it MUST keep every distinct record signed by the entity for that position, check that its `node` and `seq` are those of the name, and serve them all ([network, 7.1](../framework/network.md)).
7. It MUST NOT offer any operation to delete or modify records ([network, 7.3](../framework/network.md)). The only data it deletes is expired data, which it MUST NOT store, replicate or serve ([network, 1.1.1](../framework/network.md)).
8. **Validation by type.** Before storing a piece of data it MUST check, besides its hash or its name, what its type requires, according to this table ([registries, 6](../framework/registries.md); the formats are in [network, 6.4.2, 6.4.3 and 7.1.2](../framework/network.md)). If anything fails, it MUST reject it (6.4).

| Type | Signed by | It also checks |
|---|---|---|
| KEL | The entity's managers | The KERI rules and first-seen (item 6). |
| `entity-config` | Sealed in the KEL with M of N | That its hash is the one in the seal ([network, 6.4.2](../framework/network.md)). |
| `directory-entry`, `form`, `vct-metadata`, `status-list`, `incident` | The entity's issuing key, the one its configuration gave when it was signed | In data located by name, that the name matches whoever signs and that the `version` (in `status-list`, the `iat`) is higher than the one it keeps ([network, 1.2](../framework/network.md)). |
| `record` | The entity's record key | Item 5. |
| `trust-credential` | Almena Trust | That its subject is the entity in the name. |
| `node-entry` | The node's AID | That the name is that AID, that the `version` is higher than the one it keeps and that `peer_sig` is valid for the PeerId it carries. |
| `heartbeat` | The node's AID | That the name is that AID, that the `counter` is higher than the one it keeps and that its `time` is not ahead of its own clock by more than the margin (network, 5.1). |
| `evidence` | The node that generates it | That the signed messages it carries prove what it says (6.6). |

9. **Age and evidence of a node.** For each node entry in its custody, it MUST keep its acknowledgement of the first version it received with that PeerId and the evidence about that node (6.6), and serve them with the entry ([network, 6.2.2 and 8.1](../framework/network.md)).

### 2.7. Monitoring between nodes

1. The node MUST monitor its neighbours for clock, availability, custody and declared function. It MUST generate **signed evidence** only when it has proof that anyone can check (6.6); what it only observes itself affects only its own choices and, if a custodian does not answer, makes it keep its own copy ([conformance, layer 3](../framework/conformance.md)).
2. It MUST apply the same consequence rule as everyone else to that evidence: note it, and on repetition exclude from custody and mediation for a growing time ([conformance, 3](../framework/conformance.md)).
3. Where it has a choice (relays, gateways), it SHOULD prefer nodes whose entry declares an implementation with a conformance credential, but MUST NOT reject the others ([conformance, 3](../framework/conformance.md)). Mediators are assigned at random and custodians are always the k closest.

### 2.8. Limits

1. It MUST apply the **quotas per entity and day** (publications and space) and reject whatever exceeds them with the `quota_exceeded` error ([network, 10](../framework/network.md)). The values will be set with performance tests.

### 2.9. Health indicators

1. The node SHOULD offer its operator **health indicators**, locally (on the node's own machine, for example through its command line or terminal interface). They MUST NOT go to the network: they are not part of heartbeats, entries or any other node message, and they are not served by the read routes.
2. It SHOULD give, as far as it applies:
   - **Node:** version, uptime, active functions, entry published and when it expires, entry period (custodians' acknowledgements of seniority, 6.2) and evidence against the node or its exclusion (2.7).
   - **Clock:** offset against NTS and NTS sources that agree, offset against the median of the neighbours and how many were measured (2.2).
   - **Connectivity:** open connections, round-trip time to the neighbours and, behind relays, the relays registered (3.4).
   - **Heartbeats:** when the last one was emitted and how many custodians acknowledged it (2.3).
   - **Custody:** data and bytes kept against the disk declared, free disk, publications accepted and rejected (including by quota, 2.8), data served, storage challenges answered and not answered (6.5).
   - **Gateway:** requests per minute, share of client and server errors, and response time (2.5).
   - **The network as the node sees it:** nodes with a current entry, eligible, in their entry period, with evidence and excluded; nodes per complementary function; distinct networks among them ([network, 6.2.1](../framework/network.md)) and the share of the largest; neighbours that respond; spread of the neighbours' clocks.
   - **Per active function:** for a Mediator Node, mailboxes against its limit, messages waiting and their bytes, mailboxes near their limits, messages received and delivered, proof-of-work challenges and push notices sent and failed (3.1); for a Relay Node, nodes registered against its capacity, requests forwarded and registrations refused as full (3.4); for a Push Node, registrations and notifications sent, failed and removed (3.3); for an Archive Node, the last inventory round and the data fetched and searches served (3.2); for an entity node, the entity and configuration version, its bound nodes that are live, how far behind the coordination with each of them is, messages not handled and still in the mailbox, operations waiting for approval, records not yet acknowledged by the network, the last anchor of the audit log, when the revocation lists expire, console sessions and mediators reachable (4, [network, 6.4.1 and 7](../framework/network.md)).
3. It SHOULD summarize them in one **state**: correct, warning or failure, with the reasons. A rule fails when the node no longer meets what this specification asks (for example, the clock drifted, 2.2; the entry is not published; a heartbeat without acknowledgements; less disk than declared, 2.6; it is excluded); it warns when it is getting close (for example, half the clock margin, fewer than five neighbours or fewer than k/2 acknowledgements). The exact thresholds and how the indicators are shown are up to the implementation.

## 3. Complementary functions

### 3.1. Mediator Node

1. It hosts DIDComm mailboxes of persons and entities and offers what is described in the [interface, 2 to 5 and 7](../interface/index.md): Coordinate Mediation 3.0, Message Pickup 3.0, HTTPS (MUST) and WebSocket over TLS (SHOULD).
2. It is **transport only**: it MUST NOT process, transform or keep messages outside the mailbox ([network, 6.0](../framework/network.md)).
3. It MUST keep an uncollected message for at least **30 days** and delete it when its receipt is confirmed.
4. If it has a push URL for a mailbox, it SHOULD send an **empty** notice to that URL when a message arrives, at most one per minute and mailbox, signed in the style of VAPID ([interface, 7](../interface/index.md)). It MUST NOT know the operating system token.
5. It SHOULD be exposed directly and not behind a relay.
6. It MUST respect the cap on mailboxes per node (to be set with performance tests).

### 3.2. Archive Node

1. It keeps a **full copy** of everything public on the network that has not expired and builds the search index over it ([network, 6](../framework/network.md)). It obtains it through the inventory of the other nodes (6.9).
2. It MUST NOT store mailboxes or anything private.
3. It MUST act as a **watcher**: it applies the first-seen rule of 2.6 to the KELs it keeps and, if it finds two different versions signed by the entity of the same KEL event or of the same position in a record chain, it keeps both as proof of **duplicity** and serves them ([network, 7.3](../framework/network.md)).

### 3.3. Push Node

1. It notifies its publisher's wallets when a mediator asks it to ([interface, 7](../interface/index.md)). Only it knows the operating system token.
2. It offers the registration routes of the [interface, 7.2](../interface/index.md) at its read URL and checks every notice as the [interface, 7.1](../interface/index.md) says.

### 3.4. Relay Node

1. It forwards the traffic between the nodes that cannot be exposed and their peers, without being able to read it: that traffic MUST be end-to-end encrypted ([network, 6.3](../framework/network.md)).
2. It MUST have its own domain and TLS certificate, and forward to each node it serves, through the connection that node keeps open, the requests to `https://<its domain>/n/<node AID>/`.
3. It states in its entry how many nodes it can serve.
4. A node that depends on relays SHOULD use **two**, chosen at random and in different networks, and publishes in its entry the address that each one gives it ([network, 8.1](../framework/network.md)).
5. Between nodes it acts as a libp2p **Circuit Relay v2** relay; it registers each node with `relay-register` (6.8) and answers `relay_full` once it serves `capacity` nodes.
6. It forwards each HTTPS request to `/n/<AID>/…`, with its full path, over a libp2p stream `/almena/relay-http/1.0.0` to the node, as HTTP/1.1 (WebSocket included), adding a `Forwarded` header ([RFC 7239](https://www.rfc-editor.org/rfc/rfc7239)) with the client's address (`for`), `proto=https` and its `host`. It answers `404` `not_found` for a node it does not serve and `502` when the node does not answer.

## 4. Entity node

An additional role of a node, authorized by the entity with M of N in its configuration ([network, 6.4.2](../framework/network.md)) and revocable. Every entity has at least one ([network, 6.4](../framework/network.md)).

1. It collects the entity's messages from its mailboxes, decrypts them and stores them in the **entity store**, which it may be itself or which it accesses. It is the only way into that store. None of it goes to the network.
2. It MUST keep the entity's keys and data separate from those it uses on the network.
3. It generates and keeps the entity's **encryption, issuing and record** keys, and the key with which it acts as a holder, in **protected key storage** (a hardware security module or equivalent). The encryption key is a hybrid key ML-KEM-768 + P-256; the signing keys SHOULD be composite ML-DSA-65 + ES256 ([cryptography](../cryptography/index.md)). It MUST NOT keep the managers' rotation keys ([key inventory](../cryptography/keys.md)).
4. It writes the entity's activity records and its **internal audit log**, and publishes the audit log **anchor** every 24 h and after each change in the KEL ([network, 7](../framework/network.md)).
5. It stores the entity's credentials when the entity acts as a holder ([protocols](../protocols/index.md)).
6. It offers the **management interface** to the entity console: it checks the console sign-in, opens sessions, prepares operations, asks the managers for their approvals and executes the operation when the threshold is reached ([interface, 10](../interface/index.md)).
7. It only accepts being bound to an entity with its operator's consent, given with a one-time **binding code** that it generates for its operator ([interface, 10](../interface/index.md)), and it MUST NOT be bound to more than one entity ([network, 6.4](../framework/network.md)).
8. **Several entity nodes** ([network, 6.4.1](../framework/network.md)): each one has its own encryption key; a message is not deleted from the mailbox until it is in the entity store; how they coordinate among themselves is up to the implementation, over an end-to-end encrypted channel separate from the network.
9. The network neither rewards nor penalizes a node for being an entity node.

## 5. Parameters

The v2026-12-beta values are in [network, 5.1](../framework/network.md). They are provisional until the performance tests.

## 6. Protocol between nodes

Messages that nodes exchange. All of them are signed with the key of the node that emits them.

**Format.** Each message is **JSON signed as JWS** (with the `kid` of [network, 1.1](../framework/network.md)), like credentials and DIDComm, and travels over **libp2p** with a request–response protocol for each message type (6.1 to 6.6), whose identifier is `/almena/node/1.0/<message>` ([registries, 2](../framework/registries.md)). If the performance tests call for it, it MAY later move to CBOR without changing the content.

**Encryption.** The channel between nodes SHOULD use a hybrid key agreement (ML-KEM-768 with X25519 or P-256). The channel between nodes of the same entity (6.7) carries private data, so it MUST be hybrid, with ML-KEM-768 and P-256 ([cryptography, 3](../cryptography/index.md)).

**Common header.** Every message is a JWS whose payload carries these fields:

| Field | Content |
|---|---|
| `type` | `urn:almena:msg:node:1.0:<message>` ([registries, 2](../framework/registries.md)). It includes the version. |
| `id` | Unique identifier of the message. |
| `from` | AID of the emitting node, whose key signs the JWS. |
| `created_time` | Time of emission, in seconds since 1970 UTC. |
| `body` | The fields of each message, in the following table. |

| Message | Fields of `body` |
|---|---|
| `heartbeat` (6.1) | `heartbeat`: the heartbeat as published (6.1). |
| `entry` (6.2) | `entry`: the node's entry or its withdrawal, as published ([network, 8.1](../framework/network.md)). |
| `get` (6.3) | `key`: the hash or the name of the data, or `urn:almena:nodes:1` for the node directory ([network, 8.1](../framework/network.md)). |
| `data` (6.3) | `key`, `data` (the data as published) and `acks` (the custodians' acknowledgements, 6.4). For a node entry, also `evidence`: the evidence about that node that the custodian keeps (6.6, 2.6.9). For a KEL with duplicity, also `duplicity`: the other versions seen, each as a CESR stream from the first event that differs (2.6.6). |
| `publish` (6.4) | `key` and `data`. |
| `publish-ack` (6.4) | `key`, `hash` (the hash of the data acknowledged, the version it keeps), for a node entry `peer_id` (the PeerId of that entry, network 8.1) and, for a record that arrives after the margin, `late`. The custodian is `from` and the time is `created_time`. |
| `publish-reject` (6.4) | `key` and `reason` (an error code, [interface, 9](../interface/index.md)). |
| `challenge` (6.5) | `key` (the hash or name of the data, as in custody), `hash` (for data located by name, the hash of the version the challenger expects) and `nonce` (32 random bytes, in base64url). |
| `challenge-response` (6.5) | `key`, `nonce`, `hash` (the hash of the version of the data it keeps) and `proof`: the SHA-256 of the nonce followed by the bytes of that version, in base64url. |
| `evidence` (6.6) | `node` (AID of the node concerned), `kind` (`custody` or `duplicity`) and `proof` (the signed messages). |
| `relay-register` (6.8) | `kel`: the node's KEL, as a CESR stream. |
| `relay-registered` (6.8) | `address` (the circuit address the relay gives it) and `read_url` (`https://<relay domain>/n/<AID>`). |
| `inventory` (6.9) | `after`: optional, the `next` of the previous page. |
| `inventory-list` (6.9) | `items`: up to 1000 `{key, hash}` of the data it keeps in custody, ordered by `key`, and `next` when there are more. |
| `error` | `re` (the `id` of the request it answers) and `code` (an error code, [interface, 9](../interface/index.md)). |

**Responses.** Each protocol is a request and its response: `get` is answered with `data`, `publish` with `publish-ack` or `publish-reject`, `challenge` with `challenge-response`, `relay-register` with `relay-registered`, and `inventory` with `inventory-list`. `heartbeat`, `entry` and `evidence` expect no content: their response is empty (zero bytes). Any request that cannot be served is answered with `error`, for example a `get` of data that nobody has, with `not_found`, or a message whose signature does not verify, with `invalid_signature`. Data on the network is public, so a node MAY serve a `get` without checking the requester's signature first, for example while it does not have the requester's KEL yet. When the key of a `get` is an AID, `data` is that KEL as a CESR stream: each event followed by its indexed signatures (a `-A` group).

### 6.1. Heartbeat

It is a JWS signed by the node, whose payload is `{"type": "urn:almena:data:heartbeat:1", "aid": <its AID>, "counter": <increasing integer>, "time": <RFC 3339 in UTC, with milliseconds>}`. It serves for availability, identity recovery (2.1) and clock monitoring (2.2).

1. **Publication.** The node publishes it with `publish` (6.4) as data located by name, `urn:almena:data:heartbeat:1:<AID>`. Its custodians keep only the one with the highest `counter` and, like any data, serve it to whoever asks with `get` (6.3).
2. **Reading.** Whoever needs to know whether a node is active (re-replication, 2.6; recovery of an identity, 2.1; eligibility of custodians, [network, 4](../framework/network.md)) reads its last heartbeat with `get` and uses its `time`.
3. **Clock.** The node also sends it in a `heartbeat` message to the neighbours with which it measures its clock (2.2), which compare its `time` with their own.

### 6.2. Entry and withdrawal

The node directory entry (2.3) and the withdrawal entry. They are published in the DHT.

### 6.3. Query and retrieval

Locating a piece of data in the DHT by its hash or its name ([network, 1.2](../framework/network.md)) and fetching it from a custodian or a cache.

### 6.4. Publication and custody

Delivery of a piece of data to its k custodians. Each custodian validates it (2.6) and responds with a **signed acknowledgement** or a rejection with its reason. The delivery carries the hash of the data and the data itself; the acknowledgement carries the custodian's AID, the hash, the time and, for an activity record that arrives after the margin, the **late** mark (2.2). The custodian keeps its acknowledgement with the data and returns it whenever it serves the data; in re-replication, the acknowledgements travel with the copy.

### 6.5. Storage challenge

Once a day, a randomly chosen neighbour sends each custodian a random **nonce** for a piece of data in its custody. The custodian answers with the **SHA-256 of the nonce followed by the data**, which it can only compute if it keeps the whole piece of data. The neighbour gets the data by its hash from another custodian or a cache and computes the same value. If it matches, a signed acknowledgement is left. If it does not, the neighbour generates evidence (6.6), which anyone who has the data can check, and the data is re-replicated. If it does not respond, it is not proof for others: the neighbour keeps its own copy of the data ([network, 9](../framework/network.md)). For data that changes, the challenge names the version the challenger expects (`hash`) and the response states which version the custodian used. If the custodian has a more recent valid version, it answers with that one; if the challenger has a more recent one, it sends it to the custodian, and there is no evidence. **Evidence rule:** a response is only `custody` evidence if its `proof` does not match the bytes of the version whose `hash` the custodian itself signed in that response; anyone who obtains that version can check it, so a challenger cannot fabricate it.

```mermaid title="Storage challenge and re-replication"
sequenceDiagram
    %% kinds: V=base C=base N=base
    participant V as Neighbour (random)
    participant C as Custodian
    participant N as Next closest node
    Note over V,C: Once a day
    V->>C: Challenge: data + random nonce
    alt Correct answer
        C->>V: SHA-256(nonce + data)
        V->>V: Computes it with the data obtained from another custodian
        V-->>C: Signed acknowledgement
    else Wrong answer
        V->>V: Generates signed evidence (6.6)
        V->>N: Evidence
        N->>N: Copies the data from the other custodians
    else No answer
        V->>V: Notes it (it is not proof for others)
        V->>V: Keeps its own copy of the data
    end
    Note over C,N: Also if a custodian emits no heartbeats for 1 h
```

### 6.6. Misbehaviour evidence

Proof about a specific node that anyone can check. There are two kinds: `custody`, a wrong signed response to a storage challenge (6.5), and `duplicity`, two signed messages from the node that contradict each other (for example, two different entries with the same `version`, or two heartbeats with the same counter). It carries the AID of the node concerned, the kind and the signed messages that prove it. It is published to the custodians of that node's entry, which serve it with the entry ([network, 8.1](../framework/network.md)), and broadcast on the node directory topic. As data, it is a JWS signed by the node that generates it, whose payload is `{"type": "urn:almena:data:evidence:1", "aid": <AID of whoever generates it>, "node": <AID of the node concerned>, "kind", "proof", "time": <RFC 3339 in UTC>}`. `proof` is a list: for `duplicity`, the two JWS signed by the node that contradict each other; for `custody`, the custodian's `challenge-response` and the data as published whose `hash` it signed in it, so that anyone can recompute the proof. A lack of response is not evidence (2.7).

### 6.7. Between nodes of the same entity

Their content is up to the implementation (section 4). They go through an end-to-end encrypted channel, separate from the network, with hybrid key agreement.

### 6.8. Registration with a relay

A node behind relays ([network, 6.3](../framework/network.md)) first makes a reservation with the relay through libp2p Circuit Relay v2 and then sends it `relay-register` with its KEL, so that it works before the node has an entry in the directory. The relay checks the KEL, that the message is signed with its current key and that the libp2p peer is the PeerId of the node; it answers `relay-registered`, or `error` with `relay_full` when it already serves as many nodes as its `capacity`. The registration lasts while the node keeps its connection to the relay open.

### 6.9. Inventory

An Archive Node (3.2) builds its full copy by asking each node in the directory, at least every hour, for the inventory of what it keeps in custody with `inventory`, page by page, and fetching with `get` (6.3) every key or version it does not have. Every node MUST answer `inventory`. What the Archive Node fetches is checked like any data (2.6) and keeps its custodians' acknowledgements.

## 7. Security and privacy considerations

- **What a custodian sees:** only public information, signed and without personal data. It can withhold it but not forge it; this is mitigated by the k copies, caches and Archive Nodes.
- **What a mediator sees:** encrypted messages, and when and how much each mailbox is used and from which IP address ([interface, 11](../interface/index.md)). That is why a person spreads their relationships among their 3 mediators.
- **What a relay sees:** whom the node communicates with and how much traffic it moves, and what is read through it, which is public. Never the content of the end-to-end encrypted traffic ([network, 6.3](../framework/network.md)).
- **Entity node:** it is the only one that has decrypted data, and only of its entity. Its security is the entity's responsibility (P10).
- **Multiple identities:** they are curbed with the entry period, proven custody and network diversity ([network, 6.2.2](../framework/network.md)).

## 8. Open questions

None for now.
