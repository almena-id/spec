---
title: "Glossary"
sidebar:
  order: 3
---

Terms with a specific meaning in the Almena specifications. When a document uses one of these terms, it does so with the meaning defined here.

Next to each term, its Spanish equivalent is given, as used in the Spanish translation.

| Term | Spanish | Definition |
|---|---|---|
| **Almena** | Almena | Short form of Almena ID, used in compound names such as Almena Trust or the Almena network. |
| **Almena ID** | Almena ID | The decentralized platform, in its first stage an identity platform, and the name of its specifications: the public standard that defines nodes, clients (wallet and entity console), interface and protocols. |
| **Network** | Red | The set of conformant nodes that operate together. |
| **Node** | Nodo | Physical component on which the network lives and the way to contribute resources to it. It answers queries about the network's information and keeps custody of the information the network assigns to it. It has a single type: Almena Node (base) or one of the types that add a function (Mediator, Archive, Push, Relay). It does not belong to any entity. |
| **Client** | Cliente | Component that lets a user interact with the network through one or more nodes. There are two: the wallet, for persons, and the entity console, for entities. |
| **Wallet** | Wallet | Mobile Almena client, only for natural persons. It signs, sends and receives messages, and stores the data it obtains. It also keeps the person's manager credentials and manager keys, and signs their approvals. |
| **Entity console** | Consola de entidad | Desktop Almena client, only for entities. It is stateless: a manager signs in with a QR code from their wallet, and it works through the entity's nodes ([client](../client/index.md)). |
| **Node identity** | Identidad de nodo | A node's own KERI AID, generated on its first start. It does not depend on any entity or person ([network, 6.2](network.md)). |
| **Heartbeat** | Latido | Signed, numbered signal that an active node emits periodically. It shows whether a node identity is in use. |
| **Account** | Cuenta | A person's identity in their wallet (its seed and keys). There is no central account: the person signs in to the console with it. |
| **Manager credential** | Credencial de gestor | Credential that an entity issues to a person to make them its manager. It lets them sign in to the console and identifies their manager keys ([client](../client/index.md)). |
| **User** | Usuario | Almena participant: a natural person or an entity. It owns its data. Colloquially, and unless stated otherwise, "user" refers to a natural person. |
| **Natural person** | Persona física | User who is an individual. Deals with the network through a wallet. |
| **Entity** | Entidad | User that is an organization. It is a logical element, with its own identity and a public DID document, and receives its messages at the mediators assigned to it. It may run its own nodes or use those of other operators. Besides owning its data, it acts as a data provider for other users. It is managed by natural persons (managers) from the entity console, and they sign its operations from their wallets. It has at least one entity node. |
| **Holder** | Holder | Role of whoever holds data about itself and decides when and to whom to present it. Held by persons and entities. |
| **Verifier** | Verifier | Role of whoever requests data from another user and checks that it is valid. Held by persons and entities. |
| **Issuer** | Issuer | Role of whoever issues data about another user. Held only by some entities. |
| **Operator** | Operador | Person or organization that physically deploys and maintains a node. It may be an entity, a person or any organization. It contributes its resources to the network, altruistically or in their own interest. |
| **Custodian node** | Nodo custodio | Node that persists part of the network's information. They are the k nodes closest to the data's hash in the DHT, with network diversity; they are never chosen by the entity that owns the information. |
| **Entity node** | Nodo de entidad | Role of a node bound to an entity with M of N in its configuration. It acts on the entity's behalf, keeps its keys for daily use in protected storage and is the only way into its entity store. Every entity has at least one. It is independent of what the node contributes to the network ([network, 6.4](network.md)). |
| **Entity configuration** | Configuración de la entidad | Public document with an entity's bound nodes, daily-use keys and mediators. Each version is approved with M of N through a seal in the KEL, and the DID document is built from the KEL and the current version ([network, 6.4.2](network.md)). |
| **Entity store** | Almacén de la entidad | Where an entity's private data lives. The entity node may be the store or access one under the entity's control; only entity nodes access it, and nothing of it goes to the network ([network, 6.4](network.md)). |
| **Complementary function** | Funcionalidad complementaria | Set of functions that a node MAY enable in addition to those of the base node: Mediator, Archive, Push or Relay. At most one per node. Also called *node type* ([network, 6](network.md)). |
| **Mediator node** | Nodo mediador | Synonym of Almena Mediator Node: it hosts mailboxes of persons and entities. Each is assigned 3 at random at sign-up. |
| **Resource market** | Mercado de recursos | *(Future, out of v2026-12-beta.)* Mechanism through which operators would offer services of their nodes and entities would contract them. |
| **Service agreement** | Acuerdo de servicio | *(Future.)* Agreement signed by an entity and an operator about a resource market service. Compliance is checked by monitoring between nodes. |
| **Quota** | Cuota | Limit on network use per entity and day (publications and space), to curb abuse. When exceeded, error `quota_exceeded`. |
| **Reward** | Recompensa | *(Future, out of v2026-12-beta.)* Compensation to whoever runs a node according to the resources it contributes, measured verifiably. |
| **Persistence tier** | Grado de persistencia | Level of replication of an entity's information on the network. There is a mandatory basic tier (k custodians). *(Higher tiers: future, out of v2026-12-beta.)* |
| **Content addressing** | Direccionamiento por contenido | Way of identifying a piece of information by a hash of its content, instead of by its location. It allows requesting it from any node and checking that it is the right one. |
| **Gateway** | Gateway | Function of every node: public read access to the network, with its own domain or through a Relay Node. It is not trusted: everything it serves is verified by hash and signature. |
| **Node directory** | Directorio de nodos | The sum of the entries that each node publishes, signed by itself, in the DHT. Nobody controls it ([network, 8.1](network.md)). |
| **Bootstrap list** | Lista de arranque | List of gateways from several operators that wallets, entity consoles and nodes ship with to connect to the network for the first time. It is updated from the node directory. |
| **Cache** | Caché | Temporary copy that a node keeps of information it does not keep custody of. It does not count towards persistence. |
| **KERI** | KERI | *Key Event Receipt Infrastructure*: system of self-certifying identifiers with a verifiable key history. Used by entities. |
| **AID** | AID | KERI self-certifying identifier. It is the identifier of an entity, expressed as `did:keri`, and of each node. |
| **KEL** | KEL | *Key Event Log*: chained, signed log of an AID's key events (inception, rotations, interactions). |
| **Pre-rotation** | Pre-rotación | Advance commitment to an AID's next key, so that exposure of the current one does not allow taking control (it does not cover the theft of a device that holds both). |
| **Backup key** | Clave de respaldo | Entity key kept offline on a printed sheet. Only its hash is in the KEL, and on its own it allows a recovery rotation when the managers cannot reach the threshold ([client](../client/index.md)). |
| **Witness** | Testigo | In KERI, a node chosen by the controller that receives, signs and stores its KEL. Almena does not use witnesses: the custodians of each KEL keep it ([network, 1.2](network.md)). |
| **Watcher** | Watcher | Observer that monitors KELs and detects duplicity. In Almena, the custodians of each KEL and the Archive Nodes ([network, 1.2](network.md)). |
| **Duplicity** | Duplicidad | Two different versions, both signed by the same entity, of the same KEL event or of the same position in a record chain. The custodians and Archive Nodes keep both as proof ([network, 1.2](network.md)). |
| **Seal** | Sello | In KERI, the hash of a document carried by a KEL event, so that the event approves that document. In Almena, each version of the entity configuration is approved this way ([network, 6.4.2](network.md)). |
| **did:peer** | did:peer | DID method for relationships between two parties, without publication. Persons use the **did:peer:4** variant in their pairwise relationships. |
| **did:keri** | did:keri | DID method with which an entity's KERI AID is expressed. |
| **Record chain** | Cadena de registros | Append-only sequence of signed records in which each one contains the hash of the previous one. There is one for each entity–entity node pair ([network, 7.1](network.md)). |
| **Implementation** | Implementación | Specific software that meets a specification, identified by name and version. Published by a developer. |
| **Instance** | Instancia | Specific running node or wallet that uses an implementation. |
| **Conformance suite** | Suite de conformidad | Public set of tests that checks whether an implementation meets the specification. |
| **Conformance credential** | Credencial de conformidad | Verifiable credential that Almena Trust issues, at the developer's request, about an implementation and version that has passed the conformance suite. |
| **Misbehaviour evidence** | Evidencia de incumplimiento | Proof signed by a node, which anyone can check, that another node is not compliant: a wrong response to a storage challenge, or two signed messages that contradict each other. |
| **User verification** | Verificación del usuario | Local check, on the device, that whoever is using the wallet is its owner (biometrics or equivalent). |
| **FIDO2 security key** | Llave FIDO2 | External hardware authenticator following the FIDO2 standards (WebAuthn and CTAP2). *(Out of v2026-12-beta.)* |
| **SD-JWT** | SD-JWT | JWT-based credential format that allows selective disclosure of claims (IETF). Almena's credential format, signed with ES256 or ML-DSA-65 + ES256. |
| **ML-KEM** | ML-KEM | Post-quantum key encapsulation standard (FIPS 203). Almena uses ML-KEM-768 combined with P-256. |
| **ML-DSA** | ML-DSA | Post-quantum signature standard (FIPS 204). Almena uses ML-DSA-65 combined with ES256. |
| **Hybrid cryptography** | Criptografía híbrida | Combination of a classical algorithm and a post-quantum one, so that security holds while either of the two holds. |
| **Harvest now, decrypt later** | Guardar ahora, descifrar después | Storing encrypted data today to decrypt it when a quantum computer exists. It is why encryption is already hybrid. |
| **Single-use credential** | Credencial de un solo uso | Credential that the wallet presents only once, so that different presentations cannot be correlated by the signature. |
| **Epoch** | Época | *(Future, out of v2026-12-beta.)* Fixed period after which a public seed for drawing custodians would change. |
| **Node binding** | Vinculación (de nodo) | Authorization, with M of N in an entity's configuration, by which a node becomes its entity node. It is revocable and does not imply ownership ([network, 6.4](network.md)). |
| **Node–Client Interface** | Interfaz nodo–cliente | Contract that defines how a node and a client (the wallet or the entity console) communicate. It is the only thing each needs to know about the other. |
| **Specification** | Especificación | Normative document that defines what an implementation must do to be conformant. |
| **Conformant** | Conforme | Said of an implementation that meets all the MUST requirements of the specifications that apply to it. |
| **Verifiable credential** | Credencial verificable | Set of data about a holder, issued and signed by an issuer, that a verifier can check without consulting the issuer or keeping a copy of the data. It is the means by which data circulates in Almena. |
| **DID (Decentralized Identifier)** | DID | Decentralized identifier that a participant controls without depending on a central authority. |
| **DID document** | DID document | Document associated with a DID with the public keys and the information needed to communicate with its controller. Public for entities, private for persons. |
| **Verifiable presentation** | Presentación verificable | Set of data, from one or more credentials, that a holder signs and delivers to a verifier. |
| **Issuance** | Emisión | Operation in which an issuer delivers a verifiable credential to a holder that has requested it. |
| **Form** | Formulario | Public, versioned definition of what an entity asks for in an exchange (data, documents and credentials, with their purpose), optionally with several paths for the person to choose from. Each entity composes its forms as it wishes, and decides the result of each request: a credential, an acceptance or a rejection ([protocols](../protocols/index.md)). |
| **Exchange** | Intercambio | Common flow (form, signed request, acknowledgement and response) of issuance and verification; only the response changes ([protocols](../protocols/index.md)). |
| **Pairwise identifier** | Identificador pairwise | DID that a person uses in a single relationship with another participant. Each relationship has its own, so that nobody outside the relationship can link it to the person or to their other relationships. Its DID document is known only to the two parties. |
| **Relationship** | Relación | Link between two participants. The person uses in it a pairwise identifier specific to that relationship; an entity uses its public DID. |
| **Record** | Registro | Evidence of an operation that the entity node publishes on the network, signed by the entity. It contains the operation type, the timestamp and a commitment (salted hash) over the details. It contains no personal data. |
| **Activity record** | Registro de actividad | Public record of an operation between parties (person–entity or entity–entity), with only codes, timestamps, keys and salted hashes ([network, 7](network.md)). |
| **Internal audit log** | Auditoría interna | Private log, on the entity nodes, of which manager performed each management action. Immutable and anchored on the network ([network, 7.2](network.md)). |
| **Record receipt** | Recibo de registro | The full record, signed by the entity, plus the salt, which the other party receives in the same response message. It serves to prove the operation and to publish it if the entity did not ([protocols](../protocols/index.md)). |
| **Late record** | Registro tardío | Activity record that reaches the network after the time margin, for example the receipt that a wallet publishes because the entity did not. It is accepted even if earlier records are missing, and the custodians' acknowledgements mark it as late, with its time of arrival ([network, 6.2.3](network.md)). |
| **Protocol** | Protocolo | Set of messages between participants (for example, the exchange or the authorization token). Specified in `protocols/`. |
| **DIDComm v2** | DIDComm v2 | Secure messaging protocol between DID controllers, from the Decentralized Identity Foundation. It is Almena's means of communication. |
| **Mediator** | Mediador | Role of the node that receives and stores DIDComm messages for a participant until the participant collects them. |
| **Push service** | Servicio de push | Service run by whoever publishes a wallet to wake it up with an operating system notification. It is provided by an Almena Push Node of the publisher. It receives only an empty notice from the mediator node. |
| **Mailbox** | Buzón | Space at a mediator where a person or an entity receives its messages. A person has one per relationship. |
| **Almena Node** | Almena Node | Base node: own identity, heartbeats, DHT, answering queries, public read access (gateway) and mandatory custody. Every node is one. |
| **Almena Mediator Node** | Almena Mediator Node | Node that also hosts DIDComm mailboxes of persons and entities. It is transport only: it connects person–entity or entity–entity, does not process messages and does not store them outside the mailbox. |
| **Almena Archive Node** | Almena Archive Node | Node that also keeps a full copy of the network's information (never the mailboxes or expired data) and answers searches over it. |
| **Almena Push Node** | Almena Push Node | Node that also notifies a publisher's wallets. |
| **Almena Relay Node** | Almena Relay Node | Node that also gives Internet access to nodes that cannot be exposed directly (for example, behind NAT), forwarding their traffic. It has its own domain, under which each node it serves has its address (`/n/<AID>/`). |
| **DHT** | DHT | Distributed hash table: mechanism with which any node locates which nodes store a piece of data without any of them storing everything. |
| **Entity directory** | Directorio de entidades | Public index of the network with the entities, from which a holder finds them to start a relationship. |
| **Entity identity credential** | Credencial de identidad de entidad | Credential that Almena Trust publishes on the network about an entity that requests it. It certifies that the entity is who it claims to be, not that it is competent to issue a type of credential. |
| **Almena Trust** | Almena Trust | First and, initially, only verification entity. Root of trust of the platform. |
| **Root of trust** | Raíz de confianza | Entity from which the whole chain of trust starts. In Almena, Almena Trust. |
| **Verification entity** | Entidad de verificación | Platform entity whose role is to issue attestations about other entities, for example that an entity is who it claims to be. |
| **Entity attestation** | Verificación (de entidad) | Verifiable credential that the verification entity issues about another entity. |
| **Trust framework** | Marco de confianza | Rules that determine which issuers are trusted and for what. In Almena, Almena Trust only verifies identities; which issuer to trust for each piece of data is decided by each participant (P10). |
| **Selective disclosure** | Divulgación selectiva | Presentation of only some attributes of a credential, without revealing the rest. |
| **Predicate** | Predicado | Boolean fact about a piece of data (for example `age_over_18`) that the issuer precomputes and includes in the credential, so that the wallet can reveal it without revealing the data. |
| **Peer** | Par | Another node with which a node communicates: to query or fetch information, keep custody of it or monitor each other. |
| **Authorization token** | Token de autorización | Personal, non-transferable permission that an entity issues, with the person's authorization, so that another specific entity can perform an operation without knowing the underlying data. See [UC-01](use-cases.md). |
| **Timestamp** | Marca de tiempo | Instant at which an operation occurs, always in UTC according to RFC 3339. Basis of traceability. |
| **Capability** | Capacidad | Optional functionality that a node or client announces it supports, with `GET /1.0/info` or with Discover Features 2.0 ([interface, 8](../interface/index.md)). |

## Terms pending definition

None for now.
