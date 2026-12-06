---
title: "Ejemplo: pago con token"
sidebar:
  order: 1
  label: "Ejemplo: pago con token"
---

Esta página sigue el [UC-01](../framework/use-cases.md) de principio a fin y muestra **cada mensaje exactamente como se escribe**. Es informativa: las reglas están en los [protocolos](index.md) y en los [registros de identificadores](../framework/registries.md). Al final hay **vectores de prueba** para que dos implementaciones comprueben que calculan lo mismo.

Los mensajes se muestran **en claro**, antes de cifrarlos para el destinatario. Las firmas y los valores largos se abrevian con `…`, salvo en los vectores de prueba.

## Participantes

| Quién | Identificador en el ejemplo |
|---|---|
| Banco | `did:keri:IKYLUMmNPZeEs77Zvclf0bSN5IN-mLfLpx2ySb-HDlk4` |
| Comercio (una tienda en línea) | `did:keri:IcgloQMw1LT4EwgdltxSXcrFopZbdyLZ1-_uRsc0HATg` |
| Persona, con el banco | `did:peer:4zQmPersonWithBankExample` (abreviado) |
| Persona, con el comercio | `did:peer:4zQmPersonWithMerchantExample` (abreviado) |

La persona ya tiene una relación con el banco y una credencial de cuenta emitida por él. Nunca ha tratado con el comercio.

```mermaid title="El ejemplo, paso a paso"
sequenceDiagram
    %% kinds: W=wallet C=entity B=entity
    actor P as Persona
    participant W as Wallet
    participant C as Comercio
    participant B as Banco
    C-->>P: 1. Enlace o QR almena://invite
    W->>C: 2. request (primer mensaje: did:peer:4, buzón, campos)
    C->>W: 3. presentation-request (medio de pago, nonce)
    P->>W: Elige el banco y aprueba el permiso de cobro
    W->>B: 4. token-request
    B->>W: 5. issue (token + recibo de token.issued)
    W->>C: 6. request con el token
    C->>W: 7. ack y después result (+ recibos)
    Note over C,B: Más tarde, para cobrar
    C->>B: 8. token-redeem
    B->>C: 9. result + recibo de token.redeemed
```

## 1. Invitación

La tienda muestra un código QR al pagar y, junto a él, el mismo enlace.

```text
almena://invite?entity=did%3Akeri%3AIcgloQMw1LT4EwgdltxSXcrFopZbdyLZ1-_uRsc0HATg&form=IFormHashSubscription…
```

El formato del enlace ([registros, 7](../framework/registries.md)): los enlaces tienen la forma `almena://<acción>?<parámetros>`, con los parámetros codificados para URL. Acciones en v2026-12-beta: `invite` (parámetros `entity`, obligatorio, y `form` y `manager`, opcionales: el hash en la red de la versión del formulario y el código de un solo uso de una invitación de gestor), `signin` (inicio de sesión en la consola: `nonce`, `key`, `mailbox` y `exp`, más `mode` en creación y recuperación), `migrate` (QR del dispositivo nuevo: `key`, `mailbox` y `exp`) y `contact` (QR del mostrador: `key`, `mailbox` y `exp`). Una wallet MUST ignorar los parámetros que no conozca.

La wallet resuelve el did:keri del comercio, comprueba su credencial de Almena Trust, obtiene el formulario y se lo muestra a la persona.

## 2. El primer mensaje de la persona

El formulario pide el nombre, un correo y un medio de pago. La persona rellena los dos primeros y aprueba. Como es el primer mensaje, lleva el did:peer:4 completo (forma larga) y el buzón.

```json
{
  "id": "0b7e5a52-3c1d-4f0e-8a6b-1d2c3e4f5a60",
  "type": "urn:almena:msg:exchange:1.0:request",
  "from": "did:peer:4zQmPersonWithMerchantExample…",
  "to": ["did:keri:IcgloQMw1LT4EwgdltxSXcrFopZbdyLZ1-_uRsc0HATg"],
  "created_time": 1796292000,
  "body": {
    "form": "IFormHashSubscription…",
    "fields": {
      "given_name": "Ana",
      "email": "ana@example.org"
    },
    "mailbox": {
      "mediator": "IMediatorNodeExample…",
      "uri": "https://mediator.example.net/didcomm"
    }
  }
}
```

Se omite el `thid`: en el primer mensaje de un hilo es el propio `id` del mensaje.

## 3. El comercio pide un medio de pago

```json
{
  "id": "6a1f0c2d-9e8b-4a7c-b6d5-e4f3a2b1c0d9",
  "type": "urn:almena:msg:exchange:1.0:presentation-request",
  "from": "did:keri:IcgloQMw1LT4EwgdltxSXcrFopZbdyLZ1-_uRsc0HATg",
  "to": ["did:peer:4zQmPersonWithMerchantExample"],
  "created_time": 1796292002,
  "thid": "0b7e5a52-3c1d-4f0e-8a6b-1d2c3e4f5a60",
  "body": {
    "form": "IFormHashSubscription…",
    "nonce": "n-4c8f2a9e1b7d",
    "nonce_expires": "2026-12-03T10:05:02Z"
  }
}
```

La consulta DCQL del formulario pide una credencial de tipo `urn:almena:vct:token:1`. La wallet muestra a la persona sus credenciales bancarias; la persona elige una y aprueba el permiso de cobro para esta tienda.

## 4. La wallet pide un token al banco

Va por la relación que la persona ya tiene con el banco, en un hilo nuevo.

```json
{
  "id": "5e0b9c1e-6a8f-4d9e-9b1a-2c7d4e6f8a01",
  "type": "urn:almena:msg:token:1.0:token-request",
  "from": "did:peer:4zQmPersonWithBankExample",
  "to": ["did:keri:IKYLUMmNPZeEs77Zvclf0bSN5IN-mLfLpx2ySb-HDlk4"],
  "created_time": 1796292030,
  "body": {
    "merchant": "did:keri:IcgloQMw1LT4EwgdltxSXcrFopZbdyLZ1-_uRsc0HATg",
    "credential": "iss-2f9a71c0",
    "until": "2027-12-31"
  }
}
```

`credential` es la referencia de emisión de la credencial de cuenta que eligió la persona. `until` es la fecha de fin opcional del permiso.

## 5. El banco emite el token

```json
{
  "id": "c3d4e5f6-0718-4293-a4b5-c6d7e8f90a1b",
  "type": "urn:almena:msg:exchange:1.0:issue",
  "from": "did:keri:IKYLUMmNPZeEs77Zvclf0bSN5IN-mLfLpx2ySb-HDlk4",
  "to": ["did:peer:4zQmPersonWithBankExample"],
  "created_time": 1796292031,
  "thid": "5e0b9c1e-6a8f-4d9e-9b1a-2c7d4e6f8a01",
  "body": {
    "credentials": ["eyJhbGciOiJFUzI1NiIsInR5cCI6ImRjK3NkLWp3dCJ9.eyJpc3Mi…~"],
    "permission": "perm-91d0b7",
    "receipts": [
      {
        "record": "eyJhbGciOiJFUzI1NiIsImtpZCI6…",
        "salt": "o6Ojo6Ojo6Ojo6Ojo6Ojo6Ojo6Ojo6Ojo6Ojo6Ojo6M",
        "details": {
          "parties": [
            "did:keri:IKYLUMmNPZeEs77Zvclf0bSN5IN-mLfLpx2ySb-HDlk4",
            "did:peer:4zQmPersonWithBankExample"
          ],
          "ref": "tkp-7f3c9a",
          "thid": "5e0b9c1e-6a8f-4d9e-9b1a-2c7d4e6f8a01"
        }
      }
    ]
  }
}
```

El token es un SD-JWT VC. Su contenido, decodificado:

```json
{
  "iss": "did:keri:IKYLUMmNPZeEs77Zvclf0bSN5IN-mLfLpx2ySb-HDlk4",
  "iat": 1796292031,
  "exp": 1798884031,
  "vct": "urn:almena:vct:token:1",
  "cnf": { "kid": "did:keri:IcgloQMw1LT4EwgdltxSXcrFopZbdyLZ1-_uRsc0HATg" },
  "ref": "tkp-7f3c9a",
  "status": { "status_list": { "idx": 4113, "uri": "urn:almena:data:status-list:1:IKYLUMmNPZeEs77Zvclf0bSN5IN-mLfLpx2ySb-HDlk4:3" } }
}
```

- `cnf` apunta al did:keri del comercio, no a una clave concreta: el comercio puede rotar claves sin que el token pierda validez.
- `ref` es la referencia aleatoria que solo entiende el banco; es distinta en cada token.
- `exp` es 30 días después de `iat` (valor provisional).
- `status.uri` es el nombre de la lista de revocación número 3 del banco ([la red, 1.2](../framework/network.md)), que cualquier nodo sirve en `GET /1.0/status/IKYLUMmNPZeEs77Zvclf0bSN5IN-mLfLpx2ySb-HDlk4/3` ([interfaz, 6](../interface/index.md)).
- No hay nada de la persona.

El `record` del recibo es el registro tal como se publica, un JWS firmado con la clave de registro del banco ([la red, 7.1.2](../framework/network.md)). Su contenido, decodificado:

```json
{
  "type": "urn:almena:data:record:1",
  "entity": "did:keri:IKYLUMmNPZeEs77Zvclf0bSN5IN-mLfLpx2ySb-HDlk4",
  "node": "INodeOfTheBankExample…",
  "seq": 1287,
  "prev": "Ihx3…",
  "op": "token.issued",
  "time": "2026-12-03T10:00:31Z",
  "commitment": "_zyZxkkxDmiyGZ7kb3ReKwXuyEV26lhQjrSzxO3Awsc"
}
```

- `prev` es el hash en la red del registro anterior de la cadena: el SHA-256 de su JWS, en CESR ([la red, 1.1](../framework/network.md)).

## 6. La wallet entrega el token al comercio

En el mismo hilo que el paso 2. Es el `request` completo: repite los `fields` del paso 2 y añade las presentaciones ([protocolos, intercambio](index.md)).

```json
{
  "id": "8d9e0f1a-2b3c-4d5e-9f60-718293a4b5c6",
  "type": "urn:almena:msg:exchange:1.0:request",
  "from": "did:peer:4zQmPersonWithMerchantExample",
  "to": ["did:keri:IcgloQMw1LT4EwgdltxSXcrFopZbdyLZ1-_uRsc0HATg"],
  "created_time": 1796292035,
  "thid": "0b7e5a52-3c1d-4f0e-8a6b-1d2c3e4f5a60",
  "body": {
    "form": "IFormHashSubscription…",
    "fields": {
      "given_name": "Ana",
      "email": "ana@example.org"
    },
    "presentations": ["eyJhbGciOiJFUzI1NiIsInR5cCI6ImRjK3NkLWp3dCJ9.eyJpc3Mi…~"]
  }
}
```

El token viaja **sin Key Binding JWT**: su titular es el comercio, así que la wallet no puede firmarlo, y el nonce no se le aplica. El comercio comprueba la firma del banco, que `vct` es `urn:almena:vct:token:1`, que `cnf` es su propio did:keri y que no está revocado. La prueba de posesión llega después, en el paso 8, porque `token-redeem` va firmado por el did:keri del comercio. Las demás credenciales del mismo `request` mantienen su Key Binding JWT con el nonce.

## 7. El comercio acepta

Primero el `ack` (solo la cabecera con el `thid`) y después el `result`:

```json
{
  "id": "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
  "type": "urn:almena:msg:exchange:1.0:result",
  "from": "did:keri:IcgloQMw1LT4EwgdltxSXcrFopZbdyLZ1-_uRsc0HATg",
  "to": ["did:peer:4zQmPersonWithMerchantExample"],
  "created_time": 1796292037,
  "thid": "0b7e5a52-3c1d-4f0e-8a6b-1d2c3e4f5a60",
  "body": {
    "result": "accepted",
    "receipts": [
      { "record": "eyJ… (relationship.created)", "salt": "…", "details": { "…": "…" } },
      { "record": "eyJ… (presentation.verified)", "salt": "…", "details": { "…": "…" } }
    ]
  }
}
```

Las respuestas llevan `receipts`, una **lista**, porque la primera respuesta de una relación lleva dos: `relationship.created` y el de la operación.

## 8. El comercio cobra

El día del cobro, por la relación entre el comercio y el banco:

```json
{
  "id": "f0e1d2c3-b4a5-4968-8776-655443322110",
  "type": "urn:almena:msg:token:1.0:token-redeem",
  "from": "did:keri:IcgloQMw1LT4EwgdltxSXcrFopZbdyLZ1-_uRsc0HATg",
  "to": ["did:keri:IKYLUMmNPZeEs77Zvclf0bSN5IN-mLfLpx2ySb-HDlk4"],
  "created_time": 1796378400,
  "body": {
    "token": "eyJhbGciOiJFUzI1NiIsInR5cCI6ImRjK3NkLWp3dCJ9.eyJpc3Mi…~",
    "amount": { "value": "19.90", "currency": "EUR" },
    "concept": "Suscripción, diciembre de 2026"
  }
}
```

El importe es un decimal escrito como **texto**, para no perder precisión, y la moneda es ISO 4217. El banco ignora un mensaje cuyo `id` ya haya recibido, así que un cobro enviado dos veces se cobra una sola vez.

## 9. El banco confirma

Un `result` con el recibo de `token.redeemed`, cuyos detalles son el comercio, el banco, este hilo y la `ref` del token. O un informe de problema con el código `e.p.request_rejected` si no acepta el cobro. Si es el primer mensaje entre el comercio y el banco, cualquiera de las dos respuestas lleva también el recibo de `relationship.created` ([protocolos](index.md)).

## Vectores de prueba

### 1. Derivación de las claves del identificador por pares

La regla está en [criptografía, 5](../cryptography/index.md): SLIP-10 sobre P-256, todos los niveles *hardened*.

| Entrada | Valor |
|---|---|
| Semilla (32 bytes) | `000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f` |
| Entidad | `did:keri:IKYLUMmNPZeEs77Zvclf0bSN5IN-mLfLpx2ySb-HDlk4` |
| SHA-256 de la entidad (UTF-8) | `b156a75fc3b7ab30042d48b8f03855045ffc2266347cae4386978ce0845188d6` |
| `a`, `b`, `c`, `d` | `827762527`, `1136110384`, `70076600`, `1882739972` |

Cada índice son 4 bytes del hash, en orden y *big-endian*, con el bit más significativo a 0.

| Ruta | Clave privada | Clave pública (comprimida) |
|---|---|---|
| `m/4279373'/827762527'/1136110384'/70076600'/1882739972'/0'` | `deb5c0cba65551a35f0c15732184e9b01909846554b1f15ff8695b2cddbac610` | `026e13086f657623b3a78067b11bcff7d6c4abc898f106ae54ea940338bff8b765` |
| `…/1'` (semilla de la clave híbrida) | `93d0d74c526bf3f4a3ea1758929ff9181398369465ba28b5273d940f657ed203` | — |

La clave híbrida de `k = 1` ([criptografía, 3](../cryptography/index.md)), cuyas dos partes deriva el KEM de esa semilla:

| | Valor |
|---|---|
| Clave pública (`pub`) | 1249 bytes: la clave pública ML-KEM-768 (1184 bytes) seguida del punto P-256 sin comprimir (65 bytes) |
| Sus primeros 16 bytes | `7e73360c051d0d5404f3912683e68cfb` |
| Sus últimos 16 bytes | `13111a28faf5643455cae171f43ce413` |
| SHA-256 de `pub` | `f8abc08f6f0848732f19b00d5312f9d34b908a5b83ee8771d9428169486fe075` |

### 2. El identificador por pares (did:peer:4)

El documento de [criptografía, 5](../cryptography/index.md) con las claves del vector 1, serializado con JCS:

| | Valor |
|---|---|
| `x` de `#key-0` | `bhMIb2V2I7OngGexG8_31sSryJjxBq5U6pQDOL_4t2U` |
| `y` de `#key-0` | `iMlprJ6jc2E2qJPXpxVg2F6hHX0CQ2TAajEABfSxSXo` |
| `pub` de `#key-1` | Los 1249 bytes de arriba en base64url (1666 caracteres) |
| JCS del documento | 2022 bytes, con SHA-256 `ec5df114725ad2d0811f09d98087ea5510a40b58b057edabc9c331be43a12d79` |
| did:peer:4, forma corta | `did:peer:4zQmbkfvJ1vcXcwjsZ4JXkddduzajQRUEdy3yubbgnmqrqJG` |
| did:peer:4, forma larga | 2823 caracteres: la forma corta, `:` y el documento codificado |

### 3. Compromiso de un registro

La regla ([la red, 7.1.2](../framework/network.md)): `commitment = SHA-256(sal ‖ JCS(detalles))`, donde la sal son 32 bytes aleatorios, JCS es la canonicalización JSON del RFC 8785 (claves ordenadas, sin espacios) y `parties` se ordena alfabéticamente. La sal y el compromiso se escriben en base64url sin relleno.

El registro `token.issued` del paso 5:

| | Valor |
|---|---|
| Sal (hex) | `a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3` |
| Sal (base64url) | `o6Ojo6Ojo6Ojo6Ojo6Ojo6Ojo6Ojo6Ojo6Ojo6Ojo6M` |
| JCS(detalles) | `{"parties":["did:keri:IKYLUMmNPZeEs77Zvclf0bSN5IN-mLfLpx2ySb-HDlk4","did:peer:4zQmPersonWithBankExample"],"ref":"tkp-7f3c9a","thid":"5e0b9c1e-6a8f-4d9e-9b1a-2c7d4e6f8a01"}` |
| Compromiso (hex) | `ff3c99c649310e68b2199ee46f745e2b05eec84576ea58508eb4b3c4edc0c2c7` |
| Compromiso (base64url) | `_zyZxkkxDmiyGZ7kb3ReKwXuyEV26lhQjrSzxO3Awsc` |

Una sal real MUST ser aleatoria. La de arriba es fija solo para que el vector se pueda reproducir.

### 4. Hash de un dato

La regla ([la red, 1.1](../framework/network.md)): el SHA-256 de los bytes tal como se publican, en CESR con el código `I`. CESR pone un byte a cero delante de los 32 bytes del hash, codifica los 33 bytes en base64url y pone `I` en lugar del primer carácter.

| | Valor |
|---|---|
| Dato | Los 3 bytes `abc` |
| SHA-256 (hex) | `ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad` |
| Hash en la red | `ILp4Fr-PAc_qQUFA3l2uIiOwA2Gjlhd6nLQQ_2HyABWt` |
