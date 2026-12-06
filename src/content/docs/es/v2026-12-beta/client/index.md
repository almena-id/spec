---
title: "Especificación del cliente"
sidebar:
  order: 0
  label: "Especificación"
---

Requisitos que debe cumplir un cliente conforme. No depende de nada en `node/`.

## Dos clientes, dos papeles

Almena tiene dos tipos de cliente, cada uno para un solo tipo de usuario:

| | **Wallet** (móvil) | **Consola de entidad** (escritorio) |
|---|---|---|
| **Para quién** | Solo personas físicas. | Solo entidades, manejada por sus gestores. |
| **Dónde funciona** | Teléfono o tableta. | Ordenador. |
| **Qué guarda** | La semilla, las claves, las relaciones y las credenciales de la persona, incluidas sus **credenciales de gestor** y sus **claves de gestor**. | **Nada.** No guarda estado: ninguna clave, dato de la entidad ni credencial sobrevive a la sesión. |
| **Cómo se usa** | La persona la desbloquea con una verificación local del usuario. | Una persona inicia sesión con un QR desde su wallet y gestiona las entidades que su cuenta le permite ([inicio de sesión](#inicio-de-sesión-en-la-consola)). |
| **Qué firma** | Todo lo que firma la persona, y cada aprobación que da como gestora. | Nada. Las aprobaciones se firman en la wallet del gestor. |

1. **La cuenta.** La cuenta de una persona es su identidad en su wallet: la semilla y las claves de esa wallet. No hay una cuenta de usuario central.
2. **Gestionar una entidad.** La relación entre una persona y cada entidad que gestiona es una **credencial de gestor** que emite la propia entidad ([credencial de gestor](#credencial-de-gestor)). Con ella la persona inicia sesión en la consola y la entidad sabe cuáles de sus claves de gestor son suyas.
3. **Dónde vive la entidad.** Las claves y los datos de una entidad los guardan sus **nodos de entidad**, nunca la consola ni las wallets de los gestores ([la red, 6.4](../framework/network.md)). La excepción son las **claves de rotación KERI** de los gestores, que se quedan en sus wallets.

```mermaid title="Quién guarda qué: wallet, consola de entidad, nodo de entidad y almacén de la entidad"
flowchart TB
    subgraph person["Móvil del gestor"]
        W("Wallet<br/>semilla, credenciales,<br/>credencial de gestor,<br/>claves de gestor (rotación)"):::wallet
    end
    subgraph desk["Ordenador"]
        C[["Consola de entidad<br/>sin estado: no guarda nada"]]:::console
    end
    subgraph ent["La entidad"]
        N["Nodo de entidad (1 o más)<br/>claves de uso diario<br/>en almacenamiento protegido"]:::entity
        S[("Almacén de la entidad<br/>el propio nodo o<br/>un almacén al que accede")]:::store
    end
    W -- "inicio por QR:<br/>credencial de gestor" --> C
    C -- "interfaz de gestión<br/>(leer y preparar)" --> N
    N -- "approval-request" --> W
    W -- "aprobación firmada<br/>con la clave de gestor" --> N
    N --- S
```

## Wallet (móvil)

### Protección del acceso y de las claves

1. **Verificación del usuario antes de cada operación sensible.** Una wallet MUST exigir una verificación local del usuario (biometría del dispositivo o un método equivalente, como un PIN del sistema) antes de firmar, emitir una presentación, autorizar un token, aprobar una operación como gestor o cambiar la configuración de seguridad.
2. **Claves en almacenamiento seguro.** Las claves privadas de la persona SHOULD guardarse en un almacenamiento seguro del dispositivo y MUST NOT salir de él en claro. La clave que desbloquea la wallet en el dispositivo SHOULD estar respaldada por hardware y no ser exportable. Las claves de la persona MAY moverse a un dispositivo nuevo según la sección "Cambio de dispositivo". Las firmas usan ES256 sobre P-256, compatible con ese almacenamiento, o, en claves de titular con un chip que admita ML-DSA, la compuesta ML-DSA-65 + ES256 (sección "Credenciales: lotes y vinculación al titular"; [criptografía](../cryptography/index.md)).
3. **Llaves físicas (FIDO2): fuera de la v2026-12-beta.** Recuperar una identidad y autorizar a un gestor ya se resuelven sin ellas. Se podrán añadir más adelante, por ejemplo como clave de respaldo de una entidad.

### Perfil

1. **Una persona por wallet.** Una wallet tiene **un solo perfil**, el de la persona que la usa. No tiene perfiles de entidad: las entidades se gestionan desde la consola.
2. **Mediadores.** Al crear el perfil, la wallet le asigna **3 mediadores al azar** del directorio de nodos, reunido de al menos dos gateways ([la red, 8](../framework/network.md)), sin preguntar nada a la persona. Crear el perfil y restaurarlo con el kit de recuperación MUST NOT necesitar conexión: sin ella, la wallet los asigna la primera vez que la tiene y, en todo caso, antes de usarlos (un código de mostrador, una relación, el registro de push), también a través de la conexión de una consola en un mostrador ([protocolos](../protocols/index.md)). En la v2026-12-beta no se cambian a voluntad; uno solo se sustituye de forma automática si desaparece ([la red, 6.1](../framework/network.md)).
3. **Papel de gestor.** Si la persona gestiona entidades, su wallet guarda además, para cada una, la **credencial de gestor** y las **claves de gestor** (sección "Claves de gestor"), y le muestra las **aprobaciones** que la entidad le pide (sección "Aprobaciones").

### Capacidades de la plataforma

La especificación habla de **capacidades genéricas**, nunca de un fabricante. Una wallet usa las que ofrezca su plataforma:

| Capacidad | Para qué |
|---|---|
| **Almacén de claves en hardware** | Guardar la clave del dispositivo, las claves de titular y las claves de gestor sin que puedan extraerse. Si admite ML-DSA, la wallet usa claves de titular poscuánticas ([criptografía](../cryptography/index.md)). |
| **Verificación local del usuario** | Biometría o código del sistema antes de cada operación sensible. |
| **Sincronización cifrada de extremo a extremo** | Guardar una copia de la semilla y los datos de una persona para pasarlos a un dispositivo nuevo o recuperarlos. |
| **Avisos push del sistema** | Despertar a la wallet cuando tiene mensajes (opcional). |
| **Cámara** | Escanear códigos QR (sección "Entrada de interacciones"), incluido el código de inicio de sesión de la consola. |

- Si una plataforma no ofrece una capacidad, la wallet MUST seguir cumpliendo los requisitos MUST y MAY **limitar funciones**, avisando a la persona. Por ejemplo, sin sincronización usa la migración por código QR; sin almacén en hardware, un almacén cifrado de software, y no ofrece el papel de gestor.
- Una wallet MUST NOT usar una capacidad que dé al proveedor de la plataforma acceso en claro a claves o datos de la persona.

### Cambio de dispositivo

El usuario apenas tiene conocimientos técnicos, así que cambiar de dispositivo debe ser automático o casi, sin exportar a ficheros.

1. **Un dispositivo a la vez.** En la v2026-12-beta una persona usa su wallet en **un solo dispositivo móvil**. La sincronización y la migración sirven para pasarla a un dispositivo nuevo o para recuperarla, no para usar dos a la vez: cuando la wallet se activa en un dispositivo nuevo, el anterior MUST dejar de recoger mensajes y de presentar credenciales. Lo que se mueve es la semilla (de la que salen las claves de relación) y los datos de la persona. Las **credenciales no se mueven**: el dispositivo nuevo pide al emisor sus propias copias, porque las claves de titular no salen del chip seguro (sección "Credenciales: lotes y vinculación al titular"). La consola no es un dispositivo de la wallet: no guarda nada.
2. **Sincronización automática.** Una wallet MAY guardar la semilla y los datos de la persona en un servicio de sincronización de la plataforma, siempre que esté **cifrado de extremo a extremo** y el proveedor no pueda leerlo, y usarlo para pasar a un dispositivo nuevo de la misma plataforma. Esto resuelve también la pérdida del dispositivo. El servicio guarda también **qué dispositivo está activo**: un dispositivo que ve que otro pasó a estar activo MUST detenerse y borrar la semilla, las claves y los datos, como en el punto 3.5.
3. **Migración por código QR.** Cuando no hay sincronización (otra cuenta de la plataforma, otro sistema), la wallet MUST poder pasar al dispositivo nuevo con este proceso. Al terminar, el dispositivo antiguo deja de valer (punto 1).
   1. **Código QR.** El dispositivo nuevo crea una clave P-256 efímera y un buzón temporal en un Mediator Node elegido al azar, y **muestra** un código QR con un enlace `almena://migrate`: esa clave como `did:key`, el buzón y su caducidad, de pocos minutos ([registros, 7](../framework/registries.md)).
   2. **Claves.** El dispositivo antiguo lo escanea, pide la verificación local del usuario y deja en ese buzón un `migrate-hello` con su propia clave pública híbrida efímera (`ALM-MLKEM768-P256`) y un buzón temporal suyo. Va cifrado con `ECDH-ES+A256KW` para la clave del QR, que no tiene sitio para una clave híbrida; no lleva nada secreto ([criptografía, 3](../cryptography/index.md)). El dispositivo nuevo responde con un `migrate-key`, cifrado para la clave híbrida del antiguo, con su propia clave pública híbrida efímera.
   3. **Código corto.** Ambos muestran un **código de seis cifras**: los 4 primeros bytes, leídos como entero big-endian, del SHA-256 del JCS de `{"new": <clave híbrida del nuevo>, "old": <clave híbrida del antiguo>, "qr": <did:key del QR>}` (las claves como `pub` en base64url), módulo 1.000.000 y escrito con ceros a la izquierda. La persona MUST compararlos y confirmar en el dispositivo antiguo antes de que se envíe nada más.
   4. **Datos.** El dispositivo antiguo envía un `migrate-data`, cifrado para la clave híbrida del nuevo, con la semilla, los mediadores del perfil y, por cada relación, el did:keri de la entidad, su buzón, las referencias a las emisiones de sus credenciales (con lo que la wallet muestra de ellas mientras llegan las copias nuevas), sus recibos (con sus sales) y sus permisos de token activos. Las claves de titular, las claves de gestor y las copias de las credenciales nunca viajan (punto 6).
   5. **Fin.** El dispositivo nuevo confirma con un `migrate-done`. Desde ese momento, el antiguo MUST dejar de recoger mensajes y de presentar credenciales y MUST borrar la semilla, las claves y los datos. El nuevo vuelve a derivar las claves de relación y pide a cada emisor sus propias copias con `refill`.
   6. **Mensajes.** Son JWE con los algoritmos de [registros, 5](../framework/registries.md) cuyo texto en claro es JSON con `type` `urn:almena:msg:migration:1.0:<mensaje>`, entregados en cada buzón temporal como mensajes DIDComm de reenvío. Nada pasa por un fichero.
4. **Sin terceros.** En ningún caso las claves pueden quedar en claro fuera del dispositivo de la persona. Pasar las claves a un dispositivo nuevo no afecta a F2: no publica nada.
5. **Entre plataformas distintas.** La sincronización de cada plataforma solo funciona dentro de su ecosistema. Entre plataformas distintas se usa la **migración por código QR** del punto 3. En la v2026-12-beta **no hay sincronización propia de Almena** entre plataformas: basta la migración, y como las credenciales son del dispositivo, solo se mueven la semilla y los datos de la persona. Una sincronización propia y el uso de varios dispositivos a la vez quedan como mejoras futuras.
6. **Gestores.** Las claves de gestor y las credenciales de gestor **no** se sincronizan ni se transfieren: el dispositivo nuevo obtiene las suyas (sección "Claves de gestor").
7. **Cerrar sesión en un dispositivo.** Una wallet con sincronización MAY dejar que la persona cierre sesión en un dispositivo sin cerrar sus relaciones. Tras la verificación local del usuario MUST poner primero al día la copia sincronizada y solo después quitar sus registros push y borrar la semilla, las claves y los datos del dispositivo, como en el punto 3.5. Lo que guarda la sincronización se queda, así que la wallet puede restaurarse después en este dispositivo o en otro (punto 2); las relaciones siguen abiertas y sus mensajes esperan en los buzones. Sin una copia sincronizada puesta al día MUST NOT cerrar sesión: la persona traslada la wallet (punto 3) o se va ([ciclo de vida de la persona, 1](../framework/person-lifecycle.md)). Las claves de gestor se pierden con el dispositivo (punto 6), y la wallet MUST decirlo antes.

```mermaid title="Cambiar de dispositivo por migración con código QR"
sequenceDiagram
    %% kinds: N=wallet O=wallet
    actor P as Persona
    participant N as Dispositivo nuevo
    participant O as Dispositivo antiguo
    N->>P: Muestra un código QR
    P->>O: Lo escanea
    O-)N: Canal cifrado de extremo a extremo híbrido (ML-KEM-768 + P-256)
    N->>P: Código corto
    O->>P: Código corto
    P->>O: Coinciden: continuar (biometría o PIN)
    O->>N: Semilla y datos (relaciones, lista de credenciales)
    N->>N: Vuelve a derivar las claves de relación
    loop Cada credencial
        N->>N: Pide al emisor sus propias copias (refill)
    end
    O->>O: Deja de recoger mensajes y de presentar credenciales, y borra sus datos
```

### Semilla de una persona

1. **Una semilla por persona.** Cada perfil de wallet nace de una **semilla aleatoria de 256 bits** generada en el dispositivo. Las claves de relación MUST derivarse de ella con **SLIP-10 sobre P-256**, usando **solo derivación *hardened***, para que nadie pueda relacionar dos claves derivadas sin conocer la semilla (F2).
2. **No se derivan de la semilla** la clave de dispositivo, las claves de titular ni las claves de gestor: viven en el chip seguro del dispositivo.
3. **Sin palabras por defecto.** La persona no ve la semilla. Lo que se sincroniza o se transfiere a un dispositivo nuevo es la semilla (sección anterior).
4. **Semilla y datos.** La semilla recupera las **claves de relación**, no la lista de relaciones ni las credenciales. **La especificación no exige una copia de ellas**: cada wallet guarda sus datos, y cada nodo de entidad los suyos. Si la persona lo pierde todo, recupera la semilla y recupera cada relación volviendo a contactar con la entidad: la wallet deriva el mismo did:peer:4, la entidad la reconoce, y la persona vuelve a pedir sus credenciales con los formularios de la entidad. Si la entidad lo simplifica porque ya la conoce es decisión suya (P10).

### Credenciales: lotes y vinculación al titular

1. **La credencial no se ata a la relación.** El emisor no emite la credencial sobre el did:peer de su relación con la persona, sino sobre una **clave de titular** propia de cada copia: una clave pública suelta en el `cnf` del SD-JWT VC, que no se puede resolver ni relacionar con ningún DID.
2. **Lotes.** Cada credencial se emite en un lote de **10 copias**, cada una con su clave de titular. La wallet usa una copia distinta en cada presentación, para que dos verificadores no puedan relacionarlas por la clave. Cuando quedan **menos de 3**, la wallet pide más al emisor automáticamente. Si se agotan y el emisor no responde, la wallet SHOULD avisar a la persona antes de reutilizar una copia. La credencial de gestor es la excepción: se emite en una sola copia (sección "Credencial de gestor").
3. **Presentación.** La wallet presenta la copia con un **Key Binding JWT** firmado con su clave de titular, que incluye el `nonce` y la audiencia (`aud`) del verificador. Así el verificador sabe que quien presenta tiene la clave y que la presentación es para él, y no puede reutilizarla con otro.
4. **Contra el tráfico de credenciales.**
   1. Si el dispositivo tiene chip seguro, las claves de titular MUST vivir en ese **chip seguro**, no ser exportables y exigir **huella o PIN** en cada presentación. Copiar la credencial a otro dispositivo no sirve sin la clave. Un dispositivo sin chip seguro sigue el punto 3.
   2. **Poscuántico.** Si el chip admite ML-DSA, las claves de titular MUST ser compuestas **ML-DSA-65 + ES256**; si no, ES256 ([criptografía](../cryptography/index.md)). Todas las copias de un lote usan el mismo algoritmo.
   3. **Sin chip seguro.** Si el dispositivo no tiene chip seguro, la wallet MAY guardar las claves de titular en un almacén cifrado de software, avisando a la persona de que es menos seguro. La wallet MUST declararlo al pedir la credencial, y cada verificador decide si lo acepta (P10). Un dispositivo así MUST NOT guardar **claves de gestor ni credenciales de gestor**: para ser gestora, la persona necesita un dispositivo con chip seguro.
   4. **Dónde están las claves.** En cada `request` de emisión y en cada `refill`, la wallet declara dónde guarda las claves de titular: `hardware` (el chip seguro) o `software` (`holder_key_storage`, [protocolos](../protocols/index.md)). El emisor lo escribe en cada copia en un claim que siempre se muestra, y MAY negarse a emitir con `software`; para una credencial de gestor MUST negarse. El verificador lo ve y decide (P10). Es una declaración, no una prueba: una wallet manipulada podría mentir ([modelo de amenazas, T-19](../framework/threat-model.md)). Una prueba firmada por quien publica la wallet queda para una versión posterior. El algoritmo no necesita declaración: se ve en la propia clave de titular (`cnf`) y en el Key Binding JWT.
   5. **Alto riesgo.** El verificador MAY pedir además datos de enlace físico (por ejemplo, una foto) y una comprobación presencial.
   6. **Límite conocido.** Ningún sistema impide del todo que alguien preste voluntariamente su dispositivo desbloqueado a otra persona.
5. **Consecuencia.** Como las claves de titular no salen de la semilla ni se sincronizan, las copias son del dispositivo, y al cambiar de dispositivo o recuperar la wallet pide copias nuevas al emisor.
6. **Privacidad durante la transición.** Mientras pocos dispositivos tengan claves poscuánticas, el algoritmo de la clave de titular distingue a su titular del resto y facilita relacionar sus presentaciones (F2). La wallet SHOULD avisar de ello a la persona antes de usar claves poscuánticas, hasta que sean habituales.

```mermaid title="Un lote de copias y su reposición automática"
sequenceDiagram
    %% kinds: W=wallet I=entity V=entity
    participant W as Wallet
    participant I as Emisor
    participant V as Verificadores
    W->>I: request con 10 claves de titular
    I->>W: issue: 10 copias, una por clave
    loop Cada presentación
        W->>V: Una copia distinta (Key Binding JWT con nonce)
    end
    Note over W: Quedan menos de 3 copias
    W->>I: refill: 10 claves de titular nuevas
    I->>W: issue: lote nuevo, mismo estado, sin registro nuevo
```

### Recuperación de una persona

1. **Por defecto, la sincronización de la plataforma.** Si la wallet guardó la semilla y los datos en la sincronización de la plataforma (sección "Cambio de dispositivo"), el dispositivo nuevo los recupera de ahí.
2. **Kit de recuperación (opcional).** Para usuarios avanzados, la wallet MAY mostrar la semilla como **24 palabras BIP39** (lista en inglés). Las palabras codifican directamente los 32 bytes de la semilla como entropía BIP39, con su suma de control: MUST NOT pasar por el PBKDF2 de BIP39 ni llevar frase de paso, y los 32 bytes recuperados son la propia semilla de SLIP-10 ([criptografía, 5](../cryptography/index.md)).
3. **Contactos de confianza: futuro.** La recuperación con guardianes entre los que se reparte la semilla no forma parte de la v2026-12-beta, porque necesita comunicación entre personas, que también queda para más adelante ([la red, 6.0](../framework/network.md)).
4. **Datos.** Con la sincronización de la plataforma, la wallet recupera también sus datos y pide a cada emisor **copias nuevas** de sus credenciales, porque las claves de titular no se recuperan. Con el kit de recuperación solo se recupera la semilla: la persona recupera cada relación volviendo a contactar con la entidad (sección "Semilla de una persona", punto 4).
5. **Papel de gestor.** Las claves de gestor no se recuperan con la semilla. A un gestor que pierde su dispositivo lo vuelven a añadir los demás gestores con una rotación o, si no llegan al umbral, con la clave de respaldo de la entidad, y la entidad le emite una credencial de gestor nueva (sección "Claves de gestor").

### Entrada de interacciones: QR y enlaces profundos

1. **Escanear.** Una wallet MAY iniciar interacciones con la red **escaneando un código QR** o abriendo un **enlace profundo** (*deeplink*). Escanea, entre otros, las invitaciones de las entidades y el código de inicio de sesión de la consola.
2. **Mismo contenido.** Un código QR MUST contener el mismo enlace profundo que se abriría directamente, para que una entidad publique un único formato.
3. **Contenido no fiable.** Lo que llega por un QR o un enlace profundo es una entrada no fiable. La wallet MUST verificarlo (resolver el DID, comprobar firmas y la credencial de Almena Trust) antes de mostrar nada como cierto, y MUST pedir confirmación a la persona antes de cualquier acción.
4. **Formato.** Los enlaces profundos usan el esquema común **`almena://`**, que puede abrir cualquier wallet conforme. Si hay varias instaladas, el sistema o la wallet deja elegir. El formato exacto está en los [registros, 7](../framework/registries.md).
5. **Enlace junto al QR.** Una entidad MUST ofrecer el enlace junto a cualquier código QR, para que quien lo lea en el mismo teléfono, o no pueda escanearlo, pueda abrirlo directamente.

### Requisitos de los protocolos

Lo que una wallet MUST hacer en los [protocolos](../protocols/index.md), resumido:

1. **Consentimiento informado.** Mostrar a la persona exactamente qué datos suyos va a compartir, y para qué, antes de que apruebe o rechace cualquier formulario.
2. **Una relación por entidad.** Usar siempre el mismo did:peer:4 con cada entidad, derivado de la semilla y del did:keri de la entidad.
3. **Solicitudes pendientes.** Mostrar el estado de cada solicitud, permitir cancelarla y avisar si no llega el acuse en 24 horas.
4. **QR de mostrador.** Mostrar un QR con un código de contacto de un solo uso y caducidad corta, y comprobar la entidad que responde antes de aceptarla. Sin conexión, MAY usar la de la consola ([protocolos](../protocols/index.md)).
5. **Permisos activos.** Mostrar los tokens autorizados (comercio y banco) y permitir revocarlos.
6. **Historial y recibos.** Guardar los recibos, publicarlos si a las 24 horas no están en la red, y mostrar un historial en lenguaje sencillo.
7. **Papel de gestor.** Iniciar sesión en la consola, mostrar y firmar las aprobaciones, y mostrar a la persona sus sesiones de consola activas para que pueda cerrar cualquiera ([protocolos](../protocols/index.md)).

## Consola de entidad (escritorio)

La consola es la única forma de gestionar una entidad: crearla, diseñar y publicar sus formularios, administrar sus gestores y sus nodos, escanear el QR de una persona en un mostrador y preparar las operaciones que luego los gestores aprueban desde sus wallets.

### Sin estado

1. **No guarda nada.** La consola MUST NOT guardar claves, datos de la entidad ni credenciales más allá de la sesión, ni en disco ni en ningún otro almacenamiento persistente. Al terminar la sesión, descarta todo lo que tiene en memoria.
2. **Sin claves propias.** Su única clave es una **clave de sesión efímera**, que genera al mostrar el código de inicio de sesión y descarta al terminar la sesión ([inventario de claves](../cryptography/keys.md)).
3. **Cualquier ordenador.** Como no guarda nada, la consola MAY funcionar en un ordenador compartido. No necesita almacén de claves en hardware.
4. **El trabajo lo hace el nodo de entidad.** Todo lo que la consola muestra o cambia lo lee de los nodos de la entidad, o se lo pide, por la interfaz de gestión ([interfaz, 10](../interface/index.md)). Nunca accede directamente al almacén de la entidad.

### Inicio de sesión en la consola

El inicio de sesión reutiliza el [flujo de verificación](../protocols/index.md): la consola actúa como **verificador** en nombre de la entidad y la wallet presenta la **credencial de gestor**.

1. La consola muestra un **QR de inicio de sesión** (y su enlace `almena://`). Lleva un código de un solo uso (`nonce`), la clave de sesión efímera de la consola y un buzón temporal donde responder. Caduca a los pocos minutos.
2. La persona lo escanea con su wallet. La wallet le muestra qué entidades puede gestionar y la persona elige una o varias.
3. La wallet presenta la credencial de gestor de cada entidad elegida, con su Key Binding JWT con el `nonce` y la clave de sesión de la consola como audiencia, cifrada para esa clave.
4. La consola comprueba cada presentación (firma de la entidad, no revocada, `nonce`) y abre una **sesión** en el nodo de cada entidad, que vuelve a comprobar la presentación antes de aceptarla.
5. **Aprobación para abrirla (opcional).** La entidad MAY exigir que abrir una sesión pase por su flujo de aprobación (sección "Aprobaciones"). El nodo de entidad envía entonces un `approval-request` a otros gestores, según ese flujo, y solo abre la sesión cuando la aprueban; si no, la rechaza con `request_rejected`. Así, un inicio de sesión conseguido engañando a un gestor no abre por sí solo una sesión.
6. El inicio de sesión no genera ningún registro de actividad en la red; el nodo de entidad lo anota en su auditoría interna ([la red, 7.2](../framework/network.md)).

**La sesión.**

1. Una sesión termina cuando la persona la cierra, cierra la consola, la termina desde su wallet o tras un tiempo de inactividad que fija la entidad (valor por defecto por concretar en pruebas).
2. La wallet MUST mostrar a la persona sus **sesiones activas** y dejarle cerrar cualquiera.
3. Una sesión solo permite a la consola **leer y preparar**. Toda operación que comprometa a la entidad requiere la aprobación de sus gestores desde sus wallets.
4. **Modo de creación.** Una persona que todavía no gestiona ninguna entidad entra en **modo de creación**: el QR no pide credencial de gestor y la sesión no queda ligada a ninguna entidad ni nodo hasta que se firma el evento de inicio. Solo permite el flujo de alta de la entidad (sección "Alta de una entidad"). La wallet responde con su clave de gestor nueva y un buzón temporal propio, el **canal de la sesión**, por el que la consola le pasa la operación que debe aprobar ([protocolos](../protocols/index.md)).
5. **Modo de recuperación.** Quien tiene la hoja de respaldo de una entidad entra en **modo de recuperación**: el QR no pide credencial de gestor y la sesión solo permite recuperar esa entidad con su clave de respaldo (sección "Claves de gestor"). Como en el modo de creación, la wallet responde con su clave de gestor nueva y el canal de la sesión.

### Aprobaciones

1. **Se firman en la wallet.** Toda operación que requiera la aprobación de un gestor (publicar un formulario, un evento del KEL o una versión nueva de la configuración de la entidad, añadir un gestor, las operaciones que cubra el flujo de aprobación de la entidad) se prepara en la consola y el nodo de entidad la envía a la wallet de cada gestor que deba aprobarla, por su relación ([protocolos](../protocols/index.md)).
2. **Lo que ve el gestor.** La wallet MUST mostrar al gestor, en lenguaje sencillo, la entidad, la operación y sus consecuencias, y MUST exigir una verificación local del usuario antes de firmar.
3. **Dos capas.** Lo que necesita una operación depende de lo que toca:
   1. **Umbral del KEL.** Los eventos del KEL (rotaciones, recuperación y cada versión nueva de la configuración de la entidad, y por tanto añadir o quitar gestores y cambiar el propio flujo de aprobación) siempre necesitan el umbral M de N del KEL ([red, 6.4.2](../framework/network.md)).
   2. **Flujo de aprobación.** Las demás operaciones ([interfaz, 10.3](../interface/index.md)) siguen el **flujo de aprobación** de la entidad, que forma parte de la configuración de la entidad: es público, está sellado en el KEL y solo cambia con el umbral del KEL. Para cada código de operación, el flujo dice qué gestores pueden aprobarla (por su clave en el KEL, o cualquiera de ellos) y cuántas aprobaciones necesita. MAY tener también una regla para abrir una sesión de consola (sección "Inicio de sesión en la consola"). Una operación sin regla necesita el umbral del KEL. No hay mínimo impuesto: una regla puede dejar que un gestor concreto actúe solo (1 de N).
   3. **Comprobación.** El nodo de entidad MUST ejecutar una operación solo cuando las aprobaciones recibidas cumplan la regla de la configuración vigente, y la consola MUST mostrar qué regla se aplica antes de enviarla.
4. **Responsabilidad.** Cada entidad es responsable de gestionar bien las altas y bajas de gestores para no bloquearse. La consola SHOULD avisar, sin impedirlo, cuando una baja dejaría a los gestores restantes sin poder alcanzar el umbral, algo que entonces solo arreglaría la clave de respaldo (sección "Claves de gestor").
5. **Auditoría.** Cada aprobación queda en la auditoría interna de la entidad, firmada por el gestor que la dio ([la red, 7.2](../framework/network.md)).

### Credencial de gestor

1. **Qué es.** Una credencial verificable que la entidad emite a una persona para hacerla su gestora. Lleva la entidad, las claves públicas de gestor de esa persona para esa entidad (sección "Claves de gestor") y, si la entidad quiere, un nombre o un cargo.
2. **Una sola copia.** Un gestor actúa públicamente en nombre de la entidad, así que sus presentaciones no necesitan ser no relacionables: la entidad emite **una sola copia**, atada a una clave de titular del chip seguro del dispositivo del gestor.
3. **Baja.** Dar de baja a un gestor revoca su credencial y retira sus claves del KEL con una rotación.

### Claves de gestor

1. **Una clave por entidad.** Cada gestor tiene, en su dispositivo móvil y para cada entidad que gestiona, su propia **clave de gestor** en el almacén en hardware, con su clave de pre-rotación. Son las **claves de rotación KERI** de la entidad: firman los eventos del KEL y las aprobaciones del gestor. En la v2026-12-beta son ES256, porque CESR aún no define códigos para ML-DSA ([criptografía, 4](../cryptography/index.md)). MUST NOT sincronizarse, transferirse ni guardarse en un nodo o en la consola.
2. **Una persona, un voto.** Cada gestor tiene una sola clave por entidad, así que cada uno cuenta como un voto en el umbral M de N del KEL.
3. **Cambiar de dispositivo.** Una rotación del KEL sustituye la clave del dispositivo antiguo por la del nuevo. Necesita el **umbral del KEL**: si el umbral es 1, el gestor la aprueba solo desde el dispositivo antiguo; si no, la aprueban también los demás gestores necesarios. La clave antigua queda sin ningún poder de firma, y la entidad emite una credencial de gestor para el dispositivo nuevo y revoca la antigua.
4. **Perder el dispositivo.** Si un gestor pierde su dispositivo, los demás retiran su clave con una rotación, con el umbral del KEL, y añaden la nueva cuando la tenga. Si los gestores restantes no llegan al umbral, por ejemplo porque la entidad tiene un solo gestor, la entidad recupera el control con su **clave de respaldo**.
5. **Clave de respaldo.** Existe para que una entidad cuyos gestores no llegan al umbral no quede bloqueada para siempre. Usa el mecanismo de **reserva** de KERI: el KEL solo lleva su hash, entre las claves siguientes, con peso suficiente para hacer por sí sola una rotación, y las rotaciones normales la mantienen en reserva sin revelarla (rotación parcial). No está entre las claves vigentes, así que no firma nada en el día a día. **Umbrales:** el umbral vigente `kt` es M, sin pesos, sobre las claves de los gestores; el umbral siguiente `nt` es ponderado, con `"1/M"` para la clave siguiente de cada gestor y `"1"` para la clave de respaldo, así que pueden rotar M gestores o la clave de respaldo sola. Cada rotación que cambia los gestores o M recalcula ambos.
   1. **Creación.** La consola MUST generarla en el alta de la entidad y mostrarla una sola vez como una **hoja para imprimir**: el nombre y el AID de la entidad, su clave privada como **24 palabras BIP39** (lista en inglés), que codifican directamente sus 32 bytes como entropía BIP39, sin PBKDF2 ni frase de paso; esos bytes, leídos como entero big-endian, son la clave privada P-256, y la consola MUST generar otra si no está entre 1 y n − 1 y un QR con el AID y las palabras, separados por espacios. La consola MUST NOT guardarla y, antes de terminar, MUST explicar al gestor que quien tenga la hoja puede tomar el control de la entidad, así que hay que guardarla como una frase de recuperación, y pedirle que confirme que la ha guardado.
   2. **Uso.** Quien tiene la hoja abre la consola en **modo de recuperación** (sección "Inicio de sesión en la consola"), inicia sesión con su wallet y da la hoja a la consola, con la cámara o escribiendo las palabras. La wallet genera una clave de gestor nueva. La consola prepara una **rotación de recuperación** que quita las claves que la persona indique (las perdidas, o las de un atacante), añade la nueva y fija una clave de respaldo nueva; la persona la aprueba en su wallet y la consola la firma con la hoja. La hoja usada queda sin ningún poder de firma, la consola muestra la hoja nueva para imprimir y no guarda ninguna de las dos, y la entidad emite a la persona su credencial de gestor y revoca las de las claves quitadas. **Forma de la rotación** ([interfaz, 10.3](../interface/index.md)): la clave de respaldo va la última en `k` con peso `"0"` en `kt`, y `"1"` para cada gestor, así que la hoja usada no firma nada más y, tras la recuperación, cualquier gestor cumple el umbral (M = 1); la clave de respaldo nueva va la última en `n`. La consola SHOULD proponer después subir M con una rotación normal, que además deja la hoja usada fuera de `k`. La recuperación se hace en un nodo vinculado a la entidad: una entidad que también ha perdido sus nodos vincula antes uno nuevo (sección "Recuperar una entidad").
   3. **Hoja perdida o robada.** Los gestores la sustituyen por una hoja nueva con una rotación, con el umbral del KEL. Si pudo ser robada, SHOULD hacerlo en el acto: quien la use primero toma el control de la entidad.
   4. **Retirada.** Una entidad con varios gestores MAY quitar la clave de respaldo con una rotación, con el umbral del KEL. La consola SHOULD avisar de que, sin ella, si los gestores no llegan al umbral la entidad queda bloqueada para siempre.
6. **Poscuántico.** Mientras el KEL solo admita claves P-256, la pre-rotación protege las rotaciones pero no lo que firman las claves vigentes; ese riesgo se acepta en la v2026-12-beta ([criptografía, 4](../cryptography/index.md)). Una versión posterior permitirá claves de gestor ML-DSA y exigirá al menos una firma poscuántica en cada aprobación.

### Alta de una entidad (*onboarding*)

1. La persona inicia sesión en la consola con su wallet en **modo de creación** y elige **crear una entidad**.
2. Elige al menos un nodo como **nodo de entidad** y su **almacén de la entidad** ([la red, 6.4](../framework/network.md)), introduciendo en la consola el **código de vinculación** del nodo, que le da su operador: ese es el consentimiento del operador ([interfaz, 10](../interface/index.md)).
3. El nodo genera las claves de **cifrado, emisión y registros** de la entidad en su almacenamiento protegido de claves.
4. La wallet de la persona genera su **clave de gestor** y su clave de pre-rotación para la entidad nueva.
5. La consola genera la **clave de respaldo** de la entidad y muestra su hoja para imprimir (sección "Claves de gestor").
6. La consola asigna a la entidad **3 mediadores al azar** del directorio de nodos ([la red, 6.1](../framework/network.md)). No pide testigos, porque Almena no los usa ([la red, 1.2](../framework/network.md)).
7. La consola pide al nodo de entidad `entity.create` ([interfaz, 10.3](../interface/index.md)) y el nodo prepara el **evento de inicio** KERI: la clave de gestor, el compromiso de pre-rotación y el hash de la clave de respaldo, sin ningún sello. Con el AID que resulta de él, prepara la primera **configuración de la entidad**, con el nodo de entidad, sus claves y sus mediadores, y el **evento siguiente del KEL**, que lleva el sello de esa configuración ([la red, 6.4.2](../framework/network.md)). La consola pasa el `approval-request` a la wallet por el canal de la sesión; el gestor firma los dos eventos en su wallet con una sola aprobación, la consola la reenvía al nodo y el nodo de entidad publica el KEL y la configuración.
8. Al firmar esos eventos, la wallet abre su relación con la nueva entidad: deriva su did:peer:4 y envía un `request` de la credencial de gestor, con su clave de gestor y una prueba firmada con ella ([protocolos](../protocols/index.md)). La entidad emite al gestor fundador su **credencial de gestor** por esa relación.
9. La verificación por Almena Trust es un paso posterior y aparte.

```mermaid title="Alta de una entidad"
sequenceDiagram
    %% kinds: W=wallet C=console N=entity R=network
    actor M as Gestor fundador
    participant W as Wallet del gestor
    participant C as Consola (modo creación)
    participant N as Nodo de entidad
    participant R as Red
    M->>C: Abre la consola y elige «crear una entidad»
    C->>W: QR de inicio de sesión (sin credencial de gestor)
    W-->>C: Inicia sesión en modo creación
    M->>C: Introduce el código de vinculación del nodo de entidad y elige su almacén
    C->>N: Abre la sesión de creación con ese código
    N->>N: Genera claves de cifrado, emisión y registro (almacenamiento protegido)
    W->>W: Genera la clave de gestor y su clave de prerrotación
    C->>M: Hoja de la clave de respaldo para imprimir (la consola no la guarda)
    M->>C: Confirma que la ha guardado
    C->>R: Lee el directorio de nodos y asigna 3 mediadores al azar
    C->>N: entity.create (mediadores, clave de gestor, compromisos)
    N-->>C: approval-request: evento de inicio y evento que sella la configuración
    C->>W: approval-request, para firmar
    M->>W: Aprueba (biometría o PIN)
    W-->>C: approval: los dos eventos, firmados
    C->>N: Reenvía la aprobación
    N->>R: Publica el KEL y la configuración
    W->>N: request: credencial de gestor (abre la relación)
    N->>W: issue: credencial de gestor
    Note over M,R: Después y aparte: verificación por Almena Trust
```

**Recuperar una entidad.** Si una entidad pierde sus nodos, sus gestores vinculan un nodo nuevo desde la consola, con el código de vinculación de ese nodo. El nodo nuevo genera claves nuevas, y los gestores aprueban desde sus wallets, con M de N, una versión nueva de la configuración con el nodo nuevo y sus claves y sin las anteriores ([la red, 6.4.2](../framework/network.md)). Si el almacén de la entidad sobrevivió, el nodo nuevo lo vuelve a conectar; si no, la entidad conserva solo lo que está en la red y en los recibos de las otras partes. Si sus gestores no llegan al umbral, recupera el control con su clave de respaldo (sección "Claves de gestor"):

```mermaid title="Recuperación con la clave de respaldo"
sequenceDiagram
    %% kinds: W=wallet C=console N=entity R=network
    actor P as Persona con la hoja
    participant W as Su wallet
    participant C as Consola (modo recuperación)
    participant N as Nodo de entidad
    participant R as Red
    P->>C: Elige «recuperar una entidad»
    C->>W: QR de inicio de sesión (sin credencial de gestor)
    W-->>C: Inicia sesión en modo recuperación
    P->>C: Muestra la hoja (cámara o palabras)
    C->>N: Lee el KEL de la entidad y comprueba la hoja
    W->>W: Genera una clave de gestor nueva y su clave de prerrotación
    C->>N: kel.recover: claves que se quitan, clave nueva y clave de respaldo nueva
    N-->>C: Rotación de recuperación para aprobar
    C->>P: Hoja nueva para imprimir (la consola no guarda ninguna)
    C->>W: Rotación de recuperación para firmar
    Note over W,C: Quita las claves perdidas, añade la nueva y fija una clave de respaldo nueva
    P->>W: Aprueba (biometría o PIN)
    W-->>C: Firma con la clave nueva
    C->>N: Aprobación, firmada también con la hoja
    N->>R: La publica: la hoja antigua ya no sirve
    W->>N: request: credencial de gestor
    N->>W: issue: credencial de gestor
```

### Invitación de gestores

1. Desde la consola, un gestor crea una **invitación**: un enlace `almena://invite` con un código de un solo uso en su parámetro `manager` ([registros, 7](../framework/registries.md)), que viaja fuera de banda como enlace o código QR.
2. El invitado la abre con su wallet, que crea o reutiliza su relación con la entidad, genera la clave de gestor para esa entidad y envía el `request` de la credencial de gestor con ese código y esa clave ([protocolos](../protocols/index.md)).
3. La entidad comprueba el código y hace una **rotación** KERI que añade esa clave a sus firmantes, aprobada con el umbral M de N vigente desde las wallets de los gestores, en dos rondas ([protocolos](../protocols/index.md)). El código caduca a los 7 días.
4. La entidad emite al nuevo gestor su **credencial de gestor**.
5. Dar de baja a un gestor es otra rotación, más la revocación de su credencial.

### Entrada de interacciones

1. **Cámara.** Una consola MUST poder escanear con la cámara del ordenador el QR que una persona muestra en un mostrador ([protocolos](../protocols/index.md)).
2. **Sin uso personal.** La consola no abre invitaciones ni formularios personales: eso es para las wallets.
3. **Conexión prestada.** Una consola MAY prestar su conexión a una wallet que no la tiene en el mostrador, con las reglas de los [protocolos](../protocols/index.md).

## Accesibilidad

La sencillez para personas no técnicas es lo primero (P2), y eso incluye a las personas con discapacidad.

1. **Referencia.** La wallet y la consola SHOULD cumplir **WCAG 2.2, nivel AA** (W3C).
2. **Pantallas imprescindibles.** Las pantallas de consentimiento, de aprobación y de permisos y el historial MUST funcionar con el lector de pantalla y el tamaño de letra del sistema, y MUST explicarse en lenguaje llano, sin códigos ni identificadores técnicos.
3. **Nunca un solo camino.**
   1. Todo código QR tiene su enlace al lado (sección «Entrada de interacciones»).
   2. Si la persona no puede usar la biometría, siempre hay PIN.
   3. Ningún aviso depende solo del color o del sonido.
4. **Idioma.** Los formularios van traducidos (BCP 47) y la wallet usa el idioma de la persona ([protocolos, formularios](../protocols/index.md)).
5. **Quien no puede usar una wallet** puede actuar a través de un representante ([ciclo de vida de la persona, 3](../framework/person-lifecycle.md)).

## Consideraciones de seguridad y privacidad

La visión general está en el [modelo de amenazas](../framework/threat-model.md).

- **Teléfono perdido o robado.** Toda operación sensible pide biometría o PIN, y las claves no salen del chip. La persona recupera con la sincronización de la plataforma o con su kit de recuperación, y pide a los emisores copias nuevas.
- **Código de inicio de sesión de otra consola.** Un atacante podría mostrar a un gestor el QR de inicio de sesión de una consola que controla. La wallet SHOULD recordar al gestor que escanee solo códigos que se muestren en su propia pantalla. Aun así, esa consola solo podría leer y preparar; las aprobaciones se firman siempre aparte.
- **La semilla en pantalla.** Cuando la wallet muestra la semilla (por ejemplo, como palabras BIP39), SHOULD avisar a la persona e impedir capturas de pantalla donde la plataforma lo permita.
- **Pantalla de bloqueo.** Los avisos push van vacíos. La wallet SHOULD NOT mostrar datos personales en sus notificaciones en la pantalla de bloqueo.
- **Ordenadores compartidos.** La consola no guarda nada tras la sesión, así que usarla en un ordenador ajeno no expone claves ni datos una vez cerrada la sesión.

## Preguntas abiertas

Ninguna por ahora.
