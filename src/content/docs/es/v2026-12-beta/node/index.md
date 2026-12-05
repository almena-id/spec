---
title: "Especificación del nodo"
sidebar:
  order: 0
  label: "Especificación"
---

Requisitos que debe cumplir un nodo conforme. No depende de nada en `client/`.

Este documento **reúne en forma de requisitos** lo ya decidido en [la red](../framework/network.md), la [interfaz](../interface/index.md) y [conformidad](../framework/conformance.md). El motivo de cada decisión está en esos documentos; aquí solo se dice qué debe hacer un nodo. Incluye también el **protocolo entre nodos** (sección 6), porque solo lo implementan nodos.

## 1. Qué es un nodo conforme

Un nodo conforme:

1. Cumple **todas** las funcionalidades del *nodo base* (sección 2).
2. MAY activar **una sola** funcionalidad complementaria: Mediator, Archive, Push o Relay (sección 3). MUST NOT activar más de una.
3. MAY configurarse además como *nodo de entidad* (sección 4), con independencia de lo anterior.
4. Implementa el protocolo entre nodos (sección 6) y las rutas de lectura de la interfaz.

## 2. Nodo base (Almena Node)

### 2.1. Identidad

1. En su primer arranque, el nodo MUST generar su clave y su identidad: un **AID de KERI transferible** ([la red, 6.2](../framework/network.md)).
2. MUST conservar esa identidad entre arranques y MAY rotar su clave sin cambiar de identificador.
3. Su identificador de red (*PeerId*) sale de su propia clave de libp2p, una clave **ECDSA P-256** que el nodo MUST generar en su primer arranque y guardar con su identidad, separada de la clave del AID. MUST estar ligado a su AID con una asociación **de firma cruzada**, que publica en su ficha (2.3): la ficha, firmada por el AID, lleva el PeerId, y lleva además `peer_sig`, un JWS firmado con la clave del PeerId sobre el AID y el PeerId ([la red, 8.1](../framework/network.md)). Esa clave no rota: sustituirla da un PeerId nuevo. El PeerId es su posición en la DHT: si cambia, vuelve a empezar el periodo de entrada ([la red, 1.1.1 y 6.2](../framework/network.md)).
4. **Recuperación con los mismos ficheros de identidad** ([la red, 6.2.1](../framework/network.md)): antes de operar, el nodo MUST leer de la red el último latido de esa identidad (6.1), a través de varios nodos, y comprobar que tiene más de **T** de antigüedad (5.1). Si está activa, MUST NOT arrancar. Si un nodo ve latidos más recientes firmados con su propia identidad, MUST detenerse. Tras una recuperación SHOULD rotar la clave.

### 2.2. Reloj

1. El nodo MUST sincronizar su reloj con **NTS** contra al menos **3 fuentes independientes**, con el objetivo de estar a menos de **100 ms** de la hora real ([la red, 6.2.3](../framework/network.md)).
2. MUST calcular su desviación respecto a la **mediana de al menos 5 vecinos**, a partir de la hora firmada de sus latidos.
3. Si se aleja más de **1 s** de esa mediana, MUST dejar de escribir registros y de custodiar hasta volver al margen durante varios latidos seguidos.
4. MUST tratar la hora de cada registro nuevo como dice [la red, 6.2.3](../framework/network.md): dentro del margen, registro normal; anterior, **registro tardío**, que se acepta aunque falten registros anteriores y se marca como tardío en el acuse; posterior, se rechaza. Las copias de otros custodios no se vuelven a comprobar.

### 2.3. Latidos y ficha

1. Un nodo activo MUST emitir un **latido** firmado con un contador creciente y su hora **cada minuto**, publicarlo en los custodios de su nombre y enviarlo a los vecinos que miden su reloj (6.1).
2. MUST publicar en la DHT su **ficha** firmada (PeerId; disco y subida que aporta; dirección y URL de lectura, una de cada por relay si está tras relays; clave de gestión ([interfaz, 10.1](../interface/index.md)); funcionalidad complementaria si la tiene y, en un Mediator Node, su URL DIDComm y su clave de cifrado; fecha de entrada; e implementación y versión a título informativo) y renovarla antes de que caduque a las **24 h** ([la red, 8.1](../framework/network.md)).
3. Para darse de baja SHOULD publicar una **ficha de baja** firmada.
4. Durante el **periodo de entrada** (7 días, contados desde los acuses de sus custodios, [la red, 6.2.2](../framework/network.md)) funciona, pero no es custodio ni mediador.

### 2.4. DHT y consultas

1. El nodo MUST participar en la DHT con **libp2p** y **Kademlia**, bajo el identificador de protocolo `/almena/kad/1.0.0` ([la red, 1.1.1](../framework/network.md), [registros, 2](../framework/registries.md)). Localiza cada dato por su hash o, si cambia, por su nombre ([la red, 1.2](../framework/network.md)). MUST guardar una copia local completa del directorio de nodos, al día gracias al tema de gossipsub `/almena/nodes/1.0.0` ([la red, 8.1](../framework/network.md)).
2. MUST responder a cualquier consulta de la red: si no tiene el dato, lo localiza, lo trae y lo sirve. MAY guardarlo en caché un máximo de **24 h**.
3. MUST verificar por hash y firma todo lo que recibe, venga de un custodio, de una caché o de una wallet, y MUST rechazar lo que no sea válido ([conformidad, capa 1](../framework/conformance.md)).

### 2.5. Acceso público de lectura (gateway)

1. El nodo MUST ofrecer las **rutas de lectura** de la [interfaz, 6](../interface/index.md), incluida `GET /1.0/info` ([interfaz, 8](../interface/index.md)), y su única ruta de escritura, `POST /1.0/records`, para publicar un registro de actividad, directamente o, si está tras relays, en la dirección que le da cada relay ([la red, 6.3](../framework/network.md)).
2. Un nodo expuesto directamente SHOULD usar su propio dominio y certificado TLS.
3. Una búsqueda en el directorio de entidades la resuelve un Archive Node; los demás nodos MUST reenviarla por HTTPS a un Archive Node elegido al azar del directorio, y responder `not_found` si no hay ninguno ([interfaz, 6](../interface/index.md)).
4. Las auditorías internas de las entidades y los buzones MUST NOT tener ruta pública.

### 2.6. Custodia

1. El nodo MUST aceptar la custodia que le asigne la red: es custodio de un dato si está entre los **k** nodos elegibles más cercanos a su hash (en lo que cambia, a su nombre, como el AID de un KEL, [la red, 1.2](../framework/network.md)), saltando los de una misma red o detrás del mismo relay y los nodos de entidad de la propia entidad. Calcula la elegibilidad solo con datos públicos y firmados, como todos los nodos ([la red, 4](../framework/network.md)).
2. MUST aportar los **mínimos** de la v2026-12-beta: 10 GB de disco, 2 Mbps de subida y 95 % de disponibilidad ([la red, 5.1](../framework/network.md)), y declarar en su ficha el disco y la subida que aporta (2.3).
3. Si uno de los k custodios de un dato lleva **1 hora sin latidos** y él es el siguiente más cercano, MUST copiarlo de los demás (**re-replicación**). Cada hora MUST además recalcular los k custodios de cada dato que guarda y enviarlo a cualquier nodo elegible que haya entrado en ese conjunto; si él mismo sale del conjunto, conserva su copia hasta que el nuevo custodio la acuse ([la red, 4](../framework/network.md)).
4. MUST responder a los **retos de almacenamiento** (6.5).
5. Antes de guardar un registro de actividad nuevo MUST comprobar su firma con la clave de registro que daba la configuración de la entidad cuando se firmó (no solo la vigente, [la red, 6.4.2](../framework/network.md)), la continuidad de su cadena de hashes (un registro tardío se acepta aunque falte el anterior, 2.2), su hora (2.2) y la cuota de la entidad (2.8). Si falla algo, MUST rechazarlo.
6. En cada KEL que custodie MUST aplicar la regla de **primera versión vista** (*first-seen*) de KERI: guardar la primera versión que vea de cada evento y no sustituirla, salvo con una rotación de recuperación, como permite KERI. Si llega otra versión firmada por la entidad para la misma posición, MUST guardarla también como prueba de **duplicidad** y servirla con el KEL ([la red, 1.2](../framework/network.md)). Como custodio de una posición de registro, MUST guardar cada registro distinto firmado por la entidad para esa posición, comprobar que su `node` y su `seq` son los del nombre, y servirlos todos ([la red, 7.1](../framework/network.md)).
7. MUST NOT ofrecer ninguna operación de borrado o modificación de registros ([la red, 7.3](../framework/network.md)). Solo borra datos caducados, que MUST NOT guardar, replicar ni servir ([la red, 1.1.1](../framework/network.md)).
8. **Validación por tipo.** Antes de guardar un dato MUST comprobar, además de su hash o su nombre, lo que exige su tipo, según esta tabla ([registros, 6](../framework/registries.md); los formatos están en [la red, 6.4.2, 6.4.3 y 7.1.2](../framework/network.md)). Si falla algo, MUST rechazarlo (6.4).

| Tipo | Lo firma | Además comprueba |
|---|---|---|
| KEL | Los gestores de la entidad | Las reglas de KERI y la primera versión vista (punto 6). |
| `entity-config` | Sellado en el KEL con M de N | Que su hash es el del sello ([la red, 6.4.2](../framework/network.md)). |
| `directory-entry`, `form`, `vct-metadata`, `status-list`, `incident` | La clave de emisión de la entidad, la que daba su configuración cuando se firmó | En los datos localizados por nombre, que el nombre corresponde a quien firma y que el `version` (en `status-list`, el `iat`) es mayor que el que guarda ([la red, 1.2](../framework/network.md)). |
| `record` | La clave de registro de la entidad | El punto 5. |
| `trust-credential` | Almena Trust | Que su sujeto es la entidad del nombre. |
| `node-entry` | El AID del nodo | Que el nombre es ese AID, que el `version` es mayor que el que guarda y que `peer_sig` es válida para el PeerId que lleva. |
| `heartbeat` | El AID del nodo | Que el nombre es ese AID, que el `counter` es mayor que el que guarda y que su `time` no se adelanta a su propio reloj más que el margen (la red, 5.1). |
| `evidence` | El nodo que la genera | Que los mensajes firmados que lleva demuestran lo que dice (6.6). |

9. **Antigüedad y evidencias de un nodo.** Por cada ficha de nodo que custodia, MUST guardar su acuse de la primera versión que recibió con ese PeerId y las evidencias sobre ese nodo (6.6), y servirlos con la ficha ([la red, 6.2.2 y 8.1](../framework/network.md)).

### 2.7. Vigilancia entre nodos

1. El nodo MUST vigilar a sus vecinos en reloj, disponibilidad, custodia y funcionalidad declarada. MUST generar una **evidencia firmada** solo cuando tenga una prueba que cualquiera pueda comprobar (6.6); lo que solo observa él afecta solo a sus propias elecciones y, si un custodio no responde, le hace guardar su propia copia ([conformidad, capa 3](../framework/conformance.md)).
2. MUST aplicar a esas evidencias la misma regla de consecuencias que el resto: anotar, y ante reincidencia excluir de custodia y mediación durante un tiempo creciente ([conformidad, 3](../framework/conformance.md)).
3. Donde puede elegir (relays, gateways), SHOULD preferir a los nodos cuya ficha declara una implementación con credencial de conformidad, pero MUST NOT rechazar a los demás ([conformidad, 3](../framework/conformance.md)). Los mediadores se asignan al azar y los custodios son siempre los k más cercanos.

### 2.8. Límites

1. MUST aplicar las **cuotas por entidad y día** (publicaciones y espacio) y rechazar lo que las supere con el error `quota_exceeded` ([la red, 10](../framework/network.md)). Los valores se fijarán con pruebas de rendimiento.

### 2.9. Indicadores de salud

1. El nodo SHOULD ofrecer a su operador **indicadores de salud**, de forma local (en la máquina del propio nodo, por ejemplo con su línea de comandos o su interfaz de terminal). MUST NOT salir a la red: no forman parte de los latidos, de las fichas ni de ningún otro mensaje entre nodos, y las rutas de lectura no los sirven.
2. SHOULD dar, en lo que le corresponda:
   - **Nodo:** versión, tiempo activo, funciones activas, ficha publicada y cuándo caduca, periodo de entrada (acuses de antigüedad de los custodios, 6.2) y evidencias contra el nodo o su exclusión (2.7).
   - **Reloj:** desfase respecto a NTS y fuentes NTS que coinciden, desfase respecto a la mediana de los vecinos y cuántos se midieron (2.2).
   - **Conectividad:** conexiones abiertas, tiempo de ida y vuelta a los vecinos y, detrás de relays, los relays en los que está registrado (3.4).
   - **Latidos:** cuándo emitió el último y cuántos custodios lo acusaron (2.3).
   - **Custodia:** datos y bytes custodiados frente al disco declarado, disco libre, publicaciones aceptadas y rechazadas (también por cuota, 2.8), datos servidos, y retos de almacenamiento respondidos y sin responder (6.5).
   - **Pasarela:** peticiones por minuto, proporción de errores del cliente y del servidor, y tiempo de respuesta (2.5).
   - **La red vista por el nodo:** nodos con ficha vigente, elegibles, en periodo de entrada, con evidencias y excluidos; nodos por función complementaria; redes distintas entre ellos ([la red, 6.2.1](../framework/network.md)) y la proporción de la mayor; vecinos que responden; dispersión de los relojes de los vecinos.
   - **Por cada función activa:** para un Mediator Node, buzones frente a su límite, mensajes en espera y sus bytes, buzones cerca de sus límites, mensajes recibidos y entregados, retos de prueba de trabajo y avisos push enviados y fallidos (3.1); para un Relay Node, nodos registrados frente a su capacidad, peticiones reenviadas y registros rechazados por estar lleno (3.4); para un Push Node, registros y notificaciones enviadas, fallidas y eliminadas (3.3); para un Archive Node, la última vuelta de inventario, los datos descargados y las búsquedas servidas (3.2); para un nodo de entidad, la entidad y la versión de su configuración, sus nodos vinculados que están vivos, cuánto va atrasada la coordinación con cada uno, mensajes sin atender y aún en el buzón, operaciones esperando aprobación, registros que la red aún no ha acusado, el último anclaje de la auditoría, cuándo caducan las listas de revocación, sesiones de consola y mediadores alcanzables (4, [la red, 6.4.1 y 7](../framework/network.md)).
3. SHOULD resumirlos en un **estado**: correcto, atención o fallo, con sus motivos. Una regla falla cuando el nodo deja de cumplir lo que pide esta especificación (por ejemplo, el reloj se desvió, 2.2; la ficha no está publicada; un latido sin acuses; menos disco del declarado, 2.6; está excluido), y avisa cuando se acerca (por ejemplo, la mitad del margen del reloj, menos de cinco vecinos o menos de k/2 acuses). Los umbrales exactos y la forma de mostrar los indicadores quedan a cargo de la implementación.

## 3. Funcionalidades complementarias

### 3.1. Mediator Node

1. Aloja buzones DIDComm de personas y entidades y ofrece lo descrito en la [interfaz, 2 a 5 y 7](../interface/index.md): Coordinate Mediation 3.0, Message Pickup 3.0, HTTPS (MUST) y WebSocket sobre TLS (SHOULD).
2. Es **solo transporte**: MUST NOT procesar, transformar ni conservar los mensajes fuera del buzón ([la red, 6.0](../framework/network.md)).
3. MUST conservar un mensaje no recogido al menos **30 días** y borrarlo al confirmarse su recepción.
4. Si tiene una URL de push para un buzón, SHOULD enviar un aviso **vacío** a esa URL al llegar un mensaje, como máximo uno por minuto y buzón, firmado al estilo VAPID ([interfaz, 7](../interface/index.md)). MUST NOT conocer el token del sistema operativo.
5. SHOULD exponerse directamente y no detrás de un relay.
6. MUST respetar el tope de buzones por nodo (por fijar con pruebas de rendimiento).

### 3.2. Archive Node

1. Guarda una **copia completa** de todo lo público de la red que no ha caducado y construye sobre ella el índice de búsqueda ([la red, 6](../framework/network.md)). La obtiene del inventario de los demás nodos (6.9).
2. MUST NOT guardar buzones ni nada privado.
3. MUST actuar como **watcher**: aplica la regla de primera versión vista de 2.6 a los KEL que guarda y, si encuentra dos versiones distintas firmadas por la entidad de un mismo evento del KEL o de una misma posición de una cadena de registros, guarda las dos como prueba de **duplicidad** y las sirve ([la red, 7.3](../framework/network.md)).

### 3.3. Push Node

1. Avisa a las wallets de su publicador cuando un mediador se lo pide ([interfaz, 7](../interface/index.md)). Solo él conoce el token del sistema operativo.
2. Ofrece las rutas de registro de la [interfaz, 7.2](../interface/index.md) en su URL de lectura y comprueba cada aviso como dice la [interfaz, 7.1](../interface/index.md).

### 3.4. Relay Node

1. Reenvía el tráfico entre los nodos que no pueden exponerse y sus pares, sin poder leerlo: ese tráfico MUST ir cifrado de extremo a extremo ([la red, 6.3](../framework/network.md)).
2. MUST tener dominio y certificado TLS propios, y reenviar a cada nodo al que atiende, por la conexión que ese nodo mantiene abierta, las peticiones a `https://<su dominio>/n/<AID del nodo>/`.
3. Indica en su ficha cuántos nodos puede atender.
4. Un nodo que dependa de relays SHOULD usar **dos**, elegidos al azar y en redes distintas, y publica en su ficha la dirección que le da cada uno ([la red, 8.1](../framework/network.md)).
5. Entre nodos actúa como relay de **Circuit Relay v2** de libp2p; registra cada nodo con `relay-register` (6.8) y responde `relay_full` cuando ya atiende `capacity` nodos.
6. Reenvía cada petición HTTPS a `/n/<AID>/…`, con su ruta completa, por un stream de libp2p `/almena/relay-http/1.0.0` hacia el nodo, como HTTP/1.1 (WebSocket incluido), y añade una cabecera `Forwarded` ([RFC 7239](https://www.rfc-editor.org/rfc/rfc7239)) con la dirección del cliente (`for`), `proto=https` y su `host`. Responde `404` `not_found` para un nodo al que no atiende y `502` cuando el nodo no responde.

## 4. Nodo de entidad

Un papel adicional de un nodo, autorizado por la entidad con M de N en su configuración ([la red, 6.4.2](../framework/network.md)) y revocable. Toda entidad tiene al menos uno ([la red, 6.4](../framework/network.md)).

1. Recoge los mensajes de la entidad de sus buzones, los descifra y los guarda en el **almacén de la entidad**, que puede ser él mismo o al que accede. Es la única vía a ese almacén. Nada de ello va a la red.
2. MUST mantener las claves y los datos de la entidad separados de los que usa en la red.
3. Genera y guarda las claves de **cifrado, emisión y registros** de la entidad, y la clave con la que actúa como holder, en un **almacenamiento protegido de claves** (un módulo de seguridad hardware o equivalente). La clave de cifrado es una clave híbrida ML-KEM-768 + P-256; las claves de firma SHOULD ser compuestas ML-DSA-65 + ES256 ([criptografía](../cryptography/index.md)). MUST NOT guardar las claves de rotación de los gestores ([inventario de claves](../cryptography/keys.md)).
4. Escribe los registros de actividad de la entidad y su **auditoría interna**, y publica el **anclaje** de la auditoría cada 24 h y tras cada cambio en el KEL ([la red, 7](../framework/network.md)).
5. Guarda las credenciales de la entidad cuando actúa como holder ([protocolos](../protocols/index.md)).
6. Ofrece la **interfaz de gestión** a la consola de entidad: comprueba el inicio de sesión de la consola, abre sesiones, prepara operaciones, pide a los gestores sus aprobaciones y ejecuta la operación cuando se alcanza el umbral ([interfaz, 10](../interface/index.md)).
7. Solo acepta vincularse a una entidad con el consentimiento de su operador, dado con un **código de vinculación** de un solo uso que genera para su operador ([interfaz, 10](../interface/index.md)), y MUST NOT estar vinculado a más de una entidad ([la red, 6.4](../framework/network.md)).
8. **Varios nodos de entidad** ([la red, 6.4.1](../framework/network.md)): cada uno tiene su propia clave de cifrado; no se borra un mensaje del buzón hasta que esté en el almacén de la entidad; cómo se coordinan entre ellos queda a cargo de la implementación, por un canal cifrado de extremo a extremo separado de la red.
9. La red no premia ni penaliza a un nodo por ser nodo de entidad.

## 5. Parámetros

Los valores de la v2026-12-beta están en [la red, 5.1](../framework/network.md). Son provisionales hasta las pruebas de rendimiento.

## 6. Protocolo entre nodos

Mensajes que intercambian los nodos. Todos van firmados con la clave del nodo que los emite.

**Formato.** Cada mensaje es **JSON firmado como JWS** (con el `kid` de [la red, 1.1](../framework/network.md)), igual que las credenciales y DIDComm, y viaja por **libp2p** con un protocolo de petición y respuesta por cada tipo de mensaje (6.1 a 6.6), cuyo identificador es `/almena/node/1.0/<mensaje>` ([registros, 2](../framework/registries.md)). Si las pruebas de rendimiento lo piden, se MAY pasar más adelante a CBOR sin cambiar el contenido.

**Cifrado.** El canal entre nodos SHOULD usar un acuerdo de claves híbrido (ML-KEM-768 con X25519 o P-256). El canal entre nodos de la misma entidad (6.7) lleva datos privados, así que MUST ser híbrido, con ML-KEM-768 y P-256 ([criptografía, 3](../cryptography/index.md)).

**Cabecera común.** Todo mensaje es un JWS cuyo contenido lleva estos campos:

| Campo | Contenido |
|---|---|
| `type` | `urn:almena:msg:node:1.0:<mensaje>` ([registros, 2](../framework/registries.md)). Incluye la versión. |
| `id` | Identificador único del mensaje. |
| `from` | AID del nodo emisor, cuya clave firma el JWS. |
| `created_time` | Hora de emisión, en segundos desde 1970 UTC. |
| `body` | Los campos de cada mensaje, en la tabla siguiente. |

| Mensaje | Campos de `body` |
|---|---|
| `heartbeat` (6.1) | `heartbeat`: el latido tal como se publica (6.1). |
| `entry` (6.2) | `entry`: la ficha del nodo o su baja, tal como se publica ([la red, 8.1](../framework/network.md)). |
| `get` (6.3) | `key`: el hash o el nombre del dato, o `urn:almena:nodes:1` para el directorio de nodos ([la red, 8.1](../framework/network.md)). |
| `data` (6.3) | `key`, `data` (el dato tal como se publicó) y `acks` (los acuses de los custodios, 6.4). En una ficha de nodo, también `evidence`: las evidencias sobre ese nodo que guarda el custodio (6.6, 2.6.9). En un KEL con duplicidad, también `duplicity`: las otras versiones vistas, cada una como flujo CESR desde el primer evento que difiere (2.6.6). |
| `publish` (6.4) | `key` y `data`. |
| `publish-ack` (6.4) | `key`, `hash` (el hash del dato acusado, la versión que guarda), en una ficha de nodo `peer_id` (el PeerId de esa ficha, la red 8.1) y, en un registro que llega pasado el margen, `late`. El custodio es `from` y la hora es `created_time`. |
| `publish-reject` (6.4) | `key` y `reason` (un código de error, [interfaz, 9](../interface/index.md)). |
| `challenge` (6.5) | `key` (el hash o el nombre del dato, como en la custodia), `hash` (en un dato localizado por nombre, el hash de la versión que espera el retador) y `nonce` (32 bytes aleatorios, en base64url). |
| `challenge-response` (6.5) | `key`, `nonce`, `hash` (el hash de la versión del dato que guarda) y `proof`: el SHA-256 del nonce seguido de los bytes de esa versión, en base64url. |
| `evidence` (6.6) | `node` (AID del nodo afectado), `kind` (`custody` o `duplicity`) y `proof` (los mensajes firmados). |
| `relay-register` (6.8) | `kel`: el KEL del nodo, como flujo CESR. |
| `relay-registered` (6.8) | `address` (la dirección de circuito que le da el relay) y `read_url` (`https://<dominio del relay>/n/<AID>`). |
| `inventory` (6.9) | `after`: opcional, el `next` de la página anterior. |
| `inventory-list` (6.9) | `items`: hasta 1000 `{key, hash}` de los datos que custodia, ordenados por `key`, y `next` cuando hay más. |
| `error` | `re` (el `id` de la petición a la que responde) y `code` (un código de error, [interfaz, 9](../interface/index.md)). |

**Respuestas.** Cada protocolo es una petición y su respuesta: `get` se responde con `data`, `publish` con `publish-ack` o `publish-reject`, `challenge` con `challenge-response` `relay-register` con `relay-registered` e `inventory` con `inventory-list`. `heartbeat`, `entry` y `evidence` no esperan contenido: su respuesta está vacía (cero bytes). Cualquier petición que no se pueda atender se responde con `error`, por ejemplo un `get` de un dato que nadie tiene, con `not_found`, o un mensaje cuya firma no se verifica, con `invalid_signature`. Los datos de la red son públicos, así que un nodo MAY atender un `get` sin comprobar antes la firma de quien lo pide, por ejemplo mientras aún no tiene su KEL. Cuando la clave de un `get` es un AID, `data` es ese KEL como flujo CESR: cada evento seguido de sus firmas indexadas (un grupo `-A`).

### 6.1. Latido

Es un JWS firmado por el nodo, cuya carga es `{"type": "urn:almena:data:heartbeat:1", "aid": <su AID>, "counter": <entero creciente>, "time": <RFC 3339 en UTC, con milisegundos>}`. Sirve para la disponibilidad, la recuperación de identidad (2.1) y la vigilancia del reloj (2.2).

1. **Publicación.** El nodo lo publica con `publish` (6.4) como dato localizado por nombre, `urn:almena:data:heartbeat:1:<AID>`. Sus custodios guardan solo el de `counter` más alto y, como cualquier dato, lo sirven a quien lo pida con `get` (6.3).
2. **Lectura.** Quien necesita saber si un nodo está activo (re-replicación, 2.6; recuperación de una identidad, 2.1; elegibilidad de custodios, [la red, 4](../framework/network.md)) lee su último latido con `get` y usa su `time`.
3. **Reloj.** El nodo también lo envía en un mensaje `heartbeat` a los vecinos con los que mide su reloj (2.2), que comparan su `time` con el suyo.

### 6.2. Ficha y baja

La ficha del directorio de nodos (2.3) y la ficha de baja. Se publican en la DHT.

### 6.3. Consulta y obtención

Localizar un dato en la DHT por su hash o su nombre ([la red, 1.2](../framework/network.md)) y traerlo de un custodio o de una caché.

### 6.4. Publicación y custodia

Entrega de un dato a sus k custodios. Cada custodio lo valida (2.6) y responde con un **acuse firmado** o un rechazo con su motivo. La entrega lleva el hash del dato y el propio dato; el acuse lleva el AID del custodio, el hash, la hora y, en un registro de actividad que llega pasado el margen, la marca de **tardío** (2.2). El custodio guarda su acuse junto al dato y lo devuelve siempre que sirve el dato; en la re-replicación, los acuses viajan con la copia.

### 6.5. Reto de almacenamiento

Una vez al día, un vecino elegido al azar envía a cada custodio un **nonce** aleatorio para un dato que custodia. El custodio responde con el **SHA-256 del nonce seguido del dato**, que solo puede calcular si guarda el dato entero. El vecino obtiene el dato por su hash de otro custodio o de una caché y calcula el mismo valor. Si coincide, queda una constancia firmada. Si no, el vecino genera una evidencia (6.6), que cualquiera que tenga el dato puede comprobar, y se re-replica el dato. Si no responde, no es una prueba para otros: el vecino guarda su propia copia del dato ([la red, 9](../framework/network.md)). Para un dato que cambia, el reto nombra la versión que espera el retador (`hash`) y la respuesta indica qué versión usó el custodio. Si el custodio tiene una versión válida más reciente, responde con ella; si la tiene el retador, se la envía al custodio, y no hay evidencia. **Regla de evidencia:** una respuesta solo es evidencia `custody` si su `proof` no cuadra con los bytes de la versión cuyo `hash` firmó el propio custodio en esa respuesta; cualquiera que obtenga esa versión puede comprobarlo, así que un retador no puede fabricarla.

```mermaid title="Reto de almacenamiento y re-replicación"
sequenceDiagram
    %% kinds: V=base C=base N=base
    participant V as Vecino (al azar)
    participant C as Custodio
    participant N as Siguiente nodo más cercano
    Note over V,C: Una vez al día
    V->>C: Reto: dato + nonce aleatorio
    alt Respuesta correcta
        C->>V: SHA-256(nonce + dato)
        V->>V: Lo calcula con el dato obtenido de otro custodio
        V-->>C: Acuse firmado
    else Respuesta incorrecta
        V->>V: Genera una evidencia firmada (6.6)
        V->>N: Evidencia
        N->>N: Copia el dato de los demás custodios
    else Sin respuesta
        V->>V: Lo anota (no es una prueba para otros)
        V->>V: Guarda su propia copia del dato
    end
    Note over C,N: También si un custodio pasa 1 h sin latidos
```

### 6.6. Evidencia de incumplimiento

Prueba sobre un nodo concreto que cualquiera puede comprobar. Hay dos tipos: `custody`, una respuesta firmada falsa a un reto de almacenamiento (6.5), y `duplicity`, dos mensajes firmados por el nodo que se contradicen (por ejemplo, dos fichas distintas con el mismo `version`, o dos latidos con el mismo contador). Lleva el AID del nodo afectado, el tipo y los mensajes firmados que lo demuestran. Se publica a los custodios de la ficha de ese nodo, que la sirven con la ficha ([la red, 8.1](../framework/network.md)), y se difunde por el tema del directorio de nodos. Como dato, es un JWS firmado por el nodo que la genera, cuyo contenido es `{"type": "urn:almena:data:evidence:1", "aid": <AID de quien la genera>, "node": <AID del nodo afectado>, "kind", "proof", "time": <RFC 3339 en UTC>}`. `proof` es una lista: en `duplicity`, los dos JWS firmados por el nodo que se contradicen; en `custody`, el `challenge-response` del custodio y el dato tal como se publicó cuyo `hash` firmó en él, para que cualquiera pueda recalcular la prueba. La falta de respuesta no es una evidencia (2.7).

### 6.7. Entre nodos de una misma entidad

Su contenido queda a cargo de la implementación (sección 4). Van por un canal cifrado de extremo a extremo, separado de la red, con acuerdo de claves híbrido.

### 6.8. Registro en un relay

Un nodo tras relays ([la red, 6.3](../framework/network.md)) hace primero una reserva en el relay con Circuit Relay v2 de libp2p y después le envía `relay-register` con su KEL, para que funcione antes de que el nodo tenga ficha en el directorio. El relay comprueba el KEL, que el mensaje va firmado con su clave actual y que el par de libp2p es el PeerId del nodo; responde `relay-registered`, o `error` con `relay_full` cuando ya atiende tantos nodos como su `capacity`. El registro dura mientras el nodo mantenga abierta su conexión con el relay.

### 6.9. Inventario

Un Archive Node (3.2) construye su copia completa pidiendo a cada nodo del directorio, al menos cada hora, el inventario de lo que custodia con `inventory`, página a página, y descargando con `get` (6.3) cada clave o versión que no tiene. Todo nodo MUST responder a `inventory`. Lo que descarga el Archive Node se comprueba como cualquier dato (2.6) y conserva los acuses de sus custodios.

## 7. Consideraciones de seguridad y privacidad

- **Lo que ve un custodio:** solo información pública, firmada y sin datos personales. Puede retenerla pero no falsificarla; lo mitigan las k copias, las cachés y los Archive Nodes.
- **Lo que ve un mediador:** mensajes cifrados, y cuándo y cuánto se usa cada buzón y desde qué dirección IP ([interfaz, 11](../interface/index.md)). Por eso una persona reparte sus relaciones entre sus 3 mediadores.
- **Lo que ve un relay:** con quién se comunica el nodo y cuánto tráfico mueve, y lo que se lee a través de él, que es público. Nunca el contenido del tráfico cifrado de extremo a extremo ([la red, 6.3](../framework/network.md)).
- **Nodo de entidad:** es el único que tiene datos descifrados, y solo de su entidad. Su seguridad es responsabilidad de la entidad (P10).
- **Identidades múltiples:** se frenan con el periodo de entrada, la custodia demostrada y la diversidad por red ([la red, 6.2.2](../framework/network.md)).

## 8. Preguntas abiertas

Ninguna por ahora.
