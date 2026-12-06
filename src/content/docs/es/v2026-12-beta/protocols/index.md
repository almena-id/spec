---
title: "Protocolos entre participantes"
sidebar:
  order: 0
  label: "Especificación"
---

Aquí se especifican los **mensajes que intercambian los participantes** (personas y entidades) dentro de sus relaciones, con independencia de cómo se transporten. Los implementa quien actúa como participante: la wallet en nombre de una persona y, en nombre de una entidad, su nodo de entidad ([la red, 6.4](../framework/network.md)).

Contenido de la v2026-12-beta:

- **Primer contacto:** normalmente lo inicia el holder, a partir del directorio público de entidades o de un enlace o QR ([interfaz, 3.1](../interface/index.md)).
- **Formularios:** la definición pública y versionada con la que una entidad describe qué pide o qué ofrece.
- **Intercambio:** un solo flujo para emisión y verificación ([visión, 4.1](../framework/vision.md)).
- **Token de autorización:** emisión, canje entre entidades, caducidad, renovación y revocación ([UC-01](../framework/use-cases.md)).
- **Registros y recibos:** qué recibe la persona cuando una operación se registra en la red ([la red, sección 7](../framework/network.md)).
- **Gestión de entidades:** la credencial de gestor, el inicio de sesión en la consola de entidad y las aprobaciones de los gestores ([cliente](../client/index.md)).

Un caso completo con todos los mensajes escritos, y vectores de prueba, está en [Ejemplo: pago con token](example-token.md).

Un documento de `protocols/` MUST NOT depender de `node/` ni de `client/`.

## Primer contacto

Los pasos para encontrar a la entidad, comprobar su identidad y elegir el formulario están en la [interfaz, 3.1](../interface/index.md). Aquí se definen los mensajes.

**Sin saludo previo.** No hay un intercambio previo para crear la conexión: la relación nace con el primer mensaje, que ya es la solicitud del formulario.

1. El primer mensaje MUST llevar el **did:peer:4 completo** de la persona y su **buzón** (para que la entidad pueda responderle), la referencia a la versión del formulario, los campos rellenos, los adjuntos y la firma de la persona.
2. La relación existe desde que la entidad da su **respuesta final** al primer `request` completo (el que lleva las presentaciones, si el formulario las pide): `issue`, `result` o un rechazo. Los mensajes intermedios (`ack`, `presentation-request`) no la crean, ni tampoco un problem report por un error de protocolo (`invalid_format`, `invalid_signature`, `nonce_invalid`, `credential_revoked`, `form_version_inactive`, `not_found`), tras el que el titular MAY corregir y reenviar el `request` en el mismo hilo: solo `request_rejected` es un rechazo. Un hilo lleva una sola solicitud; un `request` completo sustituye al que esperaba sus presentaciones. La misma regla vale en un mostrador. En ese momento la entidad MUST escribir el registro `relationship.created` ([la red, 7.1.1](../framework/network.md)).
3. Si la entidad no responde, no hay relación ni registro, y la wallet SHOULD indicárselo a la persona.

**Mientras se tramita.**

1. **Acuse de recibo.** Al recibir una solicitud, la entidad SHOULD responder de forma automática con un mensaje de **recibida**. La wallet muestra la solicitud como **pendiente**.
2. **Sin plazo impuesto.** Cuánto tarda en resolver es asunto de la entidad (P10). Un formulario MAY indicar un **plazo orientativo**, que la wallet muestra a la persona.
3. **Cancelación.** La persona MAY cancelar una solicitud pendiente. La wallet envía un mensaje de **cancelación** y la entidad deja de tramitarla.
4. **Sin acuse.** Si el acuse no llega en **24 horas**, la wallet SHOULD avisar a la persona de que la entidad no ha contestado.

```mermaid title="Primer contacto: la relación nace con la primera solicitud"
sequenceDiagram
    %% kinds: W=wallet E=entity
    actor P as Persona
    participant W as Wallet
    participant E as Entidad
    P->>W: Abre la invitación (enlace almena:// o QR) o el directorio de entidades
    W->>W: Comprueba la identidad de la entidad (Almena Trust)
    W->>P: Muestra el formulario, los datos que pide y para qué
    P->>W: Rellena y aprueba
    W->>E: request (did:peer:4 completo, buzón, versión del formulario, campos, adjuntos, firma)
    E-->>W: ack ("recibida")
    W->>P: Solicitud pendiente
    opt La persona cancela
        W->>E: cancel
    end
    alt La entidad responde
        E->>W: issue / result, o problem report request_rejected
        Note over E: Escribe relationship.created y adjunta el recibo
    else Sin acuse en 24 h
        W->>P: Avisa de que la entidad no ha contestado (sin relación ni registro)
    end
```

**Una relación por entidad.**

1. Si la persona ya tiene una relación con la entidad, la wallet MUST reutilizarla (mismo did:peer:4 y mismo buzón). No se crea otra ni se escribe un nuevo `relationship.created`.
2. Las solicitudes siguientes usan esa relación con el mismo flujo: formulario, acuse y respuesta.
3. **Cierre.** Cualquiera de las dos partes MAY terminar la relación con un mensaje de **cierre**, y la entidad MUST escribir `relationship.ended`. Las credenciales ya emitidas no cambian: solo la revocación las invalida.
4. Si la persona vuelve después de un cierre, empieza una relación nueva **con el mismo did:peer:4**, porque es siempre el mismo para cada entidad. Por tanto, la entidad puede unir el historial antiguo y el nuevo; se acepta.
5. **Identificador estable.** El did:peer:4 de una persona con una entidad concreta es **siempre el mismo**: la wallet lo deriva de la semilla y del did:keri de la entidad ([criptografía, 5](../cryptography/index.md)). Entidades distintas reciben siempre identificadores distintos, así que F2 se sigue cumpliendo entre entidades.

```mermaid title="Ciclo de vida de una relación persona–entidad"
stateDiagram-v2
    direction TB
    [*] --> Solicitada: primera solicitud
    Solicitada --> [*]: sin respuesta o cancelada (no hay relación)
    Solicitada --> Activa: la entidad responde (credencial o rechazo) / relationship.created
    Activa --> Activa: las nuevas solicitudes reutilizan la relación
    Activa --> Cerrada: close / relationship.ended
    Cerrada --> Activa: la persona vuelve (mismo did:peer:4) / relationship.created
```

**Invitación de la entidad.**

1. La invitación es un **enlace** `almena://invite` (o un QR que lo contiene) con el did:keri de la entidad y, si quiere, el formulario concreto que ofrece ([registros, 7](../framework/registries.md)). Después, la wallet sigue los pasos de la [interfaz, 3.1](../interface/index.md).
2. **La persona siempre envía el primer mensaje.** La wallet sigue el flujo normal: comprueba la entidad, muestra el formulario y la persona decide si lo envía.
3. Una entidad **no puede escribir** a una persona con la que no tiene relación, porque no conoce ningún buzón suyo. Así la persona controla quién entra en su wallet. La única excepción es el QR que la propia persona muestra en un mostrador (sección siguiente), que es su consentimiento expreso.

**Entre dos entidades.** En la v2026-12-beta solo hace falta para [UC-01](../framework/use-cases.md), entre el comercio y el banco. Funciona igual, con dos diferencias:

1. Las dos usan su did:keri, cuyo DID document ya lista sus mediadores, así que el primer mensaje no lleva `mailbox`.
2. La relación nace con el primer `token-renew` o `token-redeem` del comercio, y el banco escribe `relationship.created` al responder.

## Intercambio

**Un solo flujo para emisión y verificación.** En los dos casos el holder (persona o entidad) demuestra algo a una entidad. La diferencia está solo en la **consecuencia**:

- **Emisión:** la entidad afirma algo nuevo de lo que es fuente (apoyándose en los datos del formulario, en documentos o en la presentación de otra credencial) y responde con **una credencial** o con un rechazo.
- **Verificación:** la entidad no afirma nada nuevo: solo comprueba lo que presenta el holder (credenciales de otros, que deben ser auténticas, estar vinculadas al titular y no estar revocadas, datos o documentos) y responde con **un resultado** (aceptada o rechazada), por ejemplo para dar acceso o permitir una acción. No se genera ninguna credencial; la verificación genera su registro (`presentation.verified`).

El flujo es el mismo: formulario → solicitud firmada → acuse → respuesta. Solo cambia el tipo de respuesta. No hay tipos de formulario: la entidad decide la consecuencia al procesar la solicitud (sección "Formularios").

**Cómo empieza y código de un solo uso.** Para que una presentación no se pueda copiar y reutilizar, la entidad MUST aportar un **código de un solo uso** (`nonce`), que la presentación incluye en su Key Binding JWT junto con la audiencia (la entidad). Hay dos maneras de empezar:

1. **La pide la entidad** dentro de una relación que ya existe: envía qué necesita (DCQL), para qué lo necesita y el código.
2. **La inicia el holder** desde un formulario. Si el formulario, o el camino que la persona eligió en él, no pide credenciales, el `request` del holder ya va completo. Si las pide, el holder envía un `request` sin presentaciones y la entidad responde de forma automática con un `presentation-request` que lleva el código; el holder envía entonces su `request` completo. Así el flujo es siempre el mismo, y el acuse solo significa "recibida".

En los dos casos la wallet muestra a la persona qué se pide y para qué, la persona acepta, y la wallet envía solo los datos necesarios (divulgación selectiva o predicado), firmados con la clave de titular del chip.

```mermaid title="Intercambio: un solo flujo para emisión y verificación"
sequenceDiagram
    %% kinds: H=wallet E=entity
    actor P as Persona
    participant H as Holder (wallet)
    participant E as Entidad
    alt La inicia la entidad (relación existente)
        E->>H: presentation-request (formulario, nonce, nonce_expires) en un hilo nuevo
    else La inicia el holder desde un formulario que pide credenciales
        H->>E: request sin presentaciones
        E-->>H: presentation-request (formulario, nonce, nonce_expires) en el mismo hilo
    end
    H->>P: Muestra exactamente qué datos se compartirán y para qué
    P->>H: Aprueba
    H->>E: request (solo los datos necesarios, Key Binding JWT con nonce y audiencia)
    E-->>H: ack ("recibida")
    alt Emisión
        E->>H: issue (credenciales + recibo de credential.issued)
    else Verificación
        E->>H: result (aceptada + recibo de presentation.verified)
    else No se acepta
        E->>H: problem report request_rejected
    end
```

**Perfil holder: persona o entidad.** En un intercambio, tanto una persona como una entidad actúan con **perfil holder**, con el mismo flujo.

1. **Persona en un solo dispositivo.** Una persona usa su wallet en un dispositivo a la vez. Las **copias de sus credenciales son de ese dispositivo**: al cambiar de dispositivo, el nuevo pide sus propias copias al emisor de forma automática ([cliente](../client/index.md)).
2. **Entidad como holder.** Sus credenciales viven en su **almacén de entidad**, que maneja su nodo de entidad, no en los dispositivos de sus gestores ni en la consola. Se atan a su **did:keri** (una clave suya que guarda el nodo de entidad), **sin lotes de copias**, porque una entidad es pública y no necesita que sus presentaciones no se puedan relacionar. Los gestores solo **aprueban**, desde sus wallets, según el flujo de aprobación que la entidad tenga configurado (un gestor concreto o firma mancomunada).

**En persona, en un mostrador.** Aquí el sentido es el contrario: la **persona muestra un QR** en su wallet y un **gestor** de la entidad lo escanea.

1. El QR lleva un **código de contacto de un solo uso**, un enlace `almena://contact` con una clave temporal, un buzón y su caducidad ([registros, 7](../framework/registries.md)), no el identificador de la relación, porque la wallet aún no sabe qué entidad lo escaneará. Caduca a los pocos minutos. Mostrarlo es el consentimiento de la persona para que esa entidad le escriba.
2. El gestor lo escanea con la cámara del ordenador desde la **consola de entidad**, con la sesión iniciada en la entidad que representa, y el nodo de entidad envía su primer mensaje a ese código de contacto: un `presentation-request` con el formulario y su código de un solo uso, firmado por la entidad. El QR solo lleva una clave P-256, así que ese primer mensaje MUST NOT llevar datos personales. Todo es híbrido a partir de la respuesta de la wallet ([criptografía](../cryptography/index.md)). El mensaje va dirigido (`to`) al `did:key` del QR, abre un hilo nuevo, se cifra con `ECDH-ES+A256KW` para esa clave (`kid` `<did:key>#<su valor multibase>`) y viaja en un `forward` cuyo `next` es ese `did:key`, al Mediator Node de `mailbox`.
3. La wallet comprueba la identidad de la entidad (Almena Trust) y muestra a la persona quién es, que MAY rechazarla. Si la persona acepta, la wallet responde con el `request` de ese formulario, en el mismo hilo y desde su did:peer:4 estable para esa entidad, y descarta el código de contacto. Si la relación es nueva, ese `request` es su primer mensaje (sección "Primer contacto"); si ya existía, continúa (una relación por entidad).
4. Si no había relación, existe cuando la entidad da su respuesta final a ese `request`, como en cualquier primer contacto (sección "Primer contacto"), y esa respuesta lleva el recibo de `relationship.created`; si ya existía, no se escribe ningún registro nuevo. A partir de ahí el intercambio sigue el flujo normal.

```mermaid title="En persona, en un mostrador: la persona muestra un QR"
sequenceDiagram
    %% kinds: W=wallet E=entity
    actor P as Persona
    participant W as Wallet
    actor M as Gestor (consola)
    participant E as Nodo de entidad
    W->>P: Muestra un QR con un código de contacto de un solo uso (clave temporal + buzón, caduca en minutos)
    M->>W: Escanea el QR desde la consola de entidad
    M->>E: La consola entrega el código de contacto
    E->>W: presentation-request (formulario, nonce), dirigido al código de contacto
    W->>W: Comprueba la identidad de la entidad (Almena Trust)
    W->>P: Muestra quién es la entidad
    alt La persona acepta
        W->>E: request en el mismo hilo, desde su did:peer:4 estable
        W->>W: Descarta el código de contacto
        Note over W,E: El intercambio sigue el flujo normal; la respuesta final crea la relación (salvo que ya existiera)
    else La persona rechaza
        W->>W: Descarta el código de contacto (no hay relación)
    end
```

**En un mostrador, con la conexión de la consola.** Una wallet sin conexión a internet MAY usar la conexión de la consola que tiene delante. La consola solo presta su conexión: el intercambio es el de arriba y la wallet hace todas sus comprobaciones.

1. La wallet muestra un enlace `almena://bridge` en lugar del código de contacto ([registros, 7](../framework/registries.md)): un código de un solo uso que empareja los dos dispositivos y caduca a los pocos minutos. Mostrarlo es el consentimiento de la persona para usar la conexión de esa consola en este intercambio.
2. El gestor lo escanea desde la consola, que abre con la wallet un **enlace local** que no necesita internet ([registros, 7](../framework/registries.md)). Solo un dispositivo que conoce el código puede abrirlo.
3. Por el enlace, la wallet abre conexiones con gateways y Mediator Nodes, y la consola las retransmite byte a byte. La wallet MUST usar TLS de extremo a extremo con cada nodo, como haría con su propia conexión: la consola ve a qué nodos llega y cuánto tráfico, no lo que lleva.
4. Por esas conexiones la wallet crea su código de contacto (paso 1 de arriba) y se lo pasa a la consola por el enlace, que lo usa como si lo hubiera escaneado. A partir de ahí el flujo es el mismo: la wallet comprueba la entidad, la persona la acepta o la rechaza, y la wallet envía su `request`.
5. La wallet MUST usar el enlace solo para ese intercambio: resolver la entidad y su formulario, el buzón del código de contacto y su relación con esa entidad. MUST NOT recoger otros buzones ni entregar mensajes a otras entidades por él. El enlace termina cuando el `request` se ha entregado, cuando cualquiera de los dos lo cierra o 10 minutos después de abrirse. Lo que llegue después (el resultado, una credencial, el recibo) espera en el buzón de la wallet hasta que tenga su propia conexión.
6. La consola MUST retransmitir solo a las URL de lectura de su lista de arranque y del directorio de nodos ([la red, 8](../framework/network.md)), con su puerto, MUST NOT guardar nada de lo que retransmite, y cierra el enlace cuando el gestor deja el mostrador.

**Tramas del enlace.** Cada mensaje por el enlace local es una trama: un byte con su tipo, cuatro bytes con el número de su conexión (big-endian; 0 para el propio enlace) y la carga, de 64 KiB como mucho. La wallet numera desde 1 las conexiones que abre.

| Trama | Byte | Sentido | Carga |
|---|---|---|---|
| `open` | 1 | wallet → consola | El nodo al que llegar, como `host:port` en UTF-8. |
| `opened` | 2 | consola → wallet | Vacía: la conexión está abierta. |
| `data` | 3 | ambos | Bytes de la conexión. |
| `close` | 4 | ambos | Vacía, o el motivo por el que se rechazó una conexión, en UTF-8. |
| `contact` | 5 | wallet → consola | El enlace `almena://contact`, en la conexión 0. |
| `end` | 6 | ambos | Vacía, en la conexión 0: el enlace termina. |

Una trama de un tipo desconocido cierra el enlace. Sin conexión a internet en ninguno de los dos lados no hay intercambio en la v2026-12-beta.

**Después de una verificación.**

1. En la red queda solo el registro `presentation.verified`: código de operación, hora y hash con sal, sin datos de la persona.
2. La persona recibe un **recibo** con ese registro.
3. La entidad SHOULD NOT guardar copia de los datos presentados más allá de lo que necesite su propósito declarado (F3). Si la ley le obliga a conservarlos, es responsabilidad suya (P10).

**Consentimiento informado.** En todo formulario, la wallet MUST mostrar a la persona **exactamente qué datos suyos va a compartir** (y para qué), y lo que puede recibir si el formulario lo indica, antes de que apruebe o rechace la operación. Si el formulario tiene varios caminos, la persona elige uno, y la wallet MAY sugerirle el que puede completar con las credenciales que ya tiene. Sin esa aprobación expresa no se envía nada.

## Token de autorización

Caso de uso: [UC-01](../framework/use-cases.md), cobro sin compartir la cuenta bancaria.

**Qué es.** El token es una **credencial verificable de un tipo especial**. La **emite el banco** y su **titular es el comercio**: va ligada al did:keri del comercio y **solo ese comercio** puede usarla. No lleva la cuenta, solo una referencia opaca que únicamente entiende el banco, y su caducidad. No tiene límites de importe ni de periodicidad. Reutiliza el formato, la revocación, los registros y el flujo del intercambio.

**Flujo.**

1. El comercio pide a la persona un **medio de pago**, con el flujo de verificación.
2. La wallet muestra las credenciales bancarias de la persona y ella **elige una**. Esa credencial **no se envía al comercio**: solo indica a qué banco pedir el token.
3. La wallet pide a ese banco, por la relación que ya tienen, un token para ese comercio. La persona ve y aprueba el permiso de cobro para ese comercio.
4. El banco emite el token (registro `token.issued`). Lo hace por sí solo, sin que una persona del banco lo apruebe, si la credencial es suya y está en vigor. Un banco dice que emite tokens con `tokens` en su entrada de directorio ([la red, 6.4.3](../framework/network.md)), y la wallet solo ofrece esos bancos.
5. La wallet lo entrega al comercio como respuesta a su petición. El comercio lo presenta al banco para cobrar (registro `token.redeemed`).

```mermaid title="Token de autorización: cobro sin compartir la cuenta bancaria"
sequenceDiagram
    %% kinds: W=wallet C=entity B=entity
    actor P as Persona
    participant W as Wallet
    participant C as Comercio
    participant B as Banco
    C->>W: presentation-request: un medio de pago
    W->>P: Muestra las credenciales bancarias de la persona
    P->>W: Elige una (no se envía al comercio)
    W->>P: Muestra el permiso de cobro para este comercio
    P->>W: Aprueba
    W->>B: token-request (did:keri del comercio, credencial elegida, fecha de fin opcional)
    B->>W: issue (token + recibo de token.issued + referencia del permiso)
    W->>C: request con el token
    Note over C,B: Más tarde, para cobrar
    C->>B: token-redeem (token, importe, concepto)
    B->>C: result + recibo de token.redeemed (o request_rejected)
```

**Permiso, caducidad y renovación.**

1. Se distinguen el **permiso** de la persona, que dura hasta que ella o el banco lo revocan o hasta la fecha que ella elija, y el **token**, que caduca pronto (por ejemplo, 30 días; valor por concretar en pruebas).
2. **Renueva el comercio**, pidiéndoselo al banco por su relación entre entidades. Si el permiso sigue vigente, el banco emite un token nuevo sin intervención de la persona. Cada renovación queda registrada como `token.issued`.
3. La wallet MUST mostrar a la persona sus **permisos activos** (comercio y banco), desde donde puede revocar cualquiera.

**Privacidad.** El token no lleva nada de la persona: ni su nombre ni su identificador con el banco, solo una **referencia al azar distinta en cada token**. El comercio no puede relacionarla con nada. El banco sabe a qué comercio autoriza la persona, porque lo necesita para cobrar, y nada más.

**Revocación.** El token lo pueden revocar en cualquier momento **el banco** y **la persona** (desde su wallet, que se lo pide al banco). La revocación se publica en la lista de estado del banco y queda registrada (`token.revoked`).

```mermaid title="Renovación y revocación del token"
sequenceDiagram
    %% kinds: W=wallet C=entity B=entity
    participant W as Wallet
    participant C as Comercio
    participant B as Banco
    Note over C,B: Renovación, antes de que caduque el token
    C->>B: token-renew (token actual)
    alt El permiso sigue vigente
        B->>C: issue (token nuevo) + recibo de token.issued
    else El permiso se revocó o terminó
        B->>C: problem report credential_revoked
    end
    Note over W,B: Revocación por la persona
    W->>B: token-revoke (referencia del permiso)
    B->>W: ack + recibo de token.revoked
    Note over B: Publica la revocación en su lista de estado
    Note over C,B: Revocación por el banco
    B->>W: revoke-notice + recibo de token.revoked
```

## Registros y recibos

Cómo se guardan los registros en la red está en [la red, sección 7](../framework/network.md). Aquí se define qué recibe y qué ve la persona.

**El recibo.**

1. Cada vez que una entidad escribe un registro (alta o cierre de relación, emisión, verificación, token…), MUST adjuntar el **registro firmado** al mismo mensaje con el que responde. No hace falta un mensaje aparte.
2. La wallet lo guarda y, a las **24 horas**, comprueba que está publicado en la red. Si no lo está, lo publica ella ([la red, 7.1](../framework/network.md)).
3. La wallet MUST mostrar a la persona un **historial** de cada relación en lenguaje sencillo (por ejemplo, "3 de diciembre, 10:15: el banco te emitió tu credencial de cuenta").
4. La persona MAY **entregar un recibo** a quien quiera (por ejemplo, un auditor o un juez) para demostrar una operación. Solo con ese recibo un tercero puede relacionar el registro con ella (F2).

```mermaid title="Registros y recibos: la wallet se asegura de que el registro se publica"
sequenceDiagram
    %% kinds: W=wallet E=entity N=network
    participant W as Wallet
    participant E as Entidad
    participant N as Red
    E->>E: Escribe y firma el registro (código, hora UTC, compromiso con sal)
    E->>N: Publica el registro
    E->>W: Mensaje de respuesta con el recibo (registro firmado, sal, detalles)
    W->>W: Guarda el recibo en el historial de la relación
    Note over W: A las 24 horas
    W->>N: ¿Está publicado el registro?
    alt Publicado
        N-->>W: Sí
    else No publicado
        W->>N: Publica el registro ella misma (la firma de la entidad lo hace válido)
    end
```

**Quién escribe cada registro.** Lo registra la **entidad responsable** de la operación, y la otra parte recibe el recibo.

| Operación | Registra | Recibe el recibo |
|---|---|---|
| Alta o cierre de relación | La entidad | La persona, o la otra entidad |
| Emisión o revocación de credencial | El emisor | El titular |
| Verificación | El verificador | El holder |
| Emisión o revocación de token | El banco | La persona |
| Renovación de token | El banco | El comercio |
| Canje del token | El banco | El comercio |

Cuando actúa la persona (por ejemplo, al revocar un token o cerrar una relación), lo pide y la entidad lo registra. **La persona nunca escribe registros**: solo publica un recibo si la entidad no lo hizo.

## Formularios

Las **entidades diseñan, publican y versionan formularios**. Un formulario es la definición pública de lo que una entidad pide en un intercambio: datos, documentos y credenciales, cada uno con su finalidad. **Cada entidad compone sus formularios como quiera**; esta especificación solo define su formato. No hay tipos de formulario: un mismo formulario puede acabar en una credencial nueva, en una aceptación que da acceso o permite una acción, o en un rechazo, y lo decide la entidad al procesar cada solicitud (sección "Intercambio").

Pueden consumirlo **holders personas** (desde su wallet) y **holders entidades**.

**Contenido:** ver más abajo "Formato y flujo de solicitud". Cada formulario declara el **propósito** de cada dato que pide, para que la wallet pueda mostrarlo y avisar si pide más de lo necesario (F4), y sus textos de presentación se traducen con etiquetas BCP 47; los códigos siguen en inglés.

**Publicación y versionado:**

- Cada formulario tiene un **código** que elige la entidad, único entre sus formularios (letras `a-z`, dígitos y guiones), y un número de versión que crece con cada cambio.
- Cada versión de un formulario es un contenido inmutable de la red, identificado por su hash ([la red, 1.1](../framework/network.md)), y está **firmada por la entidad** con su clave de emisión ([la red, 6.4.2](../framework/network.md)).
- Una versión publicada no cambia: un cambio genera una versión nueva. Así un holder sabe exactamente qué aceptó.
- Toda solicitud de un intercambio MUST referirse a la versión concreta del formulario que usa, por su hash.

**Competencia del emisor.** Almena verifica la **identidad** de una entidad (con la credencial que Almena Trust publica en la red), pero no garantiza que sea competente para emitir un tipo concreto de credencial. Decidir si confía en ese emisor para ese dato corresponde a quien recibe la credencial.

**Autoaprovisionamiento.** Cada entidad define sus propios tipos de credencial y sus formularios. No necesita permiso de nadie para hacerlo.

**Catálogo de campos.** Para que cada entidad no tenga que inventar sus campos, la plataforma ofrece un **catálogo de tipos de campo predefinidos y reutilizables**, basados en estándares siempre que existan (por ejemplo, el país según ISO 3166). El catálogo forma parte del estándar publicado de Almena. Un formulario SHOULD usar un campo del catálogo cuando exista uno adecuado, y MAY definir campos propios cuando no. Almena es mundial, así que el catálogo de la v2026-12-beta se basa solo en **estándares mundiales**:

- *Tipos básicos*, para los campos propios: texto, número, fecha (ISO 8601), sí/no y lista cerrada de opciones.
- *Campos predefinidos:* país y nacionalidad (ISO 3166-1), región (ISO 3166-2), idioma (BCP 47), moneda (ISO 4217), sexo (ISO/IEC 5218), teléfono (E.164), correo electrónico, nombre, apellidos, fecha de nacimiento y dirección postal (nombres de *claims* de OpenID Connect), documento de identidad (tipo, número y país emisor), cuenta bancaria (IBAN, ISO 13616) y predicados de edad (`age_over_NN`).
- Los códigos van en inglés; las etiquetas se traducen, por ejemplo con Unicode CLDR para nombres de países, idiomas y monedas.
- El catálogo se versiona y puede crecer.

*Futuro:* **perfiles regionales** opcionales (por ejemplo, el PID europeo o los vocabularios SEMIC) que cada entidad pueda elegir como fuente, porque lo europeo no tiene por qué servir en otras regiones. Las fuentes las elige **la entidad** que define la credencial, no la persona.

**Formato y flujo de solicitud.**

1. **El formulario.** Es un documento JSON firmado por la entidad, con su código y su versión, lo que pide (campos, documentos y credenciales, comunes o por caminos) y, si quiere, lo que puede recibir la persona. Cada campo es del catálogo o propio, y lleva su propósito declarado. Un campo MAY ser un **documento adjunto** (por ejemplo, una copia de un título), con los formatos y el tamaño máximo que indique la entidad.
2. **La solicitud.** La persona completa el formulario en su wallet, lo **firma** y lo envía por DIDComm al **buzón de la entidad**. Los adjuntos viajan dentro del mismo mensaje cifrado.
3. **La respuesta.** La entidad procesa la solicitud y decide: un **rechazo**, que MAY incluir el motivo; una **aceptación** sin credencial (`result`); o **la credencial**, emitida en lotes de copias (ver [visión, 5.2](../framework/vision.md)), si el formulario indica que la persona puede recibirla. La aceptación genera su registro en la red (`presentation.verified`) y la emisión el suyo (`credential.issued`).
4. **Contenido de la credencial.** La entidad define la información de la credencial. Además, toda credencial MUST incluir los **campos propios de la red**, que exige el propio concepto de credencial verificable: emisor (`iss`, su did:keri), fecha de emisión (`iat`), tipo (`vct`), clave del titular (`cnf`) y referencia de revocación (`status`). La caducidad (`exp`) es OPTIONAL y la decide la entidad.
5. **Credenciales que pide.** Las credenciales que pide un formulario, o un camino, se expresan con **DCQL** (el lenguaje de consulta de OpenID4VP), y su presentación en la wallet sale de los metadatos de su tipo `vct`.

**Documento del formulario.** Un formulario contiene:

1. **Identidad:** la entidad (did:keri), el código y la versión del formulario, y la fecha de publicación.
2. **Textos:** un título y una descripción, traducidos con etiquetas BCP 47, y un idioma por defecto para cuando no exista el idioma de la persona.
3. **Campos:** una lista. Cada campo lleva un código; su origen (un campo del catálogo, con la versión del catálogo, o un tipo básico); si es obligatorio; su finalidad, traducida; y su etiqueta, traducida (los campos del catálogo toman la etiqueta del catálogo). Una lista cerrada lleva sus opciones; un adjunto, los formatos admitidos y el tamaño máximo.
4. **Credenciales que pide:** la consulta DCQL, si el formulario pide credenciales.
5. **Caminos** (MAY): alternativas entre las que la persona elige una, por ejemplo una credencial o la copia de un documento. Cada camino lleva un código, una etiqueta traducida y sus propios campos y credenciales que pide (puntos 3 y 4); lo que queda fuera de los caminos se pide en todos.
6. **Lo que puede recibir la persona** (MAY): el tipo de credencial (`vct`) que la entidad puede emitir al final. La wallet se lo muestra a la persona y envía las claves de titular para ella. Sin él, la entidad solo puede aceptar o rechazar.
7. **Plazo orientativo** (MAY).
8. **Firma** de la entidad con su clave de emisión.

**Formulario en JSON.** Los miembros del documento firmado, además de `type`, `entity`, `time` y `version`, que escribe el nodo ([la red, 6.4.3](../framework/network.md)): `code`; `default_lang`; `title` y `description`, objetos de etiqueta BCP 47 a texto; `fields`, una lista donde cada campo lleva `code`, `catalogue` (con `catalogue_version`) o `type`, `required`, `purpose` y `label` (objetos traducidos), `options` en una lista cerrada y, en un adjunto, `formats` (de la lista cerrada de los [registros, 4](../framework/registries.md)) y `max_size` en bytes; `credentials`, la consulta DCQL (un objeto con `credentials` y, opcionalmente, `credential_sets`); `paths`, una lista de `{code, label, fields, credentials}`; `receives`, el `vct` que la persona puede recibir; y `deadline`, el plazo orientativo como duración ISO 8601. Solo son obligatorios `code`, `default_lang`, `title`, `description` y `fields`.

**Versiones activas.**

1. Cada formulario (cada código) tiene **una sola versión activa**. Publicar una versión nueva desactiva la anterior. Una entidad MAY tener tantos formularios como quiera, también varios para el mismo tipo de credencial. Las solicitudes nuevas MUST usar la versión activa; las que ya se enviaron con la anterior se procesan con la versión que usaron.
2. El **tipo de credencial** (`vct`) también se versiona. Las versiones antiguas **no pierden validez**: son simplemente versiones distintas.
3. Si una credencial está vigente o no lo decide **solo su revocación** (y su caducidad, si la entidad la fijó), no la versión de su tipo ni la de su formulario.

**Dónde se listan y quién los aprueba.**

1. Los formularios de una entidad se listan en su **entrada del directorio público de entidades**: por cada formulario, su código y el hash de su versión activa. No van en el KEL ni en la configuración de la entidad.
2. Publicar o cambiar un formulario, o una versión de un tipo de credencial, sigue el **flujo de aprobación que la entidad tenga configurado** (un gestor concreto o firma mancomunada; ver [cliente](../client/index.md)). La responsabilidad recae en los gestores, y la aprobación queda en la auditoría interna de la entidad ([la red, sección 7](../framework/network.md)).

## Gestión de entidades

Cómo funcionan la consola de entidad y las wallets de los gestores está en el [cliente](../client/index.md). Aquí se definen los mensajes.

**Credencial de gestor.** La emite la entidad con el flujo normal de emisión, sobre su relación con la persona: es una credencial de tipo `urn:almena:vct:manager:1` que lleva la entidad, las claves públicas del gestor para esa entidad y, opcionalmente, un nombre o un rol. Se emite en una sola copia, atada a una clave de titular del chip seguro del dispositivo del gestor. Retirar a un gestor la revoca (`credential.revoked`).

| Claim | Contenido |
|---|---|
| `iss` | El did:keri de la entidad; firmada con una de sus claves de emisión (`kid` `<did:keri>#issuing-<n>`). |
| `manager_key` | La clave del gestor tal como está en el KEL, en CESR. |
| `next_digest` | El compromiso de la clave siguiente del gestor (pre-rotación KERI), para que la entidad siga reconociendo al gestor tras una rotación ordinaria sin reemitir la credencial. |
| `name`, `role` | Opcionales, texto libre elegido por la entidad. |
| `holder_key_storage` | Siempre `hardware` ([cliente](../client/index.md)). |
| `iat`, `vct`, `cnf`, `status` | Como en cualquier credencial; no tiene `exp`. |

Todos los claims van siempre revelados (sin divulgación selectiva), porque un gestor actúa en público en nombre de la entidad.

Antes de emitirla, el nodo de entidad MUST comprobar la `proof` del `request`: una firma válida con `key`, `entity` igual a su propio AID, `did` igual al remitente del mensaje y un `iat` de hace 24 horas como mucho. Sin invitación, `key` MUST ser una clave actual del KEL de la entidad. Así la relación queda atada a la clave de gestor y conocer el identificador de la entidad no basta para obtener la credencial.

**Reemisión de la credencial de gestor.** Una relación tiene una sola credencial de gestor en vigor: cuando la entidad emite una nueva sobre ella, revoca las anteriores (`credential.revoked`, cuyos recibos van en el mismo `issue`). Hay dos casos:

1. **Tras una rotación.** Cuando una rotación queda firmada, la entidad emite una credencial de gestor nueva a cada gestor que reveló su clave en ella, con esa clave como `manager_key`, su nuevo compromiso como `next_digest` y la misma clave de titular, en un `issue` que abre un hilo nuevo. Así `next_digest` siempre va una rotación por delante.
2. **A petición del gestor.** Un gestor MAY pedir una nueva en cualquier momento, por ejemplo desde un dispositivo nuevo, con un `request` que lleva `manager` (`key` y `proof`), como para la primera.

**Inicio de sesión en la consola.** Es una verificación en la que la consola actúa como verificador en nombre de la entidad. La consola no tiene relación con la persona, así que la petición viaja en el QR, como en el mostrador, en sentido contrario.

1. El QR de inicio de sesión lleva un `presentation-request` fuera de banda para la credencial `urn:almena:vct:manager:1`, con el `nonce`, su caducidad, la clave de sesión efímera de la consola y el buzón temporal donde responder.
2. La wallet responde con un `request` que lleva la presentación de cada credencial de gestor elegida, cifrado para la clave de sesión. El Key Binding JWT lleva el `nonce` y, como audiencia, la clave de sesión.
3. La consola abre una sesión con cada nodo de entidad, que vuelve a comprobar la presentación y, si la entidad lo exige, espera la aprobación de otro gestor ([interfaz, 10](../interface/index.md)).
4. El inicio de sesión no escribe ningún registro de actividad: va al registro de auditoría interno de la entidad.
5. **Modos de creación y de recuperación.** Para crear una entidad nueva, o recuperar una con su clave de respaldo, el QR no pide credencial y la wallet responde con un `request` sin presentaciones ([cliente](../client/index.md)). En su lugar lleva:
   1. **`manager`**: `{key, next}`, la clave de gestor nueva que la wallet generó para la entidad, en CESR, y el digest de su clave siguiente. La consola los pone en `entity.create` o en la rotación de recuperación ([interfaz, 10.3](../interface/index.md)).
   2. **`reply_to`**: el **canal de la sesión** hacia la wallet, `{key, mailbox}`, un buzón temporal de la wallet escrito como en `contact` ([registros, 7](../framework/registries.md)), que la wallet obtiene de uno de sus mediadores y abandona cuando ha respondido la aprobación o al cabo de 1 hora.

   La consola envía a `reply_to` el `approval-request` que preparó el nodo, como mensaje DIDComm cifrado para `key`, y la wallet responde el `approval` en su hilo al buzón temporal de la consola, cifrado para la clave de sesión. La consola lo reenvía al nodo (`POST /1.0/manage/operations/{id}/approvals`). Como aún no hay un KEL con el que comparar, en modo de creación la wallet MUST comprobar que el evento de inicio lleva la `key` y el `next` que envió y que el evento siguiente sella la `configuration` de `content`.

```mermaid title="Inicio de sesión en la consola de entidad con la wallet"
sequenceDiagram
    %% kinds: W=wallet C=console N=entity
    actor P as Gestor
    participant W as Wallet (móvil)
    participant C as Consola de entidad
    participant N as Nodo de entidad
    C->>C: Genera una clave de sesión efímera y pide a un mediador un buzón temporal
    C->>P: Muestra el QR de inicio de sesión (presentation-request, nonce, clave de sesión, buzón)
    P->>W: Escanea el QR
    W->>P: Muestra las entidades que la persona puede gestionar
    P->>W: Elige una o varias y aprueba
    W->>C: request: presentaciones de la credencial de gestor (nonce, audiencia = clave de sesión)
    C->>C: Comprueba cada presentación
    C->>N: Abre una sesión con la presentación
    N->>N: La vuelve a comprobar y anota el inicio de sesión en el registro de auditoría
    N-->>C: Sesión abierta
    Note over C,N: La consola lee y prepara. No guarda nada al cerrar la sesión.
```

**Aprobaciones.** La consola solo prepara operaciones. El nodo de entidad pide las firmas de los gestores sobre su relación con la entidad y ejecuta la operación cuando alcanza el umbral del flujo de aprobación (o del KEL, si es un evento del KEL).

1. El nodo de entidad envía un `approval-request` a la wallet de cada gestor que puede aprobar según la regla y tiene una credencial de gestor activa, incluido el gestor que preparó la operación, porque la consola no firma nada.
2. La wallet muestra al gestor la entidad, la operación y sus consecuencias, y pide la verificación local del usuario.
3. El gestor responde con un `approval` firmado con su clave de gestor, o la rechaza.
4. Con suficientes aprobaciones, el nodo de entidad ejecuta la operación (si es un evento del KEL, lo publica) y la anota en el registro de auditoría interno. La operación queda rechazada en cuanto los gestores que no han respondido ya no pueden alcanzar el umbral, y caduca en `expires`.

```mermaid title="Aprobación de una operación desde las wallets de los gestores"
sequenceDiagram
    %% kinds: C=console N=entity W1=wallet W2=wallet
    participant C as Consola de entidad
    participant N as Nodo de entidad
    participant W1 as Wallet del gestor 1
    participant W2 as Wallet del gestor 2
    C->>N: Prepara una operación (por ejemplo, publicar un formulario)
    N->>W1: approval-request (operación, qué cambia, plazo)
    N->>W2: approval-request (operación, qué cambia, plazo)
    W1->>N: approval, firmado con la clave de gestor
    W2->>N: approval, firmado con la clave de gestor
    alt Se alcanza el umbral
        N->>N: Ejecuta la operación (un evento del KEL se publica en la red)
        N->>N: La anota en el registro de auditoría interno
        N-->>C: Operación hecha
    else Rechazada o fuera de plazo
        N-->>C: Operación no hecha
    end
```

**Cerrar una sesión desde la wallet.** La wallet MAY cerrar cualquier sesión activa de la consola con un `session-end` enviado a la entidad, que la cierra en el acto.

## Catálogo de mensajes

Todos los mensajes viajan como mensajes DIDComm v2 dentro de la relación (`did:peer:4` por pares del lado de la persona, `did:keri` del lado de la entidad).

| Grupo | Mensaje | Emisor → destinatario | Para qué |
|---|---|---|---|
| Intercambio | `request` | holder → entidad | Solicitud firmada de un formulario que inicia un intercambio. |
| Intercambio | `presentation-request` | entidad → holder | La entidad envía un formulario con su nonce: para pedir credenciales, o como primer mensaje en un mostrador. |
| Intercambio | `ack` | entidad → holder | "Recibida": confirma la solicitud. No lleva nonce. |
| Intercambio | `issue` | entidad → holder | Respuesta de emisión: la credencial (en lotes para personas) y el recibo del registro. |
| Intercambio | `result` | entidad → holder | Respuesta de verificación: el resultado y el recibo del registro; sin credencial. |
| Intercambio | `cancel` | holder → entidad | El holder retira una solicitud pendiente. |
| Relación | `close` | cualquiera de las partes | Cierra la relación (`relationship.ended`). La persona MAY pedir la supresión con `erase`, y la revocación de lo emitido en ella con `revoke`. |
| Relación | `mailbox-change` | persona → entidad | Anuncia un buzón (mediador) nuevo para la relación. Una entidad cambia sus mediadores en su configuración ([la red, 6.4.2](../framework/network.md)). |
| Credenciales | `refill` | wallet → emisor | Pide un lote nuevo de copias de una credencial ya emitida. |
| Token | `token-request` | wallet → banco | Pide al banco que emita un token para un comercio concreto. |
| Token | `token-revoke` | wallet → banco | La persona revoca el permiso que respalda un token. |
| Token | `token-renew` | comercio → banco | El comercio renueva un token antes de que caduque. |
| Token | `token-redeem` | comercio → banco | El comercio canjea el token. |
| Avisos | `revoke-notice` | entidad → holder | La entidad revocó por su cuenta una credencial o un token. |
| Avisos | `incident-notice` | entidad → holder | Tras un incidente, la entidad ofrece copias nuevas y el titular las pide ([incidentes](../framework/incidents.md)). |
| Gestión | `approval-request` | entidad → gestor | Pide a un gestor que apruebe una operación de la entidad. |
| Gestión | `approval` | gestor → entidad | El gestor aprueba o rechaza la operación, firmada con su clave de gestor. |
| Gestión | `session-end` | gestor → entidad | Cierra una sesión activa de la consola. |

### Cabecera común

Todo mensaje lleva la cabecera estándar de DIDComm v2: `id` (único), `type` (tipo de mensaje de Almena y su versión, según los [registros, 2](../framework/registries.md)), `from`, `to`, `created_time` y `thid` (identificador del hilo que une un `request`, su `ack` y su respuesta).

### Campos de `request`

| Campo | Obligatorio | Contenido |
|---|---|---|
| `form` | MUST, salvo con `manager` | El hash en la red de la versión del formulario que usa ([la red, 1.1](../framework/network.md)). |
| `path` | si el formulario tiene caminos | El código del camino que eligió la persona. |
| `fields` | con `form` | El valor de cada campo del formulario. |
| `mailbox` | primer mensaje de una relación | El buzón de la persona (no va en el documento del did:peer:4): `mediator`, el AID de su Mediator Node, y `uri`, la URL DIDComm que el mediador firma en su ficha ([la red, 8.1](../framework/network.md)). |
| `attachments` | si se rellenan los campos de adjunto del formulario | Los archivos de los campos de adjunto del formulario: una lista de adjuntos DIDComm, cada uno con `id`, `media_type`, `filename`, `byte_count` y `data.base64` (base64url). El valor de un campo de adjunto en `fields` es el `id` de su adjunto, y cada adjunto pertenece a un campo. Cada petición de un hilo los lleva de nuevo. |
| `holder_keys` | si el formulario indica lo que puede recibir una persona, y con `manager` | Las 10 claves públicas de titular, una por copia del lote (una sola para una credencial de gestor, que tiene una sola copia). |
| `holder_key_storage` | con `holder_keys` | Dónde guarda la wallet esas claves: `hardware` (chip seguro) o `software`. Es una declaración, que el emisor escribe en cada copia ([cliente](../client/index.md)). |
| `presentations` | si el formulario o el camino elegido piden credenciales | Las presentaciones (solo los datos necesarios), cada una con su Key Binding JWT con el nonce de la entidad. |
| `manager` | en la petición de una credencial de gestor, que no tiene formulario | La clave pública de gestor (`key`) para esa entidad, en CESR, y una prueba (`proof`) de que el solicitante la controla: un JWS compacto firmado con esa clave (`alg` `ES256`, `typ` `urn:almena:manager-proof:1`, `kid` la clave en CESR) cuyo payload lleva `entity` (el did:keri de la entidad), `did` (el did:peer:4 del solicitante en su forma corta) e `iat`. En una invitación lleva además el `code` de un solo uso de la invitación y el digest de su clave siguiente (`next`, pre-rotación KERI). El gestor fundador y un gestor tras una recuperación envían solo `key` y `proof`, porque la clave ya está en el evento del KEL que firmaron ([cliente](../client/index.md)). |

### Campos de `presentation-request`

| Campo | Obligatorio | Contenido |
|---|---|---|
| `form` | MUST | El hash en la red de la versión del formulario. El formulario ya dice qué credenciales pide (DCQL) y para qué sirve cada dato, así que no se repiten. |
| `nonce` | MUST | El código de un solo uso. |
| `nonce_expires` | MUST | Hasta cuándo vale el código. Pasado ese momento, la entidad responde `nonce_invalid`. |

Si responde a un `request` del holder, va en el mismo hilo (`thid`). Si lo inicia la entidad, abre un hilo nuevo.

### Campos de `issue` y `result`

1. **`issue`** (respuesta de emisión): las **credenciales** (10 copias para una persona, cada una ligada a una de las claves enviadas en el `request`, en el mismo orden, y con el `holder_key_storage` declarado en él; una sola copia para una credencial de gestor; para una entidad, una sola copia ligada a su did:keri), el **recibo** del registro `credential.issued` y una **referencia a la emisión** que la wallet usa después en el `refill`.
2. **`result`** (respuesta de verificación): el **resultado** (aceptada) y el **recibo** del registro `presentation.verified`.

Si la entidad no acepta, en una emisión o en una verificación, responde con un problem report con el código `request_rejected` y un motivo opcional. Así `result` solo lleva respuestas positivas, y el rechazo funciona igual en los dos casos.

**Recibos en una respuesta.** Toda respuesta que lleva recibos (`issue`, `result`, `ack`, `close`, `revoke-notice`) los pone en una **lista `receipts`**, porque la primera respuesta de una relación lleva dos: `relationship.created` y el de la operación. Un problem report que responde al primer mensaje de una relación también lleva una lista `receipts`, con el de `relationship.created`, porque la relación existe aunque la entidad rechace la petición.

### Campos de los mensajes sencillos

1. **`ack`:** solo el hilo (`thid`) del `request` que confirma. MAY llevar un tiempo estimado de respuesta, que es solo orientativo.
2. **`cancel`:** solo el hilo del `request` que se retira. Si la entidad ya respondió, contesta con un problem report.
3. **`close`:** un motivo opcional; `erase` (true), si la persona pide la supresión de sus datos; y `revoke` (true), si sus claves pueden estar en manos de otro. La entidad es responsable del registro `relationship.ended`. Si cierra la persona, la entidad confirma con un `ack` que lleva el recibo. Si cierra la entidad, el recibo va en el propio `close`. Con `erase`, la entidad MUST borrar las sales de los registros de esa relación, salvo las que la ley le obligue a conservar ([la red, 7.4](../framework/network.md)). Con `revoke`, la entidad MUST revocar las credenciales y los permisos de token que emitió en esa relación, con sus registros `credential.revoked` o `token.revoked`, cuyos recibos van en el mismo `ack` ([incidentes, 4](../framework/incidents.md)).
4. **`mailbox-change`:** `mailbox`, el buzón nuevo, escrito como `mailbox` en el primer mensaje (`{mediator, uri}`), y opcionalmente `from`, el momento (RFC 3339) desde el que vale; sin `from` vale en el acto. La entidad MUST comprobar que `uri` es la URL DIDComm que el mediador firma en el directorio, y si no, rechaza el mensaje. Hasta `from`, la entidad sigue escribiendo en el buzón actual. La persona sigue recogiendo el buzón antiguo hasta que se vacía, con un máximo de 30 días. La wallet lo envía cuando uno de sus mediadores sale del directorio: abre los buzones que alojaba en otro de los mediadores del perfil y avisa a cada una de esas entidades.
5. **`refill`:** `issuance`, la referencia a la emisión original de la credencial que se repone, y `holder_keys`, 10 claves públicas de titular nuevas, con su `holder_key_storage`. El emisor responde con un `issue` que lleva `credentials` y el mismo `issuance`: un lote nuevo de la misma credencial, con el mismo estado y la misma caducidad. No genera un registro nuevo, porque es la misma credencial, así que el `issue` no lleva `receipts`. Si la emisión no existe o se hizo en otra relación, el emisor responde `not_found`; si está revocada, `credential_revoked`. La credencial de gestor, que tiene una sola copia, no se repone: el gestor pide una nueva (sección "Gestión de entidades").

### Campos de los mensajes del token

1. **`token-request`** (wallet → banco): el comercio (su did:keri), la credencial del banco que eligió la persona y, si la persona quiere, una fecha de fin del permiso. El banco responde con un `issue` que lleva el token, el recibo de `token.issued` y una referencia al permiso.
2. **Entrega al comercio:** sin mensaje nuevo. La wallet envía el token dentro del `request` con el que responde a la petición de medio de pago del comercio. El token viaja **sin Key Binding JWT**, porque su titular es el comercio, y el nonce no se le aplica. El comercio MUST comprobar la firma del banco, que el tipo es el de token, que `cnf` es su propio did:keri y que no está revocado. La posesión se prueba al cobrar: `token-redeem` va firmado por el did:keri del comercio. Las demás credenciales del mismo `request` mantienen su Key Binding JWT con el nonce.
   - **Desviación del perfil habitual de SD-JWT VC.** El `cnf` del token lleva el did:keri del comercio en `kid` (RFC 7800 admite ahí cualquier identificador), no una clave, para que el comercio pueda rotar sus claves sin que el token pierda validez. Por eso la vinculación al titular no se prueba con un Key Binding JWT, sino con la firma de `token-redeem` o `token-renew`, hecha con una de las claves `#holder-<n>` del comercio; el banco MUST resolver el did:keri del comercio con el perfil de Almena ([la red, 6.4.2](../framework/network.md)) y comprobar que la clave estaba vigente cuando firmó. Una biblioteca SD-JWT VC genérica no valida esta vinculación por sí sola.
3. **`token-revoke`** (wallet → banco): la referencia al permiso. El banco confirma con un `ack` que lleva la referencia al permiso (`permission`) y el recibo de `token.revoked`.
4. **`token-renew`** (comercio → banco): el token actual. El banco responde con un `issue` con el token nuevo y el recibo de `token.issued`. Si el permiso ya no está en vigor, responde con un problem report `credential_revoked`.
5. **`token-redeem`** (comercio → banco): el token, el importe y el concepto del cobro. El banco responde con un `result` y el recibo de `token.redeemed`, o lo rechaza con `request_rejected`. Cómo se ejecuta el pago es cosa del banco (P10). No hace falta nonce: el mensaje va firmado por el did:keri del comercio, y el banco MUST NOT procesar un mensaje que ya haya recibido (mismo `id`): lo ignora, sin cobrar ni responder de nuevo.

### Campos de `revoke-notice`

Qué se ha revocado (`issuance`, la referencia a la emisión, o `permission`, la referencia al permiso del token), un motivo opcional y el recibo de `credential.revoked` o `token.revoked`.

### Campos de `incident-notice`

`notice`, el hash en la red del aviso de incidente ([incidentes, 6](../framework/incidents.md)), y lo que la entidad reemite para ese titular: a una persona, `issuances`, las referencias de las emisiones; a una entidad que tiene sus tokens, `tokens`, el `ref` de cada token. La entidad incluye lo que está en vigor y se firmó con alguna de las claves que el aviso da por comprometidas. Antes de actuar, la wallet MUST comprobar que el aviso está publicado, firmado por la entidad y en la lista `incidents` de su entrada de directorio ([interfaz, 6](../interface/index.md)); después envía un `refill` por cada emisión de la lista que tenga, le queden las copias que le queden, sin que la persona haga nada, y las copias nuevas sustituyen a las anteriores. Un titular entidad renueva cada token de la lista con `token-renew` ([incidentes, 2](../framework/incidents.md)).

### Campos de los mensajes de gestión

1. **`approval-request`** (entidad → gestor):

| Campo | Obligatorio | Contenido |
|---|---|---|
| `approval_id` | MUST | Identificador único de la aprobación, que elige el nodo de entidad. |
| `entity` | MUST | El did:keri de la entidad. |
| `operation` | MUST | El código de la operación ([interfaz, 10.3](../interface/index.md)). |
| `content` | MUST | El `content` de la operación, tal como lo preparó la consola. |
| `event` | si es un evento del KEL | El evento del KEL que hay que firmar, serializado en CESR. En `entity.create` lleva dos eventos, el de inicio y el que sella la primera configuración, uno tras otro. |
| `expires` | MUST | Hasta cuándo se puede aprobar (UTC). |
| `digest` | MUST | SHA-256 en base64url, sin relleno, del JCS del objeto con `approval_id`, `entity`, `operation`, `content`, `event` (si lo hay) y `expires`. |
| `summary` | MUST | Una descripción en lenguaje claro de lo que cambia. |
| `rule` | MUST | La regla que se aplica ([cliente, Aprobaciones](../client/index.md)): con el umbral del KEL, `{"kel_threshold", "approvers"}` (el umbral `kt` tal como está en el KEL y sus claves actuales, en CESR); con una regla del flujo de aprobación, `{"approvers", "min"}`, copiados de la regla. |

2. **`approval`** (gestor → entidad): va en el hilo del `approval-request` y lleva:
   1. **`jws`** (MUST): una JWS compacta firmada con la clave de gestor (`alg` `ES256`, `typ` `urn:almena:approval:1`, `kid` la clave pública del gestor tal como aparece en el KEL, en CESR). Su carga lleva `approval_id`, `entity`, `operation`, `digest`, `decision` (`approve` o `reject`) e `iat`. Un rechazo también se firma.
   2. **`event_signature`** (si la decisión es `approve` y hay `event`): la firma indexada del gestor sobre el evento del KEL, en CESR, que es la que KERI exige para ese evento. Cuando `event` lleva varios eventos, es una lista con una firma por evento, en el mismo orden.
   3. **`rotation`** (en la primera ronda de una rotación, si la decisión es `approve`): `{key, next}`, la clave siguiente del gestor, que se revela y pasa a ser su clave actual, y el digest de su nueva clave siguiente.

**Rotaciones en dos rondas.** Una rotación KERI no se puede armar hasta conocer la clave nueva de cada gestor. En la primera ronda el `approval-request` no lleva `event` y cada gestor que aprueba añade `rotation`. Cuando las claves reveladas cumplen el `nt` anterior, el nodo arma el evento de rotación y envía un segundo `approval-request` con `event`, que esos gestores firman con la clave revelada. Un gestor que no participa conserva su clave actual y su digest siguiente sin revelar, y la clave de respaldo sigue en reserva. `manager.remove` y la rotación que añade a un gestor invitado siguen estas dos rondas; el gestor invitado recibe su credencial de gestor cuando se publica el evento.

**Comprobaciones.** La wallet MUST recalcular `digest` y rechazar la solicitud si no coincide o si `expires` ya pasó. Lo que muestra al gestor MUST salir de `operation`, `content` y `event`, no solo de `summary`, que escribe el nodo. Si hay `event`, la wallet MUST comprobar que es el que describe `content` y que continúa el KEL vigente de la entidad. El nodo de entidad MUST comprobar cada `jws` con la clave del gestor en el KEL vigente y MUST guardarla en la auditoría interna, junto con el `approval-request` al que responde ([red, 7.2](../framework/network.md)).
3. **`session-end`** (gestor → entidad): `session`, el `did:key` de la clave de sesión de la sesión de la consola que hay que cerrar. El nodo de entidad MUST cerrarla solo si se abrió con una credencial de gestor emitida por la relación de la que viene el mensaje.

El inicio de sesión en la consola usa los mensajes `presentation-request` fuera de banda y `request` del intercambio, con los campos adicionales de la clave de sesión y el buzón temporal de la consola.

También se usan mensajes estándar de DIDComm v2: **problem report** (errores, con los códigos de [la interfaz, sección 9](../interface/index.md)) y **Discover Features 2.0**. Un rechazo se envía como problem report con el código `request_rejected`.

## Consideraciones de seguridad y privacidad

La visión general está en el [modelo de amenazas](../framework/threat-model.md).

- **Repetición.** Una presentación está ligada al nonce y a la audiencia de la entidad; un `token-redeem`, a su `id` de mensaje. Un mensaje copiado no le sirve a nadie más.
- **Hilos.** Una wallet SHOULD ignorar una respuesta cuyo `thid` no corresponda a una petición que tenga pendiente, para que nadie pueda colar una credencial o un resultado no pedidos.
- **Formularios que cambian.** Cada petición se refiere a una versión inmutable y firmada del formulario, así que la entidad no puede cambiar después lo que la persona aceptó.
- **Adjuntos.** Son contenido no fiable para quien los recibe. La entidad SHOULD tratarlos como tal (por ejemplo, comprobando su formato antes de abrirlos).
- **Identificador estable.** Como el did:peer:4 es siempre el mismo para cada entidad, la entidad puede ligar el historial de una persona tras un cierre y una vuelta. Se acepta; no afecta a F2 entre entidades.
- **Entregar un recibo.** Quien recibe un recibo con su sal conoce esa operación y sus partes. La persona SHOULD entregarlo solo a quien lo necesite.
- **Mostrador.** El primer mensaje de la entidad a un código de contacto no lleva datos personales, y el código es de un solo uso.
- **Token.** El comercio no sabe nada de la persona por el token. El banco sabe a qué comercios autoriza la persona, porque lo necesita para cobrar.

## Preguntas abiertas

Ninguna por ahora.
