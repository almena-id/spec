---
title: "Visión y alcance"
sidebar:
  order: 1
---

## Propósito

> Llegar a una plataforma **plenamente operativa** en la que sus integrantes puedan trabajar intercambiando **la menor cantidad de datos posible**, limitando su **visibilidad**, o haciéndolos visibles y usables **solo por las entidades a las que se autorice**.

Todo lo demás en estas especificaciones está al servicio de este propósito.

### Lo que la plataforma garantiza y lo que no

Almena es descentralizada: **cada entidad se autogobierna y se autogestiona**. La plataforma proporciona las **herramientas** para que el propósito y los principios se cumplan (protocolos, formatos, pruebas sin exposición, registros trazables), pero **no puede asegurar** que cada entidad las use bien ni por completo. Una entidad que haga un mal uso o un uso incompleto puede, por ejemplo, pedir más datos de los necesarios o guardar copias que no debería.

Por eso las especificaciones distinguen entre:

- Lo que el **protocolo** impone y cualquier participante puede comprobar (firmas, formatos, vinculación de tokens, registros).
- Lo que depende de la **conducta de cada entidad** y queda bajo su responsabilidad, incluido que sus buzones estén operativos.

Cuando una garantía dependa de la conducta de la entidad, la especificación SHOULD decirlo explícitamente, para que nadie la confunda con una garantía de la plataforma.

### Entidad de verificación

Para dar confianza sin imponer control, la plataforma contará con una **entidad de verificación**. Es una entidad más, con su DID público, cuyo papel es **emitir verificaciones sobre otras entidades**: por ejemplo, que la entidad que se presenta como "Banco Ejemplo" es realmente quien dice ser.

Estas verificaciones son credenciales verificables que se **publican en la red**, ligadas al KEL de la entidad verificada ([la red, 2](network.md)). Así, una wallet o una entidad puede decidir si confía en otra comprobando sus verificaciones, sin que nadie tenga que intervenir en tiempo real.

La entidad de verificación da confianza sobre **quién es** una entidad; no garantiza su conducta posterior (ver el apartado anterior).

**Raíz de confianza.** Al inicio habrá **una única** entidad de verificación, llamada **Almena Trust**. Es la **raíz de confianza** de la plataforma: el primer grado de confianza y la entidad de mayor confianza posible. Su DID público es el punto de partida desde el que cualquier participante puede encadenar la confianza en las demás entidades.

En el futuro **podrá haber más** entidades de verificación. Cuando las haya, su reconocimiento partirá de Almena Trust. En la v2026-12-beta solo existe Almena Trust.

**Qué verifica Almena Trust.** Almena es una **pasarela de interconexión y comunicación verificada**: garantiza con quién se habla, no lo que cada entidad hace con sus datos.

- **Verifica** la **identidad legal** de la entidad (registro mercantil o identificador fiscal) y que **controla su dominio** web.
- **No verifica** cómo elabora una entidad sus credenciales ni cómo comprueba la información que emite. Eso es asunto de cada entidad y de las normas que le apliquen.
- **Revoca** su verificación, con su propia lista de revocación en la red, solo si los datos de identidad eran falsos, si la entidad deja de existir, si pierde el control de su identidad ([incidentes, 3](incidents.md)) o si comete fraude contra la propia red (por ejemplo, una duplicidad en sus registros o en su KEL).
- El mal uso de los datos por parte de una entidad no lo arbitra Almena: es un asunto entre la persona y la entidad, y de las autoridades competentes.

Almena Trust también emite, a petición de los desarrolladores, **credenciales de conformidad** sobre implementaciones de nodo y de wallet (ver [conformidad](conformance.md)).

> **Almena Trust no es un punto central.** Solo verifica ciertas entidades y no hace nada más: no ve ni guarda datos de usuarios, no interviene en los intercambios y la red funciona sin ella. Por eso no es una excepción a la descentralización (P4), y el diseño deja abierta la incorporación de más verificadores.

## 1. Qué es Almena

Almena es una plataforma **descentralizada** y de **código abierto**. En su primera etapa es una plataforma de **identidad**.

La red la forman los *nodos*, que aportan recursos y prestan servicios, sin una autoridad central. Las personas acceden a la red mediante *wallets*, y las entidades se gestionan desde la *consola de entidad*; ambas son los *clientes* de Almena.

Almena ID se define por sus **especificaciones**, que llevan su mismo nombre, no por una implementación concreta. Ninguna implementación tiene privilegios frente a otras. Cualquiera puede construir un nodo o una wallet, en el lenguaje y la tecnología que prefiera, y será parte de Almena si cumple estas especificaciones.

## 2. Qué problema resuelve

Hoy los datos de las personas se **replican** en los sistemas de cada empresa con la que se relacionan. Cada copia es un punto de ataque: las brechas de seguridad en empresas que exponen los datos de sus clientes son constantes. Cuantas más copias existen, mayor es la superficie de ataque y menor el control del propietario sobre sus datos.

Almena propone lo contrario: **los datos no se replican**. Cada participante es propietario de sus datos y los conserva. Cuando otro participante necesita comprobar algo, se le presenta una *credencial verificable* en lugar de entregarle una copia de los datos para que la guarde.

Almena actúa así como una **pasarela de comunicación de datos mediante credenciales verificables**. Ninguna entidad gestiona los datos de todos los usuarios.

### 2.1. Principios fundacionales

Cuatro principios definen la plataforma y prevalecen sobre cualquier otro (ver [principios](principles.md)):

1. **Trazabilidad.** Las operaciones relevantes se registran en la red para que se puedan demostrar después.
2. **Anonimato.** Nadie fuera de una relación pairwise puede relacionar datos con el holder. Para ello la persona usa un *identificador pairwise* distinto en cada relación. Las entidades no necesitan anonimato: su DID document es público.
3. **Seguridad.** Los datos permanecen bajo el control de su propietario y no se replican.
4. **Verificar sin exponer.** Siempre que sea posible, se demuestra algo sin revelar el dato que lo sustenta.

### 2.2. Participantes

- **Personas físicas.** Son los *usuarios* en sentido coloquial. Guardan en su wallet los datos que van obteniendo al relacionarse con las entidades de la plataforma.
- **Entidades.** Organizaciones que, además de ser propietarias de sus datos, actúan como **proveedoras de datos** para las personas.

Formalmente, tanto las personas físicas como las entidades son *usuarios* de Almena. En los documentos, salvo que se indique lo contrario, "usuario" se refiere a una persona física.

### 2.3. Roles

Un mismo participante puede tener varios roles a la vez:

| Rol | Qué hace | Quién puede tenerlo |
|---|---|---|
| *Holder* | Posee datos sobre sí mismo y los presenta cuando quiere. | Personas y entidades |
| *Verifier* | Solicita datos a otro participante y comprueba que son válidos. | Personas y entidades |
| *Issuer* | Emite datos sobre otro participante (por ejemplo, una acreditación). | Algunas entidades |
| *Verificador de entidades* | Emite verificaciones sobre otras entidades (identidad, requisitos cumplidos). Es un caso particular de issuer. | Almena Trust (y futuras entidades de verificación) |

#### Emisión al alcance de cualquier entidad

La plataforma MUST proporcionar **todas las herramientas** para que **cualquier entidad** pueda emitir credenciales verificables (y tokens de autorización), no solo algunas privilegiadas. Almena Trust es **un emisor más** que usa esas mismas herramientas; lo que la distingue es la confianza que se deposita en ella, no un mecanismo distinto.

Se distinguen dos planos:

- **Las herramientas:** formatos, protocolos de emisión y verificación, tipos de credencial, firmas. Es lo que definen estas **especificaciones**.
- **Su uso:** qué credenciales emite cada entidad, a quién y con qué reglas. Corresponde a la **implementación y operación** de cada entidad, y queda bajo su responsabilidad.

### 2.4. Componentes

- El **nodo** contiene la red y forma parte de ella. Es la forma de **aportar recursos a la red** (disco, ancho de banda, disponibilidad). Tiene unas funciones base (custodia, lectura pública de la red) y MAY activar una funcionalidad complementaria: mediador, archivo, push o relay (ver [la red, 6](network.md)). Las recompensas quedan para el futuro (ver [la red, 9](network.md)).
- La **wallet** (móvil) permite a la persona relacionarse con la red en lo que se refiere a **firma** y **mensajería**, y guarda los datos que obtiene de las entidades. Es solo para personas.
- La **consola de entidad** (escritorio) permite a los gestores de una entidad gestionarla. No guarda estado: una persona inicia sesión con un QR desde su wallet, y la consola trabaja a través de los nodos de la entidad ([cliente](../client/index.md)).

```mermaid title="Almena de un vistazo: quién participa y qué pasa entre ellos"
flowchart TB
    subgraph persons["Personas"]
        P(["Persona"]):::person --- W("Wallet<br/>(móvil)"):::wallet
    end
    subgraph entities["Entidades"]
        M(["Gestores<br/>(personas con wallet)"]):::person --- C[["Consola de entidad<br/>(escritorio, sin estado)"]]:::console
        C --- EN["Nodo(s) de entidad"]:::entity
        EN --- ES[("Almacén de la entidad")]:::store
    end
    subgraph net["Red Almena: nodos de operadores"]
        MED["Mediadores<br/>(buzones)"]:::mediator
        CUS["Custodios<br/>(DID, registros, formularios,<br/>listas de estado)"]:::base
    end
    T["Almena Trust<br/>(verifica entidades)"]:::trust
    W <-- "mensajes cifrados" --> MED
    MED <-- "mensajes cifrados" --> EN
    W -- "lee y verifica" --> CUS
    EN -- "publica registros y formularios" --> CUS
    T -- "credencial de identidad" --> EN
    M -. "aprobaciones firmadas en su wallet" .-> EN
```

#### Modelo entidad–nodo (desacoplado)

- Una **entidad** es un elemento **lógico** de la plataforma: una identidad (su DID) con sus usuarios gestores, sus relaciones y sus credenciales.
- Un **nodo** es un elemento **físico** de la red: software en ejecución que aporta recursos. Lo opera un *operador*, que puede ser una entidad, una persona o cualquier organización.
- **Nodo y entidad están desacoplados.** Un nodo no pertenece a una entidad: ofrece los servicios que su operador configure. Personas y entidades reciben sus mensajes en **mediadores** que se les asignan al azar al darse de alta.
- **Nodo de entidad.** Toda entidad tiene al menos un nodo de entidad: un nodo vinculado a ella, con autorización M de N en su configuración, que actúa en su nombre. Guarda sus claves de uso diario y es la única vía a su **almacén de la entidad**, donde viven sus mensajes descifrados y sus datos; el nodo puede ser el propio almacén o acceder a uno bajo el control de la entidad. Nada de eso va a la red. No cambia la identidad del nodo ni tiene relación con lo que aporta a la red ([la red, 6.4](network.md)).

> **Asignación de mediadores.** En el alta, a cada persona y a cada entidad se le asignan **3 Mediator Nodes al azar** de entre todos los disponibles. En la v2026-12-beta no se cambian a voluntad; uno solo se sustituye de forma automática si desaparece. Ninguna persona ni entidad necesita operar un Mediator Node propio. Los de una entidad se declaran en su configuración, aprobada con M de N; los de una persona solo se envían a la otra parte dentro de cada relación (primer mensaje y `mailbox-change`) ([la red, 6.1](network.md)).

- **Lo lógico y lo físico.** La información de la plataforma (DID documents públicos, registros) **vive en la red** y no depende de un nodo concreto. Otros recursos, como los **buzones de mensajería**, son físicos: existen en un nodo concreto y dependen de que ese nodo esté operativo. Por eso a cada persona y a cada entidad se le asignan 3 mediadores, y la wallet o el nodo de entidad sustituyen automáticamente el que desaparezca ([la red, 6.1](network.md)).

### 2.5. Identidades

Cada participante tiene su propia identidad, basada en *identificadores descentralizados* (DID), pero las de personas y entidades se tratan de forma distinta:

| | Entidades | Personas físicas |
|---|---|---|
| **Identificador** | Un DID propio y estable. | Un DID *pairwise* distinto para cada relación. |
| **DID document** | **Público.** Cualquiera puede consultarlo; no hay problema en ello. | **Privado.** Se intercambia solo entre los participantes de la relación. Nunca se publica en la red. |

Una entidad no actúa sola: la **gestionan usuarios** (personas físicas) que firman, cada uno con su propia clave, las operaciones que hacen en nombre de la entidad. Así cada operación de una entidad queda atribuida a quien la firmó, lo que aporta trazabilidad.

**Claves de gestor.** Cada gestor tiene, en su dispositivo móvil, su propia clave para la entidad en el almacén en hardware de su wallet, que nunca se sincroniza. Son las claves de rotación KERI de la entidad: nunca van a un nodo ni a la consola. Cada entidad configura su flujo de aprobación (un gestor solo o mancomunado, con el número que decida). Cada gestor tiene una sola clave y cuenta como un voto en el umbral M de N, y cambiar de dispositivo sigue el flujo de aprobación de la entidad. Si un gestor pierde su dispositivo, los demás retiran su clave; si no llegan al umbral, por ejemplo porque la entidad tiene un solo gestor, la entidad recupera el control con su **clave de respaldo**, una hoja impresa que la consola genera en el alta ([cliente](../client/index.md)).

**Gestión desde la consola de entidad.** Una entidad se gestiona desde la **consola de entidad**, un cliente de escritorio que no guarda estado. Un gestor inicia sesión con un QR desde su wallet, presentando la **credencial de gestor** que le emitió la entidad; su cuenta es su identidad en su wallet. Desde la consola se **crean** entidades (*onboarding*), se diseñan y publican formularios, se administran gestores y nodos y se preparan operaciones. Cada aprobación la firma el gestor en su wallet, y la entidad exige un umbral M de N mediante KERI (ver 5.2). Así no hace falta ningún recurso centralizado ni base de datos de gestión (ver [cliente](../client/index.md)).

**Llaves físicas (FIDO2): fuera de la v2026-12-beta.** Una llave FIDO2 no puede firmar credenciales, mensajes ni eventos KERI, y la recuperación y la autorización de gestores ya se resuelven sin ellas. Quedan como mejora futura.

### 2.6. Comunicación

Los participantes se comunican mediante **DIDComm v2**, usando *mediadores*: cada parte recibe en los suyos (ver 2.4):

1. Cuando una entidad y una persona establecen su relación pairwise, la wallet abre un **buzón** para esa relación en sus propios mediadores, y la entidad recibe en los suyos.
2. La entidad deja los mensajes para la persona en el buzón de la persona, y la persona los recoge con su wallet. La persona deja los mensajes para la entidad en los mediadores de la entidad.
3. La wallet no necesita estar siempre conectada ni exponer una dirección propia: recoge y deja mensajes cuando quiere.

Una wallet se comunica, por tanto, con sus propios mediadores para recibir y con los de cada entidad para entregar.

### 2.7. Qué guarda la red

*(El modelo completo de la red, con disponibilidad, custodia y grados de persistencia, está en [la red](network.md).)*

La red **no guarda ningún dato personal**. Guarda:

- Los DID documents públicos de las entidades.
- El registro de ciertas operaciones firmadas, para que haya trazabilidad y se puedan demostrar.

El registro lo firma la entidad y no contiene datos personales ni identificadores pairwise en claro; la persona recibe un recibo con el que puede demostrarlo. Las operaciones que se registran y sus códigos están en [la red, 7.1.1](network.md).

### 2.8. Niveles de exposición de los datos

Almena distingue tres formas de compartir un dato, de más a menos expuesta:

| Nivel | Qué recibe el verifier | Ejemplo |
|---|---|---|
| **1. Credencial completa** | El dato, firmado por el issuer. | Certificado de titularidad de cuenta que exige un procedimiento regulatorio. |
| **2. Divulgación selectiva** | Solo los atributos necesarios de una credencial. | El nombre del titular, sin el resto del certificado. |
| **3. Prueba o token sin el dato** | La demostración de un hecho o un permiso, sin el dato. | "Es mayor de edad"; el token de autorización de cargo de [UC-01](use-cases.md). |

El nivel 1 existe porque la regulación lo exige en ciertos procedimientos. El objetivo de Almena es que el nivel 3 sea lo habitual.

### 2.9. Requisitos transversales

Almena es descentralizada y puede dar servicio en todo el mundo. Eso impone dos requisitos que afectan a todos los componentes:

- **Multiidioma solo en la presentación.** El idioma por defecto de la plataforma es el **inglés**. Protocolos, mensajes, datos, identificadores y códigos de error se definen en inglés y son independientes del idioma. El multiidioma solo afecta a la **capa de presentación** de las aplicaciones (la interfaz de una wallet o la de administración de un nodo), que MAY traducir lo que muestra al usuario. Todo código viaja en inglés y cada aplicación lo traduce al presentarlo.
- **Tiempo fiable.** La trazabilidad depende de que todas las marcas de tiempo sean comparables. Ningún nodo puede estar desincronizado con la hora real, sea cual sea su zona horaria o su horario de verano o invierno. Por eso todas las marcas de tiempo de la plataforma MUST expresarse en **UTC**, nunca en hora local, y los nodos MUST mantener su reloj sincronizado con una fuente de tiempo fiable. La hora local solo existe en la presentación al usuario.

- **Autosuficiencia.** La plataforma es autosuficiente: **no depende de recursos externos** (redes públicas de terceros, blockchains públicas, servicios en la nube de terceros), al menos inicialmente. Todo lo que necesita lo aportan sus propios nodos.

  > **Fricción aceptada con el tiempo fiable.** La hora real (UTC) viene, por definición, de fuera: relojes atómicos, GNSS o servidores de tiempo. Se acepta esa dependencia, limitada a la referencia de tiempo: cada nodo usa NTS contra al menos 3 fuentes y los nodos comparan sus relojes entre ellos para detectar a los que se desvíen ([la red, 6.2.3](network.md)).

  > **Fricción aceptada: avisos push.** Para despertar a una wallet móvil hace falta el servicio de avisos del sistema operativo. Se acepta esta dependencia, limitada a un aviso vacío de "hay mensajes" que envía el servicio de push de cada wallet, no la red. Ver [interfaz, 7](../interface/index.md).

### 2.10. Un ejemplo del universo Almena

Un escenario ilustrativo, con nombres ficticios, de cómo podría ser una pequeña parte de la red un día cualquiera. Muestra los distintos tipos de nodo, los dos clientes y cómo se relacionan, en cuatro diagramas.

```mermaid title="Un día en el universo Almena (1/4): buzones y avisos"
flowchart TB
    ANA("Ana<br/>wallet en su teléfono"):::wallet
    LUIS("Luis<br/>wallet en su teléfono"):::wallet
    MED1["Mediator Node<br/>(empresa de alojamiento)"]:::mediator
    MED2["Mediator Node<br/>(voluntario)"]:::mediator
    CNODE["Ayuntamiento de Riberalta<br/>nodo de entidad, también Mediator Node"]:::entity
    PUSH["Push Node<br/>(un editor de wallets)"]:::push
    ANA -- "buzones de sus relaciones" --> MED1
    ANA -- "buzones" --> CNODE
    LUIS -- "buzones" --> MED2
    MED1 -- "aviso vacío" --> PUSH
    PUSH -. "aviso del sistema" .-> ANA
```

```mermaid title="Un día en el universo Almena (2/4): lo que hacen las personas con las entidades"
flowchart TB
    ANA("Ana<br/>wallet en su teléfono"):::wallet
    LUIS("Luis<br/>wallet en su teléfono"):::wallet
    KN1["Banco del Norte<br/>nodo de entidad A"]:::entity
    BNODE["Librería de la Esquina<br/>nodo de entidad"]:::entity
    CNODE["Ayuntamiento de Riberalta<br/>nodo de entidad"]:::entity
    ANA -- "credencial de cuenta bancaria" --> KN1
    ANA -- "token para la librería" --> BNODE
    LUIS -- "prueba que vive en Riberalta" --> CNODE
```

```mermaid title="Un día en el universo Almena (3/4): cómo funcionan las entidades"
flowchart TB
    MARTA("Marta, dueña de la librería<br/>wallet en su teléfono"):::wallet
    BEA("Bea, empleada del banco<br/>wallet en su teléfono"):::wallet
    subgraph bookshop["Librería de la Esquina (entidad)"]
        BLAP[["Consola en el portátil de la tienda"]]:::console
        BNODE["Nodo de entidad en la trastienda"]:::entity
    end
    RELAY["Relay Node<br/>(proveedor de internet)"]:::relay
    subgraph bank["Banco del Norte (entidad)"]
        KCON[["Consolas en la sucursal"]]:::console
        KN1["Nodo de entidad A"]:::entity
        KN2["Nodo de entidad B"]:::entity
        KST[("Almacén de entidad compartido")]:::store
    end
    MARTA -- "inicio de sesión con QR y aprobaciones" --> BLAP
    BLAP --> BNODE
    BNODE --- RELAY
    BEA -- "inicio de sesión con QR y aprobaciones" --> KCON
    KCON --> KN1
    KN1 --- KST
    KN2 --- KST
    BNODE -- "cobra el token" --> KN1
```

```mermaid title="Un día en el universo Almena (4/4): lo que llega a la red"
flowchart TB
    TRUST["Almena Trust<br/>(nodo de entidad)"]:::trust
    subgraph ents["Nodos de entidad"]
        KN1["Banco del Norte<br/>nodo de entidad A"]:::entity
        BNODE["Librería de la Esquina<br/>nodo de entidad"]:::entity
        CNODE["Ayuntamiento de Riberalta<br/>nodo de entidad"]:::entity
    end
    subgraph network["Nodos aportados por operadores"]
        BASE1["Nodo base<br/>(voluntario en casa)"]:::base
        BASE2["Nodo base<br/>(cooperativa)"]:::base
        ARCH["Archive Node<br/>(universidad)"]:::archive
    end
    TRUST -- "credencial de identidad" --> KN1
    TRUST -- "credencial de identidad" --> BNODE
    TRUST -- "credencial de identidad" --> CNODE
    KN1 -- "registros y listas de estado" --> BASE1
    KN1 -- "registros" --> BASE2
    KN1 -- "registros" --> ARCH
    CNODE -- "formularios y registros" --> BASE2
```

| Qué se ve | Qué muestra |
|---|---|
| **Ana, Luis, Marta y Bea** | Personas con la wallet en su teléfono. Marta y Bea además son gestoras de una entidad: inician sesión en su consola con un QR y aprueban desde su propia wallet. |
| **Librería de la Esquina** | Una entidad pequeña: un portátil con la consola y un único nodo de entidad en la trastienda, que no puede recibir conexiones desde internet y sale a través de un Relay Node. Recibe tokens de pago y los cobra en el banco. |
| **Banco del Norte** | Una entidad grande: varias consolas y dos nodos de entidad que comparten un almacén de entidad, para no detenerse si uno falla. Emite credenciales de cuenta y tokens de pago. |
| **Ayuntamiento de Riberalta** | Una entidad cuyo nodo es además Mediator Node para cualquiera: ser nodo de entidad y aportar a la red son cosas independientes. |
| **Almena Trust** | Verifica la identidad de las entidades y publica su credencial de identidad. No participa en los intercambios. |
| **Mediator, Archive, Push y Relay Nodes** | Los operan actores muy distintos (una empresa de alojamiento, un voluntario, una universidad, un proveedor de internet, un editor de wallets). Cada uno tiene como mucho una función complementaria. |
| **Nodos base** | Voluntarios y una cooperativa que solo aportan custodia y lectura pública. Los registros del banco acaban en ellos, no en los nodos del propio banco. |

Las flechas entre personas y entidades son mensajes, que siempre viajan cifrados a través de sus mediadores. Los mediadores de Ana se eligen al azar y no los opera ninguna de las entidades con las que trata, y los registros de cada entidad los guardan nodos ajenos a ella.

## 3. Objetivos

1. **Soberanía de los datos.** Cada usuario es propietario de sus datos y decide con quién los comparte. Ningún participante concentra los datos de los demás.
2. **Implementaciones independientes.** Un equipo puede construir una wallet sin conocer el funcionamiento interno del nodo, y al revés.
3. **Interoperabilidad.** Cualquier wallet conforme funciona con cualquier nodo conforme.
4. **Sin punto central de control.** Ningún participante es imprescindible para que la red funcione.
5. **Especificaciones abiertas.** Los documentos son públicos y se pueden implementar sin pedir permiso.

## 4. Alcance de la primera versión (v2026-12-beta)

**Alcance congelado.** El alcance de la v2026-12-beta es lo que ya está documentado en estas especificaciones: es suficiente. Ahora toca **completarlo sin ampliarlo**, especificando cada parte con lo mínimo que funcione (P1). Única ampliación posterior, decidida el mismo día: el desacoplamiento entre nodo y entidad, con la medición de recursos. Las recompensas y el mercado de recursos salieron de la v2026-12-beta.

**Entra:**

- **Relaciones entidad–persona**, y las **relaciones entidad–entidad** necesarias para el caso de uso de referencia [UC-01](use-cases.md) (canje de un token de autorización). Las relaciones entre personas quedan para versiones posteriores.
- Operaciones sobre la relación entidad–persona:
  - **Emisión:** la persona solicita una credencial verificable y la entidad (como issuer) se la emite.
  - **Verificación:** la persona presenta una credencial y la entidad (como verifier) la comprueba, a petición de la entidad o por iniciativa de la persona.
- Ambas siguen **un mismo flujo** (ver 4.1).
- **Token de autorización** ([UC-01](use-cases.md)): emisión por parte de una entidad, a petición de la persona, de un token personal e intransferible para otra entidad; su canje entre entidades, su caducidad, autorrenovación y revocación.
- **Nodos como aportación de recursos**: un tipo por nodo (Almena Node base, o Mediator, Archive, Push o Relay Node) y medición verificable de los recursos aportados. Las **recompensas**, las comisiones y el **mercado de recursos** quedan para el futuro ([la red, 9 y 10](network.md)).
- Marco común: visión, principios, glosario y convenciones.
- Arquitectura de alto nivel: qué es un nodo, qué son los clientes (wallet y consola de entidad) y cómo se relacionan.
- Contrato nodo–cliente: cómo se comunican, con qué mensajes y qué errores.
- Requisitos mínimos de un nodo, una wallet y una consola de entidad para ser conformes.

**No entra (por ahora):**

- Implementaciones de referencia (irán en un proyecto aparte).
- Comunicación entre nodos más allá de lo que exigen el modelo de [la red](network.md), los registros y las relaciones entidad–entidad de UC-01.
- Gobernanza de la red y modelos económicos: recompensas, comisiones, mercado de recursos y grados de persistencia de pago.
- Optimizaciones de rendimiento y escalabilidad.
- Cualquier funcionalidad que no esté ya recogida en estos documentos.

### 4.1. Un patrón, dos variantes

Emisión y verificación siguen **el mismo flujo**: formulario → solicitud firmada → acuse → respuesta. En los dos casos un holder (persona o entidad) demuestra algo a una entidad; solo cambia la **consecuencia**:

| | Emisión | Verificación |
|---|---|---|
| Qué hace la entidad | Afirma algo nuevo de lo que es fuente | Solo comprueba credenciales de otros |
| Qué responde | Una credencial, o un rechazo | Un resultado: aceptada o rechazada |
| Qué queda | La credencial en la wallet del holder | Nada más que el registro; la entidad SHOULD NOT quedarse una copia |

Cada intercambio parte de un **formulario** que la entidad publica y versiona en la red (ver [protocolos](../protocols/index.md)).

Especificar un único flujo reduce el trabajo y garantiza que ambas operaciones se comportan igual en lo común (identificación, firma, errores, registro).

> **Regla de alcance:** una idea nueva que no esté ya recogida se apunta para una versión futura, pero no entra en la v2026-12-beta.

## 5. Estándares y normativa

### 5.1. El estándar Almena

Almena **publica su propio estándar**: estas especificaciones, junto con los vocabularios y tipos que defina (por ejemplo, tipos de credencial y sus traducciones de presentación), serán públicos, consultables y reutilizables por cualquiera, dentro o fuera de la plataforma.

El estándar Almena es sobre todo un **perfil** de estándares existentes: elige, combina y restringe lo que ya está definido, y solo especifica algo propio cuando no existe alternativa adecuada.

### 5.2. Estándares de referencia

Siempre que sea posible se usan estándares ya definidos por los grandes organismos, con preferencia por **W3C** (DID, Verifiable Credentials) y por la **Decentralized Identity Foundation** (DIDComm v2), además de los del **IETF** (RFC 3339, BCP 47, etc.).

**Identificadores:**

- **Entidades: KERI** (*Key Event Receipt Infrastructure*), expuesto como **`did:keri`**. Cada entidad, incluida Almena Trust, tiene un identificador autocertificado (AID) y un registro de eventos de claves (KEL) encadenado y firmado. Aporta:
  - **Pre-rotación:** la entidad compromete por adelantado la siguiente clave, de modo que la exposición de la clave actual no permite tomar el control. No protege si roban un dispositivo que guarda las dos; para eso están los otros gestores y la clave de respaldo, guardada fuera de línea ([cliente](../client/index.md)).
  - **Umbral multifirma M de N:** varias claves de varios gestores (claves en el almacén en hardware de la wallet de cada gestor) controlan la identidad.
  - **Protección parcial frente a un ordenador cuántico:** como las claves siguientes solo se publican como resumen, un ordenador cuántico no puede deducirlas ni rotar la identidad. Sí podría falsificar firmas de las claves vigentes, un riesgo aceptado hasta que el KEL lleve claves poscuánticas ([criptografía, 4](../cryptography/index.md)).
  - **Sin testigos:** KERI permite identificadores sin testigos, y Almena lo usa así. El KEL se guarda como cualquier otro dato, en nodos custodios asignados por la red ([la red, 1.2](network.md)).
  - **Detección de duplicidad:** los custodios del KEL y los Archive Nodes guardan la primera versión que ven de cada evento y cualquier otra versión firmada por la entidad, así que una entidad que presente dos historias distintas queda en evidencia.
- **Personas (pairwise): did:peer:4**. El DID document se intercambia solo entre las dos partes, como exige F2, y es nativo de DIDComm v2.
- KERI se usa **solo para identificadores y gestión de claves**. Las credenciales siguen siendo **SD-JWT VC** y la mensajería **DIDComm v2**. **Descartado:** ACDC, el formato de credencial nativo de KERI.

> **Fricciones conocidas.**
> - **CESR:** KERI usa su propia codificación (CESR), distinta de JOSE/JWT, que es la de SD-JWT VC y DIDComm. Hay que convivir con las dos.
> - **Exposición como DID:** el AID se expresa como **`did:keri`**. `did:webs` se descarta porque depende del DNS. Como `did:keri` es todavía un borrador, Almena fijará su perfil en su propio estándar.
> - **P-256:** CESR define códigos para claves y firmas P-256 (ECDSA secp256r1), algo importante porque es la curva de ES256 y la que admiten los almacenes de claves en hardware de los dispositivos. CESR aún no define códigos para ML-DSA, así que de momento el KEL solo lleva claves P-256 ([criptografía, 4](../cryptography/index.md)).

**Formato de credencial:**

- **SD-JWT VC** firmado con **ES256** (curva **P-256**), compatible con el almacenamiento seguro de los dispositivos, o con la firma compuesta **ML-DSA-65 + ES256** según [criptografía, 4](../cryptography/index.md). Cubre los niveles 1 y 2 de exposición (credencial completa y divulgación selectiva).
- **Predicados** (nivel 3) mediante **claims booleanos precalculados por el issuer** (por ejemplo `age_over_18`, al estilo de los mDL).
- **No correlación** mediante **lotes de credenciales de un solo uso**: la wallet usa una credencial distinta en cada presentación, para que no se puedan ligar por la clave ni por la firma. Las copias de una credencial comparten su posición en la lista de revocación y sus fechas, así que verificadores que junten lo recibido podrían saber que vienen de la misma credencial. Se acepta por sencillez.
- **Firmas BBS: evolución futura.** La versión actual mantiene los lotes de copias. BBS haría las presentaciones no vinculables incluso si el emisor y el verificador se ponen de acuerdo, y eliminaría la necesidad de lotes. No se adopta todavía porque su estándar no es definitivo y el hardware seguro de los dispositivos no lo soporta hoy. SHOULD reconsiderarse cuando cambien ambas condiciones (P9). BBS tampoco es poscuántica: sus pruebas conservan la privacidad incluso frente a un ordenador cuántico, pero sus firmas se podrían falsificar, así que solo podría adoptarse junto con una firma poscuántica.
- **SD-JWT VC del IETF, no el modelo W3C VC 2.0.** Las credenciales usan el tipo de medio `application/dc+sd-jwt`. El claim `iss` es el did:keri del emisor y el `kid` identifica su clave de emisión en la configuración de la entidad ([la red, 6.4.2](network.md)).
- **Vinculación al titular.** La credencial de una persona se ata a una clave de titular propia de cada copia (`cnf`), no al did:peer de la relación. Se emite en lotes de 10 copias de un solo uso y se presenta con un Key Binding JWT con el `nonce` y la audiencia del verificador. Las claves viven en el chip seguro del dispositivo y no se sincronizan ([cliente](../client/index.md)). La de una entidad se ata a una clave de su did:keri, sin lotes, y una credencial de gestor se emite en una sola copia.
- **Metadatos de tipo (`vct`).** Cada tipo de credencial publica sus metadatos: esquema y textos de presentación en varios idiomas. Resuelven las traducciones de presentación y encajan con los [formularios](../protocols/index.md). Los metadatos de los tipos que define **Almena** (credencial de identidad de entidad y credencial de conformidad) forman parte de su estándar publicado. Cada **entidad** define y publica en la red sus propios tipos y formularios (se autoaprovisiona); su contenido es asunto suyo (P10).
- **Revocación.** Se usa *Token Status List* del IETF. La lista se publica como **contenido de la red** (k custodios, localizable por la DHT), firmada con la clave de emisión de la entidad. Cada credencial lleva en `status` la referencia a su lista y su posición. Quien verifica la consulta en cualquier nodo, sin que la entidad sepa qué credencial comprueba.

> **Excepción justificada a P7.** P7 prefiere los estándares de grandes organismos como W3C. Se elige el del IETF porque es más simple, no necesita JSON-LD y está alineado con eIDAS 2 (ARF). Es un estándar abierto, así que la divergencia es solo de organismo.

**Criptografía.** Los algoritmos, el cifrado, las firmas, la derivación de claves y la transición a la criptografía poscuántica se especifican en [criptografía](../cryptography/index.md). En resumen: el cifrado ya es híbrido (ML-KEM-768 + P-256), porque lo que se cifra hoy podría descifrarlo un futuro ordenador cuántico; las firmas pasan poco a poco de ES256 a la firma compuesta ML-DSA-65 + ES256.

### 5.3. Normativa

Almena se apoya en estándares existentes cuando encajan, pero **prima el sentido común**. Puede haber decisiones de diseño que no cumplan una norma concreta, y eso es aceptable si está justificado.

Lo que no es aceptable es divergir sin saberlo. Por eso cada especificación SHOULD identificar los puntos de fricción o conflicto con las normas relevantes, en especial:

- **RGPD** (*GDPR*, Reglamento General de Protección de Datos).
- **eIDAS 2** y el marco europeo de la *European Digital Identity Wallet*. Un punto de fricción previsible: la EUDI Wallet se apoya en OpenID4VCI/OpenID4VP para emitir y presentar, mientras que Almena usa DIDComm v2.

Cada fricción detectada se documenta indicando qué dice la norma, qué decide Almena y por qué, en [fricciones con la regulación](regulation.md).

## 6. Público

- **Desarrolladores de nodos:** construyen el software que forma la red.
- **Desarrolladores de clientes:** construyen las wallets con las que las personas usan la red y las consolas con las que se gestionan las entidades.
- **Operadores de nodos:** despliegan y mantienen nodos. *(Su documentación no es prioritaria en v2026-12-beta.)*

## 7. Preguntas abiertas

Ninguna por ahora.
