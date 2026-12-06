---
title: "Protocols between participants"
sidebar:
  order: 0
  label: "Specification"
---

This document specifies the **messages that participants exchange** (persons and entities) within their relationships, regardless of how they are transported. They are implemented by whoever acts as a participant: the wallet on behalf of a person and, on behalf of an entity, its entity node ([network, 6.4](../framework/network.md)).

v2026-12-beta content:

- **First contact:** normally started by the holder, from the public entity directory or from a link or QR code ([interface, 3.1](../interface/index.md)).
- **Forms:** the public, versioned definition with which an entity describes what it asks for or what it offers.
- **Exchange:** a single flow for issuance and verification ([vision, 4.1](../framework/vision.md)).
- **Authorization token:** issuance, redemption between entities, expiry, renewal and revocation ([UC-01](../framework/use-cases.md)).
- **Records and receipts:** what the person receives when an operation is recorded on the network ([network, section 7](../framework/network.md)).
- **Entity management:** the manager credential, signing in to the entity console and the managers' approvals ([client](../client/index.md)).

A complete case with every message written out, and test vectors, is in [Example: payment with a token](example-token.md).

A document in `protocols/` MUST NOT depend on `node/` or `client/`.

## First contact

The steps to find the entity, check its identity and choose the form are in the [interface, 3.1](../interface/index.md). The messages are defined here.

**No prior handshake.** There is no prior exchange to create the connection: the relationship is born with the first message, which is already the form request.

1. The first message MUST carry the person's **full did:peer:4** and their **mailbox** (so that the entity can reply), the reference to the form version, the filled-in fields, the attachments and the person's signature.
2. The relationship exists from the moment the entity gives its **final response** to the first complete `request` (the one that carries the presentations, if the form asks for them): `issue`, `result` or a rejection. Intermediate messages (`ack`, `presentation-request`) do not create it, nor does a problem report for a protocol error (`invalid_format`, `invalid_signature`, `nonce_invalid`, `credential_revoked`, `form_version_inactive`, `not_found`), after which the holder MAY correct and resend the `request` in the same thread: only `request_rejected` is a rejection. A thread carries a single request; a complete `request` replaces the one that was waiting for its presentations. The same rule applies at a counter. At that moment the entity MUST write the `relationship.created` record ([network, 7.1.1](../framework/network.md)).
3. If the entity does not respond, there is no relationship and no record, and the wallet SHOULD tell the person.

**While it is being processed.**

1. **Acknowledgement of receipt.** On receiving a request, the entity SHOULD automatically respond with a **received** message. The wallet shows the request as **pending**.
2. **No imposed deadline.** How long it takes to resolve is up to the entity (P10). A form MAY state an **indicative deadline**, which the wallet shows the person.
3. **Cancellation.** The person MAY cancel a pending request. The wallet sends a **cancellation** message and the entity stops processing it.
4. **No acknowledgement.** If the acknowledgement does not arrive within **24 hours**, the wallet SHOULD warn the person that the entity has not replied.

```mermaid title="First contact: the relationship is born with the first request"
sequenceDiagram
    %% kinds: W=wallet E=entity
    actor P as Person
    participant W as Wallet
    participant E as Entity
    P->>W: Opens the invitation (almena:// link or QR) or the entity directory
    W->>W: Checks the entity's identity (Almena Trust)
    W->>P: Shows the form, the data requested and its purpose
    P->>W: Fills in and approves
    W->>E: request (full did:peer:4, mailbox, form version, fields, attachments, signature)
    E-->>W: ack ("received")
    W->>P: Request pending
    opt The person cancels
        W->>E: cancel
    end
    alt The entity responds
        E->>W: issue / result, or problem report request_rejected
        Note over E: Writes relationship.created and attaches the receipt
    else No ack within 24 h
        W->>P: Warns that the entity has not replied (no relationship, no record)
    end
```

**One relationship per entity.**

1. If the person already has a relationship with the entity, the wallet MUST reuse it (same did:peer:4 and same mailbox). No other is created and no new `relationship.created` is written.
2. Subsequent requests use that relationship with the same flow: form, acknowledgement and response.
3. **Closing.** Either party MAY end the relationship with a **closing** message, and the entity MUST write `relationship.ended`. Credentials already issued do not change: only revocation invalidates them.
4. If the person comes back after a closing, they start a new relationship **with the same did:peer:4**, because it is always the same for each entity. The entity can therefore link the old and the new history; this is accepted.
5. **Stable identifier.** A person's did:peer:4 with a given entity is **always the same**: the wallet derives it from the seed and the entity's did:keri ([cryptography, 5](../cryptography/index.md)). Different entities always get different identifiers, so F2 still holds between entities.

```mermaid title="Life cycle of a person–entity relationship"
stateDiagram-v2
    direction TB
    [*] --> Requested: first request
    Requested --> [*]: no response or cancelled (no relationship)
    Requested --> Active: the entity responds (credential or rejection) / relationship.created
    Active --> Active: new requests reuse the relationship
    Active --> Ended: close / relationship.ended
    Ended --> Active: the person comes back (same did:peer:4) / relationship.created
```

**Invitation by the entity.**

1. The invitation is an `almena://invite` **link** (or a QR code containing it) with the entity's did:keri and, optionally, the specific form it offers ([registries, 7](../framework/registries.md)). The wallet then follows the steps of the [interface, 3.1](../interface/index.md).
2. **The person always sends the first message.** The wallet follows the normal flow: it checks the entity, shows the form and the person decides whether to send it.
3. An entity **cannot write** to a person with whom it has no relationship, because it does not know any of their mailboxes. That way the person controls who gets into their wallet. The only exception is the QR code the person themself shows at a counter (next section), which is their express consent.

**Between two entities.** In v2026-12-beta it is only needed for [UC-01](../framework/use-cases.md), between the merchant and the bank. It works in the same way, with two differences:

1. Both use their did:keri, whose DID document already lists their mediators, so the first message carries no `mailbox`.
2. The relationship is born with the merchant's first `token-renew` or `token-redeem`, and the bank writes `relationship.created` when it responds.

## Exchange

**A single flow for issuance and verification.** In both cases the holder (person or entity) proves something to an entity. The difference is only in the **consequence**:

- **Issuance:** the entity asserts something new of which it is the source (relying on the form data, on documents or on the presentation of another credential) and responds with **a credential** or with a rejection.
- **Verification:** the entity asserts nothing new: it only checks what the holder presents (credentials from others, which must be authentic, bound to the holder and not revoked, data or documents) and responds with **a result** (accepted or rejected), for example to give access or allow an action. No credential is generated; the verification generates its record (`presentation.verified`).

The flow is the same: form → signed request → acknowledgement → response. Only the type of response changes. There are no types of form: the entity decides the consequence when it processes the request (section "Forms").

**How it starts and one-time code.** So that a presentation cannot be copied and reused, the entity MUST provide a **one-time code** (`nonce`), which the presentation includes in its Key Binding JWT together with the audience (the entity). There are two ways to start:

1. **The entity requests it** within a relationship that already exists: it sends what it needs (DCQL), what it needs it for and the code.
2. **The holder starts it** from a form. If the form, or the path the person chose in it, does not ask for credentials, the holder's `request` is already complete. If it does, the holder sends a `request` without presentations and the entity automatically responds with a `presentation-request` that carries the code; the holder then sends its complete `request`. The flow is therefore always the same, and the acknowledgement only means "received".

In both cases the wallet shows the person what is requested and why, the person accepts, and the wallet sends only the necessary data (selective disclosure or predicate), signed with the holder key in the chip.

```mermaid title="Exchange: one flow for issuance and verification"
sequenceDiagram
    %% kinds: H=wallet E=entity
    actor P as Person
    participant H as Holder (wallet)
    participant E as Entity
    alt The entity starts it (existing relationship)
        E->>H: presentation-request (form, nonce, nonce_expires) in a new thread
    else The holder starts it from a form that asks for credentials
        H->>E: request without presentations
        E-->>H: presentation-request (form, nonce, nonce_expires) in the same thread
    end
    H->>P: Shows exactly which data will be shared and why
    P->>H: Approves
    H->>E: request (only the necessary data, Key Binding JWT with nonce and audience)
    E-->>H: ack ("received")
    alt Issuance
        E->>H: issue (credentials + receipt of credential.issued)
    else Verification
        E->>H: result (accepted + receipt of presentation.verified)
    else Not accepted
        E->>H: problem report request_rejected
    end
```

**Holder profile: person or entity.** In an exchange, both a person and an entity act with a **holder profile**, with the same flow.

1. **Person on a single device.** A person uses their wallet on one device at a time. The **copies of their credentials belong to that device**: when changing device, the new one requests its own copies from the issuer automatically ([client](../client/index.md)).
2. **Entity as holder.** Its credentials live in its **entity store**, handled by its entity node, not on its managers' devices or on the console. They are bound to its **did:keri** (a key of its own, kept by the entity node), **without batches of copies**, because an entity is public and does not need its presentations to be unlinkable. The managers only **approve**, from their wallets, according to the approval flow the entity has configured (a specific manager or joint signatures).

**In person, at a counter.** Here the direction is reversed: the **person shows a QR code** in their wallet and a **manager** of the entity scans it.

1. The QR code carries a **single-use contact code**, an `almena://contact` link with a temporary key, a mailbox and its expiry ([registries, 7](../framework/registries.md)), not the relationship identifier, because the wallet does not yet know which entity will scan it. It expires after a few minutes. Showing it is the person's consent for that entity to write to them.
2. The manager scans it with the computer's camera from the **entity console**, signed in to the entity they represent, and the entity node sends its first message to that contact code: a `presentation-request` with the form and its one-time code, signed by the entity. The QR code only carries a P-256 key, so that first message MUST NOT carry personal data. Everything is hybrid from the wallet's reply onwards ([cryptography](../cryptography/index.md)). The message is addressed (`to`) to the `did:key` of the QR code, opens a new thread, is encrypted with `ECDH-ES+A256KW` for that key (`kid` `<did:key>#<its multibase value>`) and travels in a `forward` whose `next` is that `did:key`, to the Mediator Node of `mailbox`.
3. The wallet checks the entity's identity (Almena Trust) and shows the person who it is; the person MAY reject it. If the person accepts, the wallet answers with the `request` of that form, in the same thread and from its stable did:peer:4 for that entity, and discards the contact code. If the relationship is new, that `request` is its first message (section "First contact"); if it already existed, it continues (one relationship per entity).
4. If there was no relationship, it exists when the entity gives its final response to that `request`, as in any first contact (section "First contact"), and that response carries the receipt of `relationship.created`; if it already existed, no new record is written. From there the exchange follows the normal flow.

```mermaid title="In person, at a counter: the person shows a QR code"
sequenceDiagram
    %% kinds: W=wallet E=entity
    actor P as Person
    participant W as Wallet
    actor M as Manager (console)
    participant E as Entity node
    W->>P: Shows a QR with a one-time contact code (temporary key + mailbox, expires in minutes)
    M->>W: Scans the QR from the entity console
    M->>E: The console hands over the contact code
    E->>W: presentation-request (form, nonce), addressed to the contact code
    W->>W: Checks the entity's identity (Almena Trust)
    W->>P: Shows who the entity is
    alt The person accepts
        W->>E: request in the same thread, from its stable did:peer:4
        W->>W: Discards the contact code
        Note over W,E: The exchange follows the normal flow; the final response creates the relationship (unless it already existed)
    else The person rejects
        W->>W: Discards the contact code (no relationship)
    end
```

**At a counter, with the console's connection.** A wallet without an Internet connection MAY use the connection of the console in front of it. The console only lends its connection: the exchange is the one above, and the wallet keeps every check.

1. The wallet shows an `almena://bridge` link instead of the contact code ([registries, 7](../framework/registries.md)): a single-use code that pairs the two devices and expires after a few minutes. Showing it is the person's consent to use that console's connection for this exchange.
2. The manager scans it from the console, which opens a **local link** with the wallet that needs no Internet ([registries, 7](../framework/registries.md)). Only a device that knows the code can open it.
3. Over the link, the wallet opens connections to gateways and Mediator Nodes, and the console relays them byte by byte. The wallet MUST use TLS end to end with each node, as it would on its own connection: the console sees which nodes it reaches and how much traffic, not what it carries.
4. Through those connections the wallet makes its contact code (step 1 above) and hands it to the console over the link, which uses it as if it had scanned it. From there the flow is the same: the wallet checks the entity, the person accepts or rejects it, and the wallet sends its `request`.
5. The wallet MUST use the link only for that exchange: resolving the entity and its form, the contact code's mailbox and its relationship with that entity. It MUST NOT collect other mailboxes or deliver messages to other entities through it. The link ends when the `request` has been delivered, when either side closes it, or 10 minutes after it opened. What arrives later (the result, a credential, the receipt) waits in the wallet's mailbox until it has its own connection.
6. The console MUST relay only to the read URLs of its bootstrap list and of the node directory ([network, 8](../framework/network.md)), with their port, MUST NOT keep anything of what it relays, and closes the link when the manager leaves the counter.

**Link frames.** Each message over the local link is one frame: one byte with its kind, four bytes with the number of its connection (big-endian; 0 for the link itself) and the payload, at most 64 KiB. The wallet numbers the connections it opens from 1.

| Frame | Byte | Direction | Payload |
|---|---|---|---|
| `open` | 1 | wallet → console | The node to reach, as `host:port` in UTF-8. |
| `opened` | 2 | console → wallet | Empty: the connection is open. |
| `data` | 3 | both | Bytes of the connection. |
| `close` | 4 | both | Empty, or the reason a connection was refused, in UTF-8. |
| `contact` | 5 | wallet → console | The `almena://contact` link, on connection 0. |
| `end` | 6 | both | Empty, on connection 0: the link ends. |

A frame of an unknown kind closes the link. Without an Internet connection on either side there is no exchange in v2026-12-beta.

**After a verification.**

1. Only the `presentation.verified` record remains on the network: operation code, time and salted hash, with no data about the person.
2. The person receives a **receipt** with that record.
3. The entity SHOULD NOT keep a copy of the presented data beyond what its declared purpose requires (F3). If the law obliges it to keep them, that is its responsibility (P10).

**Informed consent.** In every form, the wallet MUST show the person **exactly which of their data will be shared** (and why), and what they may receive if the form states it, before they approve or reject the operation. If the form has several paths, the person chooses one, and the wallet MAY suggest the one they can complete with the credentials they already have. Without that express approval nothing is sent.

## Authorization token

Use case: [UC-01](../framework/use-cases.md), payment without sharing the bank account.

**What it is.** The token is a **verifiable credential of a special type**. It is **issued by the bank** and its **holder is the merchant**: it is bound to the merchant's did:keri and **only that merchant** can use it. It does not carry the account, only an opaque reference that only the bank understands, and its expiry. It has no amount or frequency limits. It reuses the format, revocation, records and flow of the exchange.

**Flow.**

1. The merchant asks the person for a **means of payment**, with the verification flow.
2. The wallet shows the person's bank credentials and the person **chooses one**. That credential **is not sent to the merchant**: it only indicates which bank to ask for the token.
3. The wallet asks that bank, through the relationship they already have, for a token for that merchant. The person sees and approves the charge permission for that merchant.
4. The bank issues the token (record `token.issued`). It does so on its own, without a person at the bank approving it, if the credential is its own and in force. A bank says it issues tokens with `tokens` in its directory entry ([network, 6.4.3](../framework/network.md)), and the wallet offers only those banks.
5. The wallet delivers it to the merchant as the response to its request. The merchant presents it to the bank to collect payment (record `token.redeemed`).

```mermaid title="Authorization token: payment without sharing the bank account"
sequenceDiagram
    %% kinds: W=wallet C=entity B=entity
    actor P as Person
    participant W as Wallet
    participant C as Merchant
    participant B as Bank
    C->>W: presentation-request: a means of payment
    W->>P: Shows the person's bank credentials
    P->>W: Chooses one (it is not sent to the merchant)
    W->>P: Shows the charge permission for this merchant
    P->>W: Approves
    W->>B: token-request (merchant did:keri, chosen credential, optional end date)
    B->>W: issue (token + receipt of token.issued + permission reference)
    W->>C: request carrying the token
    Note over C,B: Later, to collect
    C->>B: token-redeem (token, amount, concept)
    B->>C: result + receipt of token.redeemed (or request_rejected)
```

**Permission, expiry and renewal.**

1. A distinction is made between the person's **permission**, which lasts until the person or the bank revokes it or until the date the person chooses, and the **token**, which expires soon (for example, 30 days; value to be set in testing).
2. **The merchant renews it**, asking the bank through their relationship between entities. If the permission is still in force, the bank issues a new token without the person's intervention. Each renewal is recorded as `token.issued`.
3. The wallet MUST show the person their **active permissions** (merchant and bank), from where they can revoke any of them.

**Privacy.** The token carries nothing about the person: neither their name nor their identifier with the bank, only a **random reference that is different in each token**. The merchant cannot link it to anything. The bank knows which merchant the person authorizes, because it needs that to collect, and nothing more.

**Revocation.** The token can be revoked at any time by **the bank** and by **the person** (from their wallet, which asks the bank). The revocation is published in the bank's status list and recorded (`token.revoked`).

```mermaid title="Token renewal and revocation"
sequenceDiagram
    %% kinds: W=wallet C=entity B=entity
    participant W as Wallet
    participant C as Merchant
    participant B as Bank
    Note over C,B: Renewal, before the token expires
    C->>B: token-renew (current token)
    alt The permission is still in force
        B->>C: issue (new token) + receipt of token.issued
    else The permission was revoked or ended
        B->>C: problem report credential_revoked
    end
    Note over W,B: Revocation by the person
    W->>B: token-revoke (permission reference)
    B->>W: ack + receipt of token.revoked
    Note over B: Publishes the revocation in its status list
    Note over C,B: Revocation by the bank
    B->>W: revoke-notice + receipt of token.revoked
```

## Records and receipts

How records are stored on the network is in [network, section 7](../framework/network.md). What the person receives and sees is defined here.

**The receipt.**

1. Each time an entity writes a record (creation or closing of a relationship, issuance, verification, token…), it MUST attach the **signed record** to the same message with which it responds. No separate message is needed.
2. The wallet stores it and, after **24 hours**, checks that it is published on the network. If it is not, the wallet publishes it ([network, 7.1](../framework/network.md)).
3. The wallet MUST show the person a **history** of each relationship in plain language (for example, "3 December, 10:15: the bank issued your account credential").
4. The person MAY **hand a receipt** to whomever they want (for example, an auditor or a judge) to prove an operation. Only with that receipt can a third party link the record to the person (F2).

```mermaid title="Records and receipts: the wallet makes sure the record is published"
sequenceDiagram
    %% kinds: W=wallet E=entity N=network
    participant W as Wallet
    participant E as Entity
    participant N as Network
    E->>E: Writes and signs the record (code, UTC time, salted commitment)
    E->>N: Publishes the record
    E->>W: Response message with the receipt (signed record, salt, details)
    W->>W: Stores the receipt in the relationship's history
    Note over W: After 24 hours
    W->>N: Is the record published?
    alt Published
        N-->>W: Yes
    else Not published
        W->>N: Publishes the record itself (the entity's signature makes it valid)
    end
```

**Who writes each record.** The **entity responsible** for the operation records it, and the other party receives the receipt.

| Operation | Records it | Receives the receipt |
|---|---|---|
| Creation or closing of a relationship | The entity | The person, or the other entity |
| Issuance or revocation of a credential | The issuer | The holder |
| Verification | The verifier | The holder |
| Issuance or revocation of a token | The bank | The person |
| Renewal of a token | The bank | The merchant |
| Redemption of the token | The bank | The merchant |

When the person acts (for example, when revoking a token or closing a relationship), they request it and the entity records it. **The person never writes records**: they only publish a receipt if the entity did not.

## Forms

**Entities design, publish and version forms**. A form is the public definition of what an entity asks for in an exchange: data, documents and credentials, each with its purpose. **Each entity composes its forms as it wishes**; this specification only defines their format. There are no types of form: the same form can end in a new credential, in an acceptance that gives access or allows an action, or in a rejection, and the entity decides it when it processes each request (section "Exchange").

It can be consumed by **person holders** (from their wallet) and **entity holders**.

**Content:** see "Format and request flow" below. Each form declares the **purpose** of each piece of data it asks for, so that the wallet can show it and warn if it asks for more than necessary (F4), and its presentation texts are translated with BCP 47 tags; codes remain in English.

**Publication and versioning:**

- Each form has a **code** chosen by the entity, unique among its forms (letters `a-z`, digits and hyphens), and a version number that grows with each change.
- Each version of a form is immutable network content, identified by its hash ([network, 1.1](../framework/network.md)), and is **signed by the entity** with its issuing key ([network, 6.4.2](../framework/network.md)).
- A published version does not change: a change generates a new version. That way a holder knows exactly what they accepted.
- Every exchange request MUST refer to the specific version of the form it uses, by its hash.

**Issuer competence.** Almena verifies the **identity** of an entity (with the credential Almena Trust publishes on the network), but does not guarantee that it is competent to issue a specific type of credential. Deciding whether to trust that issuer for that data is up to whoever receives the credential.

**Self-provisioning.** Each entity defines its own credential types and its forms. It does not need anyone's permission to do so.

**Field catalogue.** So that each entity does not have to invent its fields, the platform offers a **catalogue of predefined, reusable field types**, based on standards whenever they exist (for example, the country according to ISO 3166). The catalogue is part of Almena's published standard. A form SHOULD use a catalogue field when a suitable one exists, and MAY define its own fields when not. Almena is global, so the v2026-12-beta catalogue is based only on **global standards**:

- *Basic types*, for custom fields: text, number, date (ISO 8601), yes/no and closed list of options.
- *Predefined fields:* country and nationality (ISO 3166-1), region (ISO 3166-2), language (BCP 47), currency (ISO 4217), sex (ISO/IEC 5218), telephone (E.164), email, given name, family name, date of birth and postal address (OpenID Connect *claim* names), identity document (type, number and issuing country), bank account (IBAN, ISO 13616) and age predicates (`age_over_NN`).
- Codes are in English; labels are translated, for example with Unicode CLDR for country, language and currency names.
- The catalogue is versioned and can grow.

*Future:* optional **regional profiles** (for example, the European PID or the SEMIC vocabularies) that each entity can choose as a source, because what is European need not serve in other regions. The sources are chosen by **the entity** that defines the credential, not by the person.

**Format and request flow.**

1. **The form.** It is a JSON document signed by the entity, with its code and version, what it asks for (fields, documents and credentials, in common or by paths) and, optionally, what the person may receive. Each field is from the catalogue or custom, and carries its declared purpose. A field MAY be an **attached document** (for example, a copy of a degree certificate), with the formats and maximum size the entity specifies.
2. **The request.** The person fills in the form in their wallet, **signs** it and sends it via DIDComm to the **entity's mailbox**. Attachments travel inside the same encrypted message.
3. **The response.** The entity processes the request and decides: a **rejection**, which MAY include the reason; an **acceptance** without a credential (`result`); or **the credential**, issued in batches of copies (see [vision, 5.2](../framework/vision.md)), if the form states that the person may receive it. An acceptance generates its record on the network (`presentation.verified`) and an issuance its own (`credential.issued`).
4. **Credential content.** The entity defines the credential's information. In addition, every credential MUST include the **network's own fields**, required by the very concept of a verifiable credential: issuer (`iss`, its did:keri), issuance date (`iat`), type (`vct`), holder key (`cnf`) and revocation reference (`status`). Expiry (`exp`) is OPTIONAL and decided by the entity.
5. **Credentials requested.** The credentials a form, or a path, asks for are expressed with **DCQL** (the OpenID4VP query language), and their presentation in the wallet comes from the metadata of their `vct` type.

**Form document.** A form contains:

1. **Identity:** the entity (did:keri), the form's code and version, and the publication date.
2. **Texts:** a title and a description, translated with BCP 47 tags, and a default language for when the person's language is not available.
3. **Fields:** a list. Each field carries a code; its origin (a catalogue field, with the catalogue version, or a basic type); whether it is required; its purpose, translated; and its label, translated (catalogue fields take the label from the catalogue). A closed list carries its options; an attachment carries the accepted formats and the maximum size.
4. **Credentials requested:** the DCQL query, if the form asks for credentials.
5. **Paths** (MAY): alternatives from which the person chooses one, for example a credential or a copy of a document. Each path carries a code, a translated label and its own fields and credentials requested (items 3 and 4); what is outside the paths is asked in all of them.
6. **What the person may receive** (MAY): the credential type (`vct`) that the entity may issue at the end. The wallet shows it to the person and sends the holder keys for it. Without it, the entity can only accept or reject.
7. **Indicative deadline** (MAY).
8. **Signature** of the entity with its issuing key.

**Form in JSON.** The members of the signed document, besides `type`, `entity`, `time` and `version`, which the node writes ([network, 6.4.3](../framework/network.md)): `code`; `default_lang`; `title` and `description`, objects from BCP 47 tag to text; `fields`, a list where each field carries `code`, `catalogue` (with `catalogue_version`) or `type`, `required`, `purpose` and `label` (translated objects), `options` for a closed list and, for an attachment, `formats` (from the closed list of the [registries, 4](../framework/registries.md)) and `max_size` in bytes; `credentials`, the DCQL query (an object with `credentials` and, optionally, `credential_sets`); `paths`, a list of `{code, label, fields, credentials}`; `receives`, the `vct` the person may receive; and `deadline`, the indicative deadline as an ISO 8601 duration. Only `code`, `default_lang`, `title`, `description` and `fields` are required.

**Active versions.**

1. Each form (each code) has **a single active version**. Publishing a new version deactivates the previous one. An entity MAY have as many forms as it wishes, also several for the same credential type. New requests MUST use the active version; those already sent with the previous one are processed with the version they used.
2. The **credential type** (`vct`) is also versioned. Old versions **do not lose validity**: they are simply different versions.
3. Whether a credential is in force is decided **only by its revocation** (and its expiry, if the entity set one), not by the version of its type or its form.

**Where they are listed and who approves them.**

1. An entity's forms are listed in its **entry in the public entity directory**: for each form, its code and the hash of its active version. They do not go in the KEL or in the entity configuration.
2. Publishing or changing a form, or a version of a credential type, follows the **approval flow the entity has configured** (a specific manager or joint signatures; see [client](../client/index.md)). Responsibility lies with the managers, and the approval is kept in the entity's internal audit log ([network, section 7](../framework/network.md)).

## Entity management

How the entity console and the managers' wallets work is in the [client](../client/index.md). The messages are defined here.

**Manager credential.** The entity issues it with the normal issuance flow, over its relationship with the person: it is a credential of type `urn:almena:vct:manager:1` that carries the entity, the manager's public keys for that entity and, optionally, a name or role. It is issued in a single copy, bound to a holder key in the secure chip of the manager's device. Removing a manager revokes it (`credential.revoked`).

| Claim | Content |
|---|---|
| `iss` | The entity's did:keri; signed with one of its issuing keys (`kid` `<did:keri>#issuing-<n>`). |
| `manager_key` | The manager's key as it appears in the KEL, in CESR. |
| `next_digest` | The commitment to the manager's next key (KERI pre-rotation), so that the entity still recognizes the manager after an ordinary rotation without reissuing the credential. |
| `name`, `role` | Optional, free text chosen by the entity. |
| `holder_key_storage` | Always `hardware` ([client](../client/index.md)). |
| `iat`, `vct`, `cnf`, `status` | As in any credential; it has no `exp`. |

Every claim is always disclosed (no selective disclosure), because a manager acts publicly on behalf of the entity.

Before issuing it, the entity node MUST check the `proof` of the `request`: a valid signature with `key`, `entity` equal to its own AID, `did` equal to the sender of the message and an `iat` no older than 24 hours. Without an invitation, `key` MUST be a current key of the entity's KEL. This binds the relationship to the manager key, so that knowing the entity's identifier is not enough to obtain the credential.

**Reissuing the manager credential.** A relationship holds a single manager credential in force: when the entity issues a new one over it, it revokes the previous ones (`credential.revoked`, whose receipts go in the same `issue`). There are two cases:

1. **After a rotation.** Once a rotation is signed, the entity issues a new manager credential to each manager who revealed their key in it, with that key as `manager_key`, their new commitment as `next_digest` and the same holder key, in an `issue` that opens a new thread. That way `next_digest` is always one rotation ahead.
2. **At the manager's request.** A manager MAY ask for a new one at any time, for example from a new device, with a `request` that carries `manager` (`key` and `proof`), as for the first one.

**Signing in to the console.** It is a verification in which the console acts as verifier on behalf of the entity. The console has no relationship with the person, so the request travels in the QR code, as in the counter, in the opposite direction.

1. The sign-in QR code carries an out-of-band `presentation-request` for the `urn:almena:vct:manager:1` credential, with the `nonce`, its expiry, the console's ephemeral session key and the temporary mailbox where to reply.
2. The wallet answers with a `request` that carries the presentation of each chosen manager credential, encrypted for the session key. The Key Binding JWT carries the `nonce` and, as audience, the session key.
3. The console opens a session with each entity node, which checks the presentation again and, if the entity requires it, waits for the approval of another manager ([interface, 10](../interface/index.md)).
4. Signing in writes no activity record: it goes to the entity's internal audit log.
5. **Creation and recovery modes.** To create a new entity, or to recover one with its backup key, the QR code asks for no credential and the wallet answers with a `request` without presentations ([client](../client/index.md)). It carries instead:
   1. **`manager`**: `{key, next}`, the new manager key that the wallet generated for the entity, in CESR, and the digest of its next key. The console puts them in `entity.create` or in the recovery rotation ([interface, 10.3](../interface/index.md)).
   2. **`reply_to`**: the **session's channel** towards the wallet, `{key, mailbox}`, a temporary mailbox of the wallet written as in `contact` ([registries, 7](../framework/registries.md)), which the wallet obtains from one of its mediators and discards when it has answered the approval or after 1 hour.

   The console sends to `reply_to` the `approval-request` that the node prepared, as a DIDComm message encrypted for `key`, and the wallet answers the `approval` in its thread to the console's temporary mailbox, encrypted for the session key. The console relays it to the node (`POST /1.0/manage/operations/{id}/approvals`). Without a KEL to compare with yet, in creation mode the wallet MUST check that the inception event carries the `key` and `next` it sent and that the next event seals the `configuration` of `content`.

```mermaid title="Signing in to the entity console with the wallet"
sequenceDiagram
    %% kinds: W=wallet C=console N=entity
    actor P as Manager
    participant W as Wallet (mobile)
    participant C as Entity console
    participant N as Entity node
    C->>C: Generates an ephemeral session key and asks a mediator for a temporary mailbox
    C->>P: Shows the sign-in QR (presentation-request, nonce, session key, mailbox)
    P->>W: Scans the QR
    W->>P: Shows the entities the person can manage
    P->>W: Chooses one or several and approves
    W->>C: request: manager credential presentations (nonce, audience = session key)
    C->>C: Checks each presentation
    C->>N: Opens a session with the presentation
    N->>N: Checks it again and records the sign-in in the audit log
    N-->>C: Session open
    Note over C,N: The console reads and prepares. It keeps nothing when the session ends.
```

**Approvals.** The console only prepares operations. The entity node asks for the managers' signatures over their relationship with the entity, and executes the operation when it reaches the threshold of the approval flow (or of the KEL, for a KEL event).

1. The entity node sends an `approval-request` to the wallet of each manager who can approve under the rule and has an active manager credential, including the manager who prepared the operation, because the console signs nothing.
2. The wallet shows the manager the entity, the operation and its consequences, and asks for local user verification.
3. The manager answers with an `approval` signed with their manager key, or rejects it.
4. With enough approvals, the entity node executes the operation (for a KEL event, it publishes it) and records it in the internal audit log. The operation is rejected as soon as the managers who have not answered can no longer reach the threshold, and expires at `expires`.

```mermaid title="Approval of an operation from the managers' wallets"
sequenceDiagram
    %% kinds: C=console N=entity W1=wallet W2=wallet
    participant C as Entity console
    participant N as Entity node
    participant W1 as Manager 1 wallet
    participant W2 as Manager 2 wallet
    C->>N: Prepares an operation (for example, publishing a form)
    N->>W1: approval-request (operation, what it changes, deadline)
    N->>W2: approval-request (operation, what it changes, deadline)
    W1->>N: approval, signed with the manager key
    W2->>N: approval, signed with the manager key
    alt Threshold reached
        N->>N: Executes the operation (a KEL event is published on the network)
        N->>N: Records it in the internal audit log
        N-->>C: Operation done
    else Rejected or deadline passed
        N-->>C: Operation not done
    end
```

**Ending a session from the wallet.** The wallet MAY end any active console session with a `session-end` sent to the entity, which closes it at once.

## Message catalogue

All messages travel as DIDComm v2 messages inside the relationship (pairwise `did:peer:4` on the person side, `did:keri` on the entity side).

| Group | Message | Sender → recipient | Purpose |
|---|---|---|---|
| Exchange | `request` | holder → entity | Signed form request that starts an exchange. |
| Exchange | `presentation-request` | entity → holder | The entity sends a form plus its nonce: to ask for credentials, or as its first message at a counter. |
| Exchange | `ack` | entity → holder | "Received": confirms the request. It carries no nonce. |
| Exchange | `issue` | entity → holder | Issuance response: the credential (in batches for persons) and the record receipt. |
| Exchange | `result` | entity → holder | Verification response: the result and the record receipt; no credential. |
| Exchange | `cancel` | holder → entity | The holder withdraws a pending request. |
| Relationship | `close` | either party | Ends the relationship (`relationship.ended`). The person MAY ask for erasure with `erase`, and for the revocation of what was issued in it with `revoke`. |
| Relationship | `mailbox-change` | person → entity | Announces a new mailbox (mediator) for the relationship. An entity changes its mediators in its configuration ([network, 6.4.2](../framework/network.md)). |
| Credentials | `refill` | wallet → issuer | Asks for a new batch of copies of a credential already issued. |
| Token | `token-request` | wallet → bank | Asks the bank to issue a token for a specific merchant. |
| Token | `token-revoke` | wallet → bank | The person revokes the permission behind a token. |
| Token | `token-renew` | merchant → bank | The merchant renews a token before it expires. |
| Token | `token-redeem` | merchant → bank | The merchant redeems the token. |
| Notices | `revoke-notice` | entity → holder | The entity revoked a credential or a token on its own initiative. |
| Notices | `incident-notice` | entity → holder | After an incident, the entity offers new copies and the holder asks for them ([incidents](../framework/incidents.md)). |
| Management | `approval-request` | entity → manager | Asks a manager to approve an operation of the entity. |
| Management | `approval` | manager → entity | The manager approves or rejects the operation, signed with their manager key. |
| Management | `session-end` | manager → entity | Ends an active console session. |

### Common header

Every message carries the standard DIDComm v2 header: `id` (unique), `type` (Almena message type and its version, as in the [registries, 2](../framework/registries.md)), `from`, `to`, `created_time` and `thid` (thread identifier that links a `request`, its `ack` and its response).

### Fields of `request`

| Field | Required | Content |
|---|---|---|
| `form` | MUST, except with `manager` | The network hash of the form version used ([network, 1.1](../framework/network.md)). |
| `path` | if the form has paths | The code of the path the person chose. |
| `fields` | with `form` | The value of each field of the form. |
| `mailbox` | first message of a relationship | The person's mailbox (it is not in the did:peer:4 document): `mediator`, the AID of its Mediator Node, and `uri`, the DIDComm URL that the mediator signs in its node entry ([network, 8.1](../framework/network.md)). |
| `attachments` | if the form's attachment fields are filled in | The files of the form's attachment fields: a list of DIDComm attachments, each with `id`, `media_type`, `filename`, `byte_count` and `data.base64` (base64url). The value of an attachment field in `fields` is the `id` of its attachment, and each attachment belongs to one field. Every request of a thread carries them again. |
| `holder_keys` | if the form states what a person may receive, and with `manager` | The 10 public holder keys, one per copy of the batch (a single one for a manager credential, which has a single copy). |
| `holder_key_storage` | with `holder_keys` | Where the wallet keeps those keys: `hardware` (secure chip) or `software`. It is a declaration, which the issuer writes in each copy ([client](../client/index.md)). |
| `presentations` | if the form or the chosen path asks for credentials | The presentations (only the necessary data), each with its Key Binding JWT including the entity's nonce. |
| `manager` | in the request for a manager credential, which has no form | The manager's public `key` for that entity, in CESR, and a `proof` that the requester controls it: a compact JWS signed with that key (`alg` `ES256`, `typ` `urn:almena:manager-proof:1`, `kid` the key in CESR) whose payload carries `entity` (the entity's did:keri), `did` (the requester's did:peer:4 in its short form) and `iat`. In an invitation it also carries the one-time `code` of the invitation and the digest of the `next` key (KERI pre-rotation). The founding manager and a manager after a recovery send only `key` and `proof`, because the key is already in the KEL event they signed ([client](../client/index.md)). |

### Fields of `presentation-request`

| Field | Required | Content |
|---|---|---|
| `form` | MUST | The network hash of the form version. The form already states the credentials it asks for (DCQL) and the purpose of each piece of data, so they are not repeated. |
| `nonce` | MUST | The one-time code. |
| `nonce_expires` | MUST | Until when the code is valid. After that the entity responds `nonce_invalid`. |

If it answers a holder's `request`, it goes in the same thread (`thid`). If the entity starts it, it opens a new thread.

### Fields of `issue` and `result`

1. **`issue`** (issuance response): the **credentials** (10 copies for a person, each bound to one of the keys sent in the `request`, in the same order, and carrying the `holder_key_storage` declared there; a single copy for a manager credential; for an entity, a single copy bound to its did:keri), the **receipt** of the `credential.issued` record, and a **reference to the issuance** that the wallet later uses in `refill`.
2. **`result`** (verification response): the **result** (accepted) and the **receipt** of the `presentation.verified` record.

If the entity does not accept, in an issuance or in a verification, it responds with a problem report with the code `request_rejected` and an optional reason. `result` therefore only carries positive answers, and rejection works the same way in both cases.

**Receipts in a response.** Every response that carries receipts (`issue`, `result`, `ack`, `close`, `revoke-notice`) puts them in a **`receipts` list**, because the first response of a relationship carries two: `relationship.created` and that of the operation. A problem report that answers the first message of a relationship also carries a `receipts` list, with that of `relationship.created`, because the relationship exists even if the entity rejects the request.

### Fields of the simpler messages

1. **`ack`:** only the thread (`thid`) of the `request` it confirms. It MAY carry an estimated response time, which is indicative only.
2. **`cancel`:** only the thread of the `request` being withdrawn. If the entity has already responded, it answers with a problem report.
3. **`close`:** an optional reason; `erase` (true), if the person asks for the erasure of their data; and `revoke` (true), if their keys may be in someone else's hands. The entity is responsible for the `relationship.ended` record. If the person closes, the entity confirms with an `ack` that carries the receipt. If the entity closes, the receipt goes in the `close` itself. With `erase`, the entity MUST delete the salts of the records of that relationship, except those the law obliges it to keep ([network, 7.4](../framework/network.md)). With `revoke`, the entity MUST revoke the credentials and token permissions it issued in that relationship, with their `credential.revoked` or `token.revoked` records, whose receipts go in the same `ack` ([incidents, 4](../framework/incidents.md)).
4. **`mailbox-change`:** `mailbox`, the new mailbox, written like `mailbox` in the first message (`{mediator, uri}`), and optionally `from`, the moment (RFC 3339) from which it applies; without `from` it applies at once. The entity MUST check that `uri` is the DIDComm URL that the mediator signs in the directory, and rejects the message otherwise. Until `from`, the entity keeps writing to the current mailbox. The person keeps collecting the old mailbox until it is empty, for 30 days at most. The wallet sends it when one of its mediators leaves the directory: it opens the mailboxes that mediator hosted at another of the profile's mediators and tells each of those entities.
5. **`refill`:** `issuance`, the reference to the original issuance of the credential being refilled, and `holder_keys`, 10 new public holder keys, with their `holder_key_storage`. The issuer responds with an `issue` that carries `credentials` and the same `issuance`: a new batch of the same credential, with the same status and expiry. It generates no new record, because it is the same credential, so the `issue` carries no `receipts`. If the issuance does not exist or was made in another relationship, the issuer answers `not_found`; if it is revoked, `credential_revoked`. A manager credential, which has a single copy, is not refilled: the manager asks for a new one (section "Entity management").

### Fields of the token messages

1. **`token-request`** (wallet → bank): the merchant (its did:keri), the bank credential the person chose and, if the person wishes, an end date for the permission. The bank responds with an `issue` that carries the token, the receipt of `token.issued` and a reference to the permission.
2. **Delivery to the merchant:** no new message. The wallet sends the token inside the `request` with which it answers the merchant's request for a means of payment. The token travels **without a Key Binding JWT**, because its holder is the merchant, and the nonce does not apply to it. The merchant MUST check the bank's signature, that the type is the token type, that `cnf` is its own did:keri and that it is not revoked. Possession is proven when collecting: `token-redeem` is signed by the merchant's did:keri. Other credentials in the same `request` keep their Key Binding JWT with the nonce.
   - **Deviation from the usual SD-JWT VC profile.** The token's `cnf` carries the merchant's did:keri in `kid` (RFC 7800 allows any identifier there), not a key, so the merchant can rotate its keys without the token losing validity. Holder binding is therefore not proven with a Key Binding JWT but with the signature of `token-redeem` or `token-renew`, made with one of the merchant's `#holder-<n>` keys; the bank MUST resolve the merchant's did:keri with the Almena profile ([network, 6.4.2](../framework/network.md)) and check that the key was current when it signed. A generic SD-JWT VC library does not validate this binding by itself.
3. **`token-revoke`** (wallet → bank): the reference to the permission. The bank confirms with an `ack` that carries the reference to the permission (`permission`) and the receipt of `token.revoked`.
4. **`token-renew`** (merchant → bank): the current token. The bank responds with an `issue` carrying the new token and the receipt of `token.issued`. If the permission is no longer in force, it responds with a problem report `credential_revoked`.
5. **`token-redeem`** (merchant → bank): the token, the amount and the concept of the charge. The bank responds with a `result` and the receipt of `token.redeemed`, or rejects it with `request_rejected`. How the payment is executed is the bank's business (P10). No nonce is needed: the message is signed by the merchant's did:keri, and the bank MUST NOT process a message it has already received (same `id`): it ignores it, without charging or answering again.

### Fields of `revoke-notice`

What was revoked (`issuance`, the reference to the issuance, or `permission`, the reference to the token permission), an optional reason and the receipt of `credential.revoked` or `token.revoked`.

### Fields of `incident-notice`

`notice`, the network hash of the incident notice ([incidents, 6](../framework/incidents.md)), and what the entity reissues for that holder: to a person, `issuances`, the references of the issuances; to an entity that holds its tokens, `tokens`, the `ref` of each token. The entity lists what is in force and was signed with one of the keys the notice names as compromised. Before acting on it, the wallet MUST check that the notice is published, signed by the entity and listed in the `incidents` of its directory entry ([interface, 6](../interface/index.md)); it then sends a `refill` for each listed issuance it holds, whatever copies it has left, without the person doing anything, and the new copies replace the old ones. An entity holder renews each listed token with `token-renew` ([incidents, 2](../framework/incidents.md)).

### Fields of the management messages

1. **`approval-request`** (entity → manager):

| Field | Required | Content |
|---|---|---|
| `approval_id` | MUST | Unique identifier of the approval, chosen by the entity node. |
| `entity` | MUST | The entity's did:keri. |
| `operation` | MUST | The operation code ([interface, 10.3](../interface/index.md)). |
| `content` | MUST | The `content` of the operation, as the console prepared it. |
| `event` | for a KEL event | The KEL event to sign, serialized in CESR. In `entity.create` it carries two events, the inception and the one that seals the first configuration, one after the other. |
| `expires` | MUST | Until when it can be approved (UTC). |
| `digest` | MUST | SHA-256 in base64url, without padding, of the JCS of the object with `approval_id`, `entity`, `operation`, `content`, `event` (if there is one) and `expires`. |
| `summary` | MUST | A description in plain language of what it changes. |
| `rule` | MUST | The rule that applies ([client, Approvals](../client/index.md)): with the KEL threshold, `{"kel_threshold", "approvers"}` (the threshold `kt` as in the KEL and its current keys, in CESR); with a rule of the approval flow, `{"approvers", "min"}`, copied from the rule. |

2. **`approval`** (manager → entity): goes in the thread of the `approval-request` and carries:
   1. **`jws`** (MUST): a compact JWS signed with the manager key (`alg` `ES256`, `typ` `urn:almena:approval:1`, `kid` the manager's public key as it appears in the KEL, in CESR). Its payload carries `approval_id`, `entity`, `operation`, `digest`, `decision` (`approve` or `reject`) and `iat`. A rejection is signed too.
   2. **`event_signature`** (if the decision is `approve` and there is an `event`): the manager's indexed signature over the KEL event, in CESR, which is the one KERI requires for that event. When `event` carries several events, it is a list with one signature per event, in the same order.
   3. **`rotation`** (in the first round of a rotation, if the decision is `approve`): `{key, next}`, the manager's next key, which is revealed and becomes their current key, and the digest of their new next key.

**Rotations in two rounds.** A KERI rotation cannot be built until the new key of each manager is known. In the first round the `approval-request` carries no `event` and each manager who approves adds `rotation`. When the revealed keys meet the previous `nt`, the node builds the rotation event and sends a second `approval-request` with `event`, which those managers sign with the revealed key. A manager who does not take part keeps their current key and their unrevealed next digest, and the backup key stays in reserve. `manager.remove` and the rotation that adds an invited manager follow these two rounds; the invited manager receives their manager credential when the event is published.

**Checks.** The wallet MUST recompute `digest` and reject the request if it does not match or if `expires` has passed. What it shows the manager MUST come from `operation`, `content` and `event`, not only from `summary`, which the node writes. If there is an `event`, the wallet MUST check that it is the one `content` describes and that it extends the entity's current KEL. The entity node MUST check each `jws` against the manager's key in the current KEL and MUST keep it in the internal audit log, together with the `approval-request` it answers ([network, 7.2](../framework/network.md)).
3. **`session-end`** (manager → entity): `session`, the `did:key` of the session key of the console session to end. The entity node MUST end it only if it was opened with a manager credential issued over the relationship the message comes from.

Console sign-in uses the out-of-band `presentation-request` and `request` messages of the exchange, with the additional fields of the console's session key and temporary mailbox.

Standard DIDComm v2 messages are also used: **problem report** (errors, with the codes in [interface, section 9](../interface/index.md)) and **Discover Features 2.0**. A rejection is sent as a problem report with the code `request_rejected`.

## Security and privacy considerations

The general view is in the [threat model](../framework/threat-model.md).

- **Replay.** A presentation is tied to the entity's nonce and audience; a `token-redeem`, to its message `id`. A copied message is worth nothing to anyone else.
- **Threads.** A wallet SHOULD ignore a response whose `thid` does not match a request it has pending, so that nobody can slip in an unrequested credential or result.
- **Forms that change.** Each request refers to an immutable, signed version of the form, so the entity cannot change afterwards what the person accepted.
- **Attachments.** They are untrusted content for whoever receives them. The entity SHOULD treat them as such (for example, checking their format before opening them).
- **Stable identifier.** Because the did:peer:4 is always the same for each entity, the entity can link a person's history after a closing and a return. This is accepted; it does not affect F2 between entities.
- **Handing over a receipt.** Whoever receives a receipt with its salt learns that operation and its parties. The person SHOULD hand it only to whoever needs it.
- **Counter.** The entity's first message to a contact code carries no personal data, and the code is single-use.
- **Token.** The merchant learns nothing about the person from the token. The bank learns which merchants the person authorizes, because it needs that to collect.

## Open questions

None for now.
