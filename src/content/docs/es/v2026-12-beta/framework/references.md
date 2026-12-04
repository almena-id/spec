---
title: "Referencias"
sidebar:
  order: 14
---

Fuentes en las que se apoya la especificación. Las referencias **normativas** son necesarias para implementarla; las **informativas** explican una decisión o un camino futuro. El estado es el vigente al publicarse esta versión; un borrador puede cambiar, y una versión posterior de la especificación lo actualizará (P9).

## 1. Referencias normativas

### 1.1. Identidad y credenciales

| Referencia | Organismo | Estado | Se usa para |
|---|---|---|---|
| [Decentralized Identifiers (DIDs) v1.0](https://www.w3.org/TR/did-core/) | W3C | Recomendación | DID y documentos DID ([visión, 5.2](vision.md)). |
| [Key Event Receipt Infrastructure (KERI)](https://trustoverip.github.io/kswg-keri-specification/) | Trust over IP | Especificación | Identidad de las entidades, KEL, prerrotación y detección de duplicidad (Almena lo usa sin testigos). |
| [Composable Event Streaming Representation (CESR)](https://trustoverip.github.io/kswg-cesr-specification/) | Trust over IP | Especificación | Codificación de eventos y claves KERI. |
| `did:keri` method | KERI community | Borrador | Expresar el AID de una entidad como DID. |
| [Peer DID Method (`did:peer`, numalgo 4)](https://identity.foundation/peer-did-method-spec/) | DIF | Especificación | Identificador por pares de una persona. |
| [Método `did:key`](https://w3c-ccg.github.io/did-key-spec/) | W3C CCG | Borrador | Claves temporales de los QR del mostrador y de inicio de sesión ([registros, 7](registries.md)). |
| [Selective Disclosure for JWTs (SD-JWT, RFC 9901)](https://www.rfc-editor.org/rfc/rfc9901) | IETF | Estándar | Divulgación selectiva y Key Binding JWT. |
| [SD-JWT-based Verifiable Credentials (SD-JWT VC)](https://datatracker.ietf.org/doc/draft-ietf-oauth-sd-jwt-vc/) | IETF | Borrador | Formato de credencial, `vct`, `cnf`. |
| [Token Status List](https://datatracker.ietf.org/doc/draft-ietf-oauth-status-list/) | IETF | Borrador | Revocación de credenciales y tokens. |
| [OpenID for Verifiable Presentations 1.0](https://openid.net/specs/openid-4-verifiable-presentations-1_0.html) | OpenID Foundation | Final | Solo su lenguaje de consulta, **DCQL**. |
| [OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html), standard claims | OpenID Foundation | Final | Nombres de los campos de datos personales ([registros, 4](registries.md)). |
| [DID Resolution](https://w3c.github.io/did-resolution/) | W3C | Borrador | Estilo de las rutas de lectura de la red ([interfaz, 6](../interface/index.md)). |

### 1.2. Mensajería

| Referencia | Organismo | Estado | Se usa para |
|---|---|---|---|
| [DIDComm Messaging v2](https://identity.foundation/didcomm-messaging/spec/) | DIF | Especificación | Todos los mensajes entre participantes. |
| [Protocolos DIDComm](https://didcomm.org/): Coordinate Mediation 3.0, Message Pickup 3.0, Discover Features 2.0, Report Problem 2.0 | DIF | Especificaciones | Buzones, recogida, capacidades y errores. |
| [Web Push (RFC 8030)](https://www.rfc-editor.org/rfc/rfc8030) y [VAPID (RFC 8292)](https://www.rfc-editor.org/rfc/rfc8292) | IETF | Estándares | Estilo de las URL push y de los avisos firmados ([interfaz, 7](../interface/index.md)). |
| [Problem Details for HTTP APIs (RFC 9457)](https://www.rfc-editor.org/rfc/rfc9457) | IETF | Estándar | Errores de las rutas de lectura. |

### 1.3. Criptografía

| Referencia | Organismo | Estado | Se usa para |
|---|---|---|---|
| [FIPS 203, ML-KEM](https://csrc.nist.gov/pubs/fips/203/final) | NIST | Estándar | Establecimiento de claves poscuántico (ML-KEM-768). |
| [FIPS 204, ML-DSA](https://csrc.nist.gov/pubs/fips/204/final) | NIST | Estándar | Firmas poscuánticas (ML-DSA-65). |
| [FIPS 186-5](https://csrc.nist.gov/pubs/fips/186-5/final) | NIST | Estándar | ECDSA sobre P-256 (ES256). |
| [JWS (RFC 7515)](https://www.rfc-editor.org/rfc/rfc7515), [JWE (RFC 7516)](https://www.rfc-editor.org/rfc/rfc7516), [JWK (RFC 7517)](https://www.rfc-editor.org/rfc/rfc7517), [JWA (RFC 7518)](https://www.rfc-editor.org/rfc/rfc7518), [JWT (RFC 7519)](https://www.rfc-editor.org/rfc/rfc7519) | IETF | Estándares | Firmas, cifrado e identificadores de algoritmos. |
| [RFC 9964, ML-DSA en JOSE y COSE](https://www.rfc-editor.org/rfc/rfc9964) | IETF | Estándar | Identificadores de las firmas ML-DSA ([criptografía](../cryptography/index.md)). |
| [HPKE (RFC 9180)](https://www.rfc-editor.org/rfc/rfc9180) | IETF | Estándar | Base de ML-KEM en JWE. |
| ML-KEM en JOSE: [HPKE para JOSE](https://datatracker.ietf.org/doc/draft-ietf-jose-hpke-encrypt/) y [HPKE PQ y PQ/T híbrido para JOSE y COSE](https://datatracker.ietf.org/doc/draft-ietf-jose-hpke-pq-pqt/), revisión -02 | IETF | Borrador | Cifrado híbrido `ALM-MLKEM768-P256` (`HPKE-8-KE`) de los mensajes DIDComm ([criptografía, 3](../cryptography/index.md)). |
| [HPKE poscuántico](https://datatracker.ietf.org/doc/draft-ietf-hpke-pq/) | IETF | Borrador | El KEM híbrido MLKEM768-P256 y su semilla de 32 bytes. |
| [Firmas compuestas ML-DSA para JOSE](https://datatracker.ietf.org/doc/draft-ietf-jose-pq-composite-sigs/) | IETF | Borrador (la versión para X.509 es [RFC 10073](https://www.rfc-editor.org/rfc/rfc10073)) | Firma compuesta ML-DSA-65 + ES256 (`ALM-MLDSA65-ES256`, revisión -07). |
| [Acuerdo de claves híbrido para TLS 1.3 (RFC 10024)](https://www.rfc-editor.org/rfc/rfc10024) | IETF | Estándar | TLS híbrido ([interfaz, 5](../interface/index.md)). |
| [JSON Canonicalization Scheme (RFC 8785)](https://www.rfc-editor.org/rfc/rfc8785) | IETF | RFC informativa | Compromiso de un registro ([la red, 7.1.2](network.md)), documento del did:peer:4 ([criptografía, 5](../cryptography/index.md)) y configuración de la entidad ([la red, 1.1](network.md)). |
| [SLIP-0010](https://github.com/satoshilabs/slips/blob/master/slip-0010.md) | SatoshiLabs | Especificación | Derivación de las claves de relación sobre P-256. |
| [BIP-0039](https://github.com/bitcoin/bips/blob/master/bip-0039.mediawiki) | Comunidad Bitcoin | Especificación | Kit de recuperación opcional (palabras de la semilla). |
| [X25519 (RFC 7748)](https://www.rfc-editor.org/rfc/rfc7748) | IETF | Estándar | Parte clásica de los canales híbridos entre nodos. |

### 1.4. Red y transporte

| Referencia | Organismo | Estado | Se usa para |
|---|---|---|---|
| [libp2p specifications](https://github.com/libp2p/specs) | Proyecto libp2p | Especificaciones | Transporte entre nodos, PeerId, circuit relays. |
| P. Maymounkov y D. Mazières, *Kademlia: A Peer-to-peer Information System Based on the XOR Metric*, 2002 | — | Artículo | DHT y asignación de custodios. |
| [HTTP Message Signatures (RFC 9421)](https://www.rfc-editor.org/rfc/rfc9421) y [Digest Fields (RFC 9530)](https://www.rfc-editor.org/rfc/rfc9530) | IETF | Estándares | Peticiones firmadas del canal de gestión ([interfaz, 10.1](../interface/index.md)). |
| [Network Time Security (RFC 8915)](https://www.rfc-editor.org/rfc/rfc8915) | IETF | Estándar | Sincronización autenticada del reloj de los nodos. |
| [HTTP Semantics (RFC 9110)](https://www.rfc-editor.org/rfc/rfc9110), [WebSocket (RFC 6455)](https://www.rfc-editor.org/rfc/rfc6455), [TLS 1.3 (RFC 8446)](https://www.rfc-editor.org/rfc/rfc8446) | IETF | Estándares | Transporte de los mediadores y de las rutas de lectura. |

### 1.5. Formatos de datos y códigos

| Referencia | Organismo | Se usa para |
|---|---|---|
| [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339) e ISO 8601 | IETF, ISO | Fechas y horas. |
| [RFC 8141](https://www.rfc-editor.org/rfc/rfc8141) | IETF | Sintaxis de los identificadores `urn:almena` ([registros](registries.md)). |
| ISO 3166-1 alfa-2 e ISO 3166-2 | ISO | País, nacionalidad y región. |
| [BCP 47](https://www.rfc-editor.org/info/bcp47) | IETF | Etiquetas de idioma. |
| ISO 4217 | ISO | Moneda. |
| ISO/IEC 5218 | ISO/IEC | Sexo. |
| ITU-T E.164 | ITU | Números de teléfono. |
| [RFC 5322](https://www.rfc-editor.org/rfc/rfc5322) | IETF | Dirección de correo electrónico. |
| ISO 13616 | ISO | IBAN. |
| [Unicode CLDR](https://cldr.unicode.org/) | Unicode Consortium | Nombres traducidos de países, idiomas y monedas. |
| [ISIC Rev. 4](https://unstats.un.org/unsd/classifications/Econ/isic) | Naciones Unidas | Sector de una entidad. |

### 1.6. Accesibilidad y redacción

| Referencia | Organismo | Se usa para |
|---|---|---|
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | W3C | Accesibilidad de los clientes ([cliente](../client/index.md)). |
| [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) y [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174) | IETF | Palabras clave de los requisitos (MUST, SHOULD, MAY) ([convenciones](../conventions.md)). |

## 2. Referencias informativas

| Referencia | Organismo | Por qué se cita |
|---|---|---|
| [Verifiable Credentials Data Model 2.0](https://www.w3.org/TR/vc-data-model-2.0/) | W3C | Formato alternativo; se eligió SD-JWT VC por sencillez ([visión, 5.2](vision.md)). |
| [OpenID for Verifiable Credential Issuance 1.0](https://openid.net/specs/openid-4-verifiable-credential-issuance-1_0.html) | OpenID Foundation | Posible puente con la cartera EUDI ([fricciones con la regulación](regulation.md)). |
| DIDComm Issue Credential 3.0 and Present Proof 3.0 | DIF | Se estudiaron para el intercambio, que usa mensajes propios ([protocolos](../protocols/index.md)). |
| [BBS signatures](https://datatracker.ietf.org/doc/draft-irtf-cfrg-bbs-signatures/) | IRTF | Evolución futura para la no vinculación. |
| `did:webs` | Trust over IP | Descartado porque depende del DNS. |
| [EUDI Wallet Architecture and Reference Framework (ARF)](https://github.com/eu-digital-identity-wallet/eudi-doc-architecture-and-reference-framework) | Comisión Europea | Comparación con la cartera europea. |
| [Traversal Using Relays around NAT (RFC 8656)](https://www.rfc-editor.org/rfc/rfc8656) | IETF | Patrón del Relay Node. |
| IPFS (direccionamiento por contenido y pasarelas públicas) | Proyecto IPFS | Patrón de direccionamiento por contenido y pasarelas. |
| DNS seeds de Bitcoin | Comunidad Bitcoin | Patrón de la lista de arranque. |

## 3. Normativa

Analizada en [fricciones con la regulación](regulation.md). No es asesoramiento jurídico.

| Referencia | Ámbito | Se usa para |
|---|---|---|
| [Reglamento (UE) 2016/679, RGPD](https://eur-lex.europa.eu/eli/reg/2016/679/oj) | Unión Europea | Protección de datos personales. |
| [Reglamento (UE) 2024/1183, eIDAS 2](https://eur-lex.europa.eu/eli/reg/2024/1183/oj) | Unión Europea | Identidad electrónica y Cartera Europea de Identidad Digital. |
| [Directiva (UE) 2015/2366, PSD2](https://eur-lex.europa.eu/eli/dir/2015/2366/oj) | Unión Europea | Servicios de pago y autenticación reforzada del cliente. |
| [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0) | Apache Software Foundation | Licencia de la especificación ([gobernanza, 3](governance.md)). |
