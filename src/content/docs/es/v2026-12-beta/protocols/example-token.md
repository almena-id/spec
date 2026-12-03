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
| Banco | `did:keri:EKYLUMmNPZeEs77Zvclf0bSN5IN-mLfLpx2ySb-HDlk4` |
| Comercio (una tienda en línea) | `did:keri:EcgloQMw1LT4EwgdltxSXcrFopZbdyLZ1-_uRsc0HATg` |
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
almena://invite?entity=did%3Akeri%3AEcgloQMw1LT4EwgdltxSXcrFopZbdyLZ1-_uRsc0HATg&form=EFormHashSubscription…
```

El formato del enlace ([registros, 7](../framework/registries.md)): los enlaces tienen la forma `almena://<acción>?<parámetros>`, con los parámetros codificados para URL. Acciones en v2026-12-beta: `invite` (parámetros `entity`, obligatorio, y `form`, opcional: el hash en la red de la versión del formulario) y `signin` (inicio de sesión en la consola: `nonce`, `key` y `mailbox`). Una wallet MUST ignorar los parámetros que no conozca.

La wallet resuelve el did:keri del comercio, comprueba su credencial de Almena Trust, obtiene el formulario y se lo muestra a la persona.

## 2. El primer mensaje de la persona

El formulario pide el nombre, un correo y un medio de pago. La persona rellena los dos primeros y aprueba. Como es el primer mensaje, lleva el did:peer:4 completo (forma larga) y el buzón.

```json
{
  "id": "0b7e5a52-3c1d-4f0e-8a6b-1d2c3e4f5a60",
  "type": "urn:almena:msg:exchange:1.0:request",
  "from": "did:peer:4zQmPersonWithMerchantExample…",
  "to": ["did:keri:EcgloQMw1LT4EwgdltxSXcrFopZbdyLZ1-_uRsc0HATg"],
  "created_time": 1796292000,
  "body": {
    "form": {
      "entity": "did:keri:EcgloQMw1LT4EwgdltxSXcrFopZbdyLZ1-_uRsc0HATg",
      "vct": "urn:almena:vct:EcgloQMw1LT4EwgdltxSXcrFopZbdyLZ1-_uRsc0HATg:subscription:1",
      "version": 3
    },
    "fields": {
      "given_name": "Ana",
      "email": "ana@example.org"
    },
    "mailbox": "did:peer:2.MediatorExample…"
  }
}
```

Se omite el `thid`: en el primer mensaje de un hilo es el propio `id` del mensaje.

## 3. El comercio pide un medio de pago

```json
{
  "id": "6a1f0c2d-9e8b-4a7c-b6d5-e4f3a2b1c0d9",
  "type": "urn:almena:msg:exchange:1.0:presentation-request",
  "from": "did:keri:EcgloQMw1LT4EwgdltxSXcrFopZbdyLZ1-_uRsc0HATg",
  "to": ["did:peer:4zQmPersonWithMerchantExample"],
  "created_time": 1796292002,
  "thid": "0b7e5a52-3c1d-4f0e-8a6b-1d2c3e4f5a60",
  "body": {
    "form": {
      "entity": "did:keri:EcgloQMw1LT4EwgdltxSXcrFopZbdyLZ1-_uRsc0HATg",
      "vct": "urn:almena:vct:EcgloQMw1LT4EwgdltxSXcrFopZbdyLZ1-_uRsc0HATg:subscription:1",
      "version": 3
    },
    "nonce": "n-4c8f2a9e1b7d",
    "nonce_expires": 1796292302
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
  "to": ["did:keri:EKYLUMmNPZeEs77Zvclf0bSN5IN-mLfLpx2ySb-HDlk4"],
  "created_time": 1796292030,
  "body": {
    "merchant": "did:keri:EcgloQMw1LT4EwgdltxSXcrFopZbdyLZ1-_uRsc0HATg",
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
  "from": "did:keri:EKYLUMmNPZeEs77Zvclf0bSN5IN-mLfLpx2ySb-HDlk4",
  "to": ["did:peer:4zQmPersonWithBankExample"],
  "created_time": 1796292031,
  "thid": "5e0b9c1e-6a8f-4d9e-9b1a-2c7d4e6f8a01",
  "body": {
    "credentials": ["eyJhbGciOiJFUzI1NiIsInR5cCI6ImRjK3NkLWp3dCJ9.eyJpc3Mi…~"],
    "permission": "perm-91d0b7",
    "receipts": [
      {
        "record": {
          "type": "urn:almena:data:record:1",
          "entity": "did:keri:EKYLUMmNPZeEs77Zvclf0bSN5IN-mLfLpx2ySb-HDlk4",
          "node": "did:keri:ENodeOfTheBankExample…",
          "seq": 1287,
          "prev": "Ehx3…",
          "op": "token.issued",
          "time": "2026-12-03T10:00:31Z",
          "commitment": "QE1stzU_fryMusvQIOL1UCXKKYPMFX34FiW6s1GEEVs",
          "sig": "…"
        },
        "salt": "o6Ojo6Ojo6Ojo6Ojo6Ojo6Ojo6Ojo6Ojo6Ojo6Ojo6M",
        "details": {
          "parties": [
            "did:keri:EKYLUMmNPZeEs77Zvclf0bSN5IN-mLfLpx2ySb-HDlk4",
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
  "iss": "did:keri:EKYLUMmNPZeEs77Zvclf0bSN5IN-mLfLpx2ySb-HDlk4",
  "iat": 1796292031,
  "exp": 1798884031,
  "vct": "urn:almena:vct:token:1",
  "cnf": { "kid": "did:keri:EcgloQMw1LT4EwgdltxSXcrFopZbdyLZ1-_uRsc0HATg" },
  "ref": "tkp-7f3c9a",
  "status": { "status_list": { "idx": 4113, "uri": "urn:almena:data:status-list:1:EStatusListOfTheBank…" } }
}
```

- `cnf` apunta al did:keri del comercio, no a una clave concreta: el comercio puede rotar claves sin que el token pierda validez.
- `ref` es la referencia aleatoria que solo entiende el banco; es distinta en cada token.
- `exp` es 30 días después de `iat` (valor provisional).
- No hay nada de la persona.

## 6. La wallet entrega el token al comercio

En el mismo hilo que el paso 2.

```json
{
  "id": "8d9e0f1a-2b3c-4d5e-9f60-718293a4b5c6",
  "type": "urn:almena:msg:exchange:1.0:request",
  "from": "did:peer:4zQmPersonWithMerchantExample",
  "to": ["did:keri:EcgloQMw1LT4EwgdltxSXcrFopZbdyLZ1-_uRsc0HATg"],
  "created_time": 1796292035,
  "thid": "0b7e5a52-3c1d-4f0e-8a6b-1d2c3e4f5a60",
  "body": {
    "form": {
      "entity": "did:keri:EcgloQMw1LT4EwgdltxSXcrFopZbdyLZ1-_uRsc0HATg",
      "vct": "urn:almena:vct:EcgloQMw1LT4EwgdltxSXcrFopZbdyLZ1-_uRsc0HATg:subscription:1",
      "version": 3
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
  "from": "did:keri:EcgloQMw1LT4EwgdltxSXcrFopZbdyLZ1-_uRsc0HATg",
  "to": ["did:peer:4zQmPersonWithMerchantExample"],
  "created_time": 1796292037,
  "thid": "0b7e5a52-3c1d-4f0e-8a6b-1d2c3e4f5a60",
  "body": {
    "result": "accepted",
    "receipts": [
      { "record": { "op": "relationship.created", "…": "…" }, "salt": "…", "details": { "…": "…" } },
      { "record": { "op": "presentation.verified", "…": "…" }, "salt": "…", "details": { "…": "…" } }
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
  "from": "did:keri:EcgloQMw1LT4EwgdltxSXcrFopZbdyLZ1-_uRsc0HATg",
  "to": ["did:keri:EKYLUMmNPZeEs77Zvclf0bSN5IN-mLfLpx2ySb-HDlk4"],
  "created_time": 1796378400,
  "body": {
    "token": "eyJhbGciOiJFUzI1NiIsInR5cCI6ImRjK3NkLWp3dCJ9.eyJpc3Mi…~",
    "amount": { "value": "19.90", "currency": "EUR" },
    "concept": "Suscripción, diciembre de 2026"
  }
}
```

El importe es un decimal escrito como **texto**, para no perder precisión, y la moneda es ISO 4217. El banco rechaza un mensaje cuyo `id` ya haya recibido.

## 9. El banco confirma

Un `result` con el recibo de `token.redeemed`, cuyos detalles son el comercio, el banco, este hilo y la `ref` del token. O un informe de problema con el código `e.p.request_rejected` si no acepta el cobro.

## Vectores de prueba

### 1. Derivación de las claves del identificador por pares

La regla está en [criptografía, 5](../cryptography/index.md): SLIP-10 sobre P-256, todos los niveles *hardened*.

| Entrada | Valor |
|---|---|
| Semilla (32 bytes) | `000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f` |
| Entidad | `did:keri:EKYLUMmNPZeEs77Zvclf0bSN5IN-mLfLpx2ySb-HDlk4` |
| SHA-256 de la entidad (UTF-8) | `8033a111a8e283680d846035fd1ec10d24cac96aed3e8ea940a317404ba6f73b` |
| `a`, `b`, `c`, `d` | `3383569`, `685933416`, `226779189`, `2099167501` |

Cada índice son 4 bytes del hash, en orden y *big-endian*, con el bit más significativo a 0.

| Ruta | Clave privada | Clave pública (comprimida) |
|---|---|---|
| `m/4279373'/3383569'/685933416'/226779189'/2099167501'/0'` | `0bd40b416619d2db0ccbc08a74b7c8df79e78b2e9338deb9a813f163ab5fe2a1` | `03074206a3633976be03ba878e79f6ff67dea2c7a064998527a3872ac7a2168fcc` |
| `…/1'` | `1270f9f1946e031171cb0f9ad6b29ee410a1e0b057bd4e3209e928b9c6d673e7` | `02d7fc95c063c4870793038b0cec897df25406b17b8f2c0afa0fd5f51840fe4b41` |
| `…/2'` (ML-KEM `d`) | `1a01b775cdc1b944764fa43c2d92b88b0acae87853b958d7aaa06e111821411e` | — |
| `…/3'` (ML-KEM `z`) | `e34bb109f783233677782994b104aec21e8d49fd103b5cb64878c758c9b82c18` | — |

### 2. Compromiso de un registro

La regla ([la red, 7.1.2](../framework/network.md)): `commitment = SHA-256(sal ‖ JCS(detalles))`, donde la sal son 32 bytes aleatorios, JCS es la canonicalización JSON del RFC 8785 (claves ordenadas, sin espacios) y `parties` se ordena alfabéticamente. La sal y el compromiso se escriben en base64url sin relleno.

El registro `token.issued` del paso 5:

| | Valor |
|---|---|
| Sal (hex) | `a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3` |
| Sal (base64url) | `o6Ojo6Ojo6Ojo6Ojo6Ojo6Ojo6Ojo6Ojo6Ojo6Ojo6M` |
| JCS(detalles) | `{"parties":["did:keri:EKYLUMmNPZeEs77Zvclf0bSN5IN-mLfLpx2ySb-HDlk4","did:peer:4zQmPersonWithBankExample"],"ref":"tkp-7f3c9a","thid":"5e0b9c1e-6a8f-4d9e-9b1a-2c7d4e6f8a01"}` |
| Compromiso (hex) | `404d6cb7353f7ebc8cbacbd020e2f55025ca2983cc157df81625bab35184115b` |
| Compromiso (base64url) | `QE1stzU_fryMusvQIOL1UCXKKYPMFX34FiW6s1GEEVs` |

Una sal real MUST ser aleatoria. La de arriba es fija solo para que el vector se pueda reproducir.
