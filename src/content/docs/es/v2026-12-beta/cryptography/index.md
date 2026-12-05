---
title: "Especificación de criptografía"
sidebar:
  order: 0
  label: "Especificación"
---

Algoritmos, cifrado, firmas y derivación de claves que debe usar todo componente de Almena. Los demás documentos dicen **qué** claves tiene cada participante y **qué** firma o cifra; este documento dice **cómo**. El [inventario de claves](keys.md) resume todas las claves.

## 1. Modelo de amenaza: el ordenador cuántico

Almena quiere proteger los datos durante décadas, así que se prepara para ordenadores capaces de romper P-256 (ordenadores cuánticos). El riesgo no es el mismo para todo:

- **El cifrado está expuesto hoy.** Quien guarde ahora mensajes cifrados podría descifrarlos cuando exista ese ordenador (*guardar ahora, descifrar después*). Por eso el cifrado ya es híbrido (sección 3).
- **Las firmas** solo se podrán falsificar a partir de ese momento. Lo que importa es haber cambiado de algoritmo antes, y por eso las firmas migran poco a poco (secciones 4 y 7).

**Híbrido** significa combinar un algoritmo clásico con uno poscuántico, para que la seguridad se mantenga mientras se mantenga cualquiera de los dos.

## 2. Algoritmos

| Uso | Algoritmo | Requisito |
|---|---|---|
| **Firma clásica** | **ES256** (ECDSA sobre P-256, SHA-256) | MUST soportarla todo el mundo. |
| **Firma híbrida** | Firma compuesta **ML-DSA-65 + ES256** (ML-DSA, FIPS 204), con la construcción del borrador del IETF (sección 4) | MUST verificarla todo el mundo; quién firma con ella está en la sección 4. |
| **Cifrado del contenido** | **A256GCM** | MUST. |
| **Establecimiento de claves** | KEM híbrido **ML-KEM-768 + P-256** (FIPS 203) con **HPKE**, con la construcción del borrador del IETF (sección 3) | MUST para todo acuerdo de claves, salvo los tres QR de la sección 3, punto 5. |
| **Resumen (hash)** | **SHA-256** | MUST, también en KERI (sección 4). Un ordenador cuántico no lo debilita lo bastante como para importar. |
| **Derivación de claves desde la semilla** | **SLIP-10 sobre P-256**, solo *hardened* (sección 5) | MUST. |
| **Compromiso de un registro** | SHA-256 de una sal aleatoria de al menos **256 bits** más los detalles ([la red, 7](../framework/network.md)) | MUST. |
| **Pruebas de almacenamiento** | **SHA-256** de un nonce aleatorio seguido del dato ([la red, 9](../framework/network.md)) | MUST. |
| **Kit de recuperación** | Palabras **BIP39** para la semilla ([cliente](../client/index.md)) | MAY. |
| **Clave de respaldo de una entidad** | Clave ES256 escrita como 24 palabras **BIP39** ([cliente](../client/index.md)) | MUST para la consola. |
| **TLS** | Intercambio de claves híbrido: ML-KEM-768 con X25519 o P-256 | SHOULD (sección 3, punto 4). |

## 3. Cifrado

1. **Establecimiento de claves híbrido (MUST).** Todo acuerdo de claves combina **ML-KEM-768** con **ECDH sobre P-256**. Se aplica a:
   1. los mensajes DIDComm entre participantes ([interfaz, 2](../interface/index.md));
   2. el canal entre la consola de entidad y el nodo de entidad ([interfaz, 10](../interface/index.md));
   3. la réplica privada entre nodos de la misma entidad ([la red, 6.4.1](../framework/network.md));
   4. la migración al dispositivo nuevo de una persona ([cliente](../client/index.md)).
2. **Perfil de DIDComm.**
   1. El contenido se cifra con **A256GCM**.
   2. La clave del contenido se cifra para cada destinatario con **HPKE** y el KEM híbrido **ML-KEM-768 + P-256** (`ALM-MLKEM768-P256`, punto 3). Se usa cifrado anónimo, porque ECDH-1PU no tiene versión híbrida.
   3. Cuando el destinatario debe saber quién envía, el mensaje se **firma** con la clave del remitente antes de cifrarlo.
   4. Un mensaje para varios destinatarios (por ejemplo, los nodos de una entidad) lleva la clave del contenido encapsulada para cada uno.
   5. Un participante MUST soportar este perfil.
3. **Claves de cifrado y construcción.** Cada clave de cifrado es **una sola clave híbrida ML-KEM-768 + P-256**. Se aplica a las claves de relación, a las claves de cifrado de la entidad y a las claves de cifrado del mediador ([inventario de claves](keys.md)).
   1. `ALM-MLKEM768-P256` es el cifrado de clave que el borrador del IETF *draft-ietf-jose-hpke-pq-pqt-02* llama `HPKE-8-KE`: HPKE con el KEM MLKEM768-P256 de *draft-ietf-hpke-pq*, la KDF SHAKE256 y el AEAD AES-256-GCM.
   2. La clave es un JWK de tipo `AKP` con ese `alg`. Su `pub` es la clave pública ML-KEM-768 seguida de la P-256 (1249 bytes), y su clave privada es una **semilla de 32 bytes** de la que el KEM deriva las dos partes.
4. **Transporte.**
   1. Las conexiones TLS con un nodo SHOULD usar un intercambio de claves híbrido (ML-KEM-768 con X25519 o P-256). El contenido DIDComm ya va protegido de extremo a extremo; así se protegen también los metadatos.
   2. El canal entre la consola y el nodo de entidad MUST usar un acuerdo de claves híbrido.
   3. El canal entre nodos SHOULD usar un acuerdo de claves híbrido, y entre nodos de la misma entidad MUST ([nodo, 6](../node/index.md)).
5. **Tres QR sin ML-KEM.** El QR del mostrador, el QR de inicio de sesión en la consola y el QR del dispositivo nuevo en una migración no tienen sitio para una clave híbrida (1249 bytes), así que solo llevan una clave P-256, y lo que se les envía se cifra con ECDH-ES clásico (`ECDH-ES+A256KW`, [registros, 5](../framework/registries.md)). Lo que viaja con esa clave está limitado:
   1. En el mostrador, el primer mensaje de la entidad (un `presentation-request`) MUST NOT llevar datos personales. Todo es híbrido a partir de la respuesta de la wallet ([protocolos](../protocols/index.md)).
   2. En el inicio de sesión, la credencial de gestor no es secreta, porque un gestor actúa públicamente en nombre de la entidad. En los modos de creación y de recuperación, el canal de la sesión (el `approval-request` y el `approval`, [protocolos](../protocols/index.md)) también viaja con claves P-256: lleva eventos del KEL y firmas, que son públicos.
   3. En una migración, solo `migrate-hello` viaja con esa clave, y no lleva datos de la persona: la clave híbrida efímera del dispositivo antiguo y un buzón temporal. Todo lo demás es híbrido ([cliente, Cambio de dispositivo](../client/index.md)).

## 4. Firmas

1. **Formatos.** Las credenciales son SD-JWT VC y se presentan con un Key Binding JWT; los mensajes entre nodos y los mensajes DIDComm firmados son JWS; los eventos KERI usan CESR ([visión, 5.2](../framework/vision.md)). Cada firma indica su algoritmo (`alg` en JOSE, el código en CESR).
2. **Todos verifican las dos.** Todo participante MUST verificar firmas ES256 y ML-DSA-65 + ES256. La firma compuesta cabe en una SD-JWT VC porque es un único `alg`: `ALM-MLDSA65-ES256`, que es la construcción que el borrador del IETF *draft-ietf-jose-pq-composite-sigs-07* llama `ML-DSA-65-ES256`. Sus claves son JWK de tipo `AKP`.
3. **Claves del nodo de entidad (SHOULD).** Las claves que el nodo de entidad guarda en almacenamiento protegido (emisión, registros y la clave con la que la entidad actúa como holder) SHOULD firmar con **ML-DSA-65 + ES256**.
4. **Claves de titular según el chip.** Las claves de titular MUST ser **ML-DSA-65 + ES256** si el chip seguro del dispositivo admite ML-DSA, y **ES256** si no ([cliente](../client/index.md)). Las claves de gestor y la clave de respaldo son **ES256**, porque van en el KEL (punto 5).
   1. Todas las copias de un lote de credenciales usan el mismo algoritmo.
   2. El algoritmo de la clave de titular se ve en la propia clave (`cnf`) y en el Key Binding JWT, y cada verificador decide si le basta ES256 (P10).
5. **KERI.** Los resúmenes de KERI (el AID y los resúmenes de las claves siguientes) usan SHA-256, con el código CESR `I`, así que todo AID empieza por `I`. CESR aún no define códigos para ML-DSA, así que en la v2026-12-beta el KEL solo lleva claves P-256. La pre-rotación protege las **rotaciones**: las claves siguientes solo se publican como resumen, así que un ordenador cuántico no puede deducirlas ni rotar la identidad. **No** protege lo que se firma con las claves vigentes, que son públicas en el KEL: hasta que CESR defina códigos para ML-DSA, un ordenador cuántico podría falsificar un evento de interacción que selle una configuración suya y obtener así las claves de uso diario de la entidad. Ese riesgo se **acepta** en la v2026-12-beta, porque hoy no existe tal ordenador, y se cierra con claves de gestor poscuánticas (punto 6 y sección 7).
6. **Gestores poscuánticos.** Cuando CESR defina códigos para ML-DSA, una versión posterior permitirá claves de gestor ML-DSA-65 + ES256 y exigirá al menos una firma poscuántica en cada aprobación de una entidad (sección 7).
7. **Otras firmas.** Las claves de nodo (latidos, entradas, evidencias, `GET /1.0/info`) y los avisos push usan ES256 en la v2026-12-beta; no protegen nada que deba seguir siendo secreto con el tiempo.

## 5. Derivación de las claves de relación

1. **Semilla.** Cada perfil de wallet nace de una semilla aleatoria de 256 bits generada en el dispositivo ([cliente](../client/index.md)).
2. **Ruta.** Con SLIP-10 sobre P-256, solo *hardened*: `m / 4279373' / a' / b' / c' / d' / k'`, donde:
   1. `4279373` es "ALM" en ASCII;
   2. `a` a `d` salen del SHA-256 del did:keri de la entidad, escrito completo (`did:keri:<AID>`) y codificado en UTF-8: cada índice son 4 bytes del hash, en orden (bytes 0–3 para `a`, 4–7 para `b`, 8–11 para `c` y 12–15 para `d`), leídos como entero big-endian con su bit más significativo a 0, lo que da un índice de 31 bits;
   3. `k` es `0` para la clave de firma (*authentication*) y `1` para la clave de cifrado (*keyAgreement*).
3. **Clave híbrida.** La clave privada de 32 bytes de `k = 1` es la semilla de la clave de cifrado híbrida ML-KEM-768 + P-256 (sección 3), de la que el KEM deriva las dos partes. Así se recupera con la semilla, como la clave de firma.
4. **Documento.** El documento del did:peer:4 contiene solo estas dos claves, sin servicios, para que el identificador no cambie cuando cambia el buzón. Para que la misma semilla dé el mismo identificador en cualquier wallet, el documento MUST seguir exactamente esta plantilla y serializarse con **JCS** (RFC 8785) antes de que el método did:peer:4 lo codifique:

   ```json
   {
     "verificationMethod": [
       { "id": "#key-0", "type": "JsonWebKey",
         "publicKeyJwk": { "kty": "EC", "crv": "P-256", "x": "…", "y": "…" } },
       { "id": "#key-1", "type": "JsonWebKey",
         "publicKeyJwk": { "kty": "AKP", "alg": "ALM-MLKEM768-P256", "pub": "…" } }
     ],
     "authentication": ["#key-0"],
     "keyAgreement": ["#key-1"]
   }
   ```

   `x`, `y` y `pub` van en base64url sin relleno. El documento no lleva `id` ni `controller`, que el método did:peer:4 añade al resolverlo, ni `@context`.
5. **No salen de la semilla:** la clave del dispositivo, las claves de titular y las claves de gestor; viven en el chip seguro del dispositivo.

```mermaid title="De la semilla a las claves de cada relación"
flowchart TB
    S["Semilla<br/>(256 bits, una por perfil)"] --> M["m / 4279373'<br/>('ALM')"]
    E["did:keri de la entidad"] --> H["SHA-256"] --> I["a, b, c, d<br/>(cuatro índices de 31 bits)"]
    M --> R["m / 4279373' / a' / b' / c' / d'<br/>una rama por entidad"]
    I --> R
    R --> K0["k = 0': firma<br/>(authentication)"]
    R --> K1["k = 1': semilla de la clave<br/>de cifrado híbrida (keyAgreement)"]
    K0 --> D["Documento did:peer:4<br/>(solo claves, JCS)"]
    K1 --> D
```

La misma semilla y la misma entidad dan siempre las mismas claves, así que el identificador con cada entidad es estable y se recupera con la semilla. Entidades distintas dan ramas que nadie puede ligar sin la semilla (F2). Hay vectores de prueba, de la semilla al did:peer:4, en el [ejemplo de pago con token](../protocols/example-token.md).

## 6. Almacenamiento de claves

1. **Dispositivos.** Las claves que no deben salir del dispositivo (clave del dispositivo, claves de titular y claves de gestor) viven en el **almacén de claves en hardware**, sin poder exportarse ([cliente](../client/index.md)).
2. **Nodo de entidad.** Las claves de uso diario de la entidad viven en un **almacenamiento protegido de claves** (un módulo de seguridad hardware o equivalente), del que no se pueden extraer ([la red, 6.4](../framework/network.md)).
3. **Consola.** Solo tiene una clave de sesión efímera, en memoria.

## 7. Agilidad de algoritmos y calendario

1. **Cada elemento indica su algoritmo**, para poder cambiarlo sin cambiar los protocolos (P9).
2. **Quién admite qué.** Cada nodo publica los algoritmos que admite en `GET /1.0/info` ([interfaz, 8](../interface/index.md)); una wallet no necesita lista, porque cada una de sus claves lleva su algoritmo y todo participante verifica las dos firmas de la sección 4.
3. **Identificadores.** Mientras los identificadores del IETF de los algoritmos híbridos sean borradores, el estándar Almena fija los suyos, con versión, y cada uno es la construcción de una revisión concreta del borrador (secciones 3 y 4). Cuando los del IETF sean definitivos, una versión nueva los adopta.
4. **Calendario.**
   1. Las firmas solo con ES256 se retirarán en una versión posterior, antes de 2030, adelantándose a NIST IR 8547, que retira P-256 en 2035.
   2. Una versión posterior exigirá al menos una firma poscuántica en cada aprobación de una entidad.

## 8. Consideraciones de seguridad y privacidad

- **Privacidad durante la transición.** Mientras pocos dispositivos tengan claves poscuánticas, el algoritmo de la clave de titular distingue a su titular y facilita relacionar sus presentaciones (F2). La wallet SHOULD avisar de ello a la persona antes de usarlas, hasta que sean habituales ([cliente](../client/index.md)).
- **BBS.** No es poscuántica: sus pruebas conservan la privacidad incluso frente a un ordenador cuántico, pero sus firmas se podrían falsificar. Solo podría adoptarse junto con una firma poscuántica ([visión, 5.2](../framework/vision.md)).
- **Borradores.** ML-DSA en JOSE y COSE ya es estándar (RFC 9964), pero ML-KEM en JWE (mediante HPKE), las firmas compuestas y el handshake híbrido de libp2p siguen en borrador. Almena fija la revisión que usa, y sus identificadores pueden cambiar (sección 7).
- **DIDComm v2** no tiene perfil poscuántico. Almena define el suyo (sección 3), que otras implementaciones de DIDComm no entenderán hasta que lo adopten.
- **Tamaño.** Una clave pública híbrida ML-KEM-768 + P-256 ocupa 1249 bytes y una firma ML-DSA-65, 3309 bytes, frente a 65 y 64 bytes en P-256. Los mensajes, las credenciales y los DID documents crecen.
- **Dispositivos.** No todos los chips seguros admiten ML-DSA todavía; por eso la sección 4 depende del chip.
- **P-256 en CESR.** CESR define códigos para claves y firmas P-256, pero aún no para ML-DSA (sección 4).

## 9. Preguntas abiertas

Ninguna por ahora.
