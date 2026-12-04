---
title: "References"
sidebar:
  order: 14
---

Sources the specification relies on. **Normative** references are needed to implement it; **informative** ones explain a decision or a future path. The status is the one in force when this version was published; a draft may change, and a later version of the specification will update it (P9).

## 1. Normative references

### 1.1. Identity and credentials

| Reference | Body | Status | Used for |
|---|---|---|---|
| [Decentralized Identifiers (DIDs) v1.0](https://www.w3.org/TR/did-core/) | W3C | Recommendation | DIDs and DID documents ([vision, 5.2](vision.md)). |
| [Key Event Receipt Infrastructure (KERI)](https://trustoverip.github.io/kswg-keri-specification/) | Trust over IP | Specification | Entity identity, KEL, pre-rotation and duplicity detection (Almena uses it without witnesses). |
| [Composable Event Streaming Representation (CESR)](https://trustoverip.github.io/kswg-cesr-specification/) | Trust over IP | Specification | Encoding of KERI events and keys. |
| `did:keri` method | KERI community | Draft | Expressing an entity's AID as a DID. |
| [Peer DID Method (`did:peer`, numalgo 4)](https://identity.foundation/peer-did-method-spec/) | DIF | Specification | A person's pairwise identifier. |
| [`did:key` method](https://w3c-ccg.github.io/did-key-spec/) | W3C CCG | Draft | Temporary keys of the counter and sign-in QR codes ([registries, 7](registries.md)). |
| [Selective Disclosure for JWTs (SD-JWT, RFC 9901)](https://www.rfc-editor.org/rfc/rfc9901) | IETF | Standard | Selective disclosure and Key Binding JWT. |
| [SD-JWT-based Verifiable Credentials (SD-JWT VC)](https://datatracker.ietf.org/doc/draft-ietf-oauth-sd-jwt-vc/) | IETF | Draft | Credential format, `vct`, `cnf`. |
| [Token Status List](https://datatracker.ietf.org/doc/draft-ietf-oauth-status-list/) | IETF | Draft | Revocation of credentials and tokens. |
| [OpenID for Verifiable Presentations 1.0](https://openid.net/specs/openid-4-verifiable-presentations-1_0.html) | OpenID Foundation | Final | Only its query language, **DCQL**. |
| [OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html), standard claims | OpenID Foundation | Final | Names of personal data fields ([registries, 4](registries.md)). |
| [DID Resolution](https://w3c.github.io/did-resolution/) | W3C | Draft | Style of the network read routes ([interface, 6](../interface/index.md)). |

### 1.2. Messaging

| Reference | Body | Status | Used for |
|---|---|---|---|
| [DIDComm Messaging v2](https://identity.foundation/didcomm-messaging/spec/) | DIF | Specification | All messages between participants. |
| [DIDComm protocols](https://didcomm.org/): Coordinate Mediation 3.0, Message Pickup 3.0, Discover Features 2.0, Report Problem 2.0 | DIF | Specifications | Mailboxes, collection, capabilities and errors. |
| [Web Push (RFC 8030)](https://www.rfc-editor.org/rfc/rfc8030) and [VAPID (RFC 8292)](https://www.rfc-editor.org/rfc/rfc8292) | IETF | Standards | Style of push URLs and signed notices ([interface, 7](../interface/index.md)). |
| [Problem Details for HTTP APIs (RFC 9457)](https://www.rfc-editor.org/rfc/rfc9457) | IETF | Standard | Errors of the read routes. |

### 1.3. Cryptography

| Reference | Body | Status | Used for |
|---|---|---|---|
| [FIPS 203, ML-KEM](https://csrc.nist.gov/pubs/fips/203/final) | NIST | Standard | Post-quantum key establishment (ML-KEM-768). |
| [FIPS 204, ML-DSA](https://csrc.nist.gov/pubs/fips/204/final) | NIST | Standard | Post-quantum signatures (ML-DSA-65). |
| [FIPS 186-5](https://csrc.nist.gov/pubs/fips/186-5/final) | NIST | Standard | ECDSA over P-256 (ES256). |
| [JWS (RFC 7515)](https://www.rfc-editor.org/rfc/rfc7515), [JWE (RFC 7516)](https://www.rfc-editor.org/rfc/rfc7516), [JWK (RFC 7517)](https://www.rfc-editor.org/rfc/rfc7517), [JWA (RFC 7518)](https://www.rfc-editor.org/rfc/rfc7518), [JWT (RFC 7519)](https://www.rfc-editor.org/rfc/rfc7519) | IETF | Standards | Signatures, encryption and algorithm identifiers. |
| [RFC 9964, ML-DSA in JOSE and COSE](https://www.rfc-editor.org/rfc/rfc9964) | IETF | Standard | Identifiers of ML-DSA signatures ([cryptography](../cryptography/index.md)). |
| [HPKE (RFC 9180)](https://www.rfc-editor.org/rfc/rfc9180) | IETF | Standard | Basis of ML-KEM in JWE. |
| ML-KEM in JOSE: [HPKE for JOSE](https://datatracker.ietf.org/doc/draft-ietf-jose-hpke-encrypt/) and [PQ and PQ/T hybrid HPKE for JOSE and COSE](https://datatracker.ietf.org/doc/draft-ietf-jose-hpke-pq-pqt/), revision -02 | IETF | Draft | Hybrid encryption `ALM-MLKEM768-P256` (`HPKE-8-KE`) of DIDComm messages ([cryptography, 3](../cryptography/index.md)). |
| [Post-quantum HPKE](https://datatracker.ietf.org/doc/draft-ietf-hpke-pq/) | IETF | Draft | The hybrid KEM MLKEM768-P256 and its 32-byte seed. |
| [Composite ML-DSA signatures for JOSE](https://datatracker.ietf.org/doc/draft-ietf-jose-pq-composite-sigs/) | IETF | Draft (the X.509 version is [RFC 10073](https://www.rfc-editor.org/rfc/rfc10073)) | ML-DSA-65 + ES256 composite signature (`ALM-MLDSA65-ES256`, revision -07). |
| [Hybrid key agreement for TLS 1.3 (RFC 10024)](https://www.rfc-editor.org/rfc/rfc10024) | IETF | Standard | Hybrid TLS ([interface, 5](../interface/index.md)). |
| [JSON Canonicalization Scheme (RFC 8785)](https://www.rfc-editor.org/rfc/rfc8785) | IETF | Informational RFC | Commitment of a record ([network, 7.1.2](network.md)), the did:peer:4 document ([cryptography, 5](../cryptography/index.md)) and the entity configuration ([network, 1.1](network.md)). |
| [SLIP-0010](https://github.com/satoshilabs/slips/blob/master/slip-0010.md) | SatoshiLabs | Specification | Derivation of relationship keys over P-256. |
| [BIP-0039](https://github.com/bitcoin/bips/blob/master/bip-0039.mediawiki) | Bitcoin community | Specification | Optional recovery kit (seed words). |
| [X25519 (RFC 7748)](https://www.rfc-editor.org/rfc/rfc7748) | IETF | Standard | Classical part of hybrid channels between nodes. |

### 1.4. Network and transport

| Reference | Body | Status | Used for |
|---|---|---|---|
| [libp2p specifications](https://github.com/libp2p/specs) | libp2p project | Specifications | Transport between nodes, PeerId, circuit relays. |
| P. Maymounkov and D. Mazières, *Kademlia: A Peer-to-peer Information System Based on the XOR Metric*, 2002 | — | Paper | DHT and custodian assignment. |
| [HTTP Message Signatures (RFC 9421)](https://www.rfc-editor.org/rfc/rfc9421) and [Digest Fields (RFC 9530)](https://www.rfc-editor.org/rfc/rfc9530) | IETF | Standards | Signed requests of the management channel ([interface, 10.1](../interface/index.md)). |
| [Network Time Security (RFC 8915)](https://www.rfc-editor.org/rfc/rfc8915) | IETF | Standard | Authenticated clock synchronization of nodes. |
| [HTTP Semantics (RFC 9110)](https://www.rfc-editor.org/rfc/rfc9110), [WebSocket (RFC 6455)](https://www.rfc-editor.org/rfc/rfc6455), [TLS 1.3 (RFC 8446)](https://www.rfc-editor.org/rfc/rfc8446) | IETF | Standards | Transport of mediators and read routes. |

### 1.5. Data formats and codes

| Reference | Body | Used for |
|---|---|---|
| [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339) and ISO 8601 | IETF, ISO | Dates and times. |
| [RFC 8141](https://www.rfc-editor.org/rfc/rfc8141) | IETF | Syntax of the `urn:almena` identifiers ([registries](registries.md)). |
| ISO 3166-1 alpha-2 and ISO 3166-2 | ISO | Country, nationality and region. |
| [BCP 47](https://www.rfc-editor.org/info/bcp47) | IETF | Language tags. |
| ISO 4217 | ISO | Currency. |
| ISO/IEC 5218 | ISO/IEC | Sex. |
| ITU-T E.164 | ITU | Telephone numbers. |
| [RFC 5322](https://www.rfc-editor.org/rfc/rfc5322) | IETF | Email address. |
| ISO 13616 | ISO | IBAN. |
| [Unicode CLDR](https://cldr.unicode.org/) | Unicode Consortium | Translated names of countries, languages and currencies. |
| [ISIC Rev. 4](https://unstats.un.org/unsd/classifications/Econ/isic) | United Nations | Sector of an entity. |

### 1.6. Accessibility and writing

| Reference | Body | Used for |
|---|---|---|
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | W3C | Accessibility of the clients ([client](../client/index.md)). |
| [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) and [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174) | IETF | Requirement keywords (MUST, SHOULD, MAY) ([conventions](../conventions.md)). |

## 2. Informative references

| Reference | Body | Why it is cited |
|---|---|---|
| [Verifiable Credentials Data Model 2.0](https://www.w3.org/TR/vc-data-model-2.0/) | W3C | Alternative format; SD-JWT VC was chosen for simplicity ([vision, 5.2](vision.md)). |
| [OpenID for Verifiable Credential Issuance 1.0](https://openid.net/specs/openid-4-verifiable-credential-issuance-1_0.html) | OpenID Foundation | Possible bridge with the EUDI Wallet ([regulatory frictions](regulation.md)). |
| DIDComm Issue Credential 3.0 and Present Proof 3.0 | DIF | Considered for the exchange, which uses its own messages ([protocols](../protocols/index.md)). |
| [BBS signatures](https://datatracker.ietf.org/doc/draft-irtf-cfrg-bbs-signatures/) | IRTF | Future evolution for unlinkability. |
| `did:webs` | Trust over IP | Discarded because it depends on DNS. |
| [EUDI Wallet Architecture and Reference Framework (ARF)](https://github.com/eu-digital-identity-wallet/eudi-doc-architecture-and-reference-framework) | European Commission | Comparison with the European wallet. |
| [Traversal Using Relays around NAT (RFC 8656)](https://www.rfc-editor.org/rfc/rfc8656) | IETF | Pattern of the Relay Node. |
| IPFS (content addressing and public gateways) | IPFS project | Pattern of content addressing and gateways. |
| Bitcoin DNS seeds | Bitcoin community | Pattern of the bootstrap list. |

## 3. Regulation

Analysed in [regulatory frictions](regulation.md). It is not legal advice.

| Reference | Scope | Used for |
|---|---|---|
| [Regulation (EU) 2016/679, GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj) | European Union | Personal data protection. |
| [Regulation (EU) 2024/1183, eIDAS 2](https://eur-lex.europa.eu/eli/reg/2024/1183/oj) | European Union | Electronic identity and the European Digital Identity Wallet. |
| [Directive (EU) 2015/2366, PSD2](https://eur-lex.europa.eu/eli/dir/2015/2366/oj) | European Union | Payment services and strong customer authentication. |
| [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0) | Apache Software Foundation | Licence of the specification ([governance, 3](governance.md)). |
