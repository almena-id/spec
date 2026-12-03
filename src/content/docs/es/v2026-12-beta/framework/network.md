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

- **Persistencia obligatoria.** En IPFS un contenido desaparece si nadie lo fija (*pinning*). En Almena, la custodia en un mínimo de nodos ajenos es obligatoria (sección 3) y los custodios los asigna la red (sección 4). Los grados superiores de persistencia previstos para el futuro (sección 5) cumplirían un papel parecido a los servicios de pinning o a Filecoin, pero acreditados con una credencial verificable.
- **Información que cambia.** IPFS está pensada para contenido inmutable, pero un DID document se actualiza y los registros de trazabilidad crecen. Almena resuelve esto como se describe en 1.2.

### 1.1.1. Política de replicación

Ningún nodo está obligado a guardar toda la información de la red, para que la carga de cada nodo no crezca con el tamaño de la red:

- **k custodios por dato.** Cada pieza de información se guarda en **k custodios**, asignados según la sección 4. k es el mínimo del grado básico de persistencia (sección 5); los grados superiores lo aumentan.
- **Localización con una tabla de hash distribuida (DHT).** Cada nodo conoce solo una parte de la red y sabe a qué nodos reenviar una petición. Localizar un dato cuesta pocos saltos aunque la red tenga muchos nodos.
- **Cualquier nodo responde.** Si no tiene el dato, lo localiza en la DHT, lo trae y lo sirve. MAY conservarlo en **caché** un tiempo limitado. Así los datos más consultados se reparten solos y los poco consultados no ocupan espacio de más.
- **Quien recibe verifica.** Todo dato se verifica por hash y por firma, venga de un custodio o de una caché.
- **Pila recomendada.** Se recomienda (SHOULD) **libp2p** para el transporte y **Kademlia** como DHT. El identificador de red de cada nodo (*PeerId*) MUST estar ligado a su identidad KERI (6.2): el nodo firma con su AID la asociación con su PeerId, de modo que nadie puede suplantarlo en la DHT.
- **Búsqueda por texto.** Una DHT localiza datos por su identificador, no por su contenido. Las búsquedas (por ejemplo, en el directorio de entidades) las resuelven los **Almena Archive Node** (sección 6).

El **directorio público de entidades** es el primer caso de esta política: cada entrada es un dato firmado por la entidad (su did:keri, nombre, sector, formularios y un enlace a su credencial de Almena Trust), guardado en k custodios y localizable desde cualquier nodo.

**Entrada del directorio de entidades.** Firmada por la entidad, contiene: su did:keri; su nombre legal y, opcionalmente, un nombre comercial; su país (ISO 3166-1) y su sector (clasificación ISIC de la ONU, que es global); su dominio web; los idiomas en los que atiende; sus formularios (por cada tipo de credencial, el hash de la versión activa); el enlace a su credencial de Almena Trust, si la tiene; y la fecha de publicación. Los buzones no van en la entrada, porque ya están en el KEL.

### 1.2. Información mutable

- **Identidad de las entidades: KEL de KERI** (ver [visión, 5.2](vision.md)). El estado vigente de las claves de una entidad lo da su **registro de eventos de claves** (KEL): una cadena firmada de eventos (creación, rotación, cambios de testigos) que cualquiera puede verificar desde el primero. Los **testigos** del KEL son nodos custodios asignados por la red (sección 4), y los **watchers** detectan duplicidad (dos versiones distintas de la misma historia).
- **Registros de trazabilidad: cadena append-only enlazada por hash.** Cada registro está firmado y contiene el hash del registro anterior de la misma cadena. Así no se puede alterar ni eliminar un registro intermedio sin romper la cadena, y cualquiera puede comprobar su integridad. Solo se pueden añadir registros, nunca modificarlos. Su contenido se describe en la sección 7.

> La caché de un nodo no lo convierte en custodio: una copia en caché puede desaparecer en cualquier momento; solo la custodia asignada cuenta para la persistencia.

## 2. Qué información contiene la red

- Los KEL de las entidades (su identidad y sus claves, sección 1.2).
- Los registros de trazabilidad de las operaciones firmadas.
- Las verificaciones emitidas por Almena Trust (y futuras entidades de verificación). Se **publican en la red**, ligadas al KEL de la entidad verificada.
- El **directorio público de entidades**, desde el que los holders encuentran a las entidades e inician una relación ([interfaz, 3.1](../interface/index.md)).
- El directorio de nodos (sección 8).
- Las **listas de revocación** (*Token Status List*) de los emisores, firmadas con su clave de emisión.
- Los **formularios** publicados por las entidades.
- Los **metadatos de los tipos de credencial** (`vct`), publicados por las entidades y por Almena ([visión, 5.2](vision.md)).

Nunca contiene datos personales (ver [visión](vision.md)).

## 3. La trazabilidad no depende de la infraestructura de la entidad

Los registros de una entidad **MUST NOT** depender de los nodos que opera esa entidad ni de su mediador. Si uno de esos nodos desaparece, o la propia entidad deja de existir, su información y su trazabilidad MUST seguir disponibles en la red, porque deben poder usarse en una auditoría o en una petición de información.

Por eso la información de una entidad MUST persistirse en nodos **ajenos** a ella.

## 4. Asignación de custodios

**La entidad no elige qué nodos custodian su información.** Si pudiera elegirlos, podría pedirles que borrasen registros.

En la v2026-12-beta los custodios se asignan con la **DHT**, sin sorteo ni épocas.

- **Los k más cercanos.** Los custodios de un dato son los **k nodos** (5.1) cuyo identificador está más cerca del hash del dato según la distancia de Kademlia (1.1.1). Como el hash depende del contenido, la entidad no elige dónde se guarda.
- **Nodos elegibles.** Solo cuentan los nodos que han superado el periodo de entrada (6.2.2) y cumplen los mínimos (5.1). Nunca un nodo de entidad de la propia entidad (6.4).
- **Diversidad.** Al recorrer los más cercanos, se salta un nodo si ya hay otro custodio en su misma red (rango de direcciones o sistema autónomo) o detrás del mismo relay (6.3). SHOULD estar además en regiones distintas.
- **Re-replicación.** Si un custodio lleva 1 hora sin emitir latidos (5.1), el siguiente nodo más cercano copia el dato desde los demás custodios. Así siempre hay k copias.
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
| Tope de buzones por Mediator Node | Por fijar con pruebas de rendimiento |

## 6. El nodo y sus funcionalidades complementarias

**Nodo y entidad están desacoplados**. Un nodo es la forma de aportar recursos a la red.

Todo nodo tiene las **funcionalidades del nodo base**. Además, MAY activar **una** de las **funcionalidades complementarias** de la tabla: Mediator, Archive, Push o Relay (también llamadas *tipos* de nodo). Un nodo MUST NOT activar más de una.

Aparte, un nodo MAY configurarse como **nodo de entidad** (6.4). Es independiente de lo anterior: tiene que ver con dar persistencia a una entidad, no con lo que su operador aporta a la red.

| Funcionalidad | Qué hace, además de lo del nodo base | Recursos que aporta |
|---|---|---|
| **Almena Node** (base) | Identidad propia y latidos (6.2), participación en la DHT, respuesta a consultas (sección 1), **acceso público de lectura** a la red (*gateway*, sección 8) y **custodia** de la información que la red le asigna (secciones 3 a 5). | Disco mínimo, ancho de banda y disponibilidad. |
| **Almena Mediator Node** | Aloja los buzones DIDComm de personas y entidades. Solo transporte: no procesa ni guarda nada fuera del buzón (6.0, [interfaz](../interface/index.md)). | Buzones alojados, ancho de banda y disponibilidad. |
| **Almena Archive Node** | Guarda una **copia completa** de la información de la red y construye sobre ella un **índice de búsqueda** (por ejemplo, del directorio de entidades, sección 1.1.1). Sirve de red de seguridad si se pierden los k custodios de un dato y de fuente de sincronización para nodos nuevos. | Disco, cómputo, ancho de banda y disponibilidad. |
| **Almena Push Node** | Avisa a las wallets de un publicador (opcional, [interfaz, 7](../interface/index.md)). | Avisos enviados. |
| **Almena Relay Node** | Da salida a Internet a nodos que no pueden exponerse directamente (por ejemplo, detrás de NAT o de un cortafuegos), reenviando su tráfico (6.3). | Ancho de banda y disponibilidad. |

- **Todo nodo es un Almena Node.** Todo nodo MUST ofrecer la disponibilidad de la sección 1, MUST ofrecer acceso público de lectura (sección 8), directamente o a través de un Relay Node, y MUST aceptar la **custodia** que le asigne la red. Por eso todo nodo MUST aportar un **mínimo de recursos** (sección 5.1).
- **Una sola funcionalidad complementaria por nodo.** Quien quiera aportar varias despliega varios nodos, cada uno con su identidad.
- **Archive Node.** Es voluntario: cualquiera MAY desplegarlo (sección 9). Así la red no depende de un solo operador para estar completa. Los **buzones** MUST NOT formar parte del archivo: sus mensajes son temporales y viven solo en el Mediator Node. **Contenido:** todo lo público de la red: KELs, directorio de entidades, credenciales de Almena Trust, formularios, listas de revocación, registros de actividad y fichas de nodos. Nunca buzones ni nada privado. En la v2026-12-beta se guarda completo, sin fragmentar.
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

- **Tres al azar.** En el alta (*onboarding*), la wallet para una persona y la consola para una entidad asignan por defecto **3 Mediator Nodes** elegidos **al azar** de entre todos los del directorio de nodos (sección 8). SHOULD estar en redes distintas.
- **Sin cambios a voluntad.** En la v2026-12-beta ni la persona ni la entidad pueden elegir cambiar sus mediadores; uno solo se sustituye de forma automática cuando desaparece (ver "Sustitución automática").
- **Cómo se declaran los de una entidad.**
  - La entidad emite una **autorización firmada del papel `mailbox`** de KERI para cada uno, con su clave vigente según su KEL. Para retirarlo emite una autorización que quita el papel. **Prevalece la autorización válida más reciente.**
  - El nodo mediador firma su propio **endpoint** (la URL de servicio) con su clave de nodo.
  - El descubrimiento se hace mediante **OOBI** (*Out-Of-Band Introduction*) de KERI.
  - Al resolver el did:keri de la entidad, sus mediadores aparecen como servicios **`DIDCommMessaging`** de su DID document.
- **Los de una persona** solo se envían a la otra parte dentro de cada relación (primer mensaje y `mailbox-change`), no en el documento del did:peer:4, para que el identificador sea estable. Nunca se publican en la red.
- **Ninguna entidad ni persona necesita operar un nodo propio.**
- **Comportamiento del emisor.** Si no puede entregar un mensaje porque los mediadores del destinatario no responden, el cliente SHOULD guardarlo, reintentarlo más tarde y avisar de que el destinatario no está disponible.
- **Reparto.** Una entidad usa sus 3 mediadores a la vez. Una persona aloja **cada relación en uno solo** de sus 3, elegido al azar, para que ningún mediador vea más de una parte de sus relaciones (F2).
- **Sustitución automática.** Si uno de los mediadores desaparece, la **wallet** (en una persona) o el **nodo de entidad** (en una entidad) lo sustituye por otro elegido al azar, sin intervención del usuario, y avisa del cambio:
  - en una persona, con un mensaje de **cambio de buzón** a cada entidad afectada, entregado en los mediadores de la entidad;
  - en una entidad, con una nueva autorización `mailbox` en su KEL, que prepara el nodo de entidad y aprueban los gestores desde sus wallets.

### 6.2. Identidad de un nodo

- **Identidad propia.** Un nodo tiene su propia identidad: un **AID de KERI transferible**, derivado de la clave pública que el nodo MUST generar en su primer arranque. Es único por construcción y no necesita ningún registro central.
- **Independiente de entidades y personas.** Un nodo se conecta a la red y aporta recursos sin tener configurada ninguna entidad ni ninguna persona.
- **Estable.** El nodo conserva su identidad en cada conexión. Si se borra, el siguiente arranque genera una identidad nueva, y se pierde el historial de la anterior.
- **Rotación.** Como el AID es transferible, el nodo puede rotar su clave sin cambiar de identificador.
- **Latidos.** Un nodo activo MUST emitir periódicamente un **latido** firmado con un contador creciente. La monitorización entre pares lo registra (sección 9).

```mermaid title="Estados de un nodo"
stateDiagram-v2
    direction TB
    [*] --> Nuevo: primer arranque, publica su entrada
    Nuevo --> Elegible: 7 días de disponibilidad probada
    Elegible --> Desviado: reloj a más de 1 s de la mediana
    Desviado --> Elegible: vuelve al margen
    Elegible --> Callado: deja de emitir latidos
    Callado --> Elegible: vuelve a emitir latidos
    Callado --> [*]: 24 h sin latidos (caduca su entrada, identidad recuperable)
    note right of Callado: A la hora se re-replican los datos que custodiaba
    note right of Desviado: No escribe registros ni custodia
```

#### 6.2.1. Recuperación por el propietario

Es un **caso excepcional y acotado**: quien tiene los ficheros de identidad de un nodo que ha dejado de funcionar levanta otro con esa identidad (por ejemplo, desde una copia de seguridad), en lugar de generar una nueva. No es un mecanismo de migración ni de alta disponibilidad.

"Propietario" no implica ningún registro: la red no sabe quién opera un nodo, solo reconoce a quien tiene sus ficheros de identidad. Custodiarlos es responsabilidad de quien los tiene; si los pierde y otro los usa, la red no puede distinguirlo.

- Antes de operar, el nodo MUST comprobar con varios nodos que esa identidad no está activa, es decir, que su último latido tiene más de un tiempo **T** de antigüedad. Si está activa, MUST NOT arrancar con ella.
- Si el nodo antiguo vuelve a conectarse y ve latidos más recientes firmados con su identidad, MUST detenerse.
- Si dos copias operan a la vez, la red lo trata como **duplicidad** y suspende la identidad.
- Tras la recuperación SHOULD rotarse la clave.

#### 6.2.2. Frenos contra identidades múltiples (Sybil)

Crear identidades de nodo no cuesta nada, así que la red no confía en el número de identidades, sino en lo que cada una demuestra:

- **Antigüedad y disponibilidad.** Un nodo nuevo solo puede ser custodio después de un periodo con disponibilidad demostrada por la monitorización entre pares.
- **Recursos demostrados.** La confianza en un nodo depende de pruebas de almacenamiento y recibos de ancho de banda (sección 9). Mil identidades no valen más que una si no aportan mil veces los recursos.
- **Diversidad por red.** La asignación de custodios evita nodos de una misma red (sección 4).

#### 6.2.3. Reloj de los nodos

La hora de los nodos debe ser lo más cercana posible a la real, y los nodos se vigilan entre ellos para que ninguno ensucie la red con horas falsas.

1. **Fuente.** Cada nodo MUST sincronizar su reloj con **NTP autenticado (NTS)** contra al menos **3 fuentes independientes**.
2. **Precisión.** El objetivo es estar a menos de **100 ms** de la hora real. Por encima de **1 s** el nodo se considera **desviado**.
3. **Vigilancia cruzada.** Cada latido lleva la hora del nodo, firmada. Quien lo recibe la compara con la suya descontando la mitad del tiempo de ida y vuelta. Cada nodo calcula su desviación respecto a la **mediana de al menos 5 vecinos**.
4. **Nodo desviado.** Si un nodo se aleja más de 1 s de la mediana:
   1. MUST dejar de escribir registros y de actuar como custodio hasta corregirse;
   2. sus vecinos generan una **evidencia firmada** para la vigilancia entre nodos ([conformidad, capa 3](conformance.md));
   3. vuelve a la normalidad tras varios latidos seguidos dentro del margen.
5. **Rechazo.** Un custodio MUST rechazar un registro cuya hora se aleje más de 1 s de la suya.
6. **Móviles.** A las wallets no se les exige nada: la frescura de una presentación la garantiza el `nonce`.

### 6.3. Almena Relay Node

Permite participar en la red a nodos que no pueden recibir conexiones directas desde Internet. El patrón es el de TURN o los *circuit relays* de libp2p.

- **Sin acceso al contenido.** El tráfico entre un nodo y sus pares MUST ir cifrado de extremo a extremo a través del relay. El relay solo reenvía; no puede leer ni alterar lo que pasa por él, porque todo va firmado.
- **Varios relays.** Un nodo tras un relay SHOULD usar **dos relays elegidos al azar** del directorio de nodos, en redes distintas. Cuántos nodos atiende cada relay lo decide su operador según su capacidad y lo indica en su ficha (8.1). Si no, un relay que falla o que deja de reenviar sus latidos lo haría parecer caído.
- **Latidos.** Los latidos y las pruebas de almacenamiento los firma el propio nodo, así que el relay no puede falsificarlos; solo podría retenerlos, y para eso sirve usar varios. El ancho de banda que reenvía se mide con recibos firmados por los nodos a los que sirve.
- **Custodia.** Un nodo tras un relay custodia igual que cualquier otro.
- **Diversidad de custodios.** Para la diversidad por red (sección 4), los nodos que dependen de un mismo relay cuentan como **una misma red**: si ese relay cae, no deben caer a la vez varias copias de un dato.
- **Lectura pública.** Un nodo tras un relay ofrece su acceso de lectura a través de la dirección del relay.
- **Metadatos.** El relay ve con quién se comunica el nodo y cuánto tráfico mueve. Si un Mediator Node funciona tras un relay, el relay ve además las direcciones IP de las wallets que recogen buzones; por eso un Mediator Node SHOULD exponerse directamente.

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
4. **Autorizada por la entidad.** La vinculación la autoriza la entidad con su umbral M de N, mediante un evento en su KEL, y se puede **revocar** del mismo modo. El nodo solo acepta vincularse con el consentimiento de su operador.
5. **Redundancia.** Una entidad MAY vincular **varios nodos** a la vez para no pararse si uno falla (sección 6.4.1).
6. **Independiente del mediador.** Un nodo vinculado a una entidad no tiene por qué ser su Mediator Node: el mediador guarda buzones con mensajes cifrados; el nodo de entidad maneja los datos ya descifrados.
7. **Datos descifrados solo en los extremos.** Los mensajes descifrados y los datos de la entidad MUST existir solo en sus nodos de entidad y en su almacén. La consola solo los muestra durante una sesión y no guarda nada. Nunca pasan por la red ni por el mediador.
8. **Una sola entidad para la consola.** La consola ve **una sola entidad**, con independencia de cuántos nodos de entidad tenga detrás; el reparto entre nodos es interno.
9. **Claves de uso diario.** Las claves de **cifrado, emisión y registros** de la entidad, y la clave con la que actúa como holder, las genera y las guarda el nodo de entidad en un **almacenamiento protegido de claves** (un módulo de seguridad hardware o equivalente, del que no se pueden extraer). Se generan durante el alta de la entidad, tanto al crearla como al recuperarla, y se autorizan y revocan con M de N en el KEL ([inventario de claves](../cryptography/keys.md)). Los gestores no firman cada credencial ni cada registro.
10. **Sin claves de rotación.** Las claves de rotación KERI de la entidad (las claves de sus gestores) MUST NOT estar en el nodo: se quedan en las wallets de los gestores. El nodo prepara los eventos del KEL y las aprobaciones, y los gestores los firman ([cliente](../client/index.md)).

#### 6.4.1. Varios nodos vinculados: alta disponibilidad

- **Una clave de cifrado por nodo.** Cada nodo vinculado tiene **su propia** clave de cifrado (un par híbrido, P-256 y ML-KEM-768), publicada en el `keyAgreement` del DID document de la entidad y autorizada con M de N en su KEL. Ninguna clave privada se comparte entre nodos.
- **Cifrado para todos.** El holder cifra cada mensaje para **todas** esas claves a la vez (JWE con varios destinatarios). Cualquier nodo vinculado puede descifrarlo con la suya, así que si uno cae los demás siguen pudiendo leer los mensajes nuevos.
- **Recogida sin duplicados.** Todos los nodos vinculados pueden recoger del buzón, pero solo uno procesa cada mensaje: se identifica por su id y se marca como **tomado** en el almacén de la entidad. Un mensaje MUST NOT borrarse del buzón hasta que esté guardado en el almacén: en un almacén externo compartido, o en al menos **dos** nodos vinculados si cada uno es su propio almacén (o en el único que haya).
- **Coordinación entre nodos vinculados.** Cómo comparten o replican los nodos vinculados el almacén de la entidad y cómo deciden cuál procesa cada mensaje es interno de la entidad y queda a cargo de la implementación. Si se comunican entre sí, MUST hacerlo por un **canal cifrado de extremo a extremo, separado de la red**, con acuerdo de claves híbrido ([criptografía, 3](../cryptography/index.md)).

> **Compatibilidad con el desacoplamiento.** Sigue siendo cierto que nodo y entidad están desacoplados: un nodo no **pertenece** a una entidad y su papel en la red no depende de ella. Ser nodo de entidad es un papel adicional y opcional, autorizado por la entidad y revocable, no una funcionalidad complementaria.

## 7. Registros de operación

Hay **dos familias de registros**, separadas:

| Familia | Qué recoge | Dónde vive | Quién accede |
|---|---|---|---|
| **Actividad** (7.1) | Lo que ocurre en una conversación persona–entidad o entidad–entidad: alta y baja de relación, emisión y revocación de credencial, presentación verificada, y emisión, canje y revocación de token. | En la red, en k custodios. | **Público.** Solo contiene códigos, timestamps, claves y hashes con sal; solo una de las partes de la conversación puede completar la información. |
| **Gestión de la entidad** (7.2) | El KEL (gestores y equipos, rotaciones, mediadores, nodos de entidad, claves autorizadas) y la **auditoría interna**: qué gestor aprobó qué. | El KEL, en la red. La auditoría interna, en los nodos de entidad. | El KEL es público. La auditoría interna es **privada**: los gestores y un auditor al que la entidad dé acceso. |

**Inmutables y trazables.** En las dos familias ningún registro se puede borrar ni modificar sin que se detecte (7.3).

### 7.1. Registros de actividad

Aplica el criterio de [principios](principles.md) ("Cómo conviven F1 y F2"): lo público lo firma la entidad; lo que afecta a la persona solo es verificable dentro de la relación o por quien reciba la prueba de una de las partes.

- **Quién escribe y firma.** El registro lo escribe el **nodo de entidad** (6.4), nunca el mediador, que es solo transporte (6.0), y lo firma la **entidad**, con una clave declarada en su DID document público. Así cualquiera puede verificarlo.
- **Qué contiene.**
  - El **tipo de operación** (un código en inglés).
  - La **marca de tiempo** en UTC.
  - Un **compromiso** sobre los detalles de la operación: un hash con sal. Sin la sal, nadie puede saber a qué relación ni a qué persona se refiere.
  - El hash del registro anterior de la cadena (sección 1.2).
- **Duplicidad.** Los watchers de KERI pueden aplicar la misma detección de duplicidad a las cadenas de registros: una entidad que presente dos cadenas distintas queda en evidencia.
- **Recibo para la persona.** En cada operación registrada, la persona recibe en su wallet el **registro completo, ya firmado** por la entidad, y la sal. Con él puede demostrar que la operación existió. La sal solo la revela a quien ella quiera, por ejemplo a un auditor.
- **Publicación por cualquiera de las partes.** Si a las **24 h** el registro no está en la red, la wallet MUST publicarlo ella misma. La firma es de la entidad, así que es igual de válido, y no contiene nada de la persona. Así una entidad no puede omitir un registro.
- **Granularidad.** Hay **una cadena por cada par entidad–nodo de entidad**. Así no se producen bifurcaciones cuando una entidad con varios nodos de entidad registra operaciones a la vez, y la cadena no agrupa las operaciones por relación.
- **Datos personales.** Un registro no contiene datos personales ni identificadores pairwise en claro.

#### 7.1.1. Códigos de operación

| Código | Operación |
|---|---|
| `relationship.created` | Alta de una relación. |
| `relationship.ended` | Baja de una relación. |
| `credential.issued` | Emisión de una credencial. |
| `credential.revoked` | Revocación de una credencial. |
| `presentation.verified` | Presentación de una credencial verificada por la entidad. |
| `token.issued` | Emisión de un token de autorización. |
| `token.redeemed` | Canje de un token de autorización. |
| `token.revoked` | Revocación de un token de autorización, por el banco emisor o a petición de la persona. |
| `audit.anchored` | Anclaje de la auditoría interna (7.3). |
| `record.voided` | Anulación de un registro anterior por error (7.3). |

#### 7.1.2. Formato del registro y del recibo

1. **Registro** (público, firmado por la entidad con una clave vigente de su KEL): la entidad (did:keri) y el nodo de entidad que lleva la cadena; el número de orden en la cadena y el hash del registro anterior; el código de la operación y la hora en UTC; y el **compromiso**, un SHA-256 de la sal más los detalles de la operación.
2. **Detalles** (solo dentro del compromiso, nunca en claro): las dos partes de la relación, el hilo del mensaje y la referencia propia de cada operación (la posición en la lista de estado de una credencial, o la referencia de un token).
3. **Recibo** (solo para la otra parte): el registro firmado, la sal y los detalles. Con ellos se puede comprobar el compromiso.
4. **Cálculo del compromiso:** `SHA-256(sal ‖ JCS(detalles))`. La sal son 32 bytes aleatorios, distintos en cada registro; JCS es la canonicalización JSON del RFC 8785; las dos `parties` se ordenan alfabéticamente. La sal y el compromiso se escriben en base64url sin relleno. Hay un vector de prueba en el [ejemplo de pago con token](../protocols/example-token.md).
5. **Registros técnicos:** `audit.anchored` lleva en claro el hash y el número de la última entrada de la auditoría interna; `record.voided` lleva en claro el número del registro que anula. Ninguno contiene datos personales.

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

- **Qué recoge.** Cada acción de gestión que no va en el KEL: publicar o retirar un formulario, aprobar una operación, invitar a un gestor, configurar un nodo de entidad, iniciar sesión en la consola.
- **Quién firma.** Cada entrada la firma el **gestor** que hizo o aprobó la acción, con su clave de gestor desde su wallet, y el nodo de entidad la encadena. Los inicios de sesión en la consola los anota el propio nodo de entidad.
- **Dónde vive.** En el almacén de la entidad (6.4). Nunca va a la red en claro.
- **Acceso.** Los gestores, y un auditor al que la entidad entregue una copia o acceso.

### 7.3. Inmutabilidad y trazabilidad

Ningún registro, de ninguna de las dos familias, se puede borrar:

1. **Cadena de hashes.** Cada registro contiene el hash del anterior de su cadena y va firmado. Borrar o cambiar uno rompe la cadena.
2. **Solo añadir.** Las implementaciones MUST NOT ofrecer ninguna operación de borrado o modificación de registros. Un error se corrige con un registro nuevo que anula el anterior.
3. **Copias fuera del control de la entidad.** Los registros de actividad viven en k custodios que asigna la red (sección 4), así que la entidad no puede pedir que se borren.
4. **Anclaje de la auditoría privada.** El nodo de entidad publica en la red, **cada 24 h y además tras cada cambio en el KEL**, en la cadena de actividad, un **registro de anclaje** con el hash de la última entrada de la auditoría interna y su número de orden. Así el contenido sigue siendo privado, pero cualquier borrado o reescritura posterior se detecta al comparar con el anclaje.
5. **Duplicidad.** Los watchers de KERI detectan una entidad que presente dos versiones distintas de una cadena o de su KEL.
6. **Recibos.** La persona guarda los registros firmados de sus operaciones y los publica si la entidad no lo hace (7.1). Si la entidad pone otro registro en esa misma posición de su cadena, hay dos registros firmados por ella en el mismo hueco: una duplicidad que los watchers detectan y que prueba el fraude.

### 7.4. Registros de actividad y RGPD (base pendiente de revisión experta)

Para quien no tiene la sal, un registro de actividad es anónimo. Pero la entidad y la persona sí la tienen, así que para ellas es un dato **seudonimizado**, que el RGPD sigue considerando personal. Por eso:

1. **Minimización.** Un registro solo lleva un código de operación, la hora, claves de la entidad y un hash con sal. Nunca nombres, did:peer ni datos en claro.
2. **Sal larga y aleatoria.** La sal MUST tener al menos **256 bits** y ser aleatoria, para que no se pueda adivinar probando valores (ataque de diccionario).
3. **Supresión destruyendo la sal.** Si la persona ejerce su derecho de supresión, la entidad y la wallet MUST borrar la sal. El registro de la red deja de poder asociarse a nadie, pasa a ser anónimo y puede quedarse en la cadena sin romper la inmutabilidad (7.3).
4. **Obligación legal.** Si la entidad debe conservar la prueba por ley, conserva la sal mientras dure esa obligación.

> Esta justificación es una base de diseño. Debe revisarla un experto en protección de datos antes de publicar la especificación.

## 8. Acceso a la red: gateways y lista de arranque

**No hay una URL única obligatoria** de acceso a la red: eso sería un punto central (P4).

- **Gateways (todo nodo).** Todo nodo MUST ofrecer acceso público de **lectura** a la red: es una función del nodo base, no un tipo de nodo. Un nodo expuesto directamente SHOULD usar **su propio dominio y certificado TLS**; uno tras un relay lo ofrece a través de la dirección del relay (6.3). Cada nodo declara su URL de lectura en el **directorio de nodos**.
- **Directorio de nodos.** Ver 8.1.
- **Lista de arranque.** Wallets, consolas de entidad y nodos MUST traer una **lista de arranque** con gateways de **varios operadores distintos**. Es solo una **puerta de entrada** para encontrar la red: no da permisos ni tiene autoridad. Después se actualiza desde el directorio de nodos.
- **Uso.** Quien consulta SHOULD probar varios gateways, elegir al azar o por latencia y cambiar a otro si uno falla.
- **Sin confianza en el gateway.** Todo lo que devuelve un gateway se verifica por hash y firma (sección 1.1). Un gateway no puede mentir: solo puede fallar o negarse a responder, y por eso se usan varios.
- **Solo lectura.** Los gateways sirven para leer la red. Los buzones siguen estando en los mediadores de cada persona y entidad ([interfaz](../interface/index.md)).

### 8.1. Directorio de nodos

**Entrada abierta.** Cualquiera puede levantar un nodo. Nadie firma ni controla el directorio: la integridad de la red sale de sus reglas (periodo de entrada, vigilancia entre nodos, reloj, custodia en k nodos).

1. **Ficha propia.** Cada nodo publica en la DHT una **ficha firmada** con su identidad KERI: su dirección y URL de lectura, su funcionalidad complementaria si la tiene, su fecha de entrada y, solo como información, su implementación y versión. Nadie puede publicar ni cambiar la ficha de otro.
2. **El directorio es la suma de las fichas.** Cualquier nodo las reúne y las sirve en `GET /1.0/nodes` ([interfaz, 6](../interface/index.md)). Quien las recibe verifica la firma de cada una.
3. **Caducidad.** Una ficha caduca a las **24 h** y el nodo la renueva. Si no lo hace, desaparece sola del directorio.
4. **Entrada.** Basta con arrancar y publicar la ficha. Durante el periodo de entrada (5.1) el nodo funciona, pero no es custodio ni mediador.
5. **Baja voluntaria.** El nodo publica una **ficha de baja** firmada.
6. **Inactividad.** Un nodo sin latidos durante 24 h se marca como **inactivo** y no se usa para asignar mediadores ni custodios. Si vuelve, se reincorpora sin repetir el periodo de entrada.
7. **Comprobar lo que declara.** Si un nodo declara una funcionalidad y no responde como tal, sus vecinos lo anotan como incumplimiento y deja de recibir asignaciones.
8. **Exclusión temporal.** Un nodo con varias evidencias de incumplimiento en poco tiempo queda excluido de custodia y mediación durante un periodo, sin que ninguna autoridad tenga que expulsarlo.

**Contenido de la ficha.** Además de lo que indica el punto 1, la ficha lleva las versiones del protocolo que habla el nodo y, en un Relay Node, cuántos nodos acepta.

Referencias del patrón: las *DNS seeds* de Bitcoin y la lista de gateways públicos de IPFS.

> **Fricción con la autosuficiencia.** Los dominios (DNS) y los certificados TLS dependen de servicios externos. Se mitiga con varios dominios de operadores distintos y con la verificación por hash y firma, que hace que la confianza no dependa del DNS ni del certificado.

## 9. Recursos aportados

La red se construye con los recursos que aportan sus **operadores de nodos**, de forma desinteresada o por interés propio. En la v2026-12-beta **no hay recompensas, pagos ni comisiones** (ver "Futuro" más abajo).

- **Medición verificable (se mantiene).** Los recursos se miden con pruebas que otros pueden comprobar, no con lo que declara el propio nodo. Sirve para detectar incumplimientos, elegir custodios fiables (sección 4) y frenar identidades falsas (6.2.2):
  - **Disco custodiado:** pruebas de almacenamiento periódicas sobre la información asignada.
  - **Ancho de banda:** recibos firmados por quien recibe lo servido (otros nodos, wallets o gateways).
  - **Disponibilidad:** comprobaciones de otros nodos durante la vigilancia mutua ([conformidad, capa 3](conformance.md)).
  - **Buzones alojados:** buzones que el nodo aloja para personas y entidades.
- **Pruebas de almacenamiento.**
  1. **Reto al azar.** Una vez al día, un nodo vecino elegido al azar pide a cada custodio un **trozo al azar** de un dato que custodia, con la prueba de que pertenece al dato (camino de un **árbol de Merkle**). Quien comprueba solo necesita el hash del dato.
  2. **Respuesta correcta:** queda una constancia firmada.
  3. **Fallo:** el vecino genera una **evidencia firmada** y el siguiente nodo más cercano copia el dato, para que siga habiendo k copias (sección 4).
  4. **Fallos repetidos:** exclusión temporal (8.1).
- **Futuro (fuera de la v2026-12-beta).** Recompensas a quien opera nodos, comisiones y compraventa de servicios de nodo. Las mediciones anteriores son la base sobre la que se podrían construir.

## 10. Límites contra el abuso

- **Cuotas por entidad y día:** publicaciones y espacio en la red, para frenar abusos y no para cobrar. Los valores se fijarán con las pruebas de rendimiento. Al superar la cuota, la red rechaza con un error claro (`quota_exceeded`) y la entidad puede volver a intentarlo al día siguiente, sin coste.
- **Tope por nodo.** Limita a cuántas personas y entidades presta servicio de mediador un mismo nodo. Como los mediadores se asignan al azar y SHOULD estar en redes distintas (6.1), ninguna parte depende de un solo operador.

**Futuro (fuera de la v2026-12-beta).** Un **mercado de recursos** en el que los operadores ofrezcan servicios de sus nodos con ofertas firmadas, las entidades los contraten con un acuerdo de servicio y la vigilancia entre nodos compruebe su cumplimiento.

## 11. Preguntas abiertas

Ninguna por ahora.
