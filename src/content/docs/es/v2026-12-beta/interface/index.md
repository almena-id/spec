---
title: "Interfaz nodo–cliente"
sidebar:
  order: 0
  label: "Especificación"
---

Contrato entre un **nodo** y un **cliente**. Es lo único que cada lado necesita conocer del otro. Para la **wallet**, define cómo se obtiene un buzón, cómo se dejan y recogen mensajes, cómo se lee la información de la red y cómo se avisa a una wallet de que tiene mensajes. Para la **consola de entidad**, define cómo se conecta a los nodos de la entidad para gestionarla (sección 10).

El **contenido** de los mensajes (emisión, presentación, tokens, recibos) no se define aquí, sino en [`protocols/`](../protocols/). Esta interfaz es el transporte.

## 1. Visión general

| Función | Con qué nodo | Mecanismo |
|---|---|---|
| Mensajería con una entidad | Los mediadores de la persona (para recibir) y los de la entidad (para entregar) | DIDComm v2 sobre HTTPS y WebSocket (secciones 2 a 5) |
| Lectura de la red | Cualquier nodo | Consulta HTTPS al estilo DID Resolution (sección 6) |
| Aviso de mensajes nuevos | El mediador de la persona, a través del servicio de push de la wallet | Aviso vacío opcional (sección 7) |
| Gestión de una entidad (consola) | Los nodos de la entidad | Interfaz de gestión sobre HTTPS y WebSocket (sección 10) |

No se usa gRPC entre cliente y nodo.

## 2. Mensajería

- Todo mensaje entre una wallet y una entidad MUST ser un mensaje **DIDComm Messaging v2** cifrado de extremo a extremo entre las dos partes de la relación.
- El nodo actúa como **mediador**: guarda y entrega mensajes, pero MUST NOT poder leer su contenido. Solo ve lo que necesita para encaminarlos.
- Los algoritmos de firma y cifrado, incluido el perfil de cifrado de DIDComm con claves híbridas ML-KEM-768 + P-256, se especifican en [criptografía, 3](../cryptography/index.md). Un participante MUST soportar ese perfil.

## 3. Obtención del buzón

- La wallet obtiene su buzón para cada relación en **sus propios** mediadores ([la red, 6.1](../framework/network.md)) mediante **Coordinate Mediation 3.0**, al establecer la relación pairwise. Los mensajes para la entidad los entrega en los mediadores de la entidad.
- El buzón es **por relación**: cada relación tiene el suyo, en uno de los 3 mediadores de la persona elegido al azar ([la red, 6.1](../framework/network.md)).
- Tras obtener el buzón, la wallet MAY declarar los datos de aviso de la sección 7 con un mensaje `push-set`.

### 3.1. Primer contacto

Normalmente **inicia la relación el holder**, porque necesita una credencial para demostrar algo. Como el DID document de una entidad es público, no hace falta ninguna invitación previa:

1. **Encontrar la entidad.** La wallet obtiene el did:keri de la entidad en el **directorio público de entidades** de la red, o desde un **enlace profundo** o un **código QR** que contiene ese mismo enlace.
2. **Resolverla.** La wallet resuelve el did:keri a través de un gateway (sección 6) y obtiene sus mediadores, publicados como servicios `DIDCommMessaging` ([la red, 6.1](../framework/network.md)).
3. **Comprobar su identidad.** La wallet SHOULD comprobar la **credencial de identidad** que Almena Trust ha publicado en la red sobre esa entidad, y SHOULD avisar a la persona si no existe o está revocada.
4. **Elegir el formulario** publicado por la entidad para lo que necesita ([protocolos](../protocols/index.md)).
5. **Crear la relación.** La wallet MUST derivar el **did:peer:4 para esta entidad** a partir de la semilla y del did:keri de la entidad ([criptografía, 5](../cryptography/index.md)), y pedir su buzón a sus propios mediadores con Coordinate Mediation 3.0. El documento del did:peer:4 contiene solo claves; el buzón se envía en el primer mensaje y se actualiza con `mailbox-change` ([protocolos](../protocols/index.md)).
6. **Enviar la solicitud**, cifrada para la entidad y citando la versión exacta del formulario.

Cuando es la entidad quien da el primer paso, usa un enlace `almena://invite` que lleva su did:keri ([registros, 7](../framework/registries.md)); a partir de ahí el proceso sigue igual desde el paso 2. En un mostrador es al revés: la persona muestra un QR y la entidad escribe primero ([protocolos](../protocols/index.md)).

### 3.2. Buzones en un Mediator Node

1. **El DID del mediador.** Un Mediator Node se direcciona como `did:keri:<su AID>`. Su DID document se construye a partir de su ficha de nodo vigente ([la red, 8.1](../framework/network.md)): su `encryption_key` como única clave `keyAgreement`, con `id` `#enc-<AID>`, y un servicio `DIDCommMessaging` cuyo `serviceEndpoint.uri` es su `didcomm_url`. Todo nodo lo sirve en `GET /1.0/identifiers/{did}` (sección 6). Es el `routing_did` que el mediador devuelve en `mediate-grant`.
2. **Qué es un buzón.** Un buzón es una mediación que el mediador concede a un DID, su **dueño**: el did:peer:4 de la relación para una persona, el did:keri para una entidad. El dueño añade y quita con `recipient-update` los DID cuyos mensajes van a él; un `forward` cuyo `next` es uno de ellos se deja en ese buzón.
3. **Peticiones firmadas.** Los mensajes al mediador se cifran para él sin autenticar al remitente ([criptografía, 3](../cryptography/index.md)), así que los mensajes de Coordinate Mediation 3.0, Message Pickup 3.0 y `push-set` MUST ir **firmados** (JWS) antes de cifrarse, con una clave del DID dueño: una clave `authentication` del did:peer:4 para una persona, y una clave de la configuración vigente de la entidad para una entidad ([la red, 6.4.2](../framework/network.md)). El mediador MUST rechazar cualquier otro. Un `forward` no necesita firma.
4. **Prueba de trabajo** ([la red, 10](../framework/network.md)). Un `mediate-request` sin prueba recibe un problem report `pow_required` cuyo cuerpo lleva `challenge` (32 bytes aleatorios) y `difficulty`. El remitente repite la petición con `"pow": {"challenge", "nonce"}` en su cuerpo, ambos en base64url, y el mediador comprueba que el SHA-256 de los bytes de `challenge` seguidos de los de `nonce` empieza por al menos `difficulty` bits a cero. Un reto vale una sola vez y durante 5 minutos. Bajo carga, un `forward` puede recibir la misma respuesta y llevar `pow` en su cuerpo de la misma forma.
5. **Respuestas.** Un mensaje que lleva `return_route: all` en su cabecera recibe la respuesta del mediador en la misma respuesta HTTP o conexión WebSocket, cifrada para las claves `keyAgreement` del dueño; si no, el mediador responde `202 Accepted` con el cuerpo vacío.

## 4. Recogida de mensajes

- La wallet recoge sus mensajes con **Message Pickup 3.0**, en sus dos modos:
  - **Por lotes:** la wallet pide los mensajes pendientes y confirma los recibidos.
  - **En vivo:** mientras la conexión está abierta, el nodo entrega los mensajes en cuanto llegan.
- La wallet entrega sus mensajes para la entidad en los mediadores de la entidad, no en su propio buzón (ver [visión, 2.6](../framework/vision.md)).

**Caducidad.** Un mensaje no recogido MUST conservarse en el buzón al menos **30 días** y MAY borrarse después. Un mensaje recogido se borra cuando su destinatario confirma la recepción.

```mermaid title="Buzón, entrega, aviso y recogida de un mensaje"
sequenceDiagram
    %% kinds: W=wallet MP=mediator PS=push ME=mediator E=entity
    participant W as Wallet
    participant MP as Mediador de la persona
    participant PS as Servicio push de la wallet
    participant ME as Mediador de la entidad
    participant E as Nodo de entidad
    W->>MP: Coordinate Mediation: buzón para esta relación (+ URL push opcional)
    MP-->>W: Buzón
    W->>ME: Petición para la entidad (cifrada de extremo a extremo)
    E->>ME: Recoge con Message Pickup
    E->>MP: Respuesta para la persona (cifrada de extremo a extremo)
    MP->>PS: Aviso vacío, firmado por el mediador
    PS->>W: Aviso del sistema operativo: «hay mensajes»
    W->>MP: Message Pickup: recoge y confirma
    MP->>MP: Borra el mensaje confirmado (sin recoger: se guarda al menos 30 días)
```

## 5. Transporte

- Un nodo mediador MUST ofrecer **HTTPS** para enviar y recoger mensajes.
- Un nodo mediador SHOULD ofrecer **WebSocket** sobre TLS para la recogida en vivo mientras la aplicación de la wallet está abierta.
- **Rutas.** Los mensajes se envían con `POST /1.0/didcomm` y el tipo `application/didcomm-encrypted+json`; esa URL es la `didcomm_url` de la ficha del mediador ([la red, 8.1](../framework/network.md)). El WebSocket está en `/1.0/didcomm/ws`, con los mismos mensajes, uno por trama. Un mensaje rechazado antes de leerlo (demasiado grande, un buzón lleno, sin la prueba de trabajo) se responde por HTTP con Problem Details y su código (sección 9).
- Las conexiones TLS SHOULD usar un **intercambio de claves híbrido** que combine ML-KEM-768 con X25519 o P-256. El contenido DIDComm ya va protegido de extremo a extremo (sección 2); así se protegen también los metadatos.
- Las URLs de servicio de los mediadores de una entidad se publican en su DID document; las de los mediadores de una persona solo se envían a la otra parte dentro de la relación (primer mensaje y `mailbox-change`).

## 6. Lectura de la red

- La wallet MAY consultar información de la red (DID documents de entidades, verificaciones, registros) a **cualquier gateway**.
- La wallet MUST traer una **lista de arranque** con gateways de varios operadores, SHOULD actualizarla desde el directorio de nodos y SHOULD repartir las consultas y cambiar de gateway si uno falla (ver [la red, 8](../framework/network.md)).
- La consulta es **REST sobre HTTPS** al estilo de la resolución HTTP de DID (DIF DID Resolution), por ejemplo `GET /1.0/identifiers/{did}`.
- **URL base.** Las rutas cuelgan de la URL de lectura que cada nodo declara en el directorio de nodos ([la red, 8.1](../framework/network.md)). Para un nodo tras un Relay Node es la dirección que le da el relay, por ejemplo `https://relay.example.org/n/<AID>/1.0/identifiers/{did}` ([la red, 6.3](../framework/network.md)).
- **Rutas.** Todo nodo MUST ofrecer estas rutas de solo lectura:

| Ruta | Devuelve |
|---|---|
| `GET /1.0/identifiers/{did}` | El DID document de una entidad, con el KEL y la configuración vigente con los que se construye y, si la hay, la prueba de duplicidad ([la red, 1.2 y 6.4.2](../framework/network.md)); para un Mediator Node, el documento construido a partir de su ficha (3.2). |
| `GET /1.0/directory?q=…` | Resultados de búsqueda en el directorio de entidades. La resuelve un Archive Node; los demás nodos la reenvían ([nodo, 2.5](../node/index.md)). |
| `GET /1.0/directory/{did}` | La entrada de una entidad en el directorio. |
| `GET /1.0/trust/{did}` | Las credenciales de Almena Trust sobre esa entidad. |
| `GET /1.0/forms/{hash}` | Una versión de un formulario, por su hash en la red ([la red, 1.1](../framework/network.md)). |
| `GET /1.0/incidents/{hash}` | Un aviso de incidente de una entidad, por su hash en la red ([incidentes, 6](../framework/incidents.md)). |
| `GET /1.0/status/{AID}/{número}` | Una lista de revocación (*Token Status List*) de un emisor, su versión más reciente ([la red, 1.2](../framework/network.md)). |
| `GET /1.0/vct/{vct}` | Los metadatos de un tipo de credencial, su versión más reciente. |
| `GET /1.0/records/{did}/{hash}` | Un registro de actividad, con los acuses de sus custodios (que muestran si llegó tarde). |
| `GET /1.0/records/{did}/{node}/{seq}` | Cada registro distinto que guardan los custodios de esa posición de la cadena ([red, 7.1](../framework/network.md)): uno, o más de uno si la entidad cometió duplicidad. |
| `GET /1.0/info` | Las versiones que soporta el nodo y su funcionalidad complementaria (sección 8). |
| `GET /1.0/nodes` | El directorio de nodos, de la copia local del nodo ([la red, 8.1](../framework/network.md)), incluidos los Mediator Nodes para la asignación al azar. Cada ficha llega con el KEL del nodo, los primeros acuses de sus custodios y las evidencias sobre ese nodo ([la red, 6.2.2 y 8.1](../framework/network.md)). |

- **Respuestas.** Son JSON (`application/json`) salvo `GET /1.0/info`:
  - **Datos** (`directory/{did}`, `trust/{did}`, `forms/{hash}`, `incidents/{hash}`, `status/…`, `vct/…` y `records/{did}/{hash}`): `{"key", "data", "acks"}`, el mismo cuerpo que el mensaje `data` entre nodos ([nodo, 6.3](../node/index.md)). `data` es el JWS tal como se publicó, y `acks` son los `publish-ack` de sus custodios, que en un registro dicen si llegó tarde. En `records/{did}/{node}/{seq}`, `data` es la lista de todos los registros distintos de esa posición.
  - **`identifiers/{did}`:** un DID Resolution Result (DIF DID Resolution) con `didDocument`, `didDocumentMetadata` y `didResolutionMetadata`. El documento sigue el perfil de resolución de Almena ([la red, 6.4.2](../framework/network.md)): las claves de firma del KEL y las claves de la configuración actual con sus `id`, todas de tipo `JsonWebKey`; y un servicio `DIDCommMessaging` por cada mediador, con su `endpoint` como `serviceEndpoint.uri`. Los metadatos llevan `kel` (el KEL como flujo CESR), `configuration` (el texto JCS de la versión actual) y, si la hay, `duplicity`, para que quien resuelve compruebe el documento con ellos.
  - **`directory?q=…`:** `{"results": [{"key", "data", "acks"}], "next"}`, como mucho 50 resultados por página; `after=<next>` pide la siguiente. Busca en `legal_name`, `trade_name`, `domain`, `sector` y `country` de las fichas vigentes, sin distinguir mayúsculas ni tildes; cada palabra de `q` debe aparecer.
  - **`nodes`:** `{"entries": [{"data", "kel", "acks", "evidence"}]}`, donde `kel` es el KEL del nodo como flujo CESR y `acks` son los primeros acuses de cada ficha ([la red, 6.2.2](../framework/network.md)). Los KEL de los nodos que firmaron los acuses y las evidencias son los de sus propias fichas en la misma lista; un acuse o una evidencia cuyo firmante no está en la lista no cuenta.
- **De una referencia a una ruta.** Las credenciales y los enlaces citan los datos de la red por su hash o por su nombre ([la red, 1.2](../framework/network.md)), y la wallet los convierte en una ruta: el hash de un formulario va a `forms/{hash}`; el de un aviso de incidente, que figura en la entrada de directorio de la entidad, a `incidents/{hash}`; el `status.uri` de una credencial, `urn:almena:data:status-list:1:<AID>:<número>`, va a `status/{AID}/{número}`; y un `vct` va a `vct/{vct}`, codificado para URL.
- **Publicación de un registro.** Como única excepción a la solo lectura, todo nodo MUST aceptar `POST /1.0/records` con un registro de actividad firmado por una entidad, entregarlo a sus custodios y devolver sus acuses o el rechazo con su motivo. El cuerpo de la petición es el JWS del registro (`application/jose`); el nodo lo publica por su hash y por su posición, y responde `{"key", "acks"}` con los acuses de los custodios de su hash, o un Problem Details con el motivo que dieron los custodios. La wallet lo usa para publicar un recibo que la entidad no publicó ([la red, 7.1](../framework/network.md)).
- Las auditorías internas de las entidades y los buzones **no** tienen ruta pública.
- La wallet MUST verificar lo que recibe, por hash y por firma (ver [la red, 1.1](../framework/network.md)). No confía en el nodo que responde.

## 7. Avisos de mensajes nuevos (push)

Una wallet en un móvil no siempre está conectada. Para despertarla hace falta un aviso del sistema operativo. Esa dependencia externa está **aceptada** (ver [visión, 2.9](../framework/vision.md)), limitada a despertar a la wallet.

- El aviso lo envía el **servicio de push de la wallet**, operado por **quien publica esa wallet** con un Almena Push Node ([la red, 6](../framework/network.md)).
- La wallet MAY declarar una **URL de push** a su mediador con un mensaje **`push-set`** (protocolo `push`, [registros, 2](../framework/registries.md)), firmado y cifrado como cualquier mensaje DIDComm para el mediador. Su cuerpo lleva el `mailbox` y la `push_url`, o ninguna `push_url` para quitarla. Coordinate Mediation 3.0 no tiene campo para ello, así que no se envía dentro de `mediate-request`. La wallet lo envía tras obtener el buzón y de nuevo cada vez que cambia la URL (por ejemplo, cuando el sistema operativo renueva su token de notificaciones); el mediador guarda solo la última. La URL SHOULD ser una **URL opaca y única para cada relación**, al estilo de Web Push ([RFC 8030](https://www.rfc-editor.org/rfc/rfc8030)), que ya identifica el destino sin revelar nada más.
- La wallet MUST declarar solo URLs de servicios de push de **su propio publicador**.
- La URL de push solo la conocen los **mediadores de la persona**. Cuando llega un mensaje al buzón, el mediador SHOULD enviar un aviso a esa URL.
- La entidad **no ve la URL de push** ni sabe qué wallet usa la persona.
- El aviso MUST estar **vacío**: solo significa "hay mensajes". No lleva contenido, remitente ni tipo de mensaje.
- El nodo mediador que aloja el buzón MUST NOT conocer el token del sistema operativo. Solo lo conoce el servicio de push de la wallet.
- **Contra avisos falsos.**
  - Al registrar la URL, la wallet indica a su servicio de push qué Mediator Node puede usarla. El servicio MUST aceptar solo avisos **firmados con la clave de ese nodo**, con VAPID ([RFC 8292](https://www.rfc-editor.org/rfc/rfc8292)) como se describe en 7.1.
  - El mediador MUST enviar como mucho **un aviso por buzón y minuto**; los mensajes que llegan dentro de ese minuto se agrupan en **un solo aviso al final**. El servicio SHOULD aplicar el mismo límite.
  - Si un mediador abusa, la wallet retira su URL y el servicio la invalida.
- El push es **opcional**. Una wallet sin push sigue siendo conforme: recoge sus mensajes cuando se abre.

### 7.1 Formato del aviso

- La `push_url` MUST ser `https://`. El mediador MUST rechazar cualquier otra con `invalid_format`.
- El aviso es un `POST` a la `push_url` con el **cuerpo vacío** y estas cabeceras:
  - `TTL`: segundos que el servicio guarda el aviso si el dispositivo no está accesible (por ejemplo `86400`).
  - `Urgency` (RFC 8030): `normal`.
  - `Authorization: vapid t=<JWT>, k=<clave>` (RFC 8292).
- El JWT es un JWS compacto con `alg` `ES256`, firmado con la **clave actual del AID del nodo**, con `kid` `<AID>#<s>` como cualquier dato firmado por un nodo ([la red, 1.1](../framework/network.md)). Claims:
  - `aud`: origen de la `push_url` (esquema, host y puerto si no es el de por defecto).
  - `exp`: caducidad, como mucho **24 horas** después de firmarlo.
  - `sub`: el DID del mediador, `did:keri:<AID>` (3.2).
- `k` es esa misma clave pública P-256, sin comprimir y en base64url.
- El servicio MUST comprobar que `k` es la clave actual del AID registrado para esa URL, leyendo su KEL de la red, y que el JWT es válido para ella, no ha caducado y lleva su propio origen como `aud`. Si no, responde `401` o `403`.
- Una respuesta `404` o `410` significa que la URL ya no existe: el mediador MUST quitarla del buzón. Otros fallos no la cambian.

### 7.2 Registro de una URL push

La cartera obtiene cada URL push del Push Node de su publicador ([nodo, 3.3](../node/index.md)), en la URL de lectura que ese nodo declara en el directorio de nodos. Las rutas reciben y devuelven JSON, con los errores como en la sección 9.

| Ruta | Resultado |
|---|---|
| `POST /1.0/push/registrations` | Registra un destino. Cuerpo: `platform` (el servicio de notificaciones del sistema operativo; `apns` en esta versión), `token` (el token de notificaciones del dispositivo), `environment` (`production` o `development`) y `mediator` (el AID del único Mediator Node que puede enviarle avisos). Responde `201` con `push_url` y `secret`. |
| `DELETE <push_url>` | Borra el registro, con `Authorization: Bearer <secret>`. Responde `204`. |
| `POST <push_url>` | Recibe un aviso (7.1). Responde `201` cuando lo acepta, `401` o `403` cuando la `Authorization` no es válida (7.1), `404` o `410` cuando la URL no existe y `429` si pasa de un aviso por minuto. |

- La cartera registra **una URL por relación** (7), así que cada una es opaca y única. La `push_url` es `https://<URL de lectura del Push Node>/1.0/push/<id>`, con `id` de 16 bytes aleatorios en base64url; el nodo guarda solo el hash del `secret`.
- El aviso que el Push Node entrega al sistema operativo tampoco **lleva contenido**: solo despierta a la cartera para que recoja sus buzones.
- Cuando el sistema operativo indica que el token ya no es válido, el Push Node borra el registro y los avisos a esa URL reciben `410`, así que el mediador la quita (7.1).
- Cuando el sistema operativo renueva el token, la cartera se registra de nuevo, envía la URL nueva al mediador con `push-set` y borra el registro antiguo.

## 8. Versión y capacidades

Wallet y nodo anuncian la versión y las capacidades que soportan (principio P9):

1. **Versión en la ruta.** Las rutas llevan la versión (`/1.0/…`). Un cambio incompatible usa una ruta nueva (`/2.0/…`), y un nodo SHOULD seguir sirviendo la anterior durante un periodo de transición.
2. **Ruta de información.** Todo nodo MUST ofrecer `GET /1.0/info`, pública y firmada con la clave del nodo, con las versiones que soporta, los algoritmos de firma y cifrado que admite y su funcionalidad complementaria si la tiene. Es un JWS compacto (`application/jose`) firmado como en [la red, 1.1](../framework/network.md) (*Firmado por un nodo*), cuya carga es `{"type": "urn:almena:data:node-info:1", "aid", "spec": <versión de la especificación>, "versions": ["1.0"], "algorithms": {"sign": [...], "encrypt": [...]}, "function": <su funcionalidad complementaria, o null>, "time": <RFC 3339 en UTC>}`.
3. **Mensajería.** Wallet y mediador descubren los protocolos DIDComm que soporta el otro con **Discover Features 2.0**.

## 9. Errores

1. **Formatos.** Las rutas de lectura devuelven los errores como *Problem Details* de HTTP ([RFC 9457](https://www.rfc-editor.org/rfc/rfc9457)), con `type` `urn:almena:error:<código>` y el código del catálogo también en `code`. Los mensajes usan los **informes de problemas de DIDComm v2**.
2. **Un solo catálogo** de códigos para los dos canales, en inglés ([convenciones, 6](../conventions.md)). La wallet traduce el texto para la persona. El catálogo se versiona y puede crecer.

| Código | Significado |
|---|---|
| `invalid_signature` | La firma no es válida. |
| `invalid_format` | El mensaje o el dato no tiene el formato esperado. |
| `not_found` | El dato no existe o no se ha encontrado. |
| `unsupported_version` | La versión pedida no está soportada (sección 8). |
| `quota_exceeded` | Se ha superado la cuota diaria de la entidad ([la red, 10](../framework/network.md)). |
| `pow_required` | El mediador pide una prueba de trabajo; el error lleva el `challenge` y la dificultad ([la red, 10](../framework/network.md)). |
| `mailbox_full` | El buzón ha alcanzado su tamaño o número máximo de mensajes pendientes ([la red, 10](../framework/network.md)). |
| `rate_limited` | Demasiadas peticiones en poco tiempo. |
| `mailbox_full` | El buzón ha alcanzado su capacidad. |
| `clock_skew` | La hora se desvía más de lo permitido ([la red, 6.2.3](../framework/network.md)). |
| `form_version_inactive` | La versión del formulario no es la vigente ([protocolos](../protocols/index.md)). |
| `nonce_invalid` | El código de un solo uso ya se usó o ha caducado. |
| `relay_full` | El Relay Node ya atiende tantos nodos como declara ([nodo, 6.8](../node/index.md)). |
| `credential_revoked` | La credencial está revocada. |
| `token_not_for_holder` | El token no pertenece a quien lo presenta. |
| `request_rejected` | La entidad rechaza la solicitud; MAY incluir un motivo. |
| `unauthorized` | No hay una sesión de consola válida para la operación pedida. |
| `outdated_version` | Ya hay una versión más reciente de ese dato ([la red, 1.2](../framework/network.md)). |

## 10. Consola de entidad y nodo de entidad

La consola no guarda estado ([cliente](../client/index.md)): no guarda claves ni datos y trabaja a través de la **interfaz de gestión** que ofrece todo nodo de entidad.

1. **Encontrar los nodos.** La consola resuelve el did:keri de la entidad, lee en su configuración qué nodos tiene vinculados y obtiene sus direcciones del directorio de nodos ([la red, 8.1](../framework/network.md)). A un nodo detrás de un Relay Node se llega en la dirección que le da el relay ([la red, 6.3](../framework/network.md)). Un nodo que aún no está vinculado se encuentra por el AID de su **código de vinculación** ([registros, 7](../framework/registries.md)), que su operador da a quien crea la entidad o añade el nodo.
2. **Inicio de sesión.** El QR de inicio de sesión lleva la clave de sesión efímera de la consola y un **buzón temporal**, que la consola pide a un Mediator Node elegido al azar y abandona al terminar la sesión. La wallet entrega ahí la presentación de la credencial de gestor ([protocolos](../protocols/index.md)).
3. **Sesión.** La consola presenta esa presentación al nodo de entidad, que MUST comprobarla (firma de la entidad, no revocada, `nonce`, audiencia) y abre una sesión ligada a la clave de sesión de la consola. Cada petición de la consola MUST ir firmada con esa clave. En el **modo de recuperación** de la consola ([cliente](../client/index.md)) no hay presentación: el nodo MUST aceptar en esa sesión solo una rotación de recuperación válida en el KEL de la entidad. **Vincular un nodo.** Para vincular un nodo que aún no lo está (en el **modo de creación**, o un nodo nuevo para una entidad existente), la consola presenta además el código de vinculación del nodo, que es el consentimiento de su operador; en el modo de creación es lo único que presenta. El nodo MUST aceptar cada código una sola vez y solo mientras no esté vinculado a ninguna entidad ([la red, 6.4](../framework/network.md)). Si la entidad exige aprobación para abrir sesiones ([cliente](../client/index.md)), el nodo solo abre la sesión cuando llega esa aprobación, y si no, responde `request_rejected`.
4. **Transporte.** HTTPS para las peticiones y WebSocket sobre TLS para los cambios en vivo, con cada petición firmada y cada cuerpo cifrado de extremo a extremo con el perfil híbrido, de modo que ni un Relay Node ni nada que termine TLS pueda leerlos ni alterarlos (10.1).
5. **Qué permite.** Leer los datos de la entidad y **preparar** operaciones. El nodo MUST NOT ejecutar una operación que requiera aprobación hasta tener las firmas de los gestores, que pide a sus wallets ([protocolos](../protocols/index.md)).
6. **Rutas.** Las rutas de gestión cuelgan de `/1.0/manage/` (10.2) y **no** tienen acceso público: sin una sesión válida el nodo responde `unauthorized`.
7. **Varios nodos.** La consola MAY usar cualquiera de los nodos vinculados de la entidad que responda; si uno no responde, prueba con otro. Cómo se coordinan los nodos entre sí es interno de la entidad ([la red, 6.4.1](../framework/network.md)).

### 10.1. Canal de gestión

El canal solo usa HTTP, JOSE y HTTP Message Signatures; no añade criptografía propia.

1. **Clave de gestión del nodo.** Todo nodo MUST generar en su primer arranque una clave de cifrado híbrida ML-KEM-768 + P-256 (`ALM-MLKEM768-P256`, [criptografía, 3](../cryptography/index.md)) y publicarla en su ficha como `management_key` ([la red, 8.1](../framework/network.md)). Es como una consola llega a un nodo, también a uno que aún no está vinculado a ninguna entidad. No depende de ninguna entidad y se rota con una versión nueva de la ficha.
2. **Claves de la consola.** En cada sesión la consola genera dos claves efímeras, que solo guarda en memoria: la **clave de sesión** (ES256), que es la del QR de inicio de sesión, firma cada petición y se escribe como `did:key`; y la **clave de respuesta** (`ALM-MLKEM768-P256`), para la que el nodo cifra sus respuestas ([inventario de claves](../cryptography/keys.md)).
3. **Cuerpos cifrados.** El cuerpo de cada petición y de cada respuesta es un JWE en serialización compacta, con `alg` `ALM-MLKEM768-P256`, `enc` `A256GCM` y tipo de medio `application/jose`: las peticiones se cifran para la clave de gestión del nodo y las respuestas para la clave de respuesta de la consola. El texto en claro es JSON.
4. **Peticiones firmadas.** Cada petición va firmada con la clave de sesión con HTTP Message Signatures ([RFC 9421](https://www.rfc-editor.org/rfc/rfc9421)) y el algoritmo `ecdsa-p256-sha256`. La firma cubre al menos `@method`, `@target-uri` y `content-digest` ([RFC 9530](https://www.rfc-editor.org/rfc/rfc9530), sobre el cuerpo cifrado), y lleva los parámetros `created`, `nonce` y `keyid` (el `did:key` de la clave de sesión). El nodo MUST rechazar, con `invalid_signature`, una firma cuyo `created` difiera de su reloj en más de 5 minutos o cuyo `nonce` ya haya visto en esa sesión.
5. **Cambios en vivo.** `GET /1.0/manage/events` abre un WebSocket; la petición de apertura va firmada como cualquier otra. Cada mensaje que el nodo envía por él es un JWE para la clave de respuesta con un cambio, que solo lo señala: `{"kind": "operation", "id", "state"}` para una operación de la sesión que cambia de estado, `{"kind": "request", "id"}` para una solicitud recibida o actualizada y `{"kind": "record", "id"}` para un registro nuevo o publicado. La consola lee el resto con las rutas de 10.2 e ignora los tipos que no conoce. Cuentan también los cambios que llegan al nodo desde los demás nodos de la entidad. Un socket por sesión: uno nuevo cierra el anterior, y se cierra cuando termina la sesión.
6. **Errores.** Problem Details ([RFC 9457](https://www.rfc-editor.org/rfc/rfc9457)) con los códigos de la sección 9. Antes de que haya sesión, el error viaja en claro y solo lleva el código; dentro de una sesión va cifrado como cualquier otra respuesta.

### 10.2. Rutas de gestión

Cuelgan de la URL de lectura del nodo, como las rutas de lectura (sección 6).

| Ruta | Qué hace |
|---|---|
| `POST /1.0/manage/sessions` | Abre una sesión (abajo). Es la única ruta de gestión que no necesita sesión. |
| `DELETE /1.0/manage/sessions/current` | Termina la sesión. |
| `GET /1.0/manage/entity` | El estado de la entidad: su KEL, su configuración vigente y sus gestores. |
| `GET /1.0/manage/{collection}` | Lee el almacén de la entidad, paginado con `?after=<id>`. Colecciones: `requests` (solicitudes recibidas y su estado), `relationships`, `credentials` (las credenciales que emitió, los permisos de token que concedió y los tokens que tiene, cada uno con su `kind`), `forms`, `records` (sus registros de actividad con sus recibos) y `audit` (la auditoría interna). Cada elemento lleva su id, su estado y el objeto original (el mensaje DIDComm, la SD-JWT VC, el JWS del registro…). |
| `POST /1.0/manage/operations` | Prepara una operación de 10.3. El nodo responde con su id y, si necesita aprobación, envía los mensajes `approval-request` ([protocolos](../protocols/index.md)). |
| `GET /1.0/manage/operations/{id}` | El estado de una operación: `pending`, `done`, `rejected`, `expired` o `failed` (aprobada, pero su ejecución falló), con las aprobaciones recibidas y, en una operación que lo produce, su resultado (`result`). |
| `POST /1.0/manage/operations/{id}/approvals` | Entrega un `approval` ([protocolos](../protocols/index.md)) que reenvía la consola, como `{"approval": …}`. Solo en los modos `create` y `recover`, en los que el gestor fundador o el nuevo aún no tiene relación con la entidad: la consola pasa el `approval-request` a la wallet por el canal de la sesión ([protocolos](../protocols/index.md), inicio de sesión en la consola) y reenvía la respuesta. En modo `recover` el cuerpo lleva además `backup_signature`: la firma indexada de la clave de respaldo sobre la rotación de recuperación, en CESR. |
| `GET /1.0/manage/events` | WebSocket de cambios en vivo (10.1). |

**Apertura de sesión.** El cuerpo de `POST /1.0/manage/sessions` lleva `mode` (`manager`, `create` o `recover`), las claves públicas `session_key` y `reply_key` y:

- en modo `manager`, `presentations` (las presentaciones de la credencial de gestor que entregó la wallet, punto 2 de esta sección, una por entidad elegida) y `nonce` (el del QR de inicio de sesión). El nodo usa la presentación que emitió su propia entidad y MUST comprobar: la firma de la entidad con su clave `#issuing-n`, el tipo `urn:almena:vct:manager:1`, que no esté revocada y un Key Binding JWT con el `did:key` de la clave de sesión como `aud`, el `nonce` del cuerpo y un `iat` a no más de 5 minutos de su reloj. Cada `nonce` abre una sola sesión. El `manager_key` de la credencial MUST ser una clave actual del KEL o, tras una rotación normal, la clave a la que se comprometió su `next_digest`. Si el flujo de aprobación tiene una regla `session.open` (10.3), el nodo envía el `approval-request` y abre la sesión solo cuando se cumple esa regla: mientras tanto responde `202` con `"state": "pending"` y `"operation"` (el id de la operación `session.open`), y la sesión solo puede leer esa operación (`GET /1.0/manage/operations/{id}`) o cerrarse; cualquier otra ruta responde `request_rejected`. Si la operación se rechaza o caduca, la sesión se cierra. Abrir y cerrar una sesión van al registro interno de auditoría;
- en modo `create`, y para vincular un nodo nuevo, el `binding_code` del nodo;
- en modo `recover`, nada más. El nodo solo la abre si el KEL de la entidad a la que está vinculado se compromete con una clave de respaldo. La sesión solo puede leer `GET /1.0/manage/entity`, preparar `kel.recover`, leer esa operación, entregar su aprobación y terminar; cualquier otra ruta, el almacén de la entidad incluido, responde `request_rejected`.

El nodo MUST comprobar que la `session_key` del cuerpo es la clave que firma la petición. Responde `{"session": <id>, "entity": <did:keri o null>, "expires": <hora UTC>}`: el id de la sesión, la entidad (si ya la hay) y la caducidad por inactividad, que cada petición de la sesión aplaza.

**Lectura de una colección.** `GET /1.0/manage/{collection}` responde `{"items": [...], "next": <id o null>}`. Cada elemento es `{"id", "state", "object", "time"}`; el nodo decide el tamaño de página, y `?after=<next>` pide la siguiente; `next` es `null` en la última.

### 10.3. Operaciones de gestión

El `type` de `POST /1.0/manage/operations` y lo que lleva su `content`. El mismo código va en el `approval-request` que reciben los gestores ([protocolos, gestión de entidades](../protocols/index.md)). Qué operaciones necesitan aprobación, y de quién, depende del flujo de aprobación de la entidad, guardado en su configuración; `config.update`, `kel.rotate`, `kel.recover`, `manager.remove` y `entity.create` son eventos del KEL y siempre necesitan el umbral del KEL ([cliente, Aprobaciones](../client/index.md)).

En lo que publica ([la red, 6.4.3](../framework/network.md)), el nodo escribe él mismo `type`, `entity`, `time` y `version`: la versión es la anterior más uno, por entrada de directorio, por código de formulario y por `vct`. El `content` trae el resto del documento. Publicar un formulario pone su `{code, hash}` en la entrada de directorio y publicar un incidente añade su hash a `incidents`. Hasta que la entidad tiene entrada de directorio (`directory.update`), el nodo responde `request_rejected` a `form.publish`, `form.withdraw` e `incident.publish`.

| Código | Operación | `content` |
|---|---|---|
| `directory.update` | Publica una versión nueva de la entrada de directorio de la entidad ([la red, 6.4.3](../framework/network.md)). | `legal_name`, `trade_name` (opcional), `country`, `sector`, `domain`, `languages` y `tokens` (opcional). El nodo mantiene `forms`, `trust` e `incidents`. |
| `form.publish` | Publica una versión nueva de un formulario. | El documento del formulario, sin la firma. |
| `form.withdraw` | Quita un formulario de la ficha del directorio. | El código del formulario. |
| `vct.publish` | Publica una versión de los metadatos de un tipo de credencial. | Los metadatos. |
| `request.respond` | Responde a una solicitud de un titular. | `{thid, response, claims, exp, reason}`: el hilo de una solicitud en estado `pending` y la respuesta, `issue` (con `claims`, los datos de la credencial, y un `exp` opcional, en segundos desde 1970 UTC), `result` o `reject` (con un `reason` opcional). `issue` necesita un formulario con `receives`. Antes de que una solicitud llegue a `pending`, el nodo ya ha respondido por su cuenta: el `presentation-request` con el nonce si faltaban presentaciones, los errores de protocolo, la verificación de las presentaciones (firma del emisor, Key Binding JWT con el nonce y la entidad como `aud`, caducidad, revocación y los `vct` que pide la DCQL) y el `ack`. El resultado lleva `thid` y `state` (`issued`, `accepted` o `rejected`) y, con `issue`, `issuance`. |
| `counter.contact` | Inicia un intercambio en el mostrador. | `{link, form}`: el enlace `almena://contact` escaneado, sin caducar, y el hash de un formulario activo de la entidad. El resultado lleva `thid`, el hilo en el que responde la wallet. |
| `credential.revoke` | Revoca una credencial o un permiso de token. | La referencia a la emisión o al permiso, y un motivo opcional. |
| `token.redeem` | Cobra con un token que tiene la entidad ([protocolos, Token de autorización](../protocols/index.md)). | `{token, amount: {value, currency}, concept}`: el id del token en `credentials`, el importe como cadena decimal con su moneda ISO 4217, y el concepto. El nodo envía el `token-redeem` al banco; el resultado lleva `thid`, y la respuesta del banco aparece en el token en `credentials`. |
| `manager.invite` | Crea una invitación de gestor. | Un nombre o rol opcional; una vez aprobada, el nodo devuelve el enlace `almena://invite` en el resultado de la operación (`result`, `{link}`), con un código de un solo uso que caduca a los 7 días. Cuando llega el `request` del invitado con `code`, `key` y `next`, el nodo prepara la rotación que añade esa clave (`kel.rotate`, protocolos). |
| `manager.remove` | Quita a un gestor. | La clave del gestor en el KEL. |
| `config.update` | Versión nueva de la configuración de la entidad. | `mediators` (AIDs de Mediator Nodes), `approvals` (las reglas nuevas), `bind` y/o `unbind`. `bind` es `{node, code}`: el AID de un nodo y el código de vinculación que dio su operador; el nodo de entidad pide a ese nodo, por el canal entre nodos de la entidad ([nodo, 6.7](../node/index.md)), que acepte el código y genere sus claves de uso diario, y añade el nodo y sus claves a `nodes` y `keys` (cada clave con el siguiente `n` libre de su uso). `unbind` es el AID de un nodo vinculado, que sale de `nodes` con sus claves; la entidad MUST conservar al menos un nodo vinculado. El nodo se vincula cuando se ve en la configuración en vigor, y se desvincula cuando una versión más reciente lo deja fuera. El nodo prepara la versión nueva y el evento de interacción que la sella, y los envía juntos como en `entity.create` (`content.configuration` y `event`); los gestores firman con sus claves actuales hasta cumplir `kt`. |
| `kel.rotate` | Rotación KERI (gestores o clave de respaldo). | El cambio: claves que se quitan, claves que se añaden (con el digest de su clave siguiente) y el `kt` nuevo, y opcionalmente `backup`: el digest de una clave de respaldo nueva, que sustituye a la actual, o `null`, que la quita. Sin `backup` la clave de respaldo actual sigue en reserva. El evento nuevo deja fuera de `k` la clave de respaldo usada que una recuperación dejó con peso `"0"`. Se aprueba en dos rondas (protocolos, mensajes de gestión). |
| `kel.recover` | Rotación de recuperación con la clave de respaldo (solo en modo `recover`). | `backup_key` (la clave pública de la hoja de respaldo, en CESR, cuyo digest MUST ser el último de las claves siguientes del KEL), `remove` (claves de gestor vigentes que se quitan, quizá ninguna), `manager_key` (la clave del gestor nuevo, en CESR), `next_digest` (el compromiso con su clave siguiente) y `backup_digest` (el compromiso con una clave de respaldo nueva). El nodo prepara la rotación: `k` lleva los gestores que se mantienen, después el gestor nuevo y después, la última, la clave de respaldo; `kt` es `"1"` para cada gestor y `"0"` para la clave de respaldo, así que la hoja usada no firma nada más y cualquier gestor lo cumple (M = 1); `n` lleva los digests siguientes de los gestores y, el último, el digest de respaldo nuevo, con `nt` `"1"` para cada uno. Responde como en `entity.create`, con el `approval-request` para el gestor nuevo. La clave de respaldo sola cumple el `nt` anterior y la firma del gestor nuevo el `kt` nuevo: la consola reenvía el `approval` con `backup_signature` (10.2). Al publicar el evento, el nodo revoca las credenciales de gestor de las claves quitadas. |
| `entity.create` | Alta de la entidad (solo en modo `create`). | `mediators` (los AID de los Mediator Nodes asignados), `manager_key` (la clave del gestor fundador, en CESR), `next_digest` (el compromiso de su clave siguiente) y `backup_digest` (el compromiso de la clave de respaldo). El nodo genera sus claves de uso diario, toma el `endpoint_sig` de cada mediador de su ficha de nodo y prepara el evento de inicio (`kt` `"1"`, `nt` `["1", "1"]` sobre la clave siguiente y la de respaldo), la primera configuración y el evento de interacción que la sella ([cliente, alta de una entidad](../client/index.md)). Responde `{"operation", "state": "pending", "approval_request"}`: el `approval-request` cuyo `content` lleva además `configuration` (el documento que se sella) y cuyo `event` lleva los dos eventos en un único flujo CESR. Cuando llega el `approval` (10.2), publica el KEL y la configuración y se vincula a la entidad. |
| `incident.publish` | Publica un aviso de incidente y, con `reissue`, da copias nuevas a los titulares. | El aviso ([incidentes, 6](../framework/incidents.md)) y, opcionalmente, `reissue` (`true`), que no forma parte del aviso. Con `reissue`, cuando la red confirma el aviso, el nodo envía un `incident-notice` a cada titular de credenciales o tokens en vigor firmados con alguna de las `keys` del aviso ([protocolos](../protocols/index.md); [incidentes, 2](../framework/incidents.md)). |
| `session.open` | Abre una sesión de la consola en modo `manager` (solo como regla de aprobación; el nodo la prepara al pedirse la sesión, 10.2). | `manager_key` (la clave del gestor que inicia sesión, como en el KEL) y `session` (el `did:key` de la clave de sesión). |

## 11. Consideraciones de seguridad y privacidad

- **Contenido.** El nodo no puede leer los mensajes (cifrado de extremo a extremo).
- **Metadatos en el mediador de la persona.** Ve cuándo y cuánto se usa cada buzón, y la dirección IP de la wallet. No ve el contenido, pero sí qué buzones recoge la misma wallet, así que podría enlazar las relaciones que aloja. Para limitarlo, la persona aloja cada relación en uno solo de sus 3 mediadores, elegido al azar ([la red, 6.1](../framework/network.md)).
- **Varias relaciones en un mismo nodo mediador.** Un nodo mediador puede servir a varias entidades. Si la wallet recoge los buzones de dos relaciones desde la misma IP y a la vez, ese nodo podría deducir que los dos did:peer son de la misma persona. Son metadatos de red, que F2 pide mitigar donde sale barato ([principios, F2](../framework/principles.md)). Por eso la wallet MUST usar una **conexión separada por buzón** y SHOULD NOT sincronizar en el tiempo la recogida de buzones distintos (por ejemplo, con retrasos aleatorios). El anonimato frente a la red (por ejemplo, con un relé de red) queda fuera de la v2026-12-beta.
- **Lectura de la red.** El nodo consultado sabe qué DIDs de entidad se consultan. La wallet SHOULD repartir las consultas entre nodos o usar caché para no revelar con qué entidades se relaciona.
- **Push.** Una URL de push opaca y distinta por relación impide que dos entidades correlacionen a la persona por ella. El servicio de push sí sabe que esa wallet tiene varias relaciones y cuándo recibe mensajes, pero no con quién ni qué. Esa confianza la deposita la persona al elegir la wallet.
- **Ordenador cuántico.** El contenido de los mensajes usa cifrado híbrido, así que guardarlo ahora no permite descifrarlo después. Las excepciones son el primer mensaje en el mostrador, la presentación del inicio de sesión y el canal de la sesión de los modos de creación y de recuperación de la consola, que no llevan nada secreto ([criptografía](../cryptography/index.md)).
- **Consola.** No guarda nada tras la sesión, así que un ordenador perdido o compartido no expone claves ni datos de la entidad. Lo que se puede hacer en nombre de la entidad está limitado por las aprobaciones, que se firman siempre en las wallets de los gestores.
- **Marca de la wallet.** La URL de push solo la conocen los mediadores de la persona, no las entidades. Revela qué servicio de push, y por tanto qué marca de wallet, usa la persona. Es un metadato menor; se puede mitigar con un dominio neutro o un servicio de push compartido entre varias wallets.

## 12. Preguntas abiertas

Ninguna por ahora.
