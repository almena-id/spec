---
title: "Regulatory frictions"
sidebar:
  order: 11
---

Register of the points where Almena's design meets regulation, as [vision, 5.3](vision.md) asks: what the rule says, what Almena does and why. It is informative and **is not legal advice**: every entry must be reviewed by experts before the specification is published.

Almena is global. This version covers the three European frameworks that most affect its design (GDPR, eIDAS 2 and PSD2); other regions are added as they are analysed (section 4).

**Status of each entry:** *aligned* (the design already complies), *accepted divergence* (Almena deliberately does something else, with a justification and an exit path) or *pending review* (needs an expert opinion).

## 1. GDPR (EU General Data Protection Regulation)

| ID | What the rule says | What Almena does | Status |
|---|---|---|---|
| G-01 | Right to erasure: personal data must be deletable. | Activity records are immutable but carry only a salted hash. Deleting the salt (entity and wallet) leaves the record anonymous ([network, 7.4](network.md)). | Pending review |
| G-02 | Pseudonymized data is still personal data. | For whoever has the salt (the entity and the person) a record is pseudonymized; for nodes and anyone else it is anonymous, because they never have the salt. | Pending review |
| G-03 | Whoever processes personal data must have a role (controller or processor) and a legal basis. | Custodians and archives only keep public data without personal data. **Mediators** see the IP address and the activity of the mailboxes: they are the most likely to be considered processors, and they are operated by volunteers with no contract with the person. | Pending review |
| G-04 | Transfers of personal data outside the EU need guarantees. | The network is global. Messages are end-to-end encrypted and the mediator cannot read them; what crosses borders in the clear is metadata (IP address, times). | Pending review |
| G-05 | Information to the data subject and minimization. | Each form field declares its purpose, and the wallet shows exactly what is shared and why before approval ([protocols](../protocols/index.md)). The preference for proofs over data (F4) minimizes. | Aligned |
| G-06 | Right of access and portability. | The person keeps their credentials and the history of each relationship in their wallet, with the receipts. | Aligned |
| G-07 | The entity is responsible for the data it receives. | Almena does not intervene in what the entity does with the data (P10). | Aligned |

## 2. eIDAS 2 and the European Digital Identity Wallet (EUDI)

| ID | What the framework says | What Almena does | Status |
|---|---|---|---|
| E-01 | The EUDI Wallet issues and presents with OpenID4VCI and OpenID4VP. | DIDComm v2 for all exchanges. It uses the same credential format (SD-JWT VC) and the same query language (DCQL), so a bridge between the two worlds is possible. | Accepted divergence. Exit path: a profile or a bridge to OpenID4VCI/VP in a later version. |
| E-02 | EUDI wallets are certified by the Member States and are the only ones that can hold the PID (person identification data). | An Almena wallet is not an EUDI wallet. It does not replace it: it can coexist with it on the same phone. | Accepted divergence |
| E-03 | Issuers and relying parties are registered and listed in trusted lists, with X.509 certificates. | Almena Trust verifies an entity's legal identity and domain; entities use did:keri. Almena Trust is not a qualified trust service provider. | Accepted divergence. Exit path: an entity can link its did:keri with its X.509 certificate in a credential. |
| E-04 | Relying parties register what data they will ask for and for what. | Each form declares the data and its purpose, publicly and signed. It is not an official register. | Partly aligned |
| E-05 | A high level of assurance requires certified secure hardware for the holder keys. | The secure chip is the norm; without one, an encrypted software store is allowed, with a warning. The wallet declares where the keys are, the issuer writes it in each copy and the verifier decides; it is a declaration, not a certified proof ([client](../client/index.md)). | Accepted divergence |
| E-06 | The cryptographic algorithms of the architecture (ARF) are classical. | Composite post-quantum signatures (ML-DSA-65 + ES256) and hybrid encryption. An EUDI verifier does not understand the composite signature. | Accepted divergence. Exit path: issuing with ES256 alone where interoperability requires it ([cryptography](../cryptography/index.md)). |
| E-07 | Unlinkability through batches of single-use credentials. | Batches of copies, which share their position in the revocation list ([vision, 5.2](vision.md)). | Partly aligned |

## 3. Payments (EU PSD2)

| ID | What the rule says | What Almena does | Status |
|---|---|---|---|
| P-01 | Strong customer authentication for payments, with exceptions for merchant-initiated charges under a mandate. | The token is a permission the person grants once, with biometrics or a PIN, and the merchant then charges without the person ([UC-01](use-cases.md)). It fits the merchant-initiated model; how the payment is executed is the bank's business (P10). | Pending review |

## 4. Other regions

Data protection, electronic identity and payment laws of other regions will be analysed in later versions. Until then, an entity applies the law that corresponds to it (P10), and Almena's general measures (minimization, consent, encryption, erasure by salt) are designed so as not to depend on a specific region.

## 5. Open questions

1. **Expert review.** All the *pending review* entries need a legal opinion before the specification is published.
