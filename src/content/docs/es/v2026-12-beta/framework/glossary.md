---
title: "Glosario"
sidebar:
  order: 3
---

Términos con significado específico en las especificaciones de Almena. Cuando un documento usa uno de estos términos, lo hace con el significado definido aquí.

Junto a cada término se indica su equivalente en inglés, que será el que se use en la versión canónica.

| Término | Inglés | Definición |
|---|---|---|
| **Almena** | Almena | Forma corta de Almena ID, usada en nombres compuestos como Almena Trust o la red de Almena. |
| **Almena ID** | Almena ID | La plataforma descentralizada, en su primera etapa de identidad, y el nombre de sus especificaciones: el estándar público que define nodos, clientes (wallet y consola de entidad), interfaz y protocolos. |
| **Red** | Network | El conjunto de nodos conformes que operan juntos. |
| **Nodo** | Node | Componente físico sobre el que vive la red y forma de aportarle recursos. Responde a consultas sobre la información de la red y custodia la información que le asigna la red. Es de un solo tipo: Almena Node (base) o uno de los tipos que añaden una función (Mediator, Archive, Push, Relay). No pertenece a ninguna entidad. |
| **Cliente** | Client | Componente que permite a un usuario interactuar con la red a través de uno o varios nodos. Hay dos: la wallet, para personas, y la consola de entidad, para entidades. |
| **Wallet** | Wallet | Cliente móvil de Almena, solo para personas físicas. Firma, envía y recibe mensajes, y guarda los datos que obtiene. Guarda también las credenciales de gestor y las claves de gestor de la persona, y firma sus aprobaciones. |
| **Consola de entidad** | Entity console | Cliente de escritorio de Almena, solo para entidades. No guarda estado: un gestor inicia sesión con un QR desde su wallet, y trabaja a través de los nodos de la entidad ([cliente](../client/index.md)). |
| **Identidad de nodo** | Node identity | AID de KERI propio de un nodo, generado en su primer arranque. No depende de ninguna entidad ni persona ([la red, 6.2](network.md)). |
| **Latido** | Heartbeat | Señal firmada y numerada que emite periódicamente un nodo activo. Permite saber si una identidad de nodo está en uso. |
| **Cuenta** | Account | La identidad de una persona en su wallet (su semilla y sus claves). No hay cuenta central: la persona inicia sesión en la consola con ella. |
| **Credencial de gestor** | Manager credential | Credencial que una entidad emite a una persona para hacerla su gestora. Le permite iniciar sesión en la consola e identifica sus claves de gestor ([cliente](../client/index.md)). |
| **Usuario** | User | Participante de Almena: una persona física o una entidad. Es propietario de sus datos. Coloquialmente, y salvo indicación contraria, "usuario" se refiere a una persona física. |
| **Persona física** | Natural person | Usuario que es un individuo. Se relaciona con la red mediante una wallet. |
| **Entidad** | Entity | Usuario que es una organización. Es un elemento lógico, con identidad propia y DID document público, y recibe sus mensajes en los mediadores que se le asignan. Puede operar nodos propios o usar los de otros operadores. Además de ser propietaria de sus datos, actúa como proveedora de datos para otros usuarios. La gestionan personas físicas (gestores) desde la consola de entidad, que firman sus operaciones desde sus wallets. Tiene al menos un nodo de entidad. |
| **Holder** | Holder | Rol de quien posee datos sobre sí mismo y decide cuándo y a quién presentarlos. Lo tienen personas y entidades. |
| **Verifier** | Verifier | Rol de quien solicita datos a otro usuario y comprueba que son válidos. Lo tienen personas y entidades. |
| **Issuer** | Issuer | Rol de quien emite datos sobre otro usuario. Solo lo tienen algunas entidades. |
| **Operador** | Operator | Persona u organización que despliega y mantiene físicamente un nodo. Puede ser una entidad, una persona o cualquier organización. Aporta sus recursos a la red, de forma desinteresada o por interés propio. |
| **Nodo custodio** | Custodian node | Nodo que persiste una parte de la información de la red. Son los k nodos más cercanos al hash del dato en la DHT, con diversidad de red; nunca los elige la entidad dueña de la información. |
| **Nodo de entidad** | Entity node | Papel de un nodo vinculado a una entidad con M de N en su configuración. Actúa en nombre de la entidad, guarda sus claves de uso diario en almacenamiento protegido y es la única vía a su almacén. Toda entidad tiene al menos uno. Es independiente de lo que el nodo aporta a la red ([la red, 6.4](network.md)). |
| **Configuración de la entidad** | Entity configuration | Documento público con los nodos vinculados, las claves de uso diario y los mediadores de una entidad. Cada versión se aprueba con M de N mediante un sello en el KEL, y el DID document se construye a partir del KEL y de la versión vigente ([la red, 6.4.2](network.md)). |
| **Almacén de la entidad** | Entity store | Donde viven los datos privados de una entidad. El nodo de entidad puede ser el almacén o acceder a uno bajo el control de la entidad; solo acceden los nodos de entidad, y nada de él va a la red ([la red, 6.4](network.md)). |
| **Funcionalidad complementaria** | Complementary function | Conjunto de funciones que un nodo MAY activar además de las del nodo base: Mediator, Archive, Push o Relay. Como máximo una por nodo. También llamada *tipo de nodo* ([la red, 6](network.md)). |
| **Nodo mediador** | Mediator node | Sinónimo de Almena Mediator Node: aloja buzones de personas y entidades. A cada una se le asignan 3 al azar en el alta. |
| **Mercado de recursos** | Resource market | *(Futuro, fuera de la v2026-12-beta.)* Mecanismo por el que los operadores ofrecerían servicios de sus nodos y las entidades los contratarían. |
| **Acuerdo de servicio** | Service agreement | *(Futuro.)* Acuerdo firmado por una entidad y un operador sobre un servicio del mercado de recursos. Su cumplimiento lo comprueba la vigilancia entre nodos. |
| **Cuota** | Quota | Límite de uso de la red por entidad y día (publicaciones y espacio), para frenar abusos. Al superarlo, error `quota_exceeded`. |
| **Recompensa** | Reward | *(Futuro, fuera de la v2026-12-beta.)* Retribución a quien opera un nodo según los recursos que aporta, medidos de forma verificable. |
| **Grado de persistencia** | Persistence tier | Nivel de replicación de la información de una entidad en la red. Hay un grado básico obligatorio (k custodios). *(Grados superiores: futuro, fuera de la v2026-12-beta.)* |
| **Direccionamiento por contenido** | Content addressing | Forma de identificar una información por un hash de su contenido, en lugar de por su ubicación. Permite pedirla a cualquier nodo y comprobar que es la correcta. |
| **Gateway** | Gateway | Función de todo nodo: acceso público de lectura a la red, con dominio propio o a través de un Relay Node. No es de confianza: todo lo que sirve se verifica por hash y firma. |
| **Directorio de nodos** | Node directory | Suma de las fichas que cada nodo publica, firmadas por él mismo, en la DHT. Nadie lo controla ([la red, 8.1](network.md)). |
| **Lista de arranque** | Bootstrap list | Lista de gateways de varios operadores que traen wallets, consolas de entidad y nodos para conectarse a la red por primera vez. Se actualiza desde el directorio de nodos. |
| **Caché** | Cache | Copia temporal que un nodo guarda de información que no custodia. No cuenta para la persistencia. |
| **KERI** | KERI | *Key Event Receipt Infrastructure*: sistema de identificadores autocertificados con historial de claves verificable. Lo usan las entidades. |
| **AID** | AID | Identificador autocertificado de KERI. Es el identificador de una entidad, expresado como `did:keri`, y de cada nodo. |
| **KEL** | KEL | *Key Event Log*: registro encadenado y firmado de los eventos de claves de un AID (creación, rotaciones, interacciones). |
| **Pre-rotación** | Pre-rotation | Compromiso por adelantado de la siguiente clave de un AID, para que la exposición de la actual no permita tomar el control (no cubre el robo de un dispositivo que guarda las dos). |
| **Clave de respaldo** | Backup key | Clave de una entidad guardada fuera de línea en una hoja impresa. En el KEL solo está su hash, y por sí sola permite una rotación de recuperación cuando los gestores no llegan al umbral ([cliente](../client/index.md)). |
| **Testigo** | Witness | En KERI, nodo elegido por el controlador que recibe, firma y guarda su KEL. Almena no usa testigos: cada KEL lo guardan sus custodios ([la red, 1.2](network.md)). |
| **Watcher** | Watcher | Observador que vigila los KEL y detecta duplicidad. En Almena, los custodios de cada KEL y los Archive Nodes ([la red, 1.2](network.md)). |
| **Duplicidad** | Duplicity | Dos versiones distintas, firmadas por la misma entidad, de un mismo evento del KEL o de una misma posición de una cadena de registros. Los custodios y los Archive Nodes guardan las dos como prueba ([la red, 1.2](network.md)). |
| **Sello** | Seal | En KERI, el hash de un documento que lleva un evento del KEL, para que el evento apruebe ese documento. En Almena, cada versión de la configuración de la entidad se aprueba así ([la red, 6.4.2](network.md)). |
| **did:peer** | did:peer | Método DID para relaciones entre dos partes, sin publicación. Las personas usan la variante **did:peer:4** en sus relaciones pairwise. |
| **did:keri** | did:keri | Método DID con el que se expresa el AID de KERI de una entidad. |
| **Cadena de registros** | Record chain | Secuencia append-only de registros firmados en la que cada uno contiene el hash del anterior. Hay una por cada par entidad–nodo de entidad ([la red, 7.1](network.md)). |
| **Implementación** | Implementation | Software concreto que cumple una especificación, identificado por nombre y versión. Lo publica un desarrollador. |
| **Instancia** | Instance | Nodo o wallet concretos en ejecución que usan una implementación. |
| **Suite de conformidad** | Conformance suite | Conjunto público de pruebas que comprueba si una implementación cumple la especificación. |
| **Credencial de conformidad** | Conformance credential | Credencial verificable que Almena Trust emite, a petición del desarrollador, sobre una implementación y versión que ha superado la suite de conformidad. |
| **Evidencia de incumplimiento** | Misbehaviour evidence | Prueba firmada por un nodo, que cualquiera puede comprobar, de que otro nodo no cumple: una respuesta falsa a un reto de almacenamiento, o dos mensajes firmados que se contradicen. |
| **Verificación del usuario** | User verification | Comprobación local, en el dispositivo, de que quien usa la wallet es su titular (biometría o equivalente). |
| **Llave FIDO2** | FIDO2 security key | Autenticador externo de hardware según los estándares FIDO2 (WebAuthn y CTAP2). *(Fuera de la v2026-12-beta.)* |
| **SD-JWT** | SD-JWT | Formato de credencial basado en JWT que permite la divulgación selectiva de claims (IETF). Formato de credencial de Almena, firmado con ES256 o ML-DSA-65 + ES256. |
| **ML-KEM** | ML-KEM | Estándar poscuántico de encapsulado de claves (FIPS 203). Almena usa ML-KEM-768 combinado con P-256. |
| **ML-DSA** | ML-DSA | Estándar poscuántico de firma (FIPS 204). Almena usa ML-DSA-65 combinado con ES256. |
| **Criptografía híbrida** | Hybrid cryptography | Combinación de un algoritmo clásico y uno poscuántico, para que la seguridad se mantenga mientras se mantenga cualquiera de los dos. |
| **Guardar ahora, descifrar después** | Harvest now, decrypt later | Guardar hoy datos cifrados para descifrarlos cuando exista un ordenador cuántico. Es la razón de que el cifrado ya sea híbrido. |
| **Credencial de un solo uso** | Single-use credential | Credencial que la wallet presenta una sola vez, para que distintas presentaciones no puedan correlacionarse por la firma. |
| **Época** | Epoch | *(Futuro, fuera de la v2026-12-beta.)* Periodo fijo tras el que cambiaría una semilla pública para sortear custodios. |
| **Vinculación (de nodo)** | Node binding | Autorización, con M de N en la configuración de una entidad, por la que un nodo pasa a ser su nodo de entidad. Es revocable y no implica propiedad ([la red, 6.4](network.md)). |
| **Interfaz nodo–cliente** | Node–Client Interface | Contrato que define cómo se comunican un nodo y un cliente (la wallet o la consola de entidad). Es lo único que cada uno necesita conocer del otro. |
| **Especificación** | Specification | Documento normativo que define lo que una implementación debe hacer para ser conforme. |
| **Conforme** | Conformant | Dicho de una implementación que cumple todos los requisitos MUST de las especificaciones que le aplican. |
| **Credencial verificable** | Verifiable credential | Conjunto de datos sobre un holder, emitido y firmado por un issuer, que un verifier puede comprobar sin consultar al issuer ni guardar una copia de los datos. Es el medio por el que circulan los datos en Almena. |
| **DID** | DID (Decentralized Identifier) | Identificador descentralizado que un participante controla sin depender de una autoridad central. |
| **DID document** | DID document | Documento asociado a un DID con las claves públicas y la información necesaria para comunicarse con su titular. Público para entidades, privado para personas. |
| **Presentación verificable** | Verifiable presentation | Conjunto de datos, procedentes de una o varias credenciales, que un holder firma y entrega a un verifier. |
| **Emisión** | Issuance | Operación en la que un issuer entrega una credencial verificable a un holder que la ha solicitado. |
| **Formulario** | Form | Definición pública y versionada de lo que una entidad pide en un intercambio (datos, documentos y credenciales, con su finalidad), y si quiere con varios caminos entre los que elige la persona. Cada entidad compone sus formularios como quiera, y decide el resultado de cada solicitud: una credencial, una aceptación o un rechazo ([protocolos](../protocols/index.md)). |
| **Intercambio** | Exchange | Flujo común (formulario, solicitud firmada, acuse y respuesta) de la emisión y la verificación; solo cambia la respuesta ([protocolos](../protocols/index.md)). |
| **Identificador pairwise** | Pairwise identifier | DID que una persona usa en una única relación con otro participante. Cada relación tiene el suyo, de modo que nadie fuera de la relación puede vincularlo con la persona ni con sus otras relaciones. Su DID document solo lo conocen las dos partes. |
| **Relación** | Relationship | Vínculo entre dos participantes. La persona usa en él un identificador pairwise propio de esa relación; una entidad usa su DID público. |
| **Registro** | Record | Constancia de una operación que el nodo de entidad publica en la red, firmada por la entidad. Contiene el tipo de operación, la marca de tiempo y un compromiso (hash con sal) sobre los detalles. No contiene datos personales. |
| **Registro de actividad** | Activity record | Registro público de una operación entre partes (persona–entidad o entidad–entidad), con solo códigos, timestamps, claves y hashes con sal ([la red, 7](network.md)). |
| **Auditoría interna** | Internal audit log | Registro privado, en los nodos de entidad, de qué gestor hizo cada acción de gestión. Inmutable y anclado en la red ([la red, 7.2](network.md)). |
| **Recibo de registro** | Record receipt | El registro completo, firmado por la entidad, más la sal, que recibe la otra parte en el mismo mensaje de respuesta. Sirve para demostrar la operación y para publicarla si la entidad no lo hizo ([protocolos](../protocols/index.md)). |
| **Registro tardío** | Late record | Registro de actividad que llega a la red pasado el margen de hora, por ejemplo el recibo que publica una wallet porque la entidad no lo hizo. Se acepta aunque falten registros anteriores, y los acuses de los custodios lo marcan como tardío, con su hora de llegada ([la red, 6.2.3](network.md)). |
| **Protocolo** | Protocol | Conjunto de mensajes entre participantes (por ejemplo, el intercambio o el token de autorización). Se especifica en `protocols/`. |
| **DIDComm v2** | DIDComm v2 | Protocolo de mensajería segura entre titulares de DID, de la Decentralized Identity Foundation. Es el medio de comunicación de Almena. |
| **Mediador** | Mediator | Papel del nodo que recibe y guarda mensajes DIDComm para un participante hasta que este los recoge. |
| **Servicio de push** | Push service | Servicio que opera quien publica una wallet para despertarla con un aviso del sistema operativo. Lo presta un Almena Push Node del publicador. Recibe del nodo mediador solo un aviso vacío. |
| **Buzón** | Mailbox | Espacio en un mediador donde una persona o una entidad recibe sus mensajes. El de una persona es uno por relación. |
| **Almena Node** | Almena Node | Nodo base: identidad propia, latidos, DHT, respuesta a consultas, acceso público de lectura (gateway) y custodia obligatoria. Todo nodo lo es. |
| **Almena Mediator Node** | Almena Mediator Node | Nodo que, además, aloja buzones DIDComm de personas y entidades. Es solo transporte: comunica persona–entidad o entidad–entidad, no procesa los mensajes ni los guarda fuera del buzón. |
| **Almena Archive Node** | Almena Archive Node | Nodo que, además, guarda una copia completa de la información de la red (nunca los buzones ni los datos caducados) y responde búsquedas sobre ella. |
| **Almena Push Node** | Almena Push Node | Nodo que, además, avisa a las wallets de un publicador. |
| **Almena Relay Node** | Almena Relay Node | Nodo que, además, da salida a Internet a nodos que no pueden exponerse directamente (por ejemplo, tras NAT), reenviando su tráfico. Tiene dominio propio, bajo el que cada nodo al que atiende tiene su dirección (`/n/<AID>/`). |
| **DHT** | DHT | Tabla de hash distribuida: mecanismo con el que cualquier nodo localiza qué nodos guardan un dato sin que ninguno lo guarde todo. |
| **Directorio de entidades** | Entity directory | Índice público de la red con las entidades, desde el que un holder las encuentra para iniciar una relación. |
| **Credencial de identidad de entidad** | Entity identity credential | Credencial que Almena Trust publica en la red sobre una entidad que lo solicita. Acredita que es quien dice ser, no que sea competente para emitir un tipo de credencial. |
| **Almena Trust** | Almena Trust | Primera y, al inicio, única entidad de verificación. Raíz de confianza de la plataforma. |
| **Raíz de confianza** | Root of trust | Entidad de la que parte toda la cadena de confianza. En Almena, Almena Trust. |
| **Entidad de verificación** | Verification entity | Entidad de la plataforma cuyo papel es emitir verificaciones sobre otras entidades, por ejemplo que una entidad es quien dice ser. |
| **Verificación (de entidad)** | Entity attestation | Credencial verificable que la entidad de verificación emite sobre otra entidad. |
| **Marco de confianza** | Trust framework | Reglas que determinan en qué issuers se confía y para qué. En Almena, Almena Trust solo verifica identidades; en qué emisor confía para cada dato lo decide cada participante (P10). |
| **Divulgación selectiva** | Selective disclosure | Presentación de solo algunos atributos de una credencial, sin revelar el resto. |
| **Predicado** | Predicate | Hecho booleano sobre un dato (por ejemplo `age_over_18`) que el issuer precalcula e incluye en la credencial, para que la wallet pueda revelarlo sin revelar el dato. |
| **Par** | Peer | Otro nodo con el que un nodo se comunica: para consultar o traer información, custodiarla o vigilarse mutuamente. |
| **Token de autorización** | Authorization token | Permiso personal e intransferible que una entidad emite, con la autorización de la persona, para que otra entidad concreta haga una operación sin conocer el dato subyacente. Ver [UC-01](use-cases.md). |
| **Marca de tiempo** | Timestamp | Instante en que ocurre una operación, siempre en UTC según RFC 3339. Base de la trazabilidad. |
| **Capacidad** | Capability | Funcionalidad opcional que un nodo o cliente anuncia que soporta, con `GET /1.0/info` o con Discover Features 2.0 ([interfaz, 8](../interface/index.md)). |

## Términos pendientes de definir

Ninguno por ahora.
