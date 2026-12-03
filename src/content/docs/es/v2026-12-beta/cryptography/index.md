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
| **Firma híbrida** | Firma compuesta **ML-DSA-65 + ES256** (ML-DSA, FIPS 204) | MUST verificarla todo el mundo; quién firma con ella está en la sección 4. |
| **Cifrado del contenido** | **A256GCM** | MUST. |
| **Establecimiento de claves** | KEM híbrido **ML-KEM-768** (FIPS 203) **+ ECDH sobre P-256** | MUST para todo acuerdo de claves (sección 3). |
| **Resumen (hash)** | **SHA-256** | MUST. Un ordenador cuántico no lo debilita lo bastante como para importar. |
| **Derivación de claves desde la semilla** | **SLIP-10 sobre P-256**, solo *hardened* (sección 5) | MUST. |
| **Compromiso de un registro** | SHA-256 de una sal aleatoria de al menos **256 bits** más los detalles ([la red, 7](../framework/network.md)) | MUST. |
| **Pruebas de almacenamiento** | **Árbol de Merkle** con SHA-256 ([la red, 9](../framework/network.md)) | MUST. |
| **Recuperación social** | Reparto de secreto de **Shamir**, 3 de 5 ([cliente](../client/index.md)) | MAY (la recuperación social es opcional). |
| **Kit de recuperación** | Palabras **BIP39** para la semilla ([cliente](../client/index.md)) | MAY. |
| **TLS** | Intercambio de claves híbrido: ML-KEM-768 con X25519 o P-256 | Sección 3. |

## 3. Cifrado

1. **Establecimiento de claves híbrido (MUST).** Todo acuerdo de claves combina **ML-KEM-768** con **ECDH sobre P-256**. Se aplica a:
   1. los mensajes DIDComm entre participantes ([interfaz, 2](../interface/index.md));
   2. el canal entre la consola de entidad y el nodo de entidad ([interfaz, 10](../interface/index.md));
   3. la réplica privada entre nodos de la misma entidad ([la red, 6.4.1](../framework/network.md));
   4. la transferencia directa entre dispositivos de una persona ([cliente](../client/index.md)).
2. **Perfil de DIDComm.**
   1. El contenido se cifra con **A256GCM**.
   2. La clave del contenido se establece para cada destinatario con el **KEM híbrido ML-KEM-768 + ECDH-ES sobre P-256**. Se usa cifrado anónimo, porque ECDH-1PU no tiene versión híbrida.
   3. Cuando el destinatario debe saber quién envía, el mensaje se **firma** con la clave del remitente antes de cifrarlo.
   4. Un mensaje para varios destinatarios (por ejemplo, los nodos de una entidad) lleva la clave del contenido encapsulada para cada uno.
   5. Un participante MUST soportar este perfil.
3. **Claves de cifrado.** Cada clave de cifrado es un **par híbrido**: una clave P-256 y una clave ML-KEM-768. Se aplica a las claves de relación, a las claves de cifrado de la entidad y a las claves de cifrado del mediador ([inventario de claves](keys.md)).
4. **Transporte.**
   1. Las conexiones TLS con un nodo SHOULD usar un intercambio de claves híbrido (ML-KEM-768 con X25519 o P-256). El contenido DIDComm ya va protegido de extremo a extremo; así se protegen también los metadatos.
   2. El canal entre la consola y el nodo de entidad MUST usar un acuerdo de claves híbrido.
   3. El canal entre nodos SHOULD usar un acuerdo de claves híbrido, y entre nodos de la misma entidad MUST ([nodo, 6](../node/index.md)).
5. **Dos QR sin ML-KEM.** El QR del mostrador y el QR de inicio de sesión en la consola no tienen sitio para una clave ML-KEM (1184 bytes), así que solo llevan una clave P-256. Lo que viaja con esa clave está limitado:
   1. En el mostrador, el primer mensaje de la entidad MUST NOT llevar datos personales: solo su did:keri y la invitación a continuar. Todo es híbrido a partir de la respuesta de la wallet ([protocolos](../protocols/index.md)).
   2. En el inicio de sesión, la credencial de gestor no es secreta, porque un gestor actúa públicamente en nombre de la entidad.

## 4. Firmas

1. **Formatos.** Las credenciales son SD-JWT VC y se presentan con un Key Binding JWT; los mensajes entre nodos y los mensajes DIDComm firmados son JWS; los eventos KERI usan CESR ([visión, 5.2](../framework/vision.md)). Cada firma indica su algoritmo (`alg` en JOSE, el código en CESR).
2. **Todos verifican las dos.** Todo participante MUST verificar firmas ES256 y ML-DSA-65 + ES256. La firma compuesta cabe en una SD-JWT VC porque es un único `alg`.
3. **Claves del nodo de entidad (SHOULD).** Las claves que el nodo de entidad guarda en almacenamiento protegido (emisión, registros y la clave con la que la entidad actúa como holder) SHOULD firmar con **ML-DSA-65 + ES256**.
4. **Claves del dispositivo según el chip.** Las claves de titular y las claves de gestor MUST ser **ML-DSA-65 + ES256** si el chip seguro del dispositivo admite ML-DSA, y **ES256** si no ([cliente](../client/index.md)).
   1. Todas las copias de un lote de credenciales usan el mismo algoritmo.
   2. La atestación de wallet indica el algoritmo de la clave de titular, y cada verificador decide si le basta ES256 (P10).
5. **KERI.** La pre-rotación ya protege el control de una entidad: las claves siguientes solo se publican como resumen, así que un ordenador cuántico no puede deducirlas ni tomar el control de la identidad. El KEL MUST aceptar claves ML-DSA (sus códigos CESR) para que una entidad pueda rotar a ellas.
6. **Umbral poscuántico.** Si los gestores con claves ES256 bastan por sí solos para alcanzar el umbral M de N, la entidad es tan fuerte como esas claves frente a un ordenador cuántico. La consola SHOULD avisar de ello ([cliente](../client/index.md)).
7. **Otras firmas.** Las claves de nodo (latidos, entradas, evidencias, `GET /1.0/info`) y los avisos push usan ES256 en la v2026-12-beta; no protegen nada que deba seguir siendo secreto con el tiempo.

## 5. Derivación de las claves de relación

1. **Semilla.** Cada perfil de wallet nace de una semilla aleatoria de 256 bits generada en el dispositivo ([cliente](../client/index.md)).
2. **Ruta.** Con SLIP-10 sobre P-256, solo *hardened*: `m / 4279373' / a' / b' / c' / d' / k'`, donde:
   1. `4279373` es "ALM" en ASCII;
   2. `a` a `d` son los primeros 16 bytes del SHA-256 del did:keri de la entidad, divididos en cuatro índices de 31 bits;
   3. `k` es `0` para la clave de firma (*authentication*) y `1` para la clave de cifrado P-256 (*keyAgreement*).
3. **Clave ML-KEM.** La clave ML-KEM-768 se genera de forma determinista (FIPS 203) a partir de las claves privadas de 32 bytes de `k = 2` (semilla `d`) y `k = 3` (semilla `z`). Así se recupera con la semilla, como las demás.
4. **Documento.** El documento del did:peer:4 contiene solo estas claves, sin servicios, para que el identificador no cambie cuando cambia el buzón.
5. **No salen de la semilla:** la clave del dispositivo, las claves de titular y las claves de gestor; viven en el chip seguro de cada dispositivo.

```mermaid title="De la semilla a las claves de cada relación"
flowchart TB
    S["Semilla<br/>(256 bits, una por perfil)"] --> M["m / 4279373'<br/>('ALM')"]
    E["did:keri de la entidad"] --> H["SHA-256"] --> I["a, b, c, d<br/>(cuatro índices de 31 bits)"]
    M --> R["m / 4279373' / a' / b' / c' / d'<br/>una rama por entidad"]
    I --> R
    R --> K0["k = 0': firma<br/>(authentication)"]
    R --> K1["k = 1': cifrado P-256<br/>(keyAgreement)"]
    R --> K23["k = 2' y 3': semillas de<br/>la clave ML-KEM-768"]
    K0 --> D["Documento did:peer:4<br/>(solo claves)"]
    K1 --> D
    K23 --> D
```

La misma semilla y la misma entidad dan siempre las mismas claves, así que el identificador con cada entidad es estable y se recupera con la semilla. Entidades distintas dan ramas que nadie puede ligar sin la semilla (F2). Hay un vector de prueba en el [ejemplo de pago con token](../protocols/example-token.md).

## 6. Almacenamiento de claves

1. **Dispositivos.** Las claves que no deben salir del dispositivo (clave del dispositivo, claves de titular y claves de gestor) viven en el **almacén de claves en hardware**, sin poder exportarse ([cliente](../client/index.md)).
2. **Nodo de entidad.** Las claves de uso diario de la entidad viven en un **almacenamiento protegido de claves** (un módulo de seguridad hardware o equivalente), del que no se pueden extraer ([la red, 6.4](../framework/network.md)).
3. **Consola.** Solo tiene una clave de sesión efímera, en memoria.

## 7. Agilidad de algoritmos y calendario

1. **Cada elemento indica su algoritmo**, para poder cambiarlo sin cambiar los protocolos (P9).
2. **Quién admite qué.** Cada nodo publica los algoritmos que admite en `GET /1.0/info` ([interfaz, 8](../interface/index.md)); cada wallet, en su atestación de wallet.
3. **Identificadores.** Mientras los identificadores del IETF de los algoritmos híbridos sean borradores, el estándar Almena fija los suyos, con versión. Cuando los del IETF sean definitivos, una versión nueva los adopta.
4. **Calendario.**
   1. Las firmas solo con ES256 se retirarán en una versión posterior, antes de 2030, en línea con NIST IR 8547.
   2. Una versión posterior exigirá al menos una firma poscuántica en cada aprobación de una entidad.

## 8. Consideraciones de seguridad y privacidad

- **Privacidad durante la transición.** Mientras pocos dispositivos tengan claves poscuánticas, el algoritmo de la clave de titular distingue a su titular y facilita relacionar sus presentaciones (F2). La wallet SHOULD avisar de ello a la persona antes de usarlas, hasta que sean habituales ([cliente](../client/index.md)).
- **BBS.** No es poscuántica: sus pruebas conservan la privacidad incluso frente a un ordenador cuántico, pero sus firmas se podrían falsificar. Solo podría adoptarse junto con una firma poscuántica ([visión, 5.2](../framework/vision.md)).
- **Borradores.** ML-DSA en JOSE y COSE ya es estándar (RFC 9964), pero ML-KEM en JWE (mediante HPKE), las firmas compuestas y el handshake híbrido de libp2p siguen en borrador. Sus identificadores pueden cambiar (sección 7).
- **DIDComm v2** no tiene perfil poscuántico. Almena define el suyo (sección 3), que otras implementaciones de DIDComm no entenderán hasta que lo adopten.
- **Tamaño.** Una clave pública ML-KEM-768 ocupa 1184 bytes y una firma ML-DSA-65, 3309 bytes, frente a 65 y 64 bytes en P-256. Los mensajes, las credenciales y los DID documents crecen.
- **Dispositivos.** No todos los chips seguros admiten ML-DSA todavía; por eso la sección 4 depende del chip.
- **P-256 en CESR.** Hay que confirmar el soporte de P-256 en CESR y en las librerías de KERI; CESR ya define códigos para ML-DSA.

## 9. Preguntas abiertas

Ninguna por ahora.
