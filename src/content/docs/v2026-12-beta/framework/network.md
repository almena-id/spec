---
title: "The network"
sidebar:
  order: 4
---

What the Almena network is, what information it contains and how that information is guaranteed to survive even if nodes or entities disappear.

## 1. Available from any node, persisted in some

Two properties must be distinguished:

- **Availability.** The network's information MUST be **queryable from any node**. Whoever asks a node does not need to know where the data is stored.
- **Persistence.** The information is **not stored on every node**, but on a subset of **custodian nodes**. A node that does not keep custody of a piece of information knows how to locate it and obtain it from whoever does.

### 1.1. Reference model: content addressing

Almena adopts the **model** of networks such as **IPFS**, but on **its own network**: it does not use the public IPFS network or any other external network or service (self-sufficiency principle, see [vision](vision.md)).

- Each piece of information is identified by **its content** (a hash), not by the node where it is. That way anyone can check that what they received is what they asked for.
- When a node is asked for something it does not have, the node **locates it, fetches it and serves it**, and may keep a temporary copy (cache).

Almena adds what IPFS does not guarantee on its own:

- **Mandatory persistence.** In IPFS a piece of content disappears if nobody pins it (*pinning*). In Almena, custody on a minimum number of third-party nodes is mandatory until the data expires (section 3 and 1.1.1), and custodians are assigned by the network (section 4). The higher persistence tiers planned for the future (section 5) would play a role similar to pinning services or Filecoin, but certified with a verifiable credential.
- **Information that changes.** IPFS is designed for immutable content, but a DID document is updated and traceability records grow. Almena solves this as described in 1.2.

**Format and hash.** Each piece of data on the network is a **JWS** in compact serialization, signed by whoever publishes it, with its type in the payload ([registries, 6](registries.md)). There are two exceptions: the KEL, which keeps the KERI format, and the entity configuration, which is JSON serialized with JCS (RFC 8785) and sealed in the KEL (6.4.2). The **hash** of a piece of data is the SHA-256 of its bytes exactly as they are published, written as KERI does: in CESR, with the code `I` (44 characters). That hash is its address on the network, and each record uses it to cite the previous one (7.1.2). There is a test vector in the [example of a payment with a token](../protocols/example-token.md).

**Signed by a node.** Data and messages that a node signs with the key of its AID ([node, 2.1](../node/index.md)) use `alg` `ES256` and carry in the header the `kid` `<AID>#<s>`, where `<s>` is the sequence number, in lowercase hexadecimal without leading zeros, of the KEL establishment event that set the signing key (`0` for the inception). Whoever verifies takes that key from the node's KEL, so what was signed before a rotation still verifies after it; a `kid` that does not name an establishment event of the KEL is an invalid signature.

### 1.1.1. Replication policy

No node is required to store all of the network's information, so that each node's load does not grow with the size of the network:

- **k custodians per piece of data.** Each piece of information is stored on **k custodians**, assigned according to section 4. k is the minimum of the basic persistence tier (section 5); higher tiers increase it.
- **Location with a distributed hash table (DHT).** Each node knows only part of the network and knows which nodes to forward a request to. Locating a piece of data takes few hops even if the network has many nodes.
- **Any node answers.** If it does not have the data, it locates it in the DHT, fetches it and serves it. It MAY keep it in **cache** for a limited time. That way the most requested data spreads by itself and rarely requested data does not take up extra space.
- **Whoever receives verifies.** All data is verified by hash and signature, whether it comes from a custodian or from a cache.
- **Expiry by type.** Each type of data has an expiry ([registries, 6](registries.md)), counted from its time (for an activity record, its `time`). Once it has passed, nodes MUST NOT store, replicate or serve that data, Archive Nodes included, and MAY delete it. That way the network does not grow forever. Expiry only limits the network's copies: it cannot remove a private copy, and privacy does not depend on it but on the salt (7.4).
- **Stack.** Nodes MUST use **libp2p** for transport and its **Kademlia** DHT, with Almena's own protocol identifiers, so that the network never mixes with the public IPFS network ([registries, 2](registries.md)). **Transport:** every node MUST accept connections over **QUIC v1** and over **TCP** with **TLS 1.3** (libp2p TLS handshake) and **yamux**, and in both the key agreement SHOULD be the hybrid `X25519MLKEM768` ([cryptography, 3](../cryptography/index.md)); a node MUST NOT offer Noise or unencrypted connections. A node's addresses in its entry (8.1) are libp2p *multiaddrs*. Each node's network identifier (*PeerId*) MUST be bound to its KERI identity (6.2): the node signs with its AID the association with its PeerId, so that nobody can impersonate it in the DHT. The PeerId is also its **position in the DHT** (section 4).
- **Text search.** A DHT locates data by its identifier, not by its content. Searches (for example, in the entity directory) are handled by **Almena Archive Nodes** (section 6).

The **public entity directory** is the first case of this policy: each entry is a piece of data signed by the entity (its did:keri, name, sector, forms and a link to its Almena Trust credential), stored on k custodians and locatable from any node.

**Entity directory entry.** Signed by the entity, it contains: its did:keri; its legal name and, optionally, a trade name; its country (ISO 3166-1) and sector (UN ISIC classification, which is global); its web domain; the languages in which it serves; its forms (for each one, its code and the hash of its active version); the link to its Almena Trust credential, if it has one; `incidents`, the network hashes of all its incident notices ([incidents, 6](incidents.md)), a list that only grows; and the publication date. Mailboxes do not go in the entry, because they are already in the entity configuration (6.4.2). Its format is in 6.4.3.

### 1.2. Mutable information

- **Entity identity: KERI KEL** (see [vision, 5.2](vision.md)). The current state of an entity's keys is given by its **key event log** (KEL): a signed chain of events (inception, rotations, interactions) that anyone can verify from the first one. It carries the managers' keys; the entity nodes, daily-use keys and mediators go in its **configuration**, anchored in the KEL with a seal (6.4.2).
  - **Without witnesses.** Almena does not use KERI witnesses (witness threshold 0). The KEL is stored like any other data, on the **k custodians of its AID** (section 4), which sign an acknowledgement for each event they receive ([node, 6.4](../node/index.md)).
  - **Custodians and Archive Nodes as watchers.** They apply KERI's **first-seen** rule: they keep the first version they see of each event and do not replace it, except with a recovery rotation as KERI allows. If another version signed by the entity arrives for the same position, they keep it too as proof of **duplicity** (two different versions of the same history) and serve it with the KEL.
- **Traceability records: append-only chain linked by hash.** Each record is signed and contains the hash of the previous record in the same chain. That way an intermediate record cannot be altered or deleted without breaking the chain, and anyone can check its integrity. Records can only be added, never modified. Their content is described in section 7.

**Data located by name.** Data that never changes is located by its hash (1.1). Data that changes is located by a **name**, which stays the same across its versions, and its custodians are the k nodes closest to that name (section 4):

| Data | Name |
|---|---|
| KEL | The entity's AID. |
| Entity directory entry (1.1.1) | `urn:almena:data:directory-entry:1:<AID>` |
| Node entry (8.1) | `urn:almena:data:node-entry:1:<AID of the node>` |
| Last heartbeat of a node (6.2) | `urn:almena:data:heartbeat:1:<AID of the node>` |
| Position of an activity record in its chain (7.1) | `urn:almena:data:record-pos:1:<AID of the entity>:<AID of the entity node>:<seq>` |
| Revocation list | `urn:almena:data:status-list:1:<AID of the issuer>:<number>`, which is the `status.uri` of each credential |
| Credential type metadata | `urn:almena:data:vct-metadata:1:<vct>` |
| Almena Trust credential | `urn:almena:data:trust-credential:1:<AID of the entity>` |

- **The most recent version wins.** Each version of a piece of data located by name carries an increasing number, `version`, inside what is signed (a revocation list uses its `iat`, and a heartbeat its `counter`). Custodians keep only the highest, and whoever reads rejects a version lower than one it has already seen. The KEL follows its own rules (above).
- **Record positions keep everything.** The custodians of a record position do not keep only the most recent: they keep every distinct record signed by the entity for that position, besides keeping each one by its hash. Two of them are the proof of a duplicity (7.3).
- **Everything else never changes:** forms, entity configurations, records, incident notices and evidence. A new version is a new piece of data, with another hash.

> A node's cache does not make it a custodian: a cached copy can disappear at any moment; only assigned custody counts for persistence.

## 2. What information the network contains

- Entities' KELs (their identity and their managers' keys, section 1.2) and their **configurations** (entity nodes, daily-use keys and mediators, 6.4.2).
- The traceability records of signed operations.
- The attestations issued by Almena Trust (and future verification entities). They are **published on the network**, linked to the KEL of the verified entity.
- The **public entity directory**, from which holders find entities and start a relationship ([interface, 3.1](../interface/index.md)).
- The node directory (section 8).
- Issuers' **revocation lists** (*Token Status List*), signed with their issuing key.
- The **forms** published by entities.
- The **metadata of credential types** (`vct`), published by entities and by Almena ([vision, 5.2](vision.md)).
- The **misbehaviour evidence** about nodes (8.1) and the entities' **incident notices** ([incidents, 6](incidents.md)).

It never contains personal data (see [vision](vision.md)).

## 3. Traceability does not depend on the entity's infrastructure

An entity's records **MUST NOT** depend on the nodes that entity operates or on its mediator. If one of those nodes disappears, or the entity itself ceases to exist, its information and its traceability MUST remain available on the network until they expire (1.1.1), because they must be usable in an audit or in a request for information.

That is why an entity's information MUST be persisted on nodes **unrelated** to it.

## 4. Custodian assignment

**The entity does not choose which nodes keep custody of its information.** If it could choose them, it could ask them to delete records.

In v2026-12-beta custodians are assigned with the **DHT**, without draws or epochs.

- **The k closest.** The custodians of a piece of data are the **k nodes** (5.1) whose **PeerId** is closest to the data's key according to the Kademlia distance, as libp2p computes it (1.1.1). The key is the text, in UTF-8, of its hash or, for data that changes, of its name (1.2). Since the hash depends on the content, the entity does not choose where it is stored. A KEL, which grows with each event, is located by its AID instead of by its hash (1.2).
- **One list for everyone.** Eligibility is computed only with public, signed data, so that any two nodes with the same node directory compute the same custodians. A node is eligible if its entry is current (8.1), its entry period is over according to its custodians' acknowledgements (6.2.2), its entry declares at least the minimums (5.1) and it is not excluded by evidence that anyone can check (8.1). Never an entity node of the entity itself (6.4).
- **Small network.** If there are fewer than k eligible nodes, for example in a newly created network, the eligible ones are completed up to k with the nodes still in their entry period that have a current entry and declare the minimums, from oldest to newest according to the first acknowledgement of their entry (6.2.2). The same rule applies to the assignment of mediators (6.1). It is computed with public data, so every node gets the same list, and it stops applying by itself as soon as there are k eligible nodes.
- **Diversity.** When walking the closest nodes, a node is skipped if there is already another custodian in the same network, that is, in the same address range according to the addresses in their entries (5.1), or behind the same relay (6.3). If there are not k nodes in different networks, the closest of the skipped ones complete them.
- **Re-replication.** If a custodian has emitted no heartbeats for 1 hour (5.1), according to its last heartbeat on the network (6.2), the next closest node copies the data from the other custodians. That way there are always k copies. Each node judges this with what it observes itself; if two nodes see it differently, at worst there is one copy too many, which does no harm.
- **New closer nodes.** Every hour, each custodian recomputes the k custodians of each piece of data it keeps. If an eligible node has entered that set, for example because its entry period has just ended, the custodian MUST send it the data. The custodian that drops out of the set keeps its copy until it has the new custodian's signed acknowledgement (6.2.2) and MAY then delete it. A node that receives data this way checks it as if it were a new publication ([node, 2.6](../node/index.md)).
- **Why this is enough.** Data is signed, so a custodian cannot forge it; at most it could withhold it. That is mitigated by the k copies, caches (1.1.1) and Archive Nodes (6).
- **Future (out of v2026-12-beta).** Assignment by verifiable randomness with a public seed per epoch and periodic rotation of custodians, so that not even by generating many node identities can anyone get close to specific data.

```mermaid title="Choosing the k custodians of a piece of data"
flowchart LR
    D["A piece of data is published (its hash H)"] --> N["Next eligible node closest to H (Kademlia distance), skipping nodes on the same network or relay as a chosen custodian and entity nodes of the publisher"]
    N --> K["It becomes a custodian. k reached? (k = 5)"]
    K -- "no" --> N
    K -- "yes" --> END["Done. If one emits no heartbeats for 1 h, the next closest copies the data"]
```

## 5. Persistence tiers

- There is a mandatory **basic tier**: all the network's information is replicated on a **minimum** number of third-party custodian nodes.
- **Future (out of v2026-12-beta):** higher tiers (more custodians, more spread, more availability), which an entity could contract.
- Each higher tier is certified with a **verifiable credential about the entity**, which the entity can present to its users as a sign of greater trust.
- If the entity stops having it, it immediately loses that credential, and its information returns to the basic tier. It never goes below the basic tier.

Higher tiers will be defined when they come into scope (future).

### 5.1. Initial values for v2026-12-beta

These values are **provisional**: they will be validated with performance tests and may be adjusted without changing the rest of the specification.

| Parameter | Value |
|---|---|
| **k** (custodians per piece of data in the basic tier) | 5 |
| Maximum duration of a **cache** (1.1.1) | 24 h |
| Minimum disk of a node for custody | 10 GB |
| Minimum upload bandwidth | 2 Mbps |
| Minimum availability, measured by monitoring between nodes | 95 % |
| Archive Node | No fixed minimum; it must be able to store the full copy. |
| Node heartbeat (6.2) | Every minute |
| Time without heartbeats before re-replicating a custodian's data (4) | 1 h |
| Time T without heartbeats before an identity can be taken back (6.2.1) | 24 h |
| Entry period of a new node (6.2.2) | 7 days |
| Same network, for the diversity of custodians (4) | Same IPv4 /16 or IPv6 /32 range |
| Time margin for publishing a record (6.2.3) | 5 s |
| Cap on mailboxes per Mediator Node | To be set with performance tests |
| did:keri of Almena Trust (6.4.3) | Shipped with the bootstrap list (8) |

## 6. The node and its complementary functions

**Node and entity are decoupled**. A node is the way to contribute resources to the network.

Every node has the **base node functions**. In addition, it MAY enable **one** of the **complementary functions** in the table: Mediator, Archive, Push or Relay (also called node *types*). A node MUST NOT enable more than one.

Separately, a node MAY be configured as an **entity node** (6.4). This is independent of the above: it has to do with giving persistence to an entity, not with what its operator contributes to the network.

| Function | What it does, in addition to the base node | Resources it contributes |
|---|---|---|
| **Almena Node** (base) | Own identity and heartbeats (6.2), participation in the DHT, answering queries (section 1), **public read access** to the network (*gateway*, section 8) and **custody** of the information the network assigns to it (sections 3 to 5). | Minimum disk, bandwidth and availability. |
| **Almena Mediator Node** | Hosts the DIDComm mailboxes of persons and entities. Transport only: it does not process or store anything outside the mailbox (6.0, [interface](../interface/index.md)). | Hosted mailboxes, bandwidth and availability. |
| **Almena Archive Node** | Stores a **full copy** of the network's information that has not expired (1.1.1) and builds a **search index** over it (for example, of the entity directory, section 1.1.1). It serves as a safety net if the k custodians of a piece of data are lost and as a synchronization source for new nodes. | Disk, compute, bandwidth and availability. |
| **Almena Push Node** | Notifies a publisher's wallets (optional, [interface, 7](../interface/index.md)). | Notices sent. |
| **Almena Relay Node** | Gives Internet access to nodes that cannot be exposed directly (for example, behind NAT or a firewall), forwarding their traffic and giving each one an address under its own domain (6.3). | Domain with certificate, bandwidth and availability. |

- **Every node is an Almena Node.** Every node MUST offer the availability of section 1, MUST offer public read access (section 8), directly or through a Relay Node, and MUST accept the **custody** the network assigns to it. That is why every node MUST contribute a **minimum of resources** (section 5.1).
- **A single complementary function per node.** Whoever wants to contribute several deploys several nodes, each with its own identity.
- **Archive Node.** It is voluntary: anyone MAY deploy one (section 9). That way the network does not depend on a single operator to be complete. **Mailboxes** MUST NOT be part of the archive: their messages are temporary and live only on the Mediator Node. **Content:** everything public on the network: KELs, entity configurations, entity directory, Almena Trust credentials, forms, revocation lists, activity records and node entries. Never mailboxes, anything private or expired data (1.1.1). In v2026-12-beta it is stored in full, without sharding.
- **Searches.** An Archive Node cannot forge results, because each entry is signed, but it could omit some. That is why whoever searches SHOULD query several.
- A Mediator Node can host mailboxes of many persons and entities, up to its cap (5.1).

```mermaid title="Node functions: base node, at most one complementary function, and the entity node option"
flowchart TB
    base["Almena Node (base)<br/>identity, heartbeats, DHT,<br/>gateway, custody"]:::base
    subgraph one["At most one complementary function"]
        direction LR
        med["Mediator Node<br/>DIDComm mailboxes"]:::mediator
        arc["Archive Node<br/>full copy + search index"]:::archive
        push["Push Node<br/>notices to wallets"]:::push
        rel["Relay Node<br/>access for unexposed nodes"]:::relay
    end
    ent["Entity node<br/>(independent setting)"]:::entity
    base --> med
    base --> arc
    base --> push
    base --> rel
    base -.-> ent
```

### 6.0. The mediator is transport only

A Mediator Node is a **transport-only** piece: it connects two parties and nothing more.

1. **What it does.** It receives encrypted DIDComm messages (*forward*), places them in the corresponding mailbox and delivers them when the recipient collects them.
2. **What it does not do.** It cannot read the messages, which are end-to-end encrypted. It MUST NOT process them, transform them or apply business logic. It MUST NOT keep them beyond the mailbox: they are deleted when receipt is confirmed or when they expire ([interface, 4](../interface/index.md)).
3. **Where the logic is.** All the logic (forms, credentials, decisions) is at the ends: the person's wallet and the entity's bound nodes and clients (6.4).
4. **Each receives at its own.** Persons and entities have their own mediators (6.1). Each party receives at its mediators and delivers at the other's.
5. **Person–entity and entity–entity.** The entity leaves messages for the person at one of the person's mediators, and the person leaves them for the entity at one of the entity's. Between two entities, the same.
6. **Person–person.** It is **deliberately out of v2026-12-beta** ([vision](vision.md)), for scope reasons. Since persons already have mediators, it will not require changes to this model.

```mermaid title="Each party receives at its own mediators"
sequenceDiagram
    %% kinds: W=wallet MP=mediator ME=mediator EN=entity
    participant W as Person's wallet
    participant MP as Person's mediator
    participant ME as Entity's mediator
    participant EN as Entity node
    W->>ME: Encrypted message (forward)
    ME->>ME: Places it in the entity's mailbox (cannot read it)
    EN->>ME: Collects its messages
    ME-->>EN: Delivers and deletes on confirmation
    EN->>MP: Encrypted reply (forward)
    MP->>MP: Places it in the person's mailbox for this relationship
    W->>MP: Collects its messages
    MP-->>W: Delivers and deletes on confirmation
```

### 6.1. Mediator assignment

**Each person and each entity receives at its own mediators**, which are assigned to it at sign-up.

- **Three at random.** At sign-up (*onboarding*), the wallet for a person and the console for an entity assign by default **3 Mediator Nodes** chosen **at random** from all those in the node directory (section 8). They SHOULD be in different networks. A wallet created without a connection assigns them the first time it has one ([client](../client/index.md)).
- **No changes by choice.** In v2026-12-beta neither the person nor the entity can choose to change their mediators; one is only replaced automatically when it disappears (see "Automatic replacement").
- **How an entity's mediators are declared.**
  - They go in the **entity configuration** (6.4.2), which the managers approve with M of N. To change one, a new version is approved; **the current version prevails**.
  - The mediator node signs its own **endpoint** (the service URL) with its node key and publishes that signature in its node entry (`endpoint_sig`, section 8.1); the entity copies it into its configuration.
  - When the entity's did:keri is resolved, its mediators appear as **`DIDCommMessaging`** services in its DID document (6.4.2).
- **A person's mediators** are only sent to the other party inside each relationship (first message and `mailbox-change`), not in the did:peer:4 document, so that the identifier stays stable. They are never published on the network.
- **No entity or person needs to run a Mediator Node of their own.**
- **Sender behaviour.** If it cannot deliver a message because the recipient's mediators do not respond, the client SHOULD store it, retry later and warn that the recipient is not available.
- **Distribution.** An entity uses its 3 mediators at once. A person hosts **each relationship on only one** of its 3, chosen at random, so that no mediator sees more than part of their relationships (F2).
- **Automatic replacement.** If one of the mediators disappears, the **wallet** (for a person) or the **entity node** (for an entity) replaces it with another chosen at random, without user intervention, and announces the change:
  - for a person, with a **mailbox change** message to each affected entity, delivered at the entity's mediators;
  - for an entity, with a new version of its configuration (6.4.2), which the entity node prepares and the managers approve from their wallets.

### 6.2. Node identity

- **Own identity.** A node has its own identity: a **transferable KERI AID**, derived from the public key that the node MUST generate on its first start (the AID is the SHA-256 of its inception event, [cryptography, 4](../cryptography/index.md)). It is unique by construction and does not need any central registry.
- **Independent of entities and persons.** A node connects to the network and contributes resources without having any entity or person configured.
- **Stable.** The node keeps its identity across connections. If it is deleted, the next start generates a new identity, and the history of the previous one is lost.
- **Rotation.** Since the AID is transferable, the node can rotate its key without changing identifier. Its position in the DHT is its PeerId (section 4), which does not change when the AID's key is rotated. If the node changes its PeerId, it publishes it in its entry and its entry period starts again (6.2.2).
- **Heartbeats.** An active node MUST periodically emit a signed **heartbeat** with an increasing counter. It publishes it on the network as data located by name, `urn:almena:data:heartbeat:1:<AID>` (1.2), whose custodians keep only the most recent one, so that any node can read when a node was last active ([node, 6.1](../node/index.md)). Peer monitoring records it (section 9).

```mermaid title="States of a node"
stateDiagram-v2
    direction TB
    [*] --> New: first start, publishes its entry
    New --> Eligible: 7 days since its custodians acknowledged its entry
    Eligible --> Drifted: clock more than 1 s from the median
    Drifted --> Eligible: back within the margin
    Eligible --> Silent: stops emitting heartbeats
    Silent --> Eligible: heartbeats again
    Silent --> Inactive: does not renew its entry in 24 h
    Inactive --> Eligible: comes back, without a new entry period
    Inactive --> [*]: withdrawal entry
    note right of Silent: After 1 h its custody data is re-replicated
    note right of Drifted: Writes no records and keeps no custody
```

#### 6.2.1. Recovery by the owner

This is an **exceptional, bounded case**: whoever has the identity files of a node that has stopped working brings up another one with that identity (for example, from a backup), instead of generating a new one. It is not a migration or high-availability mechanism. It only works if the identity key is in software: a key in hardware cannot be copied, and if that device is lost, the node starts with a new identity.

"Owner" does not imply any registry: the network does not know who operates a node, it only recognizes whoever has its identity files. Safeguarding them is the responsibility of whoever has them; if they lose them and someone else uses them, the network cannot tell the difference.

- Before operating, the node MUST check with several nodes that the identity is not active, that is, that its last heartbeat is older than a time **T**. If it is active, it MUST NOT start with it.
- If the old node reconnects and sees more recent heartbeats signed with its identity, it MUST stop.
- If two copies operate at once, the network treats it as **duplicity** and suspends the identity.
- After recovery, the key SHOULD be rotated.

#### 6.2.2. Brakes against multiple identities (Sybil)

Creating node identities costs nothing, so the network does not trust the number of identities, but what each one proves:

- **Seniority.** A new node can only be a custodian after the entry period (5.1), counted from the acknowledgements that the custodians of its entry signed when they received its first version. Each custodian keeps its acknowledgement of the first version with that PeerId and serves it with the entry ([node, 2.6](../node/index.md)), and the period counts from when at least 3 of them had acknowledged it, so that a node cannot backdate it on its own. So that every node computes the same thing without asking anyone, the node carries those acknowledgements in its entry (`seniority`, 8.1). Several colluding nodes could still vouch for a new one; assignment by verifiable randomness (section 4) would close that.
- **Proven custody.** Storage challenges check that each custodian keeps what it has been assigned (section 9). An identity that does not keep it gains nothing, because whoever notices keeps its own copy: a thousand identities are worth no more than one if they do not store a thousand times the data.
- **Network diversity.** Custodian assignment avoids nodes from the same network (section 4).

#### 6.2.3. Node clocks

Node time must be as close as possible to real time, and nodes monitor each other so that none pollutes the network with false times.

1. **Source.** Each node MUST synchronize its clock with **authenticated NTP (NTS)** against at least **3 independent sources**.
2. **Accuracy.** The goal is to be within **100 ms** of real time. Above **1 s** the node is considered **drifted**.
3. **Cross-monitoring.** Each heartbeat carries the node's time, signed. Whoever receives it compares it with its own, discounting half the round-trip time. Each node computes its drift with respect to the **median of at least 5 neighbours**.
4. **Drifted node.** If a node drifts more than 1 s from the median:
   1. it MUST stop writing records and acting as a custodian until it is corrected;
   2. its neighbours note it for their own choices, but it is not evidence for others, because each one compares with its own clock ([conformance, layer 3](conformance.md));
   3. it returns to normal after several consecutive heartbeats within the margin.
5. **Time of a new record.** A custodian compares the time of each new activity record with its own, with the margin of 5.1:
   1. **Within the margin:** a normal record.
   2. **Earlier (late record):** the custodian MUST accept it if its signature is valid and its time is not earlier than that of the previous record of its chain. If that previous record is not on the network, it accepts it all the same: the gap stays visible until someone publishes the missing record. Its acknowledgement marks it as **late**, with the time of arrival, so that anyone can see when it really reached the network (7.1). It counts toward the entity's quota like any other record.
   3. **Later (from the future):** the custodian MUST reject it (`clock_skew`).
   4. **Copies between custodians** (re-replication, Archive Nodes) are not checked again: they keep their original acknowledgements.
6. **Mobile devices.** Nothing is required of wallets: the freshness of a presentation is guaranteed by the `nonce`.

### 6.3. Almena Relay Node

It allows nodes that cannot receive direct connections from the Internet to take part in the network. The pattern is that of TURN or libp2p *circuit relays*.

```mermaid title="A node behind a relay: between nodes by identity, by HTTPS under the relay's domain"
flowchart LR
    W("Wallet"):::wallet -- "HTTPS<br/>relay.example.org/n/AID-A/" --> R["Relay Node<br/>relay.example.org"]:::relay
    X["Another node"]:::base -- "to the identity of A<br/>end-to-end encrypted" --> R
    R -- "through the connection<br/>that A keeps open" --> A["Node A<br/>behind NAT"]:::base
    R -- "through the connection<br/>that B keeps open" --> B["Node B<br/>behind NAT"]:::base
```

- **How a node connects.** A node behind a relay opens a connection to each of its relays and keeps it open. Everything addressed to it arrives through those connections, so it never has to accept a connection from the Internet.
- **Between nodes, by identity.** A node that wants to reach it asks the relay to connect it to its PeerId, which is bound to its AID (1.1.1); no domain is involved. That traffic MUST be end-to-end encrypted through the relay. The relay only forwards it: it cannot read it, because it is encrypted, nor alter it, because everything is signed.
- **HTTPS, under the relay's domain.** A Relay Node MUST have **its own domain and TLS certificate**. Each node it serves gets an address under that domain, `https://<relay domain>/n/<node AID>/`, with the AID exactly as it is, and the relay forwards to the node, through the connection the node keeps open, every request to that path (WebSocket included). For example, `https://relay.example.org/n/<AID>/1.0/info`. The node publishes in its entry one address per relay (8.1).
- **How it is done.** Between nodes, the relay is a libp2p **Circuit Relay v2** relay: the node makes a reservation and then registers with a signed `relay-register` message ([node, 6.8](../node/index.md)), which gives it its circuit address and its read URL. Each HTTPS request is forwarded over a libp2p stream `/almena/relay-http/1.0.0` as HTTP/1.1, with a `Forwarded` header that tells the node the client's address and the host it was called at ([node, 3.4](../node/index.md)).
- **TLS ends at the relay.** This is acceptable: what passes through it in the clear is public and signed (section 1.1), and everything else is already end-to-end encrypted, such as DIDComm messages and the channel between a console and its entity node ([interface, 10](../interface/index.md)).
- **Several relays.** A node behind a relay SHOULD use **two relays chosen at random** from the node directory, in different networks; otherwise, a relay that fails or stops forwarding its heartbeats would make it look down. How many nodes each relay serves is decided by its operator according to its capacity and stated in its entry (8.1).
- **Heartbeats.** Heartbeats and storage proofs are signed by the node itself, so the relay cannot forge them; it could only withhold them, which is what using several is for.
- **Custody.** A node behind a relay keeps custody like any other.
- **Custodian diversity.** For network diversity (section 4), the nodes that depend on the same relay count as **the same network**: if that relay goes down, several copies of a piece of data must not go down at once.
- **Metadata.** The relay sees whom the node communicates with and how much traffic it moves and, like any gateway, what is read through it. If a Mediator Node runs behind a relay, the relay also sees the IP addresses of the wallets that collect from mailboxes; that is why a Mediator Node SHOULD be exposed directly.

> **Alternative for the future.** One subdomain per node, with a wildcard DNS record and certificate for the relay. The AID could not go in the subdomain as it is, because DNS does not distinguish upper and lower case and an AID does: it would have to be written in an encoding without case.

### 6.4. Entity node

Every entity MUST have **at least one entity node**: a node **bound to the entity** that acts on its behalf. It collects the entity's messages from its mailboxes, decrypts them, keeps its keys for automatic use and is the only way into its private data. The entity console works through it ([interface, 10](../interface/index.md)).

**The entity store.** The entity's private data (decrypted messages, relationships, issued credentials, credentials it holds, forms in preparation and the internal audit log) lives in its **entity store**. The store is a role, not a technology:

- the entity node itself MAY be the store, keeping the data in its own storage; or
- the store MAY be a storage under the entity's control outside the node, which the node accesses.

In both cases **only the entity nodes access the store**: neither the console, nor the managers' wallets, nor the network. The data MUST be encrypted at rest with keys that only the entity nodes hold, and it **never** goes to the network.

Being an entity node **has nothing to do** with contributing resources to the network. An entity node may or may not have a complementary function (section 6), and which one it has bears no relation to the entity. What the network measures is only what the node contributes as a base node and with its complementary function.

Rules:

1. **Independent identity.** The node's identity (6.2) does not change when it is bound or unbound, and it is not derived from the entity.
2. **Strict separation.** The entity's keys and data MUST be separate from those the node uses on the network. Nothing of the entity is kept in custody, archived or replicated on the network.
3. **Neutral for the network.** The network neither rewards nor penalizes a node for being bound to an entity. The binding does not count as a contributed resource.
4. **Authorized by the entity.** The binding is authorized by the entity with its M-of-N threshold, by adding the node to its configuration (6.4.2), and can be **revoked** the same way, with a version without it. The node only accepts being bound with its operator's consent, given with its binding code ([interface, 10](../interface/index.md)).
5. **Redundancy.** An entity MAY bind **several nodes** at once so as not to stop if one fails (section 6.4.1).
6. **Independent of the mediator.** A node bound to an entity does not have to be its Mediator Node: the mediator stores mailboxes with encrypted messages; the entity node handles the already decrypted data.
7. **Decrypted data only at the ends.** The entity's decrypted messages and data MUST exist only on its entity nodes and in its entity store. The console only shows them during a session and keeps nothing. They never pass through the network or the mediator.
8. **A single entity for the console.** The console sees **a single entity**, regardless of how many entity nodes it has behind it; the distribution among nodes is internal.
9. **Keys for daily use.** The entity's **encryption, issuing and record** keys, and the key with which it acts as a holder, are generated and kept by the entity node in **protected key storage** (a hardware security module or equivalent, from which they cannot be extracted). They are generated during the entity's sign-up, both when creating it and when recovering it, and they are authorized and revoked with M of N in the entity configuration (6.4.2; [key inventory](../cryptography/keys.md)). Managers do not sign each credential or each record.
10. **No rotation keys.** The KERI rotation keys of the entity (its managers' keys) MUST NOT be on the node: they stay in the managers' wallets. The node prepares KEL events, versions of the configuration and approvals, and the managers sign them ([client](../client/index.md)).
11. **One node, one entity.** An entity node serves a single entity: a node MUST NOT be bound to more than one entity.

#### 6.4.1. Several bound nodes: high availability

- **One encryption key per node.** Each bound node has **its own** encryption key (a hybrid key ML-KEM-768 + P-256), listed with M of N in the entity configuration (6.4.2) and published in the `keyAgreement` of its DID document. No private key is shared between nodes.
- **Encryption for all.** The holder encrypts each message for **all** those keys at once (JWE with several recipients). Any bound node can decrypt it with its own, so if one goes down the others can still read new messages.
- **Collection without duplicates.** All bound nodes can collect from the mailbox, but only one processes each message: it is identified by its id and marked as **taken** in the entity store. A message MUST NOT be deleted from the mailbox until it is stored in the entity store: in a shared external store, or on at least **two** bound nodes if each is its own store (or on the only one there is).
- **Coordination between bound nodes.** How the bound nodes share or replicate the entity store and decide which one processes each message is internal to the entity and is up to the implementation. If they communicate with each other, they MUST do so through an **end-to-end encrypted channel, separate from the network**, with hybrid key agreement ([cryptography, 3](../cryptography/index.md)).

> **Compatibility with decoupling.** It remains true that node and entity are decoupled: a node does not **belong** to an entity and its role on the network does not depend on it. Being an entity node is an additional, optional role, authorized by the entity and revocable, not a complementary function.

#### 6.4.2. Entity configuration

What an entity uses day to day and is not a manager key goes in a single public document, the **entity configuration**. The KEL only carries the managers' keys and, for each version of the configuration, a **seal** with its hash.

| What | Where |
|---|---|
| The managers' keys and the M-of-N threshold | KEL |
| The bound entity nodes (6.4) | Configuration |
| The daily-use keys of each node: encryption (6.4.1), issuing, record and holder | Configuration |
| The mediators, each with the endpoint it signs (6.1) | Configuration |
| The approval flow for the operations that are not KEL events ([client, Approvals](../client/index.md)) | Configuration |

1. **Content.** Each version carries the entity's did:keri, its version number, the moment (UTC) from which it applies, the bound nodes (their AIDs), the daily-use keys of each node with the use of each one (encryption, issuing, record or holder), the mediators and the approval flow.
2. **Approval.** Each version is approved with the M-of-N threshold of the KEL: the managers sign, from their wallets, a KEL event that carries the seal of that version ([protocols, entity management](../protocols/index.md)). The inception event carries no seal, because the configuration contains the entity's did:keri, which is derived from that event: the first version is sealed in the KEL event that immediately follows the inception, which the founding manager signs in the same approval and which is published together with it ([client, entity sign-up](../client/index.md)). Until that event exists, the entity has no current configuration and MUST NOT be treated as operational.
3. **Where it lives.** On the network, like any other data, on the k custodians closest to its hash (section 4). It is found through the hash in the seal. The **current version** is the one with the most recent seal in the KEL.
4. **Changes.** Binding or unbinding a node, adding or removing a key, replacing a mediator and changing the approval flow are done with a new version, which the entity node prepares and the managers approve.
5. **One use per key.** A signature of the entity is only valid for the use that the configuration gives its key: a credential signed with the record key, or a record signed with the issuing key, is not valid.
6. **Keys over time.** A signature is valid if its key was in the version that applied when it was signed. Removing a key with a new version stops new signatures with it, but does not invalidate what it already signed ([incidents](incidents.md)).
7. **DID document (Almena resolution profile).** Whoever resolves a did:keri in Almena builds its DID document from the KEL, as the did:keri method says, and from the current version of the configuration. This is a **profile** of did:keri resolution: a generic did:keri resolver, which only reads the KEL, gives a different document, without these keys or services. Every participant MUST resolve an entity's did:keri with this profile.

| In the configuration | In the DID document | `id` of the verification method |
|---|---|---|
| Encryption key of each bound node | `keyAgreement` | `#enc-<AID of the node>` |
| Issuing keys | `assertionMethod` | `#issuing-<n>` |
| Record keys | `assertionMethod` | `#record-<n>` |
| Holder keys | `authentication` | `#holder-<n>` |
| Mediators | `DIDCommMessaging` services | — |

`<n>` is the number that the configuration gives each key when it is added, starting at 0 for each use; it never changes and is never reused, so a `kid` still points to the same key in later versions (item 6). The `id` states the use of each key, so a verifier checks the rule of item 5 with the DID document alone: the `kid` of a credential MUST point to an `#issuing-<n>`, and that of a record to a `#record-<n>`.

**Format.** Each version is a JSON object serialized with JCS (RFC 8785) and published as is; its network hash (1.1) is the SHA-256 of those bytes. Its members:

| Member | Content |
|---|---|
| `type` | `urn:almena:data:entity-config:1`. |
| `entity` | The entity's did:keri. |
| `version` | Integer that grows by 1 with each version, starting at 1. |
| `valid_from` | Moment from which it applies, RFC 3339 in UTC. |
| `previous` | Network hash of the previous version, or `null` in the first one. |
| `nodes` | List of bound entity nodes: `aid` (AID of the node) and `encryption_key` (JWK `AKP` with `alg` `ALM-MLKEM768-P256`). |
| `keys` | List of daily-use keys: `use` (`issuing`, `record` or `holder`), `n` (its number for that use, item 7), `node` (AID of the entity node that keeps it) and `jwk` (JWK `EC` P-256 for ES256, or `AKP` with `alg` `ALM-MLDSA65-ES256`). A key that is removed does not appear in later versions, and its `n` is never reused. |
| `mediators` | List of mediators (6.1): `aid` (AID of the Mediator Node), `endpoint` (its DIDComm URL) and `endpoint_sig`, a compact JWS signed by the mediator node as in 1.1 (*Signed by a node*), whose payload is `{"endpoint": <URL>}`, copied from the mediator's node entry (8.1). It does not name the entity, so it can be obtained before the entity's first configuration exists. |
| `approvals` | The approval flow ([client, Approvals](../client/index.md)): a list of rules with `op` (an operation code, [interface, 10.3](../interface/index.md)), `approvers` (a list of manager keys as they appear in the KEL, in CESR, or `"any"`) and `min` (how many approvals it needs). An operation without a rule needs the M-of-N threshold of the KEL. |

**Seal.** The KEL event that approves a version carries in its `a` list a KERI digest seal, `{"d": <network hash of the version>}`. The current version is the one whose seal is the most recent in the KEL; a custodian accepts a version only if its hash is in a seal of the entity's KEL, and checks that its `entity` is that of the KEL and that its `version` follows the one whose hash is in `previous`.

**Signatures with the configuration keys.** What the entity signs with a daily-use key is a JWS whose protected header carries `alg` (`ES256` or `ALM-MLDSA65-ES256`, the one of the key) and `kid` `<did:keri>#<use>-<n>`, for example `#record-0`. Whoever verifies takes the version that applied at the time of the signed data (its `time`, `iat` or date, according to its type), and the signature is valid if that version contains the key with that use and number (item 6) and the signature verifies with it.

```mermaid title="How the DID document of an entity is built"
flowchart LR
    K["KEL: managers' keys and M-of-N threshold"] -- "seal with the hash of each version" --> C["Current configuration: nodes, daily-use keys, mediators"]
    K --> D["DID document"]
    C --> D
```

#### 6.4.3. Data the entity publishes

What the entity publishes on the network, besides its KEL, its configuration (6.4.2) and its records (7.1.2), is a compact JWS signed with one of its **issuing keys**, as in 6.4.2: `kid` `<did:keri>#issuing-<n>`. Every payload carries `type` and `entity` (its did:keri), and the version of the configuration that applies is the one of its `time` (RFC 3339 in UTC), or of its `iat` where the type says so. The custodian checks what [node, 2.6](../node/index.md) says for each type.

| Type | Members besides `type` and `entity` | The custodian also checks |
|---|---|---|
| `directory-entry` (1.1.1) | `version`, `time`, `legal_name`, `trade_name` (optional), `country` (ISO 3166-1 alpha-2), `sector` (ISIC code), `domain`, `languages` (BCP 47 tags), `forms` (a list of `{code, hash}`), `trust` (the name of its Almena Trust credential, optional), `tokens` (`true` if the entity issues authorization tokens, [protocols, Authorization token](../protocols/index.md); optional, `false` if absent) and `incidents` (a list of network hashes). | That the AID of the name is that of `entity`, and that `incidents` contains every hash of the version it keeps. |
| `form` ([protocols, Forms](../protocols/index.md)) | `code` (letters `a-z`, digits and hyphens), `version`, `time`, `default_lang`, `title` and `description` (each a map from BCP 47 tag to text), `fields`, and optionally `dcql`, `paths`, `receives` (a `vct`) and `deadline`. | That `code` is valid. The wallet checks the rest. |
| `vct-metadata` | `vct`, `version`, `time`, and the members of the SD-JWT VC *Type Metadata* (`name`, `description`, `display`, `claims`, `schema`). | That the `vct` is `urn:almena:vct:<aid>:<name>:<version>` ([registries](registries.md)), that `<aid>` is that of `entity` and that the name is `urn:almena:data:vct-metadata:1:<vct>`. The types that Almena defines are part of its standard and are not published on the network. |
| `status-list` | It is a *Token Status List* JWT, with `typ` `statuslist+jwt` in the header. Its payload carries, besides `type` and `entity`, `iss` (the did:keri), `sub` (the name of the list), `iat`, `exp` and `ttl` (optional) and `status_list`. The configuration that applies is that of its `iat`. | That `sub` is the name, that its AID is that of `entity` and that `iss` is `entity`. |
| `incident` ([incidents, 6](incidents.md)) | `time`, `event` (the sequence number, in lowercase hexadecimal, of the KEL event that resolves the incident), `keys` (the compromised keys: `kid` of the configuration, or keys of the KEL in CESR), `start` (optional, RFC 3339 in UTC) and `text` (a map from BCP 47 tag to text). | That `event` is an event of the entity's KEL. |

**Almena Trust credential** (`trust-credential`). Almena Trust publishes it as a compact JWS signed with its issuing key, without selective disclosure because it is public. Its payload carries `type`, `vct` `urn:almena:vct:entity-identity:1`, `iss` (the did:keri of Almena Trust), `sub` (the did:keri of the entity), `iat`, `status` and the verified data. `status` is, as in any credential, `{"status_list": {"idx", "uri"}}`, and its `uri` names a `status-list` of Almena Trust itself: it is the revocation list with which Almena Trust withdraws its attestation ([vision](vision.md)). The configuration that applies is that of its `iat`, and the custodian checks that `iss` is Almena Trust (5.1) and that `sub` is the entity of the name. A wallet shows the entity as verified only if, besides, the entry of `status` is not set in the most recent version of that list that it can verify.

## 7. Operation records

There are **two families of records**, kept separate:

| Family | What it captures | Where it lives | Who has access |
|---|---|---|---|
| **Activity** (7.1) | What happens in a person–entity or entity–entity conversation: creation and ending of a relationship, issuance and revocation of a credential, verified presentation, and issuance, redemption and revocation of a token. | On the network, on k custodians. | **Public.** It only contains codes, timestamps, keys and salted hashes; only one of the parties to the conversation can complete the information. |
| **Entity management** (7.2) | The KEL (managers' keys, rotations), the **configuration** (entity nodes, daily-use keys, mediators) and the **internal audit log**: which manager approved what. | The KEL and the configuration, on the network. The internal audit log, on the entity nodes. | The KEL and the configuration are public. The internal audit log is **private**: the managers and an auditor to whom the entity gives access. |

**Immutable and traceable.** In both families, no record can be deleted or modified without it being detected (7.3); activity records only disappear from the network when they expire (1.1.1).

### 7.1. Activity records

It applies the criterion of [principles](principles.md) ("How F1 and F2 coexist"): what is public is signed by the entity; what concerns the person is only verifiable within the relationship or by whoever receives the proof from one of the parties.

- **Who writes and signs.** The record is written by the **entity node** (6.4), never by the mediator, which is transport only (6.0), and it is signed by the **entity**, with its record key (6.4.2). That way anyone can verify it.
- **What it contains.**
  - The **operation type** (a code in English).
  - The **timestamp** in UTC.
  - A **commitment** over the details of the operation: a salted hash. Without the salt, nobody can know which relationship or which person it refers to.
  - The hash of the previous record in the chain (section 1.2).
  - `node`, the AID of the entity node whose chain it belongs to, and `seq`, its position in that chain, starting at 0. Each record is also published under the name of its position (1.2), so anyone can ask for the record in a given position with `GET /1.0/records/{did}/{node}/{seq}` ([interface, 6](../interface/index.md)).
- **Duplicity.** Archive Nodes, which keep a full copy of everything public, apply the same duplicity detection to record chains as to the KEL (1.2): two different records signed by the entity in the same position of a chain expose it.
- **Receipt for the person.** For each recorded operation, the person receives in their wallet the **full record, already signed** by the entity, and the salt. With it they can prove that the operation existed. They reveal the salt only to whomever they want, for example an auditor.
- **Publication by either party.** If after **24 h** the record is not on the network, whoever received the receipt MUST publish it, through any node with `POST /1.0/records`: the person's wallet or, when the other party is an entity (for example, a merchant that redeems or renews a token), its entity node ([interface, 6](../interface/index.md)). The signature is the issuing entity's, so it is equally valid, and it contains nothing of the other party. The network accepts it as a **late record**, marked with its time of arrival (6.2.3), even if records before it are missing. If it rejects it for the moment because the entity has used up its quota (`quota_exceeded`), whoever publishes it tries again later. That way an entity cannot omit a record.
- **Granularity.** There is **one chain per entity–entity node pair**. That way no forks occur when an entity with several entity nodes records operations at the same time, and the chain does not group operations by relationship.
- **Personal data.** A record contains no personal data or pairwise identifiers in the clear.

#### 7.1.1. Operation codes

| Code | Operation |
|---|---|
| `relationship.created` | Creation of a relationship. |
| `relationship.ended` | Ending of a relationship. |
| `credential.issued` | Issuance of a credential. |
| `credential.revoked` | Revocation of a credential. |
| `presentation.verified` | Request accepted by the entity without issuing: it verified what the holder presented (credentials, data or documents). |
| `token.issued` | Issuance of an authorization token. |
| `token.redeemed` | Redemption of an authorization token. |
| `token.revoked` | Revocation of an authorization token, by the issuing bank or at the person's request. |
| `audit.anchored` | Anchoring of the internal audit log (7.3). |
| `record.voided` | Voiding of an earlier record due to an error (7.3). |

#### 7.1.2. Record and receipt format

1. **Record** (public, a JWS signed by the entity with its record key, 1.1 and 6.4.2): the entity (did:keri) and the entity node that keeps the chain; the sequence number in the chain and the hash of the previous record (its network hash, 1.1); the operation code and the UTC time; and the **commitment**, a SHA-256 of the salt plus the details of the operation. The fields are `type`, `entity`, `node`, `seq`, `prev`, `op`, `time` and `commitment` ([example](../protocols/example-token.md)).
2. **Details** (only inside the commitment, never in the clear): the two parties of the relationship, the message thread and the reference specific to each operation (the position in the status list of a credential, or the reference of a token). The parties are always the two ends of the relationship over which the message of the operation travels, and the receipt goes to the other end. In a token, issuance and revocation are between the person and the bank, and renewal and redemption between the merchant and the bank, so the merchant never receives the person's identifier.
3. **Receipt** (only for the other party): the record (its JWS), the salt and the details. With them the commitment can be checked.
4. **Computing the commitment:** `SHA-256(salt ‖ JCS(details))`. The salt is 32 random bytes, different in each record; JCS is the JSON canonicalization of RFC 8785; the two `parties` are sorted by Unicode code point, as JCS does. The salt and the commitment are written in base64url without padding. There is a test vector in the [example of a payment with a token](../protocols/example-token.md).
5. **Technical records:** they carry their data in the clear and have no `commitment`, because there is nothing to hide. `audit.anchored` carries `audit_seq`, the number of the last entry of the internal audit log (starting at 0), and `audit_hash`, the hash of that entry (SHA-256 in CESR, like network hashes, 1.1). `record.voided` carries `voids`, `{"node": <AID>, "seq": <n>}`, the chain and position of the record it voids, which may be in the chain of any of the entity's nodes (for example, a record signed with a stolen key, [incidents](incidents.md)). The other fields are those of item 1. Neither contains personal data.

```mermaid title="Chain of records of an entity node"
flowchart RL
    R3["Record n+1<br/>prev = hash of n"] -- "prev" --> R2["Record n<br/>prev = hash of n−1<br/>code · UTC time · commitment<br/>signed by the entity"] -- "prev" --> R1["Record n−1"]
```

**Who sees what.**

| Who | What they have | What they can do |
|---|---|---|
| Anyone (nodes, observers) | The record: entity, code, time, commitment. | Verify the signature and the chain. They cannot know who it refers to. |
| The other party (person or entity) | The receipt: record, salt and details. | Prove the operation and check the commitment. |
| Whoever receives the receipt from a party | The same receipt. | The same: only that operation, nothing more. |
| Nobody, after the salt is deleted | The record alone. | Nothing: it becomes anonymous (7.4). |

### 7.2. Internal management audit log

- **What it captures.** Each management action that does not go in the KEL or in the configuration: publishing or withdrawing a form, approving an operation, inviting a manager, configuring an entity node, signing in to the console.
- **Who signs.** Each entry is signed by the **manager** who performed or approved the action, with their manager key from their wallet, and the entity node chains it. Console sign-ins are recorded by the entity node itself.
- **Where it lives.** In the entity store (6.4). It never goes to the network in the clear.
- **One log per node.** When the entity has several bound nodes (6.4.1), each keeps **its own** chain of the audit log, with the entries of the actions it handled, and anchors it in its own activity chain (7.3, item 4). The entity's audit log is the union of those chains, ordered by time.
- **Access.** The managers, and an auditor to whom the entity gives a copy or access.

### 7.3. Immutability and traceability

No record, of either family, can be deleted before it expires (1.1.1):

1. **Hash chain.** Each record contains the hash of the previous one in its chain and is signed. Deleting or changing one breaks the chain. When the oldest records of a chain expire, the chain is checked from the oldest one still on the network, and the expired ones do not count as gaps.
2. **Append only.** Implementations MUST NOT offer any operation to delete or modify records. An error is corrected with a new record that voids the earlier one.
3. **Copies outside the entity's control.** Activity records live on k custodians assigned by the network (section 4), so the entity cannot ask for them to be deleted.
4. **Anchoring of the private audit log.** Each entity node publishes on the network, **every 24 h and also after each change in the KEL**, in the activity chain, an **anchoring record** with the hash of the last entry of its chain of the internal audit log and its sequence number. That way the content remains private, but any later deletion or rewrite is detected by comparing with the anchor.
5. **Duplicity.** The custodians of the KEL and the Archive Nodes detect an entity that presents two different versions of its KEL or of a chain, and keep both as proof (1.2 and 7.1). For a chain, any node detects it by asking for a position: the custodians of that position return every distinct record they have.
6. **Receipts.** The person keeps the signed records of their operations and publishes them if the entity does not (7.1). If the entity puts a different record in that same position of its chain, there are two records signed by it in the same slot: a duplicity that the Archive Nodes detect and that proves the fraud.

### 7.4. Activity records and GDPR (basis pending expert review)

For whoever does not have the salt, an activity record is anonymous. But the entity and the person do have it, so for them it is **pseudonymized** data, which the GDPR still considers personal. Therefore:

1. **Minimization.** A record only carries an operation code, the time, the entity's keys and a salted hash. Never names, did:peer or data in the clear.
2. **Long, random salt.** The salt MUST be at least **256 bits** long and random, so that it cannot be guessed by trying values (dictionary attack).
3. **Erasure by destroying the salt.** If the person exercises their right to erasure (with `erase` in the `close` message, [protocols](../protocols/index.md)), the entity and the wallet MUST delete the salt. The record on the network can no longer be associated with anyone, becomes anonymous and can stay in the chain without breaking immutability (7.3).
4. **Legal obligation.** If the entity must keep the proof by law, it keeps the salt for as long as that obligation lasts.
5. **Limited conservation.** Activity records expire on the network after the period of their type ([registries, 6](registries.md)): the network does not keep them indefinitely.

> This justification is a design basis. It must be reviewed by a data protection expert before the specification is published.

## 8. Access to the network: gateways and bootstrap list

**There is no single mandatory URL** for accessing the network: that would be a central point (P4).

- **Gateways (every node).** Every node MUST offer public **read** access to the network: it is a base node function, not a node type. A directly exposed node SHOULD use **its own domain and TLS certificate**; one behind relays offers it at the address each relay gives it under its own domain (6.3). Each node declares its read URL in the **node directory**, one per relay if it is behind relays.
- **Node directory.** See 8.1.
- **Bootstrap list.** Wallets, entity consoles and nodes MUST ship with a **bootstrap list** with gateways from **several different operators**. It is only an **entry point** for finding the network: it grants no permissions and has no authority. Afterwards it is updated from the node directory.
- **Use.** Whoever queries SHOULD try several gateways, choose at random or by latency and switch to another if one fails.
- **No trust in the gateway.** Everything a gateway returns is verified by hash and signature (section 1.1). A gateway cannot lie: it can only fail, refuse to answer or leave entries out of a list, and that is why several are used. Whoever chooses nodes at random from the node directory, such as the mediators of a person or an entity, SHOULD gather it from at least two gateways of different operators, such as those of the bootstrap list.
- **Read only.** Gateways are for reading the network. The only exception is publishing an activity record signed by an entity (`POST /1.0/records`, 7.1), which the node delivers to its custodians. Mailboxes remain at each person's and entity's mediators ([interface](../interface/index.md)).

### 8.1. Node directory

**Open entry.** Anyone can bring up a node. Nobody signs or controls the directory: the network's integrity comes from its rules (entry period, monitoring between nodes, clock, custody on k nodes).

1. **Own entry.** Each node publishes in the DHT a **signed entry** with its KERI identity: its address and read URL (one of each per relay if it is behind relays, 6.3), its complementary function if it has one, its entry date and, for information only, its implementation and version. Nobody can publish or change another node's entry.
2. **The directory is the sum of the entries.** Every node MUST keep a **full local copy** of the directory, because it needs it to compute custodians (section 4). Each new or renewed entry, each withdrawal and each piece of evidence is published in the DHT and also **broadcast** on the libp2p gossipsub topic `/almena/nodes/1.0.0`. A node that starts downloads the directory from several neighbours and then follows the topic. It asks for it with `get` and the reserved key `urn:almena:nodes:1` ([node, 6.3](../node/index.md)); the neighbour answers with `data`, whose `data` is the list of the current entries it keeps, each as published, and whose `acks` is empty. The node verifies each entry as if it had arrived through the topic; every 24 h it compares it with its neighbours to recover what it missed. Whoever receives an entry verifies its signature before keeping or forwarding it. Any node serves its copy at `GET /1.0/nodes` ([interface, 6](../interface/index.md)), with each node's KEL beside its entry, so that a client that does not take part in the DHT can verify the entries, their acknowledgements and the evidence.
3. **Validity.** An entry is **current** for **24 h** from its publication, and the node renews it before then. If it does not, it stops counting in the directory on its own (item 6). Validity is not the same as retention: the network keeps the last version of each entry, even when it is no longer current, according to the expiry of its type ([registries, 6](registries.md)).
4. **Joining.** Starting and publishing the entry is enough. During the entry period (5.1) the node works, but it is neither a custodian nor a mediator, except in a small network (section 4).
5. **Voluntary withdrawal.** The node publishes a signed **withdrawal entry**.
6. **Inactivity.** A node that does not renew its entry within 24 h (item 3) is **inactive** for everyone and is not used to assign mediators or custodians. If it comes back, it rejoins without repeating the entry period.
7. **Checking what it declares.** If a node declares a function and does not respond as such, whoever observes it notes it and stops choosing it for that function. A lack of response is not evidence for others (item 8).
8. **Temporary exclusion.** Only evidence that anyone can check counts: a wrong response to a storage challenge, or two signed messages from the node that contradict each other ([node, 6.6](../node/index.md)). The evidence is served with the node's entry, so everyone sees the same. A node with repeated evidence is excluded from custody and mediation for a period that grows with each repetition, without any authority having to expel it: the first piece of evidence is only noted; the second excludes it for 1 day, and each further one doubles the period (2, 4, 8 days…), counted from the time of the latest evidence. Evidence never expires, so the count never goes back.

**Entry content.** Besides what item 1 lists, the entry carries the node's PeerId and `peer_sig`, the signature of the PeerId's key (ECDSA P-256) over the AID, so it is the cross-signed association between its AID and its PeerId (1.1.1); a custodian MUST reject an entry whose `peer_sig` is not valid (see *Format of `peer_sig`* below); the disk and upload it contributes, at least the minimums (5.1); the protocol versions the node speaks; its management key ([interface, 10.1](../interface/index.md)); for a Mediator Node, its DIDComm URL, its encryption key and the proof-of-work difficulty for opening a mailbox (section 10); and for a Relay Node, how many nodes it accepts. It is a JWS signed by the node, with an increasing `version` (1.2).

**Format of `peer_sig`.** A PeerId of an ECDSA key is a hash of the key, so the key travels in the signature itself. `peer_sig` is a JWS in compact serialization, signed with the PeerId key:

- protected header: `alg` `ES256` and `jwk`, the public PeerId key as a JWK of type `EC` and curve `P-256` (only `kty`, `crv`, `x` and `y`);
- payload: the JSON object `{"aid": "<AID of the node>", "peer_id": "<PeerId>"}`, with the PeerId in its usual base58 text form.

It is valid if the signature verifies with that `jwk`; the PeerId that libp2p derives from that key is the one in the payload and the one in the entry; and the `aid` is the AID that signs the entry. Since the PeerId key does not rotate, `peer_sig` only changes if the AID does.

**Entry fields.** The payload of the entry is a JSON object with these members; a custodian MUST reject an entry that lacks a required one:

| Member | Content |
|---|---|
| `type` | `urn:almena:data:node-entry:1`. |
| `aid` | AID of the node, which signs the JWS. |
| `version` | Increasing integer (1.2). |
| `date` | Publication of this version, RFC 3339 in UTC; the entry is current for 24 h from it (item 3). |
| `peer_id`, `peer_sig` | The PeerId and its cross-signature (above). |
| `addresses` | List of libp2p multiaddrs, without `/p2p/`; behind relays, the circuit address each relay gives it, `<relay address>/p2p/<relay PeerId>/p2p-circuit`, the only form that carries `/p2p/` (6.3). |
| `read_urls` | List of HTTPS base URLs of the read routes, one per relay if it is behind relays ([interface, 6](../interface/index.md)). |
| `disk`, `upload` | Disk it contributes, in bytes, and upload, in bits per second (5.1). |
| `protocols` | Versions of the protocol between nodes it speaks, for example `["node/1.0"]`. |
| `management_key` | Its management key, a JWK of type `AKP` with `alg` `ALM-MLKEM768-P256` ([interface, 10.1](../interface/index.md)). |
| `function` | Optional: `mediator`, `archive`, `push` or `relay`. |
| `mediator` | Only for a Mediator Node: `didcomm_url`, `encryption_key` (JWK `AKP`), `pow_difficulty` (section 10) and `endpoint_sig`, the compact JWS with payload `{"endpoint": <didcomm_url>}` that entities copy into their configuration (6.4.2). |
| `relay` | Only for a Relay Node: `capacity`, how many nodes it accepts. |
| `seniority` | Optional: the `publish-ack` messages ([node, 6.4](../node/index.md)) that the custodians of its entry signed for a version with this PeerId, the earliest one of each custodian, at most k. The entry period (6.2.2) counts from the `created_time` of the third one in time order among different signers; whoever reads checks each signature with the signer's KEL, that its `key` is the name of this entry and that its `peer_id` is this entry's. Without at least 3 valid ones, the period has not started. |
| `implementation` | Optional and informative: `name` and `version`. |

A **withdrawal** carries only `type`, `aid`, `version`, `date` and `"withdrawn": true`.

Pattern references: Bitcoin's *DNS seeds* and IPFS's list of public gateways.

> **Friction with self-sufficiency.** Domains (DNS) and TLS certificates depend on external services. This is mitigated with several domains from different operators and with verification by hash and signature, which makes trust independent of DNS and of the certificate.

## 9. Contributed resources

The network is built with the resources its **node operators** contribute, altruistically or in their own interest. In v2026-12-beta **there are no rewards, payments or fees** (see "Future" below).

- **Verifiable metering (kept).** Resources are measured with proofs that others can check, not with what the node itself declares. This serves to detect non-compliance, to choose well where there is a choice (mediators, relays, gateways) and to curb fake identities (6.2.2). Only what anyone can check has consequences for everyone (8.1):
  - **Custodied disk:** periodic storage proofs over the assigned information.
  - **Availability:** checks by other nodes during mutual monitoring ([conformance, layer 3](conformance.md)).
- **Storage proofs.**
  1. **Random challenge.** Once a day, a randomly chosen neighbouring node sends each custodian a random number (*nonce*) for a piece of data it keeps custody of. The custodian answers with the **SHA-256 of the nonce followed by the data**, which it can only compute if it keeps the whole piece of data. The checker gets the data from another custodian or a cache and computes the same value, so anyone who has the data can check the response.
  2. **Correct response:** a signed acknowledgement is left.
  3. **Wrong response:** anyone can check it, so the neighbour generates **signed evidence** (8.1) and the next closest node copies the data, so that there are still k copies (section 4).
  4. **No response:** it is not proof for others. The neighbour keeps its own copy of the data until that custodian answers one of its challenges again, and stops choosing it where it has a choice.
  5. **Repeated evidence:** temporary exclusion (8.1).
- **Future (out of v2026-12-beta).** Rewards for whoever runs nodes, fees and the buying and selling of node services, and with them the metering of bandwidth and of hosted mailboxes. The measurements above are the basis on which they could be built.

## 10. Limits against abuse

- **Quotas per entity and day:** publications and space on the network, to curb abuse and not to charge. The values will be set with the performance tests. When the quota is exceeded, the network rejects with a clear error (`quota_exceeded`) and the entity can try again the next day, at no cost.
- **Quota by age.** During its first **30 days**, counted from its inception event, an entity has **10 %** of the quota. An entity with an Almena Trust credential has the full quota from the start. Creating many entities therefore does not multiply the quota.
- **Proof of work.** A mediator MUST ask for a proof of work to open a mailbox, and MAY ask for one for each message it receives for a mailbox when it is under load. The mediator gives a random `challenge` (at least 16 bytes) and a difficulty `d`; the sender finds a `nonce` such that SHA-256(`challenge` ‖ `nonce`) begins with at least `d` zero bits, and sends both back in a `pow` field. Each challenge is valid once and for a few minutes. The mediator publishes in its entry the difficulty for opening a mailbox (8.1), and when it asks for a proof for a message it answers `pow_required` with the challenge and the difficulty ([interface, 9](../interface/index.md)). The difficulty SHOULD cost a phone well under a second. The encoding and the exchange are in [interface, 3.2](../interface/index.md).
- **Caps per mailbox and per address.** A mediator MUST set a maximum size and number of pending messages for each mailbox, and when they are reached it rejects new messages with `mailbox_full` until the owner collects them. It SHOULD also limit, per network address, how many mailboxes are opened and how many messages are sent.
- **Cap per node.** It limits how many persons and entities a single node serves as a mediator. Since mediators are assigned at random and SHOULD be in different networks (6.1), no party depends on a single operator.

**Future (out of v2026-12-beta).** A **resource market** in which operators offer services of their nodes with signed offers, entities contract them with a service agreement and monitoring between nodes checks compliance.

## 11. Open questions

These persistence points remain open for a later version:

1. **Personal data of node operators** (pending legal review, like the basis of 7.4). A node entry carries the network address of its operator, who may be a person, and neither node entries nor misbehaviour evidence expire ([registries, 6](registries.md)).
