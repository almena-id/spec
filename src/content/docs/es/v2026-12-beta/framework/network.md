---
title: "La red"
sidebar:
  order: 4
---

Qué es la red de Almena, qué información contiene y cómo se garantiza que esa información sobreviva aunque desaparezcan nodos o entidades.

## 1. Disponible desde cualquier nodo, persistida en algunos

Hay que distinguir dos propiedades:

- **Disponibilidad.** La información de la red MUST poder **consultarse desde cualquier nodo**. Quien pregunta a un nodo no necesita saber dónde está guardado el dato.
- **Persistencia.** La información **no se guarda en todos los nodos**, sino en un subconjunto de **nodos custodios**. Un nodo que no custodia una información sabe localizarla y obtenerla de quien la custodia.

### 1.1. Modelo de referencia: direccionamiento por contenido

Almena adopta el **modelo** de redes como **IPFS**, pero sobre **su propia red**: no usa la red IPFS pública ni ninguna otra red o servicio externo (principio de autosuficiencia, ver [visión](vision.md)).

- Cada pieza de información se identifica por **su contenido** (un hash), no por el nodo donde está. Así cualquiera puede comprobar que lo recibido es lo que pidió.
- Cuando se pide algo a un nodo que no lo tiene, el nodo lo **localiza, lo trae y lo sirve**, y puede conservar una copia temporal (caché).

Almena añade lo que IPFS no garantiza por sí sola:

- **Persistencia obligatoria.** En IPFS un contenido desaparece si nadie lo fija (*pinning*). En Almena, la custodia en un mínimo de nodos ajenos es obligatoria hasta que el dato caduca (sección 3 y 1.1.1), y los custodios los asigna la red (sección 4). Los grados superiores de persistencia previstos para el futuro (sección 5) cumplirían un papel parecido a los servicios de pinning o a Filecoin, pero acreditados con una credencial verificable.
- **Información que cambia.** IPFS está pensada para contenido inmutable, pero un DID document se actualiza y los registros de trazabilidad crecen. Almena resuelve esto como se describe en 1.2.

**Formato y hash.** Cada dato de la red es un **JWS** en serialización compacta, firmado por quien lo publica, con su tipo en el contenido ([registros, 6](registries.md)). Hay dos excepciones: el KEL, que mantiene el formato KERI, y la configuración de la entidad, que es JSON serializado con JCS (RFC 8785) y sellado en el KEL (6.4.2). El **hash** de un dato es el SHA-256 de sus bytes tal como se publican, escrito como lo hace KERI: en CESR, con el código `I` (44 caracteres). Ese hash es su dirección en la red, y cada registro lo usa para citar el anterior (7.1.2). Hay un vector de prueba en el [ejemplo de pago con token](../protocols/example-token.md).

**Firmado por un nodo.** Los datos y mensajes que un nodo firma con la clave de su AID ([nodo, 2.1](../node/index.md)) usan `alg` `ES256` y llevan en la cabecera el `kid` `<AID>#<s>`, donde `<s>` es el número de secuencia, en hexadecimal en minúsculas y sin ceros a la izquierda, del evento de establecimiento del KEL que fijó la clave de firma (`0` para la incepción). Quien verifica toma esa clave del KEL del nodo, así que lo firmado antes de una rotación se sigue verificando después; un `kid` que no nombra un evento de establecimiento del KEL es una firma no válida.

### 1.1.1. Política de replicación

Ningún nodo está obligado a guardar toda la información de la red, para que la carga de cada nodo no crezca con el tamaño de la red:

- **k custodios por dato.** Cada pieza de información se guarda en **k custodios**, asignados según la sección 4. k es el mínimo del grado básico de persistencia (sección 5); los grados superiores lo aumentan.
- **Localización con una tabla de hash distribuida (DHT).** Cada nodo conoce solo una parte de la red y sabe a qué nodos reenviar una petición. Localizar un dato cuesta pocos saltos aunque la red tenga muchos nodos.
- **Cualquier nodo responde.** Si no tiene el dato, lo localiza en la DHT, lo trae y lo sirve. MAY conservarlo en **caché** un tiempo limitado. Así los datos más consultados se reparten solos y los poco consultados no ocupan espacio de más.
- **Quien recibe verifica.** Todo dato se verifica por hash y por firma, venga de un custodio o de una caché.
- **Caducidad por tipo.** Cada tipo de dato tiene una caducidad ([registros, 6](registries.md)), contada desde su hora (en un registro de actividad, su `time`). Una vez pasada, los nodos MUST NOT guardar, replicar ni servir ese dato, tampoco los Archive Nodes, y MAY borrarlo. Así la red no crece para siempre. La caducidad solo limita las copias de la red: no puede quitar una copia privada, y la privacidad no depende de ella sino de la sal (7.4).
- **Pila.** Los nodos MUST usar **libp2p** para el transporte y su DHT **Kademlia**, con identificadores de protocolo propios de Almena, para que la red nunca se mezcle con la red IPFS pública ([registros, 2](registries.md)). **Transporte:** todo nodo MUST aceptar conexiones por **QUIC v1** y por **TCP** con **TLS 1.3** (el saludo TLS de libp2p) y **yamux**, y en ambos el acuerdo de claves SHOULD ser el híbrido `X25519MLKEM768` ([criptografía, 3](../cryptography/index.md)); un nodo MUST NOT ofrecer Noise ni conexiones sin cifrar. Las direcciones de un nodo en su ficha (8.1) son *multiaddrs* de libp2p. El identificador de red de cada nodo (*PeerId*) MUST estar ligado a su identidad KERI (6.2): el nodo firma con su AID la asociación con su PeerId, de modo que nadie puede suplantarlo en la DHT. El PeerId es también su **posición en la DHT** (sección 4).
- **Búsqueda por texto.** Una DHT localiza datos por su identificador, no por su contenido. Las búsquedas (por ejemplo, en el directorio de entidades) las resuelven los **Almena Archive Node** (sección 6).

El **directorio público de entidades** es el primer caso de esta política: cada entrada es un dato firmado por la entidad (su did:keri, nombre, sector, formularios y un enlace a su credencial de Almena Trust), guardado en k custodios y localizable desde cualquier nodo.

**Entrada del directorio de entidades.** Firmada por la entidad, contiene: su did:keri; su nombre legal y, opcionalmente, un nombre comercial; su país (ISO 3166-1) y su sector (clasificación ISIC de la ONU, que es global); su dominio web; los idiomas en los que atiende; sus formularios (por cada uno, su código y el hash de su versión activa); el enlace a su credencial de Almena Trust, si la tiene; `incidents`, los hashes de red de todos sus avisos de incidente ([incidentes, 6](incidents.md)), una lista que solo crece; y la fecha de publicación. Los buzones no van en la entrada, porque ya están en la configuración de la entidad (6.4.2). Su formato está en 6.4.3.

### 1.2. Información mutable

- **Identidad de las entidades: KEL de KERI** (ver [visión, 5.2](vision.md)). El estado vigente de las claves de una entidad lo da su **registro de eventos de claves** (KEL): una cadena firmada de eventos (creación, rotaciones, interacciones) que cualquiera puede verificar desde el primero. Lleva las claves de los gestores; los nodos de entidad, las claves de uso diario y los mediadores van en su **configuración**, anclada en el KEL con un sello (6.4.2).
  - **Sin testigos.** Almena no usa testigos de KERI (umbral de testigos 0). El KEL se guarda como cualquier otro dato, en los **k custodios de su AID** (sección 4), que firman un acuse por cada evento que reciben ([nodo, 6.4](../node/index.md)).
  - **Custodios y Archive Nodes como watchers.** Aplican la regla de **primera versión vista** (*first-seen*) de KERI: guardan la primera versión que ven de cada evento y no la sustituyen, salvo con una rotación de recuperación, como permite KERI. Si llega otra versión firmada por la entidad para la misma posición, la guardan también como prueba de **duplicidad** (dos versiones distintas de la misma historia) y la sirven con el KEL.
- **Registros de trazabilidad: cadena append-only enlazada por hash.** Cada registro está firmado y contiene el hash del registro anterior de la misma cadena. Así no se puede alterar ni eliminar un registro intermedio sin romper la cadena, y cualquiera puede comprobar su integridad. Solo se pueden añadir registros, nunca modificarlos. Su contenido se describe en la sección 7.

**Datos localizados por nombre.** Lo que no cambia se localiza por su hash (1.1). Lo que cambia se localiza por un **nombre**, que es el mismo en todas sus versiones, y sus custodios son los k nodos más cercanos a ese nombre (sección 4):

| Dato | Nombre |
|---|---|
| KEL | El AID de la entidad. |
| Entrada del directorio de entidades (1.1.1) | `urn:almena:data:directory-entry:1:<AID>` |
| Ficha de un nodo (8.1) | `urn:almena:data:node-entry:1:<AID del nodo>` |
| Último latido de un nodo (6.2) | `urn:almena:data:heartbeat:1:<AID del nodo>` |
| Posición de un registro de actividad en su cadena (7.1) | `urn:almena:data:record-pos:1:<AID de la entidad>:<AID del nodo de entidad>:<seq>` |
| Lista de revocación | `urn:almena:data:status-list:1:<AID del emisor>:<número>`, que es el `status.uri` de cada credencial |
| Metadatos de un tipo de credencial | `urn:almena:data:vct-metadata:1:<vct>` |
| Credencial de Almena Trust | `urn:almena:data:trust-credential:1:<AID de la entidad>` |

- **Vale la versión más reciente.** Cada versión de un dato localizado por nombre lleva un número creciente, `version`, dentro de lo firmado (una lista de revocación usa su `iat`, y un latido su `counter`). Los custodios guardan solo la más alta, y quien lee rechaza una versión más baja que otra que ya haya visto. El KEL sigue sus propias reglas (arriba).
- **Las posiciones de registro lo guardan todo.** Los custodios de una posición de registro no guardan solo el más reciente: guardan cada registro distinto firmado por la entidad para esa posición, además de guardar cada uno por su hash. Dos de ellos son la prueba de una duplicidad (7.3).
- **Todo lo demás no cambia nunca:** formularios, configuraciones de entidad, registros, avisos de incidente y evidencias. Una versión nueva es un dato nuevo, con otro hash.

> La caché de un nodo no lo convierte en custodio: una copia en caché puede desaparecer en cualquier momento; solo la custodia asignada cuenta para la persistencia.

## 2. Qué información contiene la red

- Los KEL de las entidades (su identidad y las claves de sus gestores, sección 1.2) y sus **configuraciones** (nodos de entidad, claves de uso diario y mediadores, 6.4.2).
- Los registros de trazabilidad de las operaciones firmadas.
- Las verificaciones emitidas por Almena Trust (y futuras entidades de verificación). Se **publican en la red**, ligadas al KEL de la entidad verificada.
- El **directorio público de entidades**, desde el que los holders encuentran a las entidades e inician una relación ([interfaz, 3.1](../interface/index.md)).
- El directorio de nodos (sección 8).
- Las **listas de revocación** (*Token Status List*) de los emisores, firmadas con su clave de emisión.
- Los **formularios** publicados por las entidades.
- Los **metadatos de los tipos de credencial** (`vct`), publicados por las entidades y por Almena ([visión, 5.2](vision.md)).
- Las **evidencias de incumplimiento** sobre los nodos (8.1) y los **avisos de incidente** de las entidades ([incidentes, 6](incidents.md)).

Nunca contiene datos personales (ver [visión](vision.md)).

## 3. La trazabilidad no depende de la infraestructura de la entidad

Los registros de una entidad **MUST NOT** depender de los nodos que opera esa entidad ni de su mediador. Si uno de esos nodos desaparece, o la propia entidad deja de existir, su información y su trazabilidad MUST seguir disponibles en la red hasta que caduquen (1.1.1), porque deben poder usarse en una auditoría o en una petición de información.

Por eso la información de una entidad MUST persistirse en nodos **ajenos** a ella.

## 4. Asignación de custodios

**La entidad no elige qué nodos custodian su información.** Si pudiera elegirlos, podría pedirles que borrasen registros.

En la v2026-12-beta los custodios se asignan con la **DHT**, sin sorteo ni épocas.

- **Los k más cercanos.** Los custodios de un dato son los **k nodos** (5.1) cuyo **PeerId** está más cerca de la clave del dato según la distancia de Kademlia, tal como la calcula libp2p (1.1.1). La clave es el texto, en UTF-8, de su hash o, en lo que cambia, de su nombre (1.2). Como el hash depende del contenido, la entidad no elige dónde se guarda. Un KEL, que crece con cada evento, se localiza por su AID en lugar de por su hash (1.2).
- **Una lista para todos.** La elegibilidad se calcula solo con datos públicos y firmados, para que dos nodos con el mismo directorio de nodos calculen los mismos custodios. Un nodo es elegible si su ficha está vigente (8.1), ha terminado su periodo de entrada según los acuses de sus custodios (6.2.2), su ficha declara al menos los mínimos (5.1) y no está excluido por evidencias que cualquiera puede comprobar (8.1). Nunca un nodo de entidad de la propia entidad (6.4).
- **Red pequeña.** Si hay menos de k nodos elegibles, por ejemplo en una red recién creada, los elegibles se completan hasta k con los nodos aún en su periodo de entrada que tengan una ficha vigente y declaren los mínimos, del más antiguo al más reciente según el primer acuse de su ficha (6.2.2). La misma regla se aplica a la asignación de mediadores (6.1). Se calcula con datos públicos, así que todos los nodos obtienen la misma lista, y deja de aplicarse sola en cuanto hay k nodos elegibles.
- **Diversidad.** Al recorrer los más cercanos, se salta un nodo si ya hay otro custodio en su misma red, es decir, en el mismo rango de direcciones según las direcciones de sus fichas (5.1), o detrás del mismo relay (6.3). Si no hay k nodos en redes distintas, los más cercanos de los saltados completan los que faltan.
- **Re-replicación.** Si un custodio lleva 1 hora sin emitir latidos (5.1), según su último latido en la red (6.2), el siguiente nodo más cercano copia el dato desde los demás custodios. Así siempre hay k copias. Cada nodo lo juzga con lo que observa él mismo; si dos nodos lo ven distinto, como mucho hay una copia de más, que no hace daño.
- **Nodos nuevos más cercanos.** Cada hora, cada custodio recalcula los k custodios de cada dato que guarda. Si un nodo elegible ha entrado en ese conjunto, por ejemplo porque acaba de terminar su periodo de entrada, el custodio MUST enviarle el dato. El custodio que sale del conjunto conserva su copia hasta tener el acuse firmado del nuevo custodio (6.2.2) y entonces MAY borrarla. Un nodo que recibe datos así los comprueba como si fueran una publicación nueva ([nodo, 2.6](../node/index.md)).
- **Por qué basta.** Los datos van firmados, así que un custodio no puede falsificarlos; como mucho podría retenerlos. Eso se mitiga con las k copias, las cachés (1.1.1) y los Archive Nodes (6).
- **Futuro (fuera de la v2026-12-beta).** Asignación por azar verificable con una semilla pública por época y rotación periódica de custodios, para que ni siquiera generando muchas identidades de nodo se pueda acercar uno a datos concretos.

```mermaid title="Cómo se eligen los k custodios de un dato"
flowchart LR
    D["Se publica un dato (su hash H)"] --> N["Siguiente nodo elegible más cercano a H (distancia Kademlia), saltando los de la misma red o relay que un custodio ya elegido y los nodos de la entidad que publica"]
    N --> K["Pasa a ser custodio. ¿Hay ya k? (k = 5)"]
    K -- "no" --> N
    K -- "sí" --> END["Hecho. Si uno pasa 1 h sin latidos, el siguiente más cercano copia el dato"]
```

## 5. Grados de persistencia

- Existe un **grado básico** obligatorio: toda información de la red se replica en un **mínimo** de nodos custodios ajenos.
- **Futuro (fuera de la v2026-12-beta):** grados superiores (más custodios, más reparto, más disponibilidad), que una entidad podría contratar.
- Cada grado superior se acredita con una **credencial verificable sobre la entidad**, que la entidad puede presentar a sus usuarios como señal de mayor confianza.
- Si la entidad deja de tenerlo, pierde inmediatamente esa credencial, y su información vuelve al grado básico. Nunca baja del básico.

Los grados superiores se definirán cuando entren en el alcance (futuro).

### 5.1. Valores iniciales de la v2026-12-beta

Son valores **provisionales**: se validarán con pruebas de rendimiento y se podrán ajustar sin cambiar el resto de la especificación.

| Parámetro | Valor |
|---|---|
| **k** (custodios por dato en el grado básico) | 5 |
| Duración máxima de una **caché** (1.1.1) | 24 h |
| Disco mínimo de un nodo para custodia | 10 GB |
| Ancho de banda mínimo de subida | 2 Mbps |
| Disponibilidad mínima, medida por la vigilancia entre nodos | 95 % |
| Archive Node | Sin mínimo fijo; debe poder guardar la copia completa. |
| Latido de un nodo (6.2) | Cada minuto |
| Tiempo sin latidos para re-replicar los datos de un custodio (4) | 1 h |
| Tiempo T sin latidos para retomar una identidad (6.2.1) | 24 h |
| Periodo de entrada de un nodo nuevo (6.2.2) | 7 días |
| Misma red, para la diversidad de custodios (4) | Mismo rango IPv4 /16 o IPv6 /32 |
| Margen de hora al publicar un registro (6.2.3) | 5 s |
| Tope de buzones por Mediator Node | Por fijar con pruebas de rendimiento |
| did:keri de Almena Trust (6.4.3) | Se distribuye con la lista de arranque (8) |

## 6. El nodo y sus funcionalidades complementarias

**Nodo y entidad están desacoplados**. Un nodo es la forma de aportar recursos a la red.

Todo nodo tiene las **funcionalidades del nodo base**. Además, MAY activar **una** de las **funcionalidades complementarias** de la tabla: Mediator, Archive, Push o Relay (también llamadas *tipos* de nodo). Un nodo MUST NOT activar más de una.

Aparte, un nodo MAY configurarse como **nodo de entidad** (6.4). Es independiente de lo anterior: tiene que ver con dar persistencia a una entidad, no con lo que su operador aporta a la red.

| Funcionalidad | Qué hace, además de lo del nodo base | Recursos que aporta |
|---|---|---|
| **Almena Node** (base) | Identidad propia y latidos (6.2), participación en la DHT, respuesta a consultas (sección 1), **acceso público de lectura** a la red (*gateway*, sección 8) y **custodia** de la información que la red le asigna (secciones 3 a 5). | Disco mínimo, ancho de banda y disponibilidad. |
| **Almena Mediator Node** | Aloja los buzones DIDComm de personas y entidades. Solo transporte: no procesa ni guarda nada fuera del buzón (6.0, [interfaz](../interface/index.md)). | Buzones alojados, ancho de banda y disponibilidad. |
| **Almena Archive Node** | Guarda una **copia completa** de la información de la red que no ha caducado (1.1.1) y construye sobre ella un **índice de búsqueda** (por ejemplo, del directorio de entidades, sección 1.1.1). Sirve de red de seguridad si se pierden los k custodios de un dato y de fuente de sincronización para nodos nuevos. | Disco, cómputo, ancho de banda y disponibilidad. |
| **Almena Push Node** | Avisa a las wallets de un publicador (opcional, [interfaz, 7](../interface/index.md)). | Avisos enviados. |
| **Almena Relay Node** | Da salida a Internet a nodos que no pueden exponerse directamente (por ejemplo, detrás de NAT o de un cortafuegos), reenviando su tráfico y dando a cada uno una dirección bajo su propio dominio (6.3). | Dominio con certificado, ancho de banda y disponibilidad. |

- **Todo nodo es un Almena Node.** Todo nodo MUST ofrecer la disponibilidad de la sección 1, MUST ofrecer acceso público de lectura (sección 8), directamente o a través de un Relay Node, y MUST aceptar la **custodia** que le asigne la red. Por eso todo nodo MUST aportar un **mínimo de recursos** (sección 5.1).
- **Una sola funcionalidad complementaria por nodo.** Quien quiera aportar varias despliega varios nodos, cada uno con su identidad.
- **Archive Node.** Es voluntario: cualquiera MAY desplegarlo (sección 9). Así la red no depende de un solo operador para estar completa. Los **buzones** MUST NOT formar parte del archivo: sus mensajes son temporales y viven solo en el Mediator Node. **Contenido:** todo lo público de la red: KELs, configuraciones de entidades, directorio de entidades, credenciales de Almena Trust, formularios, listas de revocación, registros de actividad y fichas de nodos. Nunca buzones, nada privado ni datos caducados (1.1.1). En la v2026-12-beta se guarda completo, sin fragmentar.
- **Búsquedas.** Un Archive Node no puede falsificar resultados, porque cada entrada va firmada, pero sí podría omitir alguna. Por eso quien busca SHOULD consultar a varios.
- Un Mediator Node puede alojar buzones de muchas personas y entidades, hasta su tope (5.1).

```mermaid title="Funciones del nodo: nodo base, como mucho una función complementaria y la opción de nodo de entidad"
flowchart TB
    base["Almena Node (base)<br/>identidad, latidos, DHT,<br/>pasarela, custodia"]:::base
    subgraph one["Como mucho una función complementaria"]
        direction LR
        med["Mediator Node<br/>buzones DIDComm"]:::mediator
        arc["Archive Node<br/>copia completa + índice"]:::archive
        push["Push Node<br/>avisos a wallets"]:::push
        rel["Relay Node<br/>acceso a nodos no expuestos"]:::relay
    end
    ent["Nodo de entidad<br/>(ajuste independiente)"]:::entity
    base --> med
    base --> arc
    base --> push
    base --> rel
    base -.-> ent
```

### 6.0. El mediador es solo transporte

Un Mediator Node es una pieza **solo de transporte**: pone en comunicación a dos partes y nada más.

1. **Qué hace.** Recibe mensajes DIDComm cifrados (*forward*), los deja en el buzón que corresponde y los entrega cuando el destinatario los recoge.
2. **Qué no hace.** No puede leer los mensajes, que van cifrados de extremo a extremo. MUST NOT procesarlos, transformarlos ni aplicar lógica de negocio. MUST NOT conservarlos más allá del buzón: se borran al confirmarse la recepción o al caducar ([interfaz, 4](../interface/index.md)).
3. **Dónde está la lógica.** Toda la lógica (formularios, credenciales, decisiones) está en los extremos: la wallet de la persona y los nodos vinculados y clientes de la entidad (6.4).
4. **Cada uno recibe en lo suyo.** Personas y entidades tienen sus propios mediadores (6.1). Cada parte recibe en sus mediadores y entrega en los del otro.
5. **Persona–entidad y entidad–entidad.** La entidad deja los mensajes para la persona en un mediador de la persona, y la persona los deja para la entidad en uno de la entidad. Entre dos entidades, igual.
6. **Persona–persona.** Queda **fuera de la v2026-12-beta a propósito** ([visión](vision.md)), por alcance. Como las personas ya tienen mediadores, no exigirá cambios en este modelo.

```mermaid title="Cada parte recibe en sus propios mediadores"
sequenceDiagram
    %% kinds: W=wallet MP=mediator ME=mediator EN=entity
    participant W as Wallet de la persona
    participant MP as Mediador de la persona
    participant ME as Mediador de la entidad
    participant EN as Nodo de entidad
    W->>ME: Mensaje cifrado (forward)
    ME->>ME: Lo deja en el buzón de la entidad (no puede leerlo)
    EN->>ME: Recoge sus mensajes
    ME-->>EN: Entrega y borra al confirmarse
    EN->>MP: Respuesta cifrada (forward)
    MP->>MP: La deja en el buzón de la persona para esta relación
    W->>MP: Recoge sus mensajes
    MP-->>W: Entrega y borra al confirmarse
```

### 6.1. Asignación de mediadores

**Cada persona y cada entidad recibe en sus propios mediadores**, que se le asignan al darse de alta.

- **Tres al azar.** En el alta (*onboarding*), la wallet para una persona y la consola para una entidad asignan por defecto **3 Mediator Nodes** elegidos **al azar** de entre todos los del directorio de nodos (sección 8). SHOULD estar en redes distintas. Una wallet creada sin conexión los asigna la primera vez que la tiene ([cliente](../client/index.md)).
- **Sin cambios a voluntad.** En la v2026-12-beta ni la persona ni la entidad pueden elegir cambiar sus mediadores; uno solo se sustituye de forma automática cuando desaparece (ver "Sustitución automática").
- **Cómo se declaran los de una entidad.**
  - Van en la **configuración de la entidad** (6.4.2), que aprueban los gestores con M de N. Para cambiar uno se aprueba una versión nueva; **prevalece la versión vigente**.
  - El nodo mediador firma su propio **endpoint** (la URL de servicio) con su clave de nodo y publica esa firma en su ficha de nodo (`endpoint_sig`, sección 8.1); la entidad la copia en su configuración.
  - Al resolver el did:keri de la entidad, sus mediadores aparecen como servicios **`DIDCommMessaging`** de su DID document (6.4.2).
- **Los de una persona** solo se envían a la otra parte dentro de cada relación (primer mensaje y `mailbox-change`), no en el documento del did:peer:4, para que el identificador sea estable. Nunca se publican en la red.
- **Ninguna entidad ni persona necesita operar un Mediator Node propio.**
- **Comportamiento del emisor.** Si no puede entregar un mensaje porque los mediadores del destinatario no responden, el cliente SHOULD guardarlo, reintentarlo más tarde y avisar de que el destinatario no está disponible.
- **Reparto.** Una entidad usa sus 3 mediadores a la vez. Una persona aloja **cada relación en uno solo** de sus 3, elegido al azar, para que ningún mediador vea más de una parte de sus relaciones (F2).
- **Sustitución automática.** Si uno de los mediadores desaparece, la **wallet** (en una persona) o el **nodo de entidad** (en una entidad) lo sustituye por otro elegido al azar, sin intervención del usuario, y avisa del cambio:
  - en una persona, con un mensaje de **cambio de buzón** a cada entidad afectada, entregado en los mediadores de la entidad;
  - en una entidad, con una versión nueva de su configuración (6.4.2), que prepara el nodo de entidad y aprueban los gestores desde sus wallets.

### 6.2. Identidad de un nodo

- **Identidad propia.** Un nodo tiene su propia identidad: un **AID de KERI transferible**, derivado de la clave pública que el nodo MUST generar en su primer arranque (el AID es el SHA-256 de su evento de creación, [criptografía, 4](../cryptography/index.md)). Es único por construcción y no necesita ningún registro central.
- **Independiente de entidades y personas.** Un nodo se conecta a la red y aporta recursos sin tener configurada ninguna entidad ni ninguna persona.
- **Estable.** El nodo conserva su identidad en cada conexión. Si se borra, el siguiente arranque genera una identidad nueva, y se pierde el historial de la anterior.
- **Rotación.** Como el AID es transferible, el nodo puede rotar su clave sin cambiar de identificador. Su posición en la DHT es su PeerId (sección 4), que no cambia al rotar la clave del AID. Si el nodo cambia de PeerId, lo publica en su ficha y vuelve a empezar su periodo de entrada (6.2.2).
- **Latidos.** Un nodo activo MUST emitir periódicamente un **latido** firmado con un contador creciente. Lo publica en la red como dato localizado por nombre, `urn:almena:data:heartbeat:1:<AID>` (1.2), cuyos custodios guardan solo el más reciente, de modo que cualquier nodo puede leer cuándo estuvo activo un nodo por última vez ([nodo, 6.1](../node/index.md)). La monitorización entre pares lo registra (sección 9).

```mermaid title="Estados de un nodo"
stateDiagram-v2
    direction TB
    [*] --> Nuevo: primer arranque, publica su entrada
    Nuevo --> Elegible: 7 días desde que sus custodios acusaron su ficha
    Elegible --> Desviado: reloj a más de 1 s de la mediana
    Desviado --> Elegible: vuelve al margen
    Elegible --> Callado: deja de emitir latidos
    Callado --> Elegible: vuelve a emitir latidos
    Callado --> Inactivo: no renueva su ficha en 24 h
    Inactivo --> Elegible: vuelve, sin repetir el periodo de entrada
    Inactivo --> [*]: entrada de baja
    note right of Callado: A la hora se re-replican los datos que custodiaba
    note right of Desviado: No escribe registros ni custodia
```

#### 6.2.1. Recuperación por el propietario

Es un **caso excepcional y acotado**: quien tiene los ficheros de identidad de un nodo que ha dejado de funcionar levanta otro con esa identidad (por ejemplo, desde una copia de seguridad), en lugar de generar una nueva. No es un mecanismo de migración ni de alta disponibilidad. Solo vale si la clave de identidad está en software: una clave en hardware no se puede copiar, y si se pierde ese equipo, el nodo empieza con una identidad nueva.

"Propietario" no implica ningún registro: la red no sabe quién opera un nodo, solo reconoce a quien tiene sus ficheros de identidad. Custodiarlos es responsabilidad de quien los tiene; si los pierde y otro los usa, la red no puede distinguirlo.

- Antes de operar, el nodo MUST comprobar con varios nodos que esa identidad no está activa, es decir, que su último latido tiene más de un tiempo **T** de antigüedad. Si está activa, MUST NOT arrancar con ella.
- Si el nodo antiguo vuelve a conectarse y ve latidos más recientes firmados con su identidad, MUST detenerse.
- Si dos copias operan a la vez, la red lo trata como **duplicidad** y suspende la identidad.
- Tras la recuperación SHOULD rotarse la clave.

#### 6.2.2. Frenos contra identidades múltiples (Sybil)

Crear identidades de nodo no cuesta nada, así que la red no confía en el número de identidades, sino en lo que cada una demuestra:

- **Antigüedad.** Un nodo nuevo solo puede ser custodio tras el periodo de entrada (5.1), contado desde los acuses que firmaron los custodios de su ficha al recibir su primera versión. Cada custodio guarda su acuse de la primera versión con ese PeerId y lo sirve con la ficha ([nodo, 2.6](../node/index.md)), y el periodo cuenta desde que al menos 3 de ellos la habían acusado, para que un nodo no pueda antedatarlo por su cuenta. Para que todos los nodos calculen lo mismo sin preguntar a nadie, el nodo lleva esos acuses en su ficha (`seniority`, 8.1). Varios nodos de acuerdo aún podrían avalar a uno nuevo; la asignación por aleatoriedad verificable (sección 4) lo cerraría.
- **Custodia demostrada.** Los retos de almacenamiento comprueban que cada custodio conserva lo que tiene asignado (sección 9). Una identidad que no lo conserva no gana nada, porque quien lo nota guarda su propia copia: mil identidades no valen más que una si no guardan mil veces los datos.
- **Diversidad por red.** La asignación de custodios evita nodos de una misma red (sección 4).

#### 6.2.3. Reloj de los nodos

La hora de los nodos debe ser lo más cercana posible a la real, y los nodos se vigilan entre ellos para que ninguno ensucie la red con horas falsas.

1. **Fuente.** Cada nodo MUST sincronizar su reloj con **NTP autenticado (NTS)** contra al menos **3 fuentes independientes**.
2. **Precisión.** El objetivo es estar a menos de **100 ms** de la hora real. Por encima de **1 s** el nodo se considera **desviado**.
3. **Vigilancia cruzada.** Cada latido lleva la hora del nodo, firmada. Quien lo recibe la compara con la suya descontando la mitad del tiempo de ida y vuelta. Cada nodo calcula su desviación respecto a la **mediana de al menos 5 vecinos**.
4. **Nodo desviado.** Si un nodo se aleja más de 1 s de la mediana:
   1. MUST dejar de escribir registros y de actuar como custodio hasta corregirse;
   2. sus vecinos lo anotan para sus propias elecciones, pero no es una evidencia para otros, porque cada uno compara con su propio reloj ([conformidad, capa 3](conformance.md));
   3. vuelve a la normalidad tras varios latidos seguidos dentro del margen.
5. **Hora de un registro nuevo.** Un custodio compara la hora de cada registro de actividad nuevo con la suya, con el margen de 5.1:
   1. **Dentro del margen:** registro normal.
   2. **Anterior (registro tardío):** el custodio MUST aceptarlo si su firma es válida y su hora no es anterior a la del registro anterior de su cadena. Si ese registro anterior no está en la red, lo acepta igualmente: el hueco queda a la vista hasta que alguien publique el registro que falta. Su acuse lo marca como **tardío**, con la hora de llegada, para que cualquiera vea cuándo llegó de verdad a la red (7.1). Cuenta para la cuota de la entidad como cualquier otro registro.
   3. **Posterior (del futuro):** el custodio MUST rechazarlo (`clock_skew`).
   4. **Las copias entre custodios** (re-replicación, Archive Nodes) no se vuelven a comprobar: conservan sus acuses originales.
6. **Móviles.** A las wallets no se les exige nada: la frescura de una presentación la garantiza el `nonce`.

### 6.3. Almena Relay Node

Permite participar en la red a nodos que no pueden recibir conexiones directas desde Internet. El patrón es el de TURN o los *circuit relays* de libp2p.

```mermaid title="Un nodo tras un relay: entre nodos por identidad, por HTTPS bajo el dominio del relay"
flowchart LR
    W("Wallet"):::wallet -- "HTTPS<br/>relay.example.org/n/AID-A/" --> R["Relay Node<br/>relay.example.org"]:::relay
    X["Otro nodo"]:::base -- "a la identidad de A<br/>cifrado de extremo a extremo" --> R
    R -- "por la conexión<br/>que A mantiene abierta" --> A["Nodo A<br/>tras NAT"]:::base
    R -- "por la conexión<br/>que B mantiene abierta" --> B["Nodo B<br/>tras NAT"]:::base
```

- **Cómo se conecta un nodo.** Un nodo tras un relay abre una conexión con cada uno de sus relays y la mantiene abierta. Todo lo que va dirigido a él le llega por esas conexiones, así que nunca tiene que aceptar una conexión desde Internet.
- **Entre nodos, por identidad.** Un nodo que quiera llegar a él pide al relay que lo conecte con su PeerId, que está vinculado a su AID (1.1.1); no interviene ningún dominio. Ese tráfico MUST ir cifrado de extremo a extremo a través del relay. El relay solo lo reenvía: no puede leerlo, porque va cifrado, ni alterarlo, porque todo va firmado.
- **HTTPS, bajo el dominio del relay.** Un Relay Node MUST tener **dominio y certificado TLS propios**. Cada nodo al que atiende recibe una dirección bajo ese dominio, `https://<dominio del relay>/n/<AID del nodo>/`, con el AID tal cual, y el relay reenvía al nodo, por la conexión que el nodo mantiene abierta, toda petición a esa ruta (WebSocket incluido). Por ejemplo, `https://relay.example.org/n/<AID>/1.0/info`. El nodo publica en su ficha una dirección por relay (8.1).
- **Cómo se hace.** Entre nodos, el relay es un relay de **Circuit Relay v2** de libp2p: el nodo hace una reserva y luego se registra con un mensaje firmado `relay-register` ([nodo, 6.8](../node/index.md)), que le da su dirección de circuito y su URL de lectura. Cada petición HTTPS se reenvía por un stream de libp2p `/almena/relay-http/1.0.0` como HTTP/1.1, con una cabecera `Forwarded` que indica al nodo la dirección del cliente y el host al que se le llamó ([nodo, 3.4](../node/index.md)).
- **El TLS termina en el relay.** Es aceptable: lo que pasa por él en claro es público y va firmado (sección 1.1), y todo lo demás ya va cifrado de extremo a extremo, como los mensajes DIDComm y el canal entre una consola y su nodo de entidad ([interfaz, 10](../interface/index.md)).
- **Varios relays.** Un nodo tras un relay SHOULD usar **dos relays elegidos al azar** del directorio de nodos, en redes distintas; si no, un relay que falla o que deja de reenviar sus latidos lo haría parecer caído. Cuántos nodos atiende cada relay lo decide su operador según su capacidad y lo indica en su ficha (8.1).
- **Latidos.** Los latidos y las pruebas de almacenamiento los firma el propio nodo, así que el relay no puede falsificarlos; solo podría retenerlos, y para eso sirve usar varios.
- **Custodia.** Un nodo tras un relay custodia igual que cualquier otro.
- **Diversidad de custodios.** Para la diversidad por red (sección 4), los nodos que dependen de un mismo relay cuentan como **una misma red**: si ese relay cae, no deben caer a la vez varias copias de un dato.
- **Metadatos.** El relay ve con quién se comunica el nodo y cuánto tráfico mueve y, como cualquier gateway, lo que se lee a través de él. Si un Mediator Node funciona tras un relay, el relay ve además las direcciones IP de las wallets que recogen buzones; por eso un Mediator Node SHOULD exponerse directamente.

> **Alternativa futura.** Un subdominio por nodo, con un registro DNS y un certificado comodín del relay. El AID no podría ir en el subdominio tal cual, porque el DNS no distingue mayúsculas de minúsculas y un AID sí: habría que escribirlo en una codificación sin mayúsculas.

### 6.4. Nodo de entidad

Toda entidad MUST tener **al menos un nodo de entidad**: un nodo **vinculado a la entidad** que actúa en su nombre. Recoge los mensajes de la entidad de sus buzones, los descifra, guarda sus claves de uso automático y es la única vía a sus datos privados. La consola de entidad trabaja a través de él ([interfaz, 10](../interface/index.md)).

**El almacén de la entidad.** Los datos privados de la entidad (mensajes descifrados, relaciones, credenciales emitidas, credenciales de las que es titular, formularios en preparación y la auditoría interna) viven en su **almacén de la entidad**. El almacén es un papel, no una tecnología:

- el propio nodo de entidad MAY ser el almacén, guardando los datos en su propio almacenamiento; o
- el almacén MAY ser un almacenamiento bajo el control de la entidad, fuera del nodo, al que el nodo accede.

En los dos casos **solo los nodos de entidad acceden al almacén**: ni la consola, ni las wallets de los gestores, ni la red. Los datos MUST estar cifrados en reposo con claves que solo tienen los nodos de entidad, y **nunca** van a la red.

Ser nodo de entidad **no tiene nada que ver** con aportar recursos a la red. Un nodo de entidad puede tener o no una funcionalidad complementaria (sección 6), y cuál tenga no guarda relación con la entidad. Lo que la red mide es solo lo que el nodo aporta como nodo base y con su funcionalidad complementaria.

Reglas:

1. **Identidad independiente.** La identidad del nodo (6.2) no cambia al vincularlo ni al desvincularlo, y no se deriva de la entidad.
2. **Separación estricta.** Las claves y los datos de la entidad MUST estar separados de los que el nodo usa en la red. Nada de la entidad se custodia, se archiva ni se replica en la red.
3. **Neutral para la red.** La red no premia ni penaliza a un nodo por estar vinculado a una entidad. La vinculación no cuenta como recurso aportado.
4. **Autorizada por la entidad.** La vinculación la autoriza la entidad con su umbral M de N, añadiendo el nodo a su configuración (6.4.2), y se puede **revocar** del mismo modo, con una versión sin él. El nodo solo acepta vincularse con el consentimiento de su operador, dado con su código de vinculación ([interfaz, 10](../interface/index.md)).
5. **Redundancia.** Una entidad MAY vincular **varios nodos** a la vez para no pararse si uno falla (sección 6.4.1).
6. **Independiente del mediador.** Un nodo vinculado a una entidad no tiene por qué ser su Mediator Node: el mediador guarda buzones con mensajes cifrados; el nodo de entidad maneja los datos ya descifrados.
7. **Datos descifrados solo en los extremos.** Los mensajes descifrados y los datos de la entidad MUST existir solo en sus nodos de entidad y en su almacén. La consola solo los muestra durante una sesión y no guarda nada. Nunca pasan por la red ni por el mediador.
8. **Una sola entidad para la consola.** La consola ve **una sola entidad**, con independencia de cuántos nodos de entidad tenga detrás; el reparto entre nodos es interno.
9. **Claves de uso diario.** Las claves de **cifrado, emisión y registros** de la entidad, y la clave con la que actúa como holder, las genera y las guarda el nodo de entidad en un **almacenamiento protegido de claves** (un módulo de seguridad hardware o equivalente, del que no se pueden extraer). Se generan durante el alta de la entidad, tanto al crearla como al recuperarla, y se autorizan y revocan con M de N en la configuración de la entidad (6.4.2; [inventario de claves](../cryptography/keys.md)). Los gestores no firman cada credencial ni cada registro.
10. **Sin claves de rotación.** Las claves de rotación KERI de la entidad (las claves de sus gestores) MUST NOT estar en el nodo: se quedan en las wallets de los gestores. El nodo prepara los eventos del KEL, las versiones de la configuración y las aprobaciones, y los gestores los firman ([cliente](../client/index.md)).
11. **Un nodo, una entidad.** Un nodo de entidad da servicio a una sola entidad: un nodo MUST NOT estar vinculado a más de una entidad.

#### 6.4.1. Varios nodos vinculados: alta disponibilidad

- **Una clave de cifrado por nodo.** Cada nodo vinculado tiene **su propia** clave de cifrado (una clave híbrida ML-KEM-768 + P-256), incluida con M de N en la configuración de la entidad (6.4.2) y publicada en el `keyAgreement` de su DID document. Ninguna clave privada se comparte entre nodos.
- **Cifrado para todos.** El holder cifra cada mensaje para **todas** esas claves a la vez (JWE con varios destinatarios). Cualquier nodo vinculado puede descifrarlo con la suya, así que si uno cae los demás siguen pudiendo leer los mensajes nuevos.
- **Recogida sin duplicados.** Todos los nodos vinculados pueden recoger del buzón, pero solo uno procesa cada mensaje: se identifica por su id y se marca como **tomado** en el almacén de la entidad. Un mensaje MUST NOT borrarse del buzón hasta que esté guardado en el almacén: en un almacén externo compartido, o en al menos **dos** nodos vinculados si cada uno es su propio almacén (o en el único que haya).
- **Coordinación entre nodos vinculados.** Cómo comparten o replican los nodos vinculados el almacén de la entidad y cómo deciden cuál procesa cada mensaje es interno de la entidad y queda a cargo de la implementación. Si se comunican entre sí, MUST hacerlo por un **canal cifrado de extremo a extremo, separado de la red**, con acuerdo de claves híbrido ([criptografía, 3](../cryptography/index.md)).

> **Compatibilidad con el desacoplamiento.** Sigue siendo cierto que nodo y entidad están desacoplados: un nodo no **pertenece** a una entidad y su papel en la red no depende de ella. Ser nodo de entidad es un papel adicional y opcional, autorizado por la entidad y revocable, no una funcionalidad complementaria.

#### 6.4.2. Configuración de la entidad

Lo que una entidad usa a diario y no es una clave de gestor va en un único documento público, la **configuración de la entidad**. El KEL solo lleva las claves de los gestores y, por cada versión de la configuración, un **sello** con su hash.

| Qué | Dónde |
|---|---|
| Las claves de los gestores y el umbral M de N | KEL |
| Los nodos de entidad vinculados (6.4) | Configuración |
| Las claves de uso diario de cada nodo: cifrado (6.4.1), emisión, registro y titular | Configuración |
| Los mediadores, cada uno con el endpoint que firma (6.1) | Configuración |
| El flujo de aprobación de las operaciones que no son eventos del KEL ([cliente, Aprobaciones](../client/index.md)) | Configuración |

1. **Contenido.** Cada versión lleva el did:keri de la entidad, su número de versión, el momento (UTC) desde el que se aplica, los nodos vinculados (sus AID), las claves de uso diario de cada nodo con el uso de cada una (cifrado, emisión, registro o titular), los mediadores y el flujo de aprobación.
2. **Aprobación.** Cada versión se aprueba con el umbral M de N del KEL: los gestores firman, desde sus wallets, un evento del KEL que lleva el sello de esa versión ([protocolos, gestión de entidades](../protocols/index.md)). El evento de inicio no lleva sello, porque la configuración contiene el did:keri de la entidad, que se deriva de ese evento: la primera versión se sella en el evento del KEL que sigue inmediatamente al de inicio, que el gestor fundador firma en la misma aprobación y que se publica junto con él ([cliente, alta de una entidad](../client/index.md)). Mientras ese evento no exista, la entidad no tiene configuración vigente y MUST NOT tratarse como operativa.
3. **Dónde vive.** En la red, como cualquier otro dato, en los k custodios más cercanos a su hash (sección 4). Se encuentra por el hash del sello. La **versión vigente** es la del sello más reciente del KEL.
4. **Cambios.** Vincular o desvincular un nodo, añadir o quitar una clave, sustituir un mediador y cambiar el flujo de aprobación se hacen con una versión nueva, que prepara el nodo de entidad y aprueban los gestores.
5. **Un uso por clave.** Una firma de la entidad solo vale para el uso que la configuración da a su clave: una credencial firmada con la clave de registro, o un registro firmado con la de emisión, no son válidos.
6. **Claves en el tiempo.** Una firma es válida si su clave estaba en la versión que se aplicaba cuando se firmó. Quitar una clave con una versión nueva impide firmar nada nuevo con ella, pero no invalida lo que ya firmó ([incidentes](incidents.md)).
7. **DID document (perfil de resolución de Almena).** Quien resuelve un did:keri en Almena construye su DID document a partir del KEL, como dice el método did:keri, y de la versión vigente de la configuración. Es un **perfil** de la resolución de did:keri: un resolvedor did:keri genérico, que solo lee el KEL, da otro documento, sin estas claves ni servicios. Todo participante MUST resolver el did:keri de una entidad con este perfil.

| En la configuración | En el DID document | `id` del método de verificación |
|---|---|---|
| Clave de cifrado de cada nodo vinculado | `keyAgreement` | `#enc-<AID del nodo>` |
| Claves de emisión | `assertionMethod` | `#issuing-<n>` |
| Claves de registro | `assertionMethod` | `#record-<n>` |
| Claves de titular | `authentication` | `#holder-<n>` |
| Mediadores | Servicios `DIDCommMessaging` | — |

`<n>` es el número que la configuración da a cada clave al añadirla, empezando en 0 para cada uso; nunca cambia ni se reutiliza, así que un `kid` sigue apuntando a la misma clave en versiones posteriores (punto 6). El `id` dice el uso de cada clave, así que un verificador comprueba la regla del punto 5 solo con el DID document: el `kid` de una credencial MUST apuntar a un `#issuing-<n>`, y el de un registro a un `#record-<n>`.

**Formato.** Cada versión es un objeto JSON serializado con JCS (RFC 8785) y publicado tal cual; su hash de red (1.1) es el SHA-256 de esos bytes. Sus miembros:

| Miembro | Contenido |
|---|---|
| `type` | `urn:almena:data:entity-config:1`. |
| `entity` | El did:keri de la entidad. |
| `version` | Entero que crece en 1 con cada versión, empezando en 1. |
| `valid_from` | Momento desde el que se aplica, RFC 3339 en UTC. |
| `previous` | Hash de red de la versión anterior, o `null` en la primera. |
| `nodes` | Lista de nodos de entidad vinculados: `aid` (AID del nodo) y `encryption_key` (JWK `AKP` con `alg` `ALM-MLKEM768-P256`). |
| `keys` | Lista de claves de uso diario: `use` (`issuing`, `record` o `holder`), `n` (su número para ese uso, punto 7), `node` (AID del nodo de entidad que la guarda) y `jwk` (JWK `EC` P-256 para ES256, o `AKP` con `alg` `ALM-MLDSA65-ES256`). Una clave que se quita no aparece en las versiones siguientes, y su `n` nunca se reutiliza. |
| `mediators` | Lista de mediadores (6.1): `aid` (AID del Nodo Mediador), `endpoint` (su URL DIDComm) y `endpoint_sig`, un JWS compacto firmado por el nodo mediador como dice 1.1 (*Firmado por un nodo*), cuyo contenido es `{"endpoint": <URL>}`, copiado de la ficha de nodo del mediador (8.1). No nombra a la entidad, así que se puede obtener antes de que exista la primera configuración de la entidad. |
| `approvals` | El flujo de aprobación ([cliente, Aprobaciones](../client/index.md)): una lista de reglas con `op` (un código de operación, [interfaz, 10.3](../interface/index.md)), `approvers` (una lista de claves de gestor tal como aparecen en el KEL, en CESR, o `"any"`) y `min` (cuántas aprobaciones necesita). Una operación sin regla necesita el umbral M de N del KEL. |

**Sello.** El evento del KEL que aprueba una versión lleva en su lista `a` un sello de digest de KERI, `{"d": <hash de red de la versión>}`. La versión vigente es aquella cuyo sello es el más reciente del KEL; un custodio solo acepta una versión si su hash está en un sello del KEL de la entidad, y comprueba que su `entity` es la del KEL y que su `version` sigue a la de la versión cuyo hash está en `previous`.

**Firmas con las claves de la configuración.** Lo que la entidad firma con una clave de uso diario es un JWS cuya cabecera protegida lleva `alg` (`ES256` o `ALM-MLDSA65-ES256`, el de la clave) y `kid` `<did:keri>#<uso>-<n>`, por ejemplo `#record-0`. Quien verifica toma la versión que se aplicaba a la hora del dato firmado (su `time`, `iat` o fecha, según su tipo), y la firma es válida si esa versión contiene la clave con ese uso y número (punto 6) y la firma se verifica con ella.

```mermaid title="Cómo se construye el DID document de una entidad"
flowchart LR
    K["KEL: claves de los gestores y umbral M de N"] -- "sello con el hash de cada versión" --> C["Configuración vigente: nodos, claves de uso diario, mediadores"]
    K --> D["DID document"]
    C --> D
```

#### 6.4.3. Datos que publica la entidad

Lo que la entidad publica en la red, además de su KEL, su configuración (6.4.2) y sus registros (7.1.2), es un JWS compacto firmado con una de sus **claves de emisión**, como en 6.4.2: `kid` `<did:keri>#issuing-<n>`. Toda carga lleva `type` y `entity` (su did:keri), y la versión de la configuración que se aplica es la de su `time` (RFC 3339 en UTC), o la de su `iat` donde el tipo lo dice. El custodio comprueba lo que dice [nodo, 2.6](../node/index.md) para cada tipo.

| Tipo | Miembros además de `type` y `entity` | El custodio comprueba también |
|---|---|---|
| `directory-entry` (1.1.1) | `version`, `time`, `legal_name`, `trade_name` (opcional), `country` (ISO 3166-1 alfa-2), `sector` (código ISIC), `domain`, `languages` (etiquetas BCP 47), `forms` (una lista de `{code, hash}`), `trust` (el nombre de su credencial de Almena Trust, opcional), `tokens` (`true` si la entidad emite tokens de autorización, [protocolos, Token de autorización](../protocols/index.md); opcional, `false` si falta) e `incidents` (una lista de hashes de red). | Que el AID del nombre es el de `entity`, y que `incidents` contiene todos los hashes de la versión que guarda. |
| `form` ([protocolos, Formularios](../protocols/index.md)) | `code` (letras `a-z`, dígitos y guiones), `version`, `time`, `default_lang`, `title` y `description` (cada uno, un mapa de etiqueta BCP 47 a texto), `fields` y, opcionalmente, `dcql`, `paths`, `receives` (un `vct`) y `deadline`. | Que `code` es válido. El resto lo comprueba el monedero. |
| `vct-metadata` | `vct`, `version`, `time` y los miembros de los *Type Metadata* de SD-JWT VC (`name`, `description`, `display`, `claims`, `schema`). | Que el `vct` es `urn:almena:vct:<aid>:<nombre>:<versión>` ([registros](registries.md)), que `<aid>` es el de `entity` y que el nombre es `urn:almena:data:vct-metadata:1:<vct>`. Los tipos que define Almena forman parte de su estándar y no se publican en la red. |
| `status-list` | Es un JWT de *Token Status List*, con `typ` `statuslist+jwt` en la cabecera. Su carga lleva, además de `type` y `entity`, `iss` (el did:keri), `sub` (el nombre de la lista), `iat`, `exp` y `ttl` (opcionales) y `status_list`. La configuración que se aplica es la de su `iat`. | Que `sub` es el nombre, que su AID es el de `entity` y que `iss` es `entity`. |
| `incident` ([incidentes, 6](incidents.md)) | `time`, `event` (el número de secuencia, en hexadecimal en minúsculas, del evento del KEL que resuelve el incidente), `keys` (las claves comprometidas: `kid` de la configuración, o claves del KEL en CESR), `start` (opcional, RFC 3339 en UTC) y `text` (un mapa de etiqueta BCP 47 a texto). | Que `event` es un evento del KEL de la entidad. |

**Credencial de Almena Trust** (`trust-credential`). Almena Trust la publica como un JWS compacto firmado con su clave de emisión, sin divulgación selectiva porque es pública. Su carga lleva `type`, `vct` `urn:almena:vct:entity-identity:1`, `iss` (el did:keri de Almena Trust), `sub` (el did:keri de la entidad), `iat`, `status` y los datos verificados. `status` es, como en cualquier credencial, `{"status_list": {"idx", "uri"}}`, y su `uri` nombra una `status-list` de la propia Almena Trust: es la lista de revocación con la que Almena Trust retira su atestación ([visión](vision.md)). La configuración que se aplica es la de su `iat`, y el custodio comprueba que `iss` es Almena Trust (5.1) y que `sub` es la entidad del nombre. Una wallet solo muestra la entidad como verificada si, además, la entrada de `status` no está marcada en la versión más reciente de esa lista que pueda verificar.

## 7. Registros de operación

Hay **dos familias de registros**, separadas:

| Familia | Qué recoge | Dónde vive | Quién accede |
|---|---|---|---|
| **Actividad** (7.1) | Lo que ocurre en una conversación persona–entidad o entidad–entidad: alta y baja de relación, emisión y revocación de credencial, presentación verificada, y emisión, canje y revocación de token. | En la red, en k custodios. | **Público.** Solo contiene códigos, timestamps, claves y hashes con sal; solo una de las partes de la conversación puede completar la información. |
| **Gestión de la entidad** (7.2) | El KEL (claves de los gestores, rotaciones), la **configuración** (nodos de entidad, claves de uso diario, mediadores) y la **auditoría interna**: qué gestor aprobó qué. | El KEL y la configuración, en la red. La auditoría interna, en los nodos de entidad. | El KEL y la configuración son públicos. La auditoría interna es **privada**: los gestores y un auditor al que la entidad dé acceso. |

**Inmutables y trazables.** En las dos familias ningún registro se puede borrar ni modificar sin que se detecte (7.3); los registros de actividad solo desaparecen de la red al caducar (1.1.1).

### 7.1. Registros de actividad

Aplica el criterio de [principios](principles.md) ("Cómo conviven F1 y F2"): lo público lo firma la entidad; lo que afecta a la persona solo es verificable dentro de la relación o por quien reciba la prueba de una de las partes.

- **Quién escribe y firma.** El registro lo escribe el **nodo de entidad** (6.4), nunca el mediador, que es solo transporte (6.0), y lo firma la **entidad**, con su clave de registro (6.4.2). Así cualquiera puede verificarlo.
- **Qué contiene.**
  - El **tipo de operación** (un código en inglés).
  - La **marca de tiempo** en UTC.
  - Un **compromiso** sobre los detalles de la operación: un hash con sal. Sin la sal, nadie puede saber a qué relación ni a qué persona se refiere.
  - El hash del registro anterior de la cadena (sección 1.2).
  - `node`, el AID del nodo de entidad a cuya cadena pertenece, y `seq`, su posición en esa cadena, empezando en 0. Cada registro se publica también bajo el nombre de su posición (1.2), así que cualquiera puede pedir el registro de una posición con `GET /1.0/records/{did}/{node}/{seq}` ([interfaz, 6](../interface/index.md)).
- **Duplicidad.** Los Archive Nodes, que guardan una copia completa de todo lo público, aplican a las cadenas de registros la misma detección de duplicidad que al KEL (1.2): dos registros distintos firmados por la entidad en la misma posición de una cadena la dejan en evidencia.
- **Recibo para la persona.** En cada operación registrada, la persona recibe en su wallet el **registro completo, ya firmado** por la entidad, y la sal. Con él puede demostrar que la operación existió. La sal solo la revela a quien ella quiera, por ejemplo a un auditor.
- **Publicación por cualquiera de las partes.** Si a las **24 h** el registro no está en la red, quien recibió el recibo MUST publicarlo, a través de cualquier nodo con `POST /1.0/records`: la wallet de la persona o, cuando la otra parte es una entidad (por ejemplo, un comercio que canjea o renueva un token), su nodo de entidad ([interfaz, 6](../interface/index.md)). La firma es de la entidad que lo emitió, así que es igual de válido, y no contiene nada de la otra parte. La red lo acepta como **registro tardío**, marcado con su hora de llegada (6.2.3), aunque falten registros anteriores. Si de momento lo rechaza porque la entidad ha agotado su cuota (`quota_exceeded`), quien lo publica lo intenta más tarde. Así una entidad no puede omitir un registro.
- **Granularidad.** Hay **una cadena por cada par entidad–nodo de entidad**. Así no se producen bifurcaciones cuando una entidad con varios nodos de entidad registra operaciones a la vez, y la cadena no agrupa las operaciones por relación.
- **Datos personales.** Un registro no contiene datos personales ni identificadores pairwise en claro.

#### 7.1.1. Códigos de operación

| Código | Operación |
|---|---|
| `relationship.created` | Alta de una relación. |
| `relationship.ended` | Baja de una relación. |
| `credential.issued` | Emisión de una credencial. |
| `credential.revoked` | Revocación de una credencial. |
| `presentation.verified` | Solicitud aceptada por la entidad sin emitir: verificó lo que presentó el holder (credenciales, datos o documentos). |
| `token.issued` | Emisión de un token de autorización. |
| `token.redeemed` | Canje de un token de autorización. |
| `token.revoked` | Revocación de un token de autorización, por el banco emisor o a petición de la persona. |
| `audit.anchored` | Anclaje de la auditoría interna (7.3). |
| `record.voided` | Anulación de un registro anterior por error (7.3). |

#### 7.1.2. Formato del registro y del recibo

1. **Registro** (público, un JWS firmado por la entidad con su clave de registro, 1.1 y 6.4.2): la entidad (did:keri) y el nodo de entidad que lleva la cadena; el número de orden en la cadena y el hash del registro anterior (su hash en la red, 1.1); el código de la operación y la hora en UTC; y el **compromiso**, un SHA-256 de la sal más los detalles de la operación. Los campos son `type`, `entity`, `node`, `seq`, `prev`, `op`, `time` y `commitment` ([ejemplo](../protocols/example-token.md)).
2. **Detalles** (solo dentro del compromiso, nunca en claro): las dos partes de la relación, el hilo del mensaje y la referencia propia de cada operación (la posición en la lista de estado de una credencial, o la referencia de un token). Las partes son siempre las dos de la relación por la que viaja el mensaje de la operación, y el recibo va a la otra parte. En un token, la emisión y la revocación son entre la persona y el banco, y la renovación y el canje entre el comercio y el banco, así que el comercio nunca recibe el identificador de la persona.
3. **Recibo** (solo para la otra parte): el registro (su JWS), la sal y los detalles. Con ellos se puede comprobar el compromiso.
4. **Cálculo del compromiso:** `SHA-256(sal ‖ JCS(detalles))`. La sal son 32 bytes aleatorios, distintos en cada registro; JCS es la canonicalización JSON del RFC 8785; las dos `parties` se ordenan por punto de código Unicode, como hace JCS. La sal y el compromiso se escriben en base64url sin relleno. Hay un vector de prueba en el [ejemplo de pago con token](../protocols/example-token.md).
5. **Registros técnicos:** llevan sus datos en claro y no tienen `commitment`, porque no hay nada que ocultar. `audit.anchored` lleva `audit_seq`, el número de la última entrada de la auditoría interna (empezando en 0), y `audit_hash`, el hash de esa entrada (SHA-256 en CESR, como los hashes de la red, 1.1). `record.voided` lleva `voids`, `{"node": <AID>, "seq": <n>}`, la cadena y la posición del registro que anula, que puede estar en la cadena de cualquiera de los nodos de la entidad (por ejemplo, un registro firmado con una clave robada, [incidencias](incidents.md)). Los demás campos son los del punto 1. Ninguno contiene datos personales.

```mermaid title="Cadena de registros de un nodo de entidad"
flowchart RL
    R3["Registro n+1<br/>prev = hash de n"] -- "prev" --> R2["Registro n<br/>prev = hash de n−1<br/>código · hora UTC · compromiso<br/>firmado por la entidad"] -- "prev" --> R1["Registro n−1"]
```

**Quién ve qué.**

| Quién | Qué tiene | Qué puede hacer |
|---|---|---|
| Cualquiera (nodos, observadores) | El registro: entidad, código, hora, compromiso. | Verificar la firma y la cadena. No puede saber a quién se refiere. |
| La otra parte (persona o entidad) | El recibo: registro, sal y detalles. | Probar la operación y comprobar el compromiso. |
| Quien recibe el recibo de una parte | El mismo recibo. | Lo mismo: solo esa operación, nada más. |
| Nadie, tras borrar la sal | Solo el registro. | Nada: queda anónimo (7.4). |

### 7.2. Auditoría interna de gestión

- **Qué recoge.** Cada acción de gestión que no va en el KEL ni en la configuración: publicar o retirar un formulario, aprobar una operación, invitar a un gestor, configurar un nodo de entidad, iniciar sesión en la consola.
- **Quién firma.** Cada entrada la firma el **gestor** que hizo o aprobó la acción, con su clave de gestor desde su wallet, y el nodo de entidad la encadena. Los inicios de sesión en la consola los anota el propio nodo de entidad.
- **Dónde vive.** En el almacén de la entidad (6.4). Nunca va a la red en claro.
- **Un registro por nodo.** Cuando la entidad tiene varios nodos vinculados (6.4.1), cada uno lleva **su propia** cadena de la auditoría, con las entradas de las acciones que atendió, y la ancla en su propia cadena de actividad (7.3, punto 4). La auditoría de la entidad es la unión de esas cadenas, ordenada por fecha.
- **Acceso.** Los gestores, y un auditor al que la entidad entregue una copia o acceso.

### 7.3. Inmutabilidad y trazabilidad

Ningún registro, de ninguna de las dos familias, se puede borrar antes de caducar (1.1.1):

1. **Cadena de hashes.** Cada registro contiene el hash del anterior de su cadena y va firmado. Borrar o cambiar uno rompe la cadena. Cuando caducan los registros más antiguos de una cadena, esta se comprueba desde el más antiguo que sigue en la red, y los caducados no cuentan como huecos.
2. **Solo añadir.** Las implementaciones MUST NOT ofrecer ninguna operación de borrado o modificación de registros. Un error se corrige con un registro nuevo que anula el anterior.
3. **Copias fuera del control de la entidad.** Los registros de actividad viven en k custodios que asigna la red (sección 4), así que la entidad no puede pedir que se borren.
4. **Anclaje de la auditoría privada.** Cada nodo de entidad publica en la red, **cada 24 h y además tras cada cambio en el KEL**, en la cadena de actividad, un **registro de anclaje** con el hash de la última entrada de su cadena de la auditoría interna y su número de orden. Así el contenido sigue siendo privado, pero cualquier borrado o reescritura posterior se detecta al comparar con el anclaje.
5. **Duplicidad.** Los custodios del KEL y los Archive Nodes detectan a una entidad que presente dos versiones distintas de su KEL o de una cadena, y guardan las dos como prueba (1.2 y 7.1). En una cadena, cualquier nodo la detecta pidiendo una posición: los custodios de esa posición devuelven cada registro distinto que tengan.
6. **Recibos.** La persona guarda los registros firmados de sus operaciones y los publica si la entidad no lo hace (7.1). Si la entidad pone otro registro en esa misma posición de su cadena, hay dos registros firmados por ella en el mismo hueco: una duplicidad que los Archive Nodes detectan y que prueba el fraude.

### 7.4. Registros de actividad y RGPD (base pendiente de revisión experta)

Para quien no tiene la sal, un registro de actividad es anónimo. Pero la entidad y la persona sí la tienen, así que para ellas es un dato **seudonimizado**, que el RGPD sigue considerando personal. Por eso:

1. **Minimización.** Un registro solo lleva un código de operación, la hora, claves de la entidad y un hash con sal. Nunca nombres, did:peer ni datos en claro.
2. **Sal larga y aleatoria.** La sal MUST tener al menos **256 bits** y ser aleatoria, para que no se pueda adivinar probando valores (ataque de diccionario).
3. **Supresión destruyendo la sal.** Si la persona ejerce su derecho de supresión (con `erase` en el mensaje `close`, [protocolos](../protocols/index.md)), la entidad y la wallet MUST borrar la sal. El registro de la red deja de poder asociarse a nadie, pasa a ser anónimo y puede quedarse en la cadena sin romper la inmutabilidad (7.3).
4. **Obligación legal.** Si la entidad debe conservar la prueba por ley, conserva la sal mientras dure esa obligación.
5. **Conservación limitada.** Los registros de actividad caducan en la red pasado el plazo de su tipo ([registros, 6](registries.md)): la red no los guarda indefinidamente.

> Esta justificación es una base de diseño. Debe revisarla un experto en protección de datos antes de publicar la especificación.

## 8. Acceso a la red: gateways y lista de arranque

**No hay una URL única obligatoria** de acceso a la red: eso sería un punto central (P4).

- **Gateways (todo nodo).** Todo nodo MUST ofrecer acceso público de **lectura** a la red: es una función del nodo base, no un tipo de nodo. Un nodo expuesto directamente SHOULD usar **su propio dominio y certificado TLS**; uno tras relays lo ofrece en la dirección que cada relay le da bajo su propio dominio (6.3). Cada nodo declara su URL de lectura en el **directorio de nodos**, una por relay si está tras relays.
- **Directorio de nodos.** Ver 8.1.
- **Lista de arranque.** Wallets, consolas de entidad y nodos MUST traer una **lista de arranque** con gateways de **varios operadores distintos**. Es solo una **puerta de entrada** para encontrar la red: no da permisos ni tiene autoridad. Después se actualiza desde el directorio de nodos.
- **Uso.** Quien consulta SHOULD probar varios gateways, elegir al azar o por latencia y cambiar a otro si uno falla.
- **Sin confianza en el gateway.** Todo lo que devuelve un gateway se verifica por hash y firma (sección 1.1). Un gateway no puede mentir: solo puede fallar, negarse a responder u omitir fichas de una lista, y por eso se usan varios. Quien elige nodos al azar del directorio de nodos, como los mediadores de una persona o de una entidad, SHOULD reunirlo de al menos dos gateways de operadores distintos, como los de la lista de arranque.
- **Solo lectura.** Los gateways sirven para leer la red. La única excepción es publicar un registro de actividad firmado por una entidad (`POST /1.0/records`, 7.1), que el nodo entrega a sus custodios. Los buzones siguen estando en los mediadores de cada persona y entidad ([interfaz](../interface/index.md)).

### 8.1. Directorio de nodos

**Entrada abierta.** Cualquiera puede levantar un nodo. Nadie firma ni controla el directorio: la integridad de la red sale de sus reglas (periodo de entrada, vigilancia entre nodos, reloj, custodia en k nodos).

1. **Ficha propia.** Cada nodo publica en la DHT una **ficha firmada** con su identidad KERI: su dirección y URL de lectura (una de cada por relay si está tras relays, 6.3), su funcionalidad complementaria si la tiene, su fecha de entrada y, solo como información, su implementación y versión. Nadie puede publicar ni cambiar la ficha de otro.
2. **El directorio es la suma de las fichas.** Cada nodo MUST guardar una **copia local completa** del directorio, porque la necesita para calcular los custodios (sección 4). Cada ficha nueva o renovada, cada retirada y cada evidencia se publica en la DHT y además se **difunde** por el tema de gossipsub de libp2p `/almena/nodes/1.0.0`. Un nodo que arranca descarga el directorio de varios vecinos y después sigue el tema. Lo pide con `get` y la clave reservada `urn:almena:nodes:1` ([nodo, 6.3](../node/index.md)); el vecino responde con `data`, cuyo `data` es la lista de las fichas vigentes que guarda, cada una tal como se publicó, y cuyo `acks` está vacío. El nodo verifica cada ficha como si hubiera llegado por el tema; cada 24 h lo compara con sus vecinos para recuperar lo que se perdió. Quien recibe una ficha verifica su firma antes de guardarla o reenviarla. Cualquier nodo sirve su copia en `GET /1.0/nodes` ([interfaz, 6](../interface/index.md)), con el KEL de cada nodo junto a su ficha, para que un cliente que no participa en la DHT pueda verificar las fichas, sus acuses y las evidencias.
3. **Vigencia.** Una ficha está **vigente** durante **24 h** desde su publicación, y el nodo la renueva antes. Si no lo hace, deja de contar en el directorio por sí sola (punto 6). La vigencia no es lo mismo que la retención: la red guarda la última versión de cada ficha, aunque ya no esté vigente, según la caducidad de su tipo ([registros, 6](registries.md)).
4. **Entrada.** Basta con arrancar y publicar la ficha. Durante el periodo de entrada (5.1) el nodo funciona, pero no es custodio ni mediador, salvo en una red pequeña (sección 4).
5. **Baja voluntaria.** El nodo publica una **ficha de baja** firmada.
6. **Inactividad.** Un nodo que no renueva su ficha en 24 h (punto 3) está **inactivo** para todos y no se usa para asignar mediadores ni custodios. Si vuelve, se reincorpora sin repetir el periodo de entrada.
7. **Comprobar lo que declara.** Si un nodo declara una funcionalidad y no responde como tal, quien lo observa lo anota y deja de elegirlo para esa funcionalidad. La falta de respuesta no es una evidencia para otros (punto 8).
8. **Exclusión temporal.** Solo cuentan las evidencias que cualquiera puede comprobar: una respuesta falsa a un reto de almacenamiento, o dos mensajes firmados por el nodo que se contradicen ([nodo, 6.6](../node/index.md)). Las evidencias se sirven con la ficha del nodo, así que todos ven lo mismo. Un nodo con evidencias repetidas queda excluido de custodia y mediación durante un periodo que crece con cada reincidencia, sin que ninguna autoridad tenga que expulsarlo: la primera evidencia solo se anota; la segunda lo excluye 1 día, y cada una más dobla el periodo (2, 4, 8 días…), contado desde la hora de la última evidencia. Las evidencias no caducan, así que la cuenta nunca vuelve atrás.

**Contenido de la ficha.** Además de lo que indica el punto 1, la ficha lleva el PeerId del nodo y `peer_sig`, la firma de la clave del PeerId (ECDSA P-256) sobre el AID, así que es la asociación de firma cruzada entre su AID y su PeerId (1.1.1); un custodio MUST rechazar una ficha cuya `peer_sig` no sea válida (ver *Formato de `peer_sig`* más abajo); el disco y la subida que aporta, al menos los mínimos (5.1); las versiones del protocolo que habla el nodo; su clave de gestión ([interfaz, 10.1](../interface/index.md)); en un Mediator Node, su URL DIDComm, su clave de cifrado y la dificultad de la prueba de trabajo para abrir un buzón (sección 10); y en un Relay Node, cuántos nodos acepta. Es un JWS firmado por el nodo, con un `version` creciente (1.2).

**Formato de `peer_sig`.** El PeerId de una clave ECDSA es un hash de la clave, así que la clave viaja en la propia firma. `peer_sig` es un JWS en serialización compacta, firmado con la clave del PeerId:

- cabecera protegida: `alg` `ES256` y `jwk`, la clave pública del PeerId como JWK de tipo `EC` y curva `P-256` (solo `kty`, `crv`, `x` e `y`);
- carga: el objeto JSON `{"aid": "<AID del nodo>", "peer_id": "<PeerId>"}`, con el PeerId en su forma de texto base58 habitual.

Es válida si la firma se verifica con esa `jwk`; el PeerId que libp2p deriva de esa clave es el de la carga y el de la ficha; y el `aid` es el AID que firma la ficha. Como la clave del PeerId no rota, `peer_sig` solo cambia si cambia el AID.

**Campos de la ficha.** La carga de la ficha es un objeto JSON con estos miembros; un custodio MUST rechazar una ficha a la que le falte uno obligatorio:

| Miembro | Contenido |
|---|---|
| `type` | `urn:almena:data:node-entry:1`. |
| `aid` | AID del nodo, que firma el JWS. |
| `version` | Entero creciente (1.2). |
| `date` | Publicación de esta versión, RFC 3339 en UTC; la ficha está vigente 24 h desde ella (punto 3). |
| `peer_id`, `peer_sig` | El PeerId y su firma cruzada (arriba). |
| `addresses` | Lista de multiaddrs de libp2p, sin `/p2p/`; tras relays, la dirección de circuito que le da cada relay, `<dirección del relay>/p2p/<PeerId del relay>/p2p-circuit`, la única forma que lleva `/p2p/` (6.3). |
| `read_urls` | Lista de URL base HTTPS de las rutas de lectura, una por relay si está tras relays ([interfaz, 6](../interface/index.md)). |
| `disk`, `upload` | Disco que aporta, en bytes, y subida, en bits por segundo (5.1). |
| `protocols` | Versiones del protocolo entre nodos que habla, por ejemplo `["node/1.0"]`. |
| `management_key` | Su clave de gestión, un JWK de tipo `AKP` con `alg` `ALM-MLKEM768-P256` ([interfaz, 10.1](../interface/index.md)). |
| `function` | Opcional: `mediator`, `archive`, `push` o `relay`. |
| `mediator` | Solo en un Mediator Node: `didcomm_url`, `encryption_key` (JWK `AKP`), `pow_difficulty` (sección 10) y `endpoint_sig`, el JWS compacto con contenido `{"endpoint": <didcomm_url>}` que las entidades copian en su configuración (6.4.2). |
| `relay` | Solo en un Relay Node: `capacity`, cuántos nodos acepta. |
| `seniority` | Opcional: los mensajes `publish-ack` ([nodo, 6.4](../node/index.md)) que los custodios de su ficha firmaron para una versión con este PeerId, el más antiguo de cada custodio, como mucho k. El periodo de entrada (6.2.2) cuenta desde el `created_time` del tercero por orden de tiempo entre firmantes distintos; quien lee comprueba cada firma con el KEL del firmante, que su `key` es el nombre de esta ficha y que su `peer_id` es el de esta ficha. Sin al menos 3 válidos, el periodo no ha empezado. |
| `implementation` | Opcional e informativo: `name` y `version`. |

Una **retirada** lleva solo `type`, `aid`, `version`, `date` y `"withdrawn": true`.

Referencias del patrón: las *DNS seeds* de Bitcoin y la lista de gateways públicos de IPFS.

> **Fricción con la autosuficiencia.** Los dominios (DNS) y los certificados TLS dependen de servicios externos. Se mitiga con varios dominios de operadores distintos y con la verificación por hash y firma, que hace que la confianza no dependa del DNS ni del certificado.

## 9. Recursos aportados

La red se construye con los recursos que aportan sus **operadores de nodos**, de forma desinteresada o por interés propio. En la v2026-12-beta **no hay recompensas, pagos ni comisiones** (ver "Futuro" más abajo).

- **Medición verificable (se mantiene).** Los recursos se miden con pruebas que otros pueden comprobar, no con lo que declara el propio nodo. Sirve para detectar incumplimientos, elegir bien donde hay elección (mediadores, relays, gateways) y frenar identidades falsas (6.2.2). Solo lo que cualquiera puede comprobar tiene consecuencias para todos (8.1):
  - **Disco custodiado:** pruebas de almacenamiento periódicas sobre la información asignada.
  - **Disponibilidad:** comprobaciones de otros nodos durante la vigilancia mutua ([conformidad, capa 3](conformance.md)).
- **Pruebas de almacenamiento.**
  1. **Reto al azar.** Una vez al día, un nodo vecino elegido al azar envía a cada custodio un número aleatorio (*nonce*) para un dato que custodia. El custodio responde con el **SHA-256 del nonce seguido del dato**, que solo puede calcular si guarda el dato entero. Quien comprueba obtiene el dato de otro custodio o de una caché y calcula el mismo valor, así que cualquiera que tenga el dato puede comprobar la respuesta.
  2. **Respuesta correcta:** queda una constancia firmada.
  3. **Respuesta falsa:** cualquiera puede comprobarla, así que el vecino genera una **evidencia firmada** (8.1) y el siguiente nodo más cercano copia el dato, para que siga habiendo k copias (sección 4).
  4. **Sin respuesta:** no es una prueba para otros. El vecino guarda su propia copia del dato hasta que ese custodio vuelva a responder a uno de sus retos, y deja de elegirlo donde tiene elección.
  5. **Evidencias repetidas:** exclusión temporal (8.1).
- **Futuro (fuera de la v2026-12-beta).** Recompensas a quien opera nodos, comisiones y compraventa de servicios de nodo, y con ellas la medición del ancho de banda y de los buzones alojados. Las mediciones anteriores son la base sobre la que se podrían construir.

## 10. Límites contra el abuso

- **Cuotas por entidad y día:** publicaciones y espacio en la red, para frenar abusos y no para cobrar. Los valores se fijarán con las pruebas de rendimiento. Al superar la cuota, la red rechaza con un error claro (`quota_exceeded`) y la entidad puede volver a intentarlo al día siguiente, sin coste.
- **Cuota por antigüedad.** Durante sus primeros **30 días**, contados desde su evento de incepción, una entidad tiene el **10 %** de la cuota. Una entidad con credencial de Almena Trust tiene la cuota completa desde el principio. Así, crear muchas entidades no multiplica la cuota.
- **Prueba de trabajo.** Un mediador MUST pedir una prueba de trabajo para abrir un buzón, y MAY pedirla por cada mensaje que recibe para un buzón cuando está bajo carga. El mediador da un `challenge` aleatorio (al menos 16 bytes) y una dificultad `d`; el remitente busca un `nonce` tal que SHA-256(`challenge` ‖ `nonce`) empiece por al menos `d` bits a cero, y devuelve ambos en un campo `pow`. Cada reto vale una sola vez y durante unos minutos. El mediador publica en su ficha la dificultad para abrir un buzón (8.1), y cuando pide una prueba para un mensaje responde `pow_required` con el reto y la dificultad ([interfaz, 9](../interface/index.md)). La dificultad SHOULD costar a un móvil bastante menos de un segundo. La codificación y el intercambio están en [interfaz, 3.2](../interface/index.md).
- **Topes por buzón y por dirección.** Un mediador MUST fijar un tamaño y un número máximos de mensajes pendientes por buzón, y al alcanzarlos rechaza los nuevos con `mailbox_full` hasta que el titular los recoja. SHOULD además limitar, por dirección de red, cuántos buzones se abren y cuántos mensajes se envían.
- **Tope por nodo.** Limita a cuántas personas y entidades presta servicio de mediador un mismo nodo. Como los mediadores se asignan al azar y SHOULD estar en redes distintas (6.1), ninguna parte depende de un solo operador.

**Futuro (fuera de la v2026-12-beta).** Un **mercado de recursos** en el que los operadores ofrezcan servicios de sus nodos con ofertas firmadas, las entidades los contraten con un acuerdo de servicio y la vigilancia entre nodos compruebe su cumplimiento.

## 11. Preguntas abiertas

Estos puntos de la persistencia quedan abiertos para una versión posterior:

1. **Datos personales de los operadores de nodos** (pendiente de revisión legal, como la base de 7.4). La ficha de un nodo lleva la dirección de red de su operador, que puede ser una persona, y ni las fichas de nodo ni las evidencias de incumplimiento caducan ([registros, 6](registries.md)).
