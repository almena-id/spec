---
title: "Especificación del cliente"
sidebar:
  order: 0
  label: "Especificación"
---

*Propuesta de la v2026-12-beta.* Requisitos que debe cumplir un cliente conforme. No depende de nada en `node/`.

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
2. **Claves en almacenamiento seguro.** Las claves privadas de la persona SHOULD guardarse en un almacenamiento seguro del dispositivo y MUST NOT salir de él en claro. La clave que desbloquea la wallet en cada dispositivo SHOULD estar respaldada por hardware y no ser exportable. Las claves de la persona MAY copiarse entre sus propios dispositivos según la sección "Varios dispositivos de una persona". Las firmas de la plataforma usan ES256 sobre P-256 (ver [criptografía](../cryptography/index.md)), compatible con ese almacenamiento.
3. **Llaves físicas (FIDO2): fuera de la v2026-12-beta.** Recuperar una identidad y autorizar a un gestor ya se resuelven sin ellas. Se podrán añadir más adelante, por ejemplo como guardián o como clave de reserva de una entidad.

### Perfil

1. **Una persona por wallet.** Una wallet tiene **un solo perfil**, el de la persona que la usa. No tiene perfiles de entidad: las entidades se gestionan desde la consola.
2. **Mediadores.** Al crear el perfil, la wallet le asigna **3 mediadores al azar** del directorio de nodos, sin preguntar nada a la persona. En la v2026-12-beta no se cambian a voluntad; uno solo se sustituye de forma automática si desaparece ([la red, 6.1](../framework/network.md)).
3. **Papel de gestor.** Si la persona gestiona entidades, su wallet guarda además, para cada una, la **credencial de gestor** y las **claves de gestor** (sección "Claves de gestor"), y le muestra las **aprobaciones** que la entidad le pide (sección "Aprobaciones").

### Capacidades de la plataforma

La especificación habla de **capacidades genéricas**, nunca de un fabricante. Una wallet usa las que ofrezca su plataforma:

| Capacidad | Para qué |
|---|---|
| **Almacén de claves en hardware** | Guardar la clave del dispositivo, las claves de titular y las claves de gestor sin que puedan extraerse. Si admite ML-DSA, la wallet usa claves poscuánticas ([criptografía](../cryptography/index.md)). |
| **Verificación local del usuario** | Biometría o código del sistema antes de cada operación sensible. |
| **Sincronización cifrada de extremo a extremo** | Copiar las claves y los datos de una persona entre sus dispositivos. |
| **Avisos push del sistema** | Despertar a la wallet cuando tiene mensajes (opcional). |
| **Comunicación por proximidad** | Transferencia directa entre dispositivos cercanos. |
| **Cámara** | Escanear códigos QR (sección "Entrada de interacciones"), incluido el código de inicio de sesión de la consola. |

- Si una plataforma no ofrece una capacidad, la wallet MUST seguir cumpliendo los requisitos MUST y MAY **limitar funciones**, avisando a la persona. Por ejemplo, sin sincronización usa la transferencia directa; sin almacén en hardware, un almacén cifrado de software, y no ofrece el papel de gestor.
- Una wallet MUST NOT usar una capacidad que dé al proveedor de la plataforma acceso en claro a claves o datos de la persona.

### Varios dispositivos de una persona

El usuario apenas tiene conocimientos técnicos, así que tener la misma cuenta en varios dispositivos debe ser automático o casi, sin exportar a ficheros.

1. **Misma cuenta, varios dispositivos móviles.** Una persona MAY usar su wallet en varios dispositivos móviles a la vez. Lo que se mueve entre ellos es la semilla (de la que salen las claves de relación) y sus datos. Las **credenciales no se mueven**: cada dispositivo pide al emisor sus propias copias, porque las claves de titular no salen del chip seguro (sección "Credenciales: lotes y vinculación al titular"). La consola no es uno de estos dispositivos: no guarda nada.
2. **Sincronización automática.** Una wallet MAY sincronizar las claves y los datos de la persona entre sus dispositivos mediante un servicio de sincronización de la plataforma, siempre que esté **cifrado de extremo a extremo** y el proveedor no pueda leerlo. Esto resuelve también la pérdida de un dispositivo.
3. **Transferencia directa.** Cuando no hay sincronización (otra cuenta de la plataforma, otro sistema), la wallet MAY transferir las claves y los datos de un dispositivo a otro:
   1. El dispositivo nuevo **muestra** un código QR.
   2. Un dispositivo ya vinculado lo escanea, y ambos establecen un **canal cifrado de extremo a extremo**, con acuerdo de claves híbrido (ML-KEM-768 + P-256).
   3. Ambos muestran un **código corto** que la persona MUST comparar antes de continuar.
   4. La transferencia va por proximidad o por la red, nunca a través de un fichero.
4. **Sin terceros.** En ningún caso las claves pueden quedar en claro fuera de los dispositivos de la persona. Copiar claves entre dispositivos no afecta a F2: no publica nada ni las relaciona entre sí.
5. **Entre plataformas distintas.** La sincronización de cada plataforma solo funciona dentro de su ecosistema. Entre plataformas distintas se usa la **transferencia directa** del punto 3. En la v2026-12-beta **no hay sincronización propia de Almena** entre plataformas: basta la transferencia directa, y como las credenciales son de cada dispositivo, solo se mueven la semilla y los datos de la persona. Una sincronización propia queda como mejora futura.
6. **Gestores.** Las claves de gestor y las credenciales de gestor **no** se sincronizan ni se transfieren: cada dispositivo tiene las suyas (sección "Claves de gestor").

```mermaid title="Añadir un dispositivo por transferencia directa"
sequenceDiagram
    %% kinds: N=wallet O=wallet
    actor P as Persona
    participant N as Dispositivo nuevo
    participant O as Dispositivo ya vinculado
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
```

### Semilla de una persona

1. **Una semilla por persona.** Cada perfil de wallet nace de una **semilla aleatoria de 256 bits** generada en el dispositivo. Las claves de relación MUST derivarse de ella con **SLIP-10 sobre P-256**, usando **solo derivación *hardened***, para que nadie pueda relacionar dos claves derivadas sin conocer la semilla (F2).
2. **No se derivan de la semilla** la clave de dispositivo, las claves de titular ni las claves de gestor: viven en el chip seguro de cada dispositivo.
3. **Sin palabras por defecto.** La persona no ve la semilla. Lo que se sincroniza o se transfiere entre sus dispositivos es la semilla (sección anterior).
4. **Semilla y datos.** La semilla recupera las **claves de relación**, no la lista de relaciones ni las credenciales. Por eso la wallet MUST mantener además una **copia cifrada** de las relaciones y de la lista de credenciales (para pedir copias nuevas al emisor), que solo se descifra con la semilla. Si esa copia se pierde, la persona puede recuperar una relación volviendo a contactar con la entidad: la wallet deriva el mismo did:peer:4 y la entidad la reconoce.

### Credenciales: lotes y vinculación al titular

1. **La credencial no se ata a la relación.** El emisor no emite la credencial sobre el did:peer de su relación con la persona, sino sobre una **clave de titular** propia de cada copia: una clave pública suelta en el `cnf` del SD-JWT VC, que no se puede resolver ni relacionar con ningún DID.
2. **Lotes.** Cada credencial se emite en un lote de **10 copias**, cada una con su clave de titular. La wallet usa una copia distinta en cada presentación, para que dos verificadores no puedan relacionarlas por la clave. Cuando quedan **menos de 3**, la wallet pide más al emisor automáticamente. Si se agotan y el emisor no responde, la wallet SHOULD avisar a la persona antes de reutilizar una copia. La credencial de gestor es la excepción: se emite en una sola copia por dispositivo (sección "Credencial de gestor").
3. **Presentación.** La wallet presenta la copia con un **Key Binding JWT** firmado con su clave de titular, que incluye el `nonce` y la audiencia (`aud`) del verificador. Así el verificador sabe que quien presenta tiene la clave y que la presentación es para él, y no puede reutilizarla con otro.
4. **Contra el tráfico de credenciales.**
   1. Las claves de titular MUST vivir en el **chip seguro** del dispositivo, no ser exportables y exigir **huella o PIN** en cada presentación. Copiar la credencial a otro dispositivo no sirve sin la clave.
   2. **Poscuántico.** Si el chip admite ML-DSA, las claves de titular MUST ser compuestas **ML-DSA-65 + ES256**; si no, ES256 ([criptografía](../cryptography/index.md)). Todas las copias de un lote usan el mismo algoritmo.
   3. **Sin chip seguro.** Si el dispositivo no tiene chip seguro, la wallet MAY guardar las claves de titular en un almacén cifrado de software, avisando a la persona de que es menos seguro. La atestación de wallet MUST indicarlo, y cada verificador decide si lo acepta (P10). Un dispositivo así MUST NOT guardar **claves de gestor ni credenciales de gestor**: la persona puede seguir gestionando entidades desde otro dispositivo que tenga chip seguro.
   4. **Atestación de wallet.** El verificador MAY exigir una prueba de que la clave de titular está en una wallet legítima. La atestación indica el algoritmo de la clave de titular.
   5. **Alto riesgo.** El verificador MAY pedir además datos de enlace físico (por ejemplo, una foto) y una comprobación presencial.
   6. **Límite conocido.** Ningún sistema impide del todo que alguien preste voluntariamente su dispositivo desbloqueado a otra persona.
5. **Consecuencia.** Como las claves de titular no salen de la semilla ni se sincronizan, cada dispositivo tiene sus propias copias, y al cambiar de dispositivo o recuperar la wallet pide copias nuevas al emisor.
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

1. **Por defecto, otro dispositivo propio.** Si la persona conserva otro dispositivo vinculado, recupera desde él (transferencia directa).
2. **Contactos de confianza (segunda vía).** Una wallet MAY ofrecer recuperación social:
   1. La semilla se reparte con **Shamir en 5 partes**, de las que bastan **3**, entre contactos de confianza (guardianes) que elige la persona.
   2. Antes de aprobar, cada guardián MUST verificar a la persona **fuera de banda**, en persona o por llamada.
   3. La recuperación tiene una **espera de 48 horas** que cualquier dispositivo antiguo de la persona puede **cancelar**.
   4. Un guardián solo sabe que guarda una parte; no ve las relaciones ni los datos de la persona.
3. **Kit de recuperación (opcional).** Para usuarios avanzados, la wallet MAY mostrar la semilla como palabras **BIP39**.
4. **Datos.** Tras recuperar la semilla, la wallet restaura las relaciones y las credenciales desde la copia cifrada, y pide a cada emisor **copias nuevas** de sus credenciales, porque las claves de titular no se recuperan.
5. **Papel de gestor.** Las claves de gestor no se recuperan con la semilla. A un gestor que pierde todos sus dispositivos lo vuelven a añadir los demás gestores con una rotación, y la entidad le emite una credencial de gestor nueva (sección "Claves de gestor").

```mermaid title="Recuperación con guardianes (3 de 5)"
sequenceDiagram
    %% kinds: W=wallet O=wallet
    actor P as Persona (teléfono nuevo)
    participant W as Wallet nueva
    actor G as Guardianes (3 de 5)
    participant O as Dispositivos antiguos
    P->>W: Inicia la recuperación
    W->>G: Pide a cada guardián su parte
    G->>P: Verifican a la persona por otro canal (en persona o por teléfono)
    G->>W: Cada uno aprueba y envía su parte
    W->>O: Aviso: recuperación en curso
    Note over W,O: Espera de 48 horas, que cualquier dispositivo antiguo puede cancelar
    alt No se cancela
        W->>W: Reconstruye la semilla con 3 partes
        W->>W: Restaura las relaciones desde la copia cifrada
        W->>W: Pide a cada emisor copias nuevas
    else Se cancela desde un dispositivo antiguo
        W->>P: Recuperación detenida
    end
```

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
4. **QR de mostrador.** Mostrar un QR con un código de contacto de un solo uso y caducidad corta, y comprobar la entidad que responde antes de aceptarla.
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
5. El inicio de sesión no genera ningún registro de actividad en la red; el nodo de entidad lo anota en su auditoría interna ([la red, 7.2](../framework/network.md)).

**La sesión.**

1. Una sesión termina cuando la persona la cierra, cierra la consola, la termina desde su wallet o tras un tiempo de inactividad que fija la entidad (valor por defecto por concretar en pruebas).
2. La wallet MUST mostrar a la persona sus **sesiones activas** y dejarle cerrar cualquiera.
3. Una sesión solo permite a la consola **leer y preparar**. Toda operación que comprometa a la entidad requiere la aprobación de sus gestores desde sus wallets.
4. **Modo de creación.** Una persona que todavía no gestiona ninguna entidad entra en **modo de creación**: el QR no pide credencial de gestor y la sesión no queda ligada a ninguna entidad ni nodo hasta que se firma el evento de inicio. Solo permite el flujo de alta de la entidad (sección "Alta de una entidad").

### Aprobaciones

1. **Se firman en la wallet.** Toda operación que requiera la aprobación de un gestor (publicar un formulario, un evento del KEL, añadir un nodo o un gestor, las operaciones que cubra el flujo de aprobación de la entidad) se prepara en la consola y el nodo de entidad la envía a la wallet de cada gestor que deba aprobarla, por su relación ([protocolos](../protocols/index.md)).
2. **Lo que ve el gestor.** La wallet MUST mostrar al gestor, en lenguaje sencillo, la entidad, la operación y sus consecuencias, y MUST exigir una verificación local del usuario antes de firmar.
3. **Flujo de aprobación.** Cada entidad configura su propio flujo: un gestor concreto puede actuar solo (1 de N) o la aprobación puede ser mancomunada, con el número que la entidad decida. No hay mínimo impuesto. Cada entidad es responsable de gestionar bien las altas y bajas de gestores para no bloquearse. La consola SHOULD avisar, sin impedirlo, cuando una baja dejaría el umbral inalcanzable, y se sigue recomendando la clave de reserva fuera de línea.
4. **Auditoría.** Cada aprobación queda en la auditoría interna de la entidad, firmada por el gestor que la dio ([la red, 7.2](../framework/network.md)).

### Credencial de gestor

1. **Qué es.** Una credencial verificable que la entidad emite a una persona para hacerla su gestora. Lleva la entidad, las claves públicas de gestor de esa persona para esa entidad (sección "Claves de gestor") y, si la entidad quiere, un nombre o un cargo.
2. **Una copia por dispositivo.** Un gestor actúa públicamente en nombre de la entidad, así que sus presentaciones no necesitan ser no relacionables: la entidad emite **una copia por dispositivo**, atada a una clave de titular del chip seguro de ese dispositivo.
3. **Baja.** Dar de baja a un gestor revoca su credencial y retira sus claves del KEL con una rotación.

### Claves de gestor

1. **Una clave por dispositivo y entidad.** Cada gestor tiene, en cada dispositivo móvil y para cada entidad que gestiona, su propia **clave de gestor** en el almacén en hardware, con su clave de pre-rotación. Son las **claves de rotación KERI** de la entidad: firman los eventos del KEL y las aprobaciones del gestor. MUST ser compuestas **ML-DSA-65 + ES256** si el chip del dispositivo admite ML-DSA, y ES256 si no ([criptografía](../cryptography/index.md)). MUST NOT sincronizarse, transferirse ni guardarse en un nodo o en la consola.
2. **Una persona, un voto.** El umbral M de N del KEL MUST usar **pesos** para que todos los dispositivos de un mismo gestor cuenten, juntos, como un solo voto.
3. **Añadir un dispositivo** requiere una rotación del KEL aprobada por **otro gestor** además del propio, y la entidad emite una credencial de gestor para el dispositivo nuevo.
4. **Perder un dispositivo.** Si un gestor pierde un dispositivo, los demás retiran su clave con una rotación. Se recomienda (SHOULD) que la entidad tenga además una **clave de reserva fuera de línea** incluida en su umbral.
5. **Umbral poscuántico.** Si los gestores con claves ES256 bastan por sí solos para alcanzar el umbral, la entidad es tan fuerte como esas claves frente a un ordenador cuántico. La consola SHOULD avisar de ello. Una versión posterior exigirá al menos una firma poscuántica en cada aprobación.

### Alta de una entidad (*onboarding*)

1. La persona inicia sesión en la consola con su wallet en **modo de creación** y elige **crear una entidad**.
2. Elige al menos un nodo como **nodo de entidad** y su **almacén de la entidad** ([la red, 6.4](../framework/network.md)). El nodo solo acepta vincularse con el consentimiento de su operador; cómo se da ese consentimiento es cosa del nodo.
3. El nodo genera las claves de **cifrado, emisión y registros** de la entidad en su almacenamiento protegido de claves.
4. La wallet de la persona genera su **clave de gestor** y su clave de pre-rotación para la entidad nueva.
5. La consola pide a la red la asignación de testigos (custodios), porque KERI los incluye en el evento de inicio, y asigna a la entidad **3 mediadores al azar** del directorio de nodos ([la red, 6.1](../framework/network.md)).
6. La consola prepara el **evento de inicio** KERI de la entidad: su AID, la clave de gestor, los testigos, el compromiso de pre-rotación, la vinculación del nodo de entidad, la autorización de sus claves y el papel `mailbox` de sus mediadores. El gestor lo firma en su wallet y el nodo de entidad lo publica.
7. Al firmar el evento de inicio, la wallet abre su relación con la nueva entidad: deriva su did:peer:4 y envía un `request` de la credencial de gestor. La entidad emite al gestor fundador su **credencial de gestor** por esa relación.
8. La verificación por Almena Trust es un paso posterior y aparte.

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
    M->>C: Elige el nodo de entidad y su almacén
    N->>N: Genera claves de cifrado, emisión y registro (almacenamiento protegido)
    W->>W: Genera la clave de gestor y su clave de prerrotación
    C->>R: Pide los testigos y asigna 3 mediadores al azar
    C->>W: Evento de inicio para firmar
    M->>W: Aprueba (biometría o PIN)
    W->>N: Evento de inicio firmado
    N->>R: Publica el KEL
    W->>N: request: credencial de gestor (abre la relación)
    N->>W: issue: credencial de gestor
    Note over M,R: Después y aparte: verificación por Almena Trust
```

**Recuperar una entidad.** Si una entidad pierde sus nodos, sus gestores vinculan un nodo nuevo desde la consola. El nodo nuevo genera claves nuevas y las anteriores se revocan con M de N, firmado desde las wallets de los gestores. Si el almacén de la entidad sobrevivió, el nodo nuevo lo vuelve a conectar; si no, la entidad conserva solo lo que está en la red y en los recibos de las otras partes.

### Invitación de gestores

1. Desde la consola, un gestor crea una **invitación**, que viaja fuera de banda como enlace o código QR (OOBI).
2. El invitado la abre con su wallet, que crea o reutiliza su relación con la entidad y genera la clave de gestor para esa entidad.
3. La entidad hace una **rotación** KERI que añade esa clave a sus firmantes, aprobada con el umbral M de N vigente desde las wallets de los gestores.
4. La entidad emite al nuevo gestor su **credencial de gestor**.
5. Dar de baja a un gestor es otra rotación, más la revocación de su credencial.

### Entrada de interacciones

1. **Cámara.** Una consola MUST poder escanear con la cámara del ordenador el QR que una persona muestra en un mostrador ([protocolos](../protocols/index.md)).
2. **Sin uso personal.** La consola no abre invitaciones ni formularios personales: eso es para las wallets.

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

- **Teléfono perdido o robado.** Toda operación sensible pide biometría o PIN, y las claves no salen del chip. La persona recupera desde otro dispositivo o con sus guardianes, y pide a los emisores copias nuevas.
- **Código de inicio de sesión de otra consola.** Un atacante podría mostrar a un gestor el QR de inicio de sesión de una consola que controla. La wallet SHOULD recordar al gestor que escanee solo códigos que se muestren en su propia pantalla. Aun así, esa consola solo podría leer y preparar; las aprobaciones se firman siempre aparte.
- **La semilla en pantalla.** Cuando la wallet muestra la semilla (por ejemplo, como palabras BIP39), SHOULD avisar a la persona e impedir capturas de pantalla donde la plataforma lo permita.
- **Pantalla de bloqueo.** Los avisos push van vacíos. La wallet SHOULD NOT mostrar datos personales en sus notificaciones en la pantalla de bloqueo.
- **Guardianes.** Solo tienen una parte y no ven los datos de la persona. La verificación por otro canal es lo que impide que alguien se haga pasar por la persona.
- **Ordenadores compartidos.** La consola no guarda nada tras la sesión, así que usarla en un ordenador ajeno no expone claves ni datos una vez cerrada la sesión.

## Preguntas abiertas

Ninguna por ahora.
