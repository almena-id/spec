---
title: "Registros de identificadores"
sidebar:
  order: 7
---

Lista única de los identificadores que usan las especificaciones, para que dos implementaciones escriban exactamente lo mismo. Los demás documentos dicen **qué** es cada elemento; este dice **cómo se escribe**.

## 1. Reglas

1. **Forma.** Los identificadores propios de Almena son URN con la forma `urn:almena:<tipo>:<nombre>`, en minúsculas y en inglés. No dependen de ningún dominio (autosuficiencia, [visión, 2.9](vision.md)). El espacio `almena` aún no está registrado en IANA ([RFC 8141](https://www.rfc-editor.org/rfc/rfc8141)); su registro se pedirá antes de cerrar esta versión.
2. **Nunca se reutilizan.** Un identificador publicado no se reutiliza nunca para otra cosa, aunque se retire.
3. **Versiones.** Cada protocolo y cada tipo lleva su versión. Un cambio compatible (se añade un campo opcional) sube la versión menor; un cambio incompatible sube la versión mayor y es un identificador nuevo (P9). Un receptor MUST aceptar una versión menor superior de una versión mayor que soporte, ignorando los campos que no conozca.
4. **Altas.** Las entradas nuevas se añaden en una versión nueva de la especificación ([convenciones, 4.1](../conventions.md)). Las entidades no necesitan registrar sus propios tipos (sección 3).

## 2. Tipos de mensaje

La cabecera `type` de cada mensaje DIDComm ([protocolos](../protocols/index.md)) y de cada mensaje entre nodos ([nodo, 6](../node/index.md)) es `urn:almena:msg:<protocolo>:<versión>:<mensaje>`.

| Protocolo | Versión | Mensajes |
|---|---|---|
| `exchange` | `1.0` | `request`, `presentation-request`, `ack`, `issue`, `result`, `cancel` |
| `relationship` | `1.0` | `close`, `mailbox-change` |
| `credentials` | `1.0` | `refill`, `revoke-notice`, `incident-notice` |
| `token` | `1.0` | `token-request`, `token-revoke`, `token-renew`, `token-redeem` |
| `management` | `1.0` | `approval-request`, `approval`, `session-end` |
| `migration` | `1.0` | `migrate-hello`, `migrate-key`, `migrate-data`, `migrate-done` |
| `push` | `1.0` | `push-set` |
| `node` | `1.0` | `heartbeat`, `entry`, `get`, `data`, `publish`, `publish-ack`, `publish-reject`, `challenge`, `challenge-response`, `evidence`, `relay-register`, `relay-registered`, `inventory`, `inventory-list`, `error` |

Ejemplo: `urn:almena:msg:exchange:1.0:request`.

**Entre nodos.** Los mensajes `node` viajan por libp2p, cada uno con el identificador de protocolo `/almena/node/1.0/<mensaje>`, el tráfico HTTP que reenvía un Relay Node usa `/almena/relay-http/1.0.0` ([la red, 6.3](network.md)), la DHT usa `/almena/kad/1.0.0` y el directorio de nodos se difunde por el tema de gossipsub `/almena/nodes/1.0.0` ([nodo, 2.4 y 6](../node/index.md)). Así la red nunca se mezcla con la red IPFS pública.

Los mensajes estándar de DIDComm v2 conservan sus propios identificadores: problem report (`https://didcomm.org/report-problem/2.0/problem-report`), Discover Features 2.0, Coordinate Mediation 3.0 y Message Pickup 3.0.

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

**Tipos definidos por una entidad:** `urn:almena:vct:<aid>:<nombre>:<versión>`, donde `<aid>` es el AID KERI de la entidad (su did:keri sin el prefijo `did:keri:`). Como el AID es único, no hace falta ningún registro. Ejemplo: `urn:almena:vct:IKYLUMmNPZeEs77Zvclf0bSN5IN-mLfLpx2ySb-HDlk4:account:1`.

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
| `attachment` | Un adjunto DIDComm, con los formatos y el tamaño máximo que indica el formulario. Formatos: `application/pdf`, `image/jpeg` e `image/png`, reconocidos por los propios bytes del archivo, no por su nombre ni por el tipo que declara. `max_size` va en bytes, y los `max_size` de todos los campos de adjunto de un formulario suman como mucho 700 KiB (716.800 bytes), para que cualquier petición válida quepa en un mensaje. |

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
| `ALM-MLDSA65-ES256` | `alg` de JOSE | Firma compuesta ML-DSA-65 + ES256: la construcción de `ML-DSA-65-ES256` en *draft-ietf-jose-pq-composite-sigs-07*. Claves: JWK `AKP` ([criptografía, 4](../cryptography/index.md)). |
| `ALM-MLKEM768-P256` | `alg` de JWE | Cifrado de clave híbrido con HPKE y el KEM ML-KEM-768 + P-256: la construcción de `HPKE-8-KE` en *draft-ietf-jose-hpke-pq-pqt-02*. Claves: JWK `AKP` ([criptografía, 3](../cryptography/index.md)). |
| `ECDH-ES+A256KW` | `alg` de JWE | Establecimiento de clave clásico sobre P-256, solo para lo que se envía a los QR del mostrador y de inicio de sesión y por el canal de la sesión de los modos de creación y de recuperación de la consola ([criptografía, 3](../cryptography/index.md)). |
| `A256GCM` | `enc` de JWE | Cifrado del contenido. |

Los eventos KERI usan los códigos de la especificación CESR: los resúmenes SHA-256 llevan el código `I`, así que todo AID empieza por `I`. CESR aún no define códigos para ML-DSA ([criptografía, 4](../cryptography/index.md)). Los identificadores `ALM-` son provisionales: cuando los del IETF sean definitivos, una versión nueva los adopta ([criptografía, 7](../cryptography/index.md)).

## 6. Tipos de dato de la red

Cada dato publicado en la red ([la red, 2](network.md)) indica su tipo, para que los custodios sepan cómo validarlo ([nodo, 2.6](../node/index.md)): `urn:almena:data:<tipo>:<versión>`. Lo que no cambia se localiza por su hash; lo que cambia, por un **nombre**: su tipo seguido de `:` y de lo que describe, por ejemplo `urn:almena:data:directory-entry:1:<AID>` ([la red, 1.2](network.md)). Cada tipo indica también su **caducidad**: pasada esta, la red deja de guardar ese dato ([la red, 1.1.1](network.md)).

| Tipo | Contenido | Caducidad |
|---|---|---|
| `directory-entry` | Entrada del directorio de entidades. | Nunca (solo se guarda la última versión). |
| `entity-config` | Una versión de la configuración de una entidad ([la red, 6.4.2](network.md)). | Nunca. |
| `node-entry` | Ficha del directorio de nodos, o su baja. | Nunca (solo se guarda la última versión). |
| `heartbeat` | Último latido de un nodo ([nodo, 6.1](../node/index.md)). | Nunca (solo se guarda la última versión). |
| `form` | Una versión de un formulario. | Nunca. |
| `vct-metadata` | Metadatos de un tipo de credencial. | Nunca (solo se guarda la última versión). |
| `status-list` | Una lista de revocación (*Token Status List*). | Nunca (solo se guarda la última versión). |
| `record` | Un registro de actividad. | **10 años** desde su `time` (valor provisional). |
| `trust-credential` | Una credencial que Almena Trust publica sobre una entidad. | Nunca (solo se guarda la última versión). |
| `evidence` | Evidencia de incumplimiento sobre un nodo. | Nunca. |
| `incident` | Aviso de incidente de una entidad ([incidentes, 6](incidents.md)). | Nunca. |

El KEL mantiene su propio formato KERI y nunca caduca: sin él no se podría verificar ninguna firma anterior de la entidad, ni siquiera un recibo.

## 7. Otros códigos

- **Códigos de error:** [la interfaz, 9](../interface/index.md).
- **Aprobación de un gestor** ([protocolos, mensajes de gestión](../protocols/index.md)): `typ` de JWS `urn:almena:approval:1`.
- **Códigos de operación de los registros:** [la red, 7.1.1](network.md).
- **Dónde están las claves de titular** ([cliente](../client/index.md)): `holder_key_storage`, en el `request` de emisión, en el `refill` y en cada copia de una credencial de persona, con los valores `hardware` (chip seguro) y `software`.
- **Enlaces profundos** ([cliente](../client/index.md)): `almena://<acción>?<parámetros>`, con los parámetros codificados para URL. Acciones en v2026-12-beta:
  - `invite`: invitación de una entidad. Parámetros `entity` (su did:keri, obligatorio), `form` (el hash en la red de una versión de formulario, opcional) y `manager` (el código de un solo uso de una invitación para ser gestor, opcional, [cliente](../client/index.md)).
  - `signin`: inicio de sesión en la consola. Parámetros `nonce`, `key` (la clave de sesión de la consola), `mailbox` (su buzón temporal) y `exp` (su caducidad), escritos como en `contact`. En los modos de creación y de recuperación lleva además `mode`, con el valor `create` o `recover`.
  - `migrate`: QR del dispositivo nuevo en una migración ([cliente](../client/index.md)). Parámetros `key`, `mailbox` y `exp`, escritos como en `contact`.
  - `contact`: código de contacto de un solo uso del QR del mostrador ([protocolos](../protocols/index.md)). Parámetros `key` (la clave P-256 temporal, como `did:key`), `mailbox` (el AID del Mediator Node que aloja el buzón temporal, cuya URL está en su ficha, [la red, 8.1](network.md)) y `exp` (caducidad, en segundos desde 1970 UTC).
  - `bridge`: código de un solo uso con el que una wallet sin conexión se empareja con la consola de un mostrador para usar su conexión ([protocolos](../protocols/index.md)). Parámetros `code` (128 bits aleatorios en base64url sin relleno) y `exp`, escrito como en `contact`.
  - Los códigos (`contact`, `migrate`, `signin`, `bridge`) duran **5 minutos**: `exp` es como mucho 300 segundos después de crearlos, y una wallet o una consola rechaza un código caducado o que caduque más de 6 minutos después. Un enlace tiene como mucho **2048 bytes**, y el QR que lo lleva usa el nivel de corrección de errores **M**.
  - **Buzón temporal.** El `mailbox` de un código se obtiene, como cualquier buzón, con Coordinate Mediation 3.0 ([interfaz, 3.2](../interface/index.md)) por un **did:peer:4 efímero** que crea para él quien muestra el código, y se le añade el `did:key` del código como único destinatario (`recipient-update`). Ese did:peer:4 se descarta con el código.
  - Una wallet MUST ignorar los parámetros que no conozca.
- **Enlace local del mostrador** ([protocolos](../protocols/index.md)): Multipeer Connectivity, con el tipo de servicio `almena-bridge` y cifrado obligatorio. La wallet se anuncia con el valor de descubrimiento `t`, los primeros 16 bytes del SHA-256 de `almena-bridge:` seguido de los 16 bytes del código, en base64url sin relleno; la consola invita al dispositivo cuyo `t` coincide, con los 16 bytes del código como contexto, y la wallet solo acepta esa invitación. Es el enlace de la plataforma de la v2026-12-beta (Apple); una versión posterior añade uno para otras plataformas.
- **Código de vinculación de un nodo de entidad** ([interfaz, 10](../interface/index.md)): `<AID del nodo>.<código>`, donde el código son 128 bits aleatorios en base64url sin relleno. El nodo lo genera para su operador; solo sirve una vez y solo mientras el nodo no está vinculado a ninguna entidad.

## 8. Preguntas abiertas

Ninguna por ahora.
