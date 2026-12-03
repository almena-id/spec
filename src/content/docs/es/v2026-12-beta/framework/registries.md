---
title: "Registros de identificadores"
sidebar:
  order: 7
---

Lista única de los identificadores que usan las especificaciones, para que dos implementaciones escriban exactamente lo mismo. Los demás documentos dicen **qué** es cada elemento; este dice **cómo se escribe**.

## 1. Reglas

1. **Forma.** Los identificadores propios de Almena son URN con la forma `urn:almena:<tipo>:<nombre>`, en minúsculas y en inglés. No dependen de ningún dominio (autosuficiencia, [visión, 2.9](vision.md)).
2. **Nunca se reutilizan.** Un identificador publicado no se reutiliza nunca para otra cosa, aunque se retire.
3. **Versiones.** Cada protocolo y cada tipo lleva su versión. Un cambio compatible (se añade un campo opcional) sube la versión menor; un cambio incompatible sube la versión mayor y es un identificador nuevo (P9). Un receptor MUST aceptar una versión menor superior de una versión mayor que soporte, ignorando los campos que no conozca.
4. **Altas.** Las entradas nuevas se añaden en una versión nueva de la especificación ([convenciones, 4.1](../conventions.md)). Las entidades no necesitan registrar sus propios tipos (sección 3).

## 2. Tipos de mensaje

La cabecera `type` de cada mensaje DIDComm ([protocolos](../protocols/index.md)) es `urn:almena:msg:<protocolo>:<versión>:<mensaje>`.

| Protocolo | Versión | Mensajes |
|---|---|---|
| `exchange` | `1.0` | `request`, `presentation-request`, `ack`, `issue`, `result`, `cancel` |
| `relationship` | `1.0` | `close`, `mailbox-change` |
| `credentials` | `1.0` | `refill`, `revoke-notice`, `incident-notice` |
| `token` | `1.0` | `token-request`, `token-revoke`, `token-renew`, `token-redeem` |
| `management` | `1.0` | `approval-request`, `approval`, `session-end` |

Ejemplo: `urn:almena:msg:exchange:1.0:request`.

Los mensajes estándar de DIDComm v2 conservan sus propios identificadores: problem report (`https://didcomm.org/report-problem/2.0/problem-report`), Discover Features 2.0, Out-of-Band 2.0, Coordinate Mediation 3.0 y Message Pickup 3.0.

**Problem reports.** El `code` de un problem report es `e.p.<código>`, con los códigos de [la interfaz, 9](../interface/index.md). Ejemplo: `e.p.request_rejected`.

## 3. Tipos de credencial (`vct`)

**Tipos definidos por Almena:**

| `vct` | Qué es | Lo emite |
|---|---|---|
| `urn:almena:vct:entity-identity:1` | Credencial de identidad de entidad ([visión](vision.md)). | Almena Trust |
| `urn:almena:vct:conformance:1` | Credencial de conformidad de una implementación ([conformidad](conformance.md)). | Almena Trust |
| `urn:almena:vct:manager:1` | Credencial de gestor ([cliente](../client/index.md)). | Cada entidad, a sus gestores |
| `urn:almena:vct:token:1` | Token de autorización ([protocolos](../protocols/index.md)). | Un banco, a un comercio |
| `urn:almena:vct:representation:1` | Credencial de representación ([ciclo de vida de la persona, 3](person-lifecycle.md)). | Quien tiene autoridad, al representante |

**Tipos definidos por una entidad:** `urn:almena:vct:<aid>:<nombre>:<versión>`, donde `<aid>` es el AID KERI de la entidad (su did:keri sin el prefijo `did:keri:`). Como el AID es único, no hace falta ningún registro. Ejemplo: `urn:almena:vct:EKYLUMmNPZeEs77Zvclf0bSN5IN-mLfLpx2ySb-HDlk4:account:1`.

## 4. Catálogo de campos, versión 1

Códigos del [catálogo de campos](../protocols/index.md). El valor de cada campo se escribe como dice su estándar.

**Tipos básicos** (para campos propios):

| Código | Valor |
|---|---|
| `text` | Texto UTF-8. |
| `number` | Número JSON. |
| `date` | Fecha en formato ISO 8601 (`AAAA-MM-DD`). |
| `boolean` | `true` o `false`. |
| `choice` | Una de las opciones que enumera el formulario. |
| `attachment` | Un adjunto DIDComm, con los formatos y el tamaño máximo que indica el formulario. |

**Campos predefinidos:**

| Código | Valor | Estándar |
|---|---|---|
| `country` | Código de dos letras | ISO 3166-1 alfa-2 |
| `nationality` | Código de dos letras | ISO 3166-1 alfa-2 |
| `region` | Código de subdivisión | ISO 3166-2 |
| `language` | Etiqueta de idioma | BCP 47 |
| `currency` | Código de tres letras | ISO 4217 |
| `sex` | `0`, `1`, `2` o `9` | ISO/IEC 5218 |
| `phone_number` | Número con prefijo | E.164 |
| `email` | Dirección de correo | RFC 5322 |
| `given_name`, `family_name`, `birthdate`, `address` | Como en OpenID Connect | OpenID Connect Core, claims estándar |
| `id_document` | Objeto con `type`, `number` e `issuing_country` (ISO 3166-1 alfa-2) | — |
| `iban` | Número de cuenta | ISO 13616 |
| `age_over_NN` | `true` o `false`, donde `NN` es la edad (por ejemplo, `age_over_18`) | — |

## 5. Algoritmos

| Identificador | Dónde | Qué es |
|---|---|---|
| `ES256` | `alg` de JOSE | ECDSA sobre P-256 con SHA-256. |
| `ALM-MLDSA65-ES256` | `alg` de JOSE | Firma compuesta ML-DSA-65 + ES256 ([criptografía, 4](../cryptography/index.md)). |
| `ALM-MLKEM768-P256` | `alg` de JWE | Establecimiento de clave híbrido ML-KEM-768 + ECDH-ES sobre P-256 ([criptografía, 3](../cryptography/index.md)). |
| `A256GCM` | `enc` de JWE | Cifrado del contenido. |

Los eventos KERI usan los códigos CESR de la especificación CESR, que ya incluyen ML-DSA. Los identificadores `ALM-` son provisionales: cuando los del IETF sean definitivos, una versión nueva los adopta ([criptografía, 7](../cryptography/index.md)).

## 6. Tipos de dato de la red

Cada dato publicado en la red ([la red, 2](network.md)) indica su tipo, para que los custodios sepan cómo validarlo ([nodo, 6.4](../node/index.md)): `urn:almena:data:<tipo>:<versión>`.

| Tipo | Contenido |
|---|---|
| `directory-entry` | Entrada del directorio de entidades. |
| `node-entry` | Ficha del directorio de nodos, o su baja. |
| `form` | Una versión de un formulario. |
| `vct-metadata` | Metadatos de un tipo de credencial. |
| `status-list` | Una lista de revocación (*Token Status List*). |
| `record` | Un registro de actividad. |
| `trust-credential` | Una credencial que Almena Trust publica sobre una entidad. |
| `evidence` | Evidencia de incumplimiento sobre un nodo. |
| `incident` | Aviso de incidente de una entidad ([incidentes, 6](incidents.md)). |

El KEL mantiene su propio formato KERI.

## 7. Otros códigos

- **Códigos de error:** [la interfaz, 9](../interface/index.md).
- **Códigos de operación de los registros:** [la red, 7.1.1](network.md).
- **Enlaces profundos** ([cliente](../client/index.md)): `almena://<acción>?<parámetros>`, con los parámetros codificados para URL. Acciones en v2026-12-beta:
  - `invite`: invitación de una entidad. Parámetros `entity` (su did:keri, obligatorio) y `form` (el hash en la red de una versión de formulario, opcional).
  - `signin`: inicio de sesión en la consola. Parámetros `nonce`, `key` (la clave de sesión de la consola) y `mailbox` (su buzón temporal).
  - Una wallet MUST ignorar los parámetros que no conozca.

## 8. Preguntas abiertas

Ninguna por ahora.
