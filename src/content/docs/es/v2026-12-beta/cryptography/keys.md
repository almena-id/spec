---
title: "Inventario de claves"
sidebar:
  order: 1
---

Este anexo **no añade requisitos**: resume qué claves existen según lo decidido hasta ahora en el resto de documentos, para tomar decisiones con la foto completa. Si algo de aquí contradice a otro documento, prevalece el otro documento y este anexo se corrige.

Los algoritmos se especifican en [criptografía](index.md). "Hardware" significa almacén de claves en hardware del dispositivo, sin posibilidad de extraer la clave; "sincronizada" significa guardada en la sincronización de la plataforma con cifrado de extremo a extremo, para pasar a un dispositivo nuevo o recuperar ([cliente](../client/index.md)).

## 1. Persona

| Clave | Cuántas | Para qué | Dónde vive | ¿Rota? | Si se pierde |
|---|---|---|---|---|---|
| **Semilla** | 1 por persona | Origen de las claves de relación (SLIP-10 sobre P-256, solo *hardened*). Las de titular **no** salen de ella. | Sincronizada con la plataforma o migrada a un dispositivo nuevo. | No. | Recuperación con la sincronización de la plataforma o el kit BIP39 ([cliente](../client/index.md)). |
| **Clave de dispositivo** | 1 por dispositivo | Desbloquear la wallet con verificación del usuario y autorizar la transferencia a un dispositivo nuevo. | Hardware, en el dispositivo. | No; se sustituye con el dispositivo. | El dispositivo nuevo crea la suya. No se pierde nada más. |
| **Claves de relación** (did:peer:4) | 2 por relación: firma (*authentication*) y una clave de cifrado híbrida ML-KEM-768 + P-256 (*keyAgreement*) | Firmar y cifrar los mensajes DIDComm de esa relación. | Derivadas de la semilla y del did:keri de la entidad, así que son **siempre las mismas** para cada entidad. | No: el identificador es estable. | Se regeneran desde la semilla. |
| **Claves de titular** (vinculación de la credencial, `cnf` de SD-JWT VC) | 1 por cada copia del lote: 10 por credencial | Demostrar en una presentación, con un Key Binding JWT, que la credencial es de quien la presenta. | Hardware, en el chip seguro del dispositivo. ML-DSA-65 + ES256 si el chip lo admite; ES256 si no. No exportables y nunca se sincronizan. Cada uso exige huella o PIN. | No; se piden copias nuevas al emisor. | La wallet pide al emisor copias nuevas, con claves nuevas, al cambiar de dispositivo o tras recuperar. |
| **Clave efímera de transferencia** | 1 por transferencia | Canal cifrado al pasar la wallet a un dispositivo nuevo, con acuerdo de claves híbrido. | Memoria; se descarta al terminar. | No aplica. | No aplica. |

Ejemplo: una persona con 10 relaciones y 5 credenciales en lotes de 10 tiene 1 clave de dispositivo, 20 claves de relación y 50 claves de titular en su dispositivo. Para ella todo esto es invisible: la wallet lo gestiona sola.

**Derivación de las claves de relación.** Ver [criptografía, 5](index.md).

## 2. Entidad y sus gestores

| Clave | Cuántas | Para qué | Dónde vive | ¿Rota? | Si se pierde |
|---|---|---|---|---|---|
| **Claves de gestor** (claves de firma vigentes del KEL de la entidad) | 1 por gestor y entidad | Firmar los eventos del KEL (alta y baja de gestores, y el sello de cada versión de la configuración de la entidad, con sus nodos, claves y mediadores) con el umbral M de N, y las aprobaciones del gestor sobre las operaciones de la entidad. | Hardware, en la wallet del gestor en su dispositivo. ES256, porque CESR aún no define ML-DSA ([criptografía, 4](index.md)). Nunca se sincronizan, y nunca están en un nodo ni en la consola. | Sí, con rotación KERI. | Los demás gestores la retiran con una rotación. Si no llegan al umbral, la entidad se recupera con su clave de respaldo. |
| **Claves siguientes (pre-rotación)** | 1 por cada clave vigente | Compromiso previo de las claves que sustituirán a las vigentes; en el KEL solo se publica su hash. | Hardware, en el mismo dispositivo. | Se revelan al rotar y se generan otras nuevas. | Igual que la vigente. |
| **Clave de respaldo** | 1 por entidad (se puede quitar) | Recuperar el control de la entidad cuando sus gestores no llegan al umbral: por sí sola permite una rotación de recuperación, y no firma nada más ([cliente](../client/index.md)). | En una hoja impresa en el alta de la entidad (24 palabras BIP39 y un QR), guardada fuera de línea; en el KEL, solo su hash entre las claves siguientes. No se guarda en ningún dispositivo, nodo ni consola. ES256. | Cada uso la revela y la sustituye por otra nueva. | Los gestores la sustituyen por una hoja nueva con una rotación; si pudo ser robada, en el acto ([incidentes, 3](../framework/incidents.md)). |
| **Clave de titular de la credencial de gestor** | 1 por gestor y entidad | Presentar la credencial de gestor, por ejemplo para iniciar sesión en la consola. | Hardware, en el chip seguro del dispositivo. | No; la entidad emite una credencial nueva. | La entidad emite una credencial de gestor nueva al dispositivo nuevo. |
| **Clave de cifrado de la entidad** (*keyAgreement* de su DID document) | 1 clave híbrida (ML-KEM-768 + P-256) por cada nodo de entidad | Recibir los mensajes DIDComm cifrados que le envían los holders. DIDComm cifra en dos capas: el sobre para el mediador (clave de cifrado del mediador) y el contenido para la entidad; cada destinatario sabe qué clave usar por el `kid`. | Cada una en el almacenamiento protegido de claves de su nodo de entidad (HSM o equivalente), incluida con M de N en la configuración de la entidad; nunca se comparte. El holder cifra para todas a la vez ([la red, 6.4.1](../framework/network.md)). | Sí, con una versión nueva de la configuración. | Si cae un nodo, los demás descifran con sus propias claves; la del nodo perdido se retira con M de N. |
| **Clave de emisión** (`iss` = did:keri, `kid` según la configuración de la entidad) | 1 o más | Firmar las credenciales que emite la entidad, incluidas las credenciales de gestor, y lo que publica en la red salvo sus registros (entrada del directorio, formularios, metadatos de tipos de credencial, listas de revocación y avisos de incidente, [nodo, 2.6](../node/index.md)). Se recomienda ML-DSA-65 + ES256. | En el almacenamiento protegido de claves del nodo de entidad, generada en el alta o la recuperación de la entidad y autorizada con M de N en la configuración de la entidad. | Sí. | Se retira con M de N y el nodo genera otra. Las credenciales ya emitidas siguen siendo verificables con la versión de la configuración que se aplicaba cuando se emitieron. |
| **Clave de registros** | 1 o más | Firmar los registros de operación y los recibos ([la red, 7](../framework/network.md)). Se recomienda ML-DSA-65 + ES256. | En el almacenamiento protegido de claves del nodo de entidad, igual que la de emisión. | Sí. | Igual que la de emisión. |
| **Clave del almacén** | 1 o más | Cifrar en reposo el almacén de la entidad ([la red, 6.4](../framework/network.md)). | Solo en los nodos de entidad. | Sí. | Sin ella no se puede leer el almacén: la guardan los nodos de entidad para que perder uno no la pierda. |
| **Clave de sesión de la consola** | 1 por sesión de consola | Recibir la presentación de inicio de sesión y firmar las peticiones de la consola al nodo de entidad durante la sesión ([interfaz, 10.1](../interface/index.md)). ES256. | Memoria de la consola; se descarta al terminar la sesión. | No aplica. | Termina la sesión; la persona vuelve a iniciarla. |
| **Clave de respuesta de la consola** | 1 clave híbrida (ML-KEM-768 + P-256) por sesión de consola | Recibir las respuestas cifradas del nodo de entidad ([interfaz, 10.1](../interface/index.md)). | Memoria de la consola; se descarta al terminar la sesión. | No aplica. | Termina la sesión; la persona vuelve a iniciarla. |

> **Claves de uso diario.** Las claves de cifrado, emisión y registros se usan de forma **automática y continua**, así que no pasan por las firmas M de N de los gestores en cada uso. El nodo de entidad las genera y las guarda en un almacenamiento protegido de claves: se generan en el flujo de alta de la entidad, tanto al crearla como al recuperarla, y se autorizan y revocan con M de N en la configuración de la entidad ([la red, 6.4.2](../framework/network.md)). Las **claves de rotación** son las de los gestores y se quedan en sus wallets.

Una entidad que actúa como **holder** usa su did:keri público, porque las entidades no necesitan anonimato; no tiene claves de relación pairwise. Sus credenciales (incluido un token de autorización del que es titular) se atan a su clave de titular, declarada en su configuración ([la red, 6.4.2](../framework/network.md)), que el nodo de entidad guarda en un almacenamiento protegido de claves, sin lotes de copias.

## 3. Nodo

| Clave | Cuántas | Para qué | Dónde vive | ¿Rota? | Si se pierde |
|---|---|---|---|---|---|
| **Clave de identidad del nodo** (AID transferible) | 1 | Firmar latidos, mensajes entre nodos, pruebas de almacenamiento, evidencias, su ficha del directorio de nodos, `GET /1.0/info` y, en un Mediator Node, su *endpoint* y los avisos push. | Hardware si el equipo lo permite; si no, software, cuyos ficheros permiten la recuperación por el propietario ([la red, 6.2.1](../framework/network.md)). | Sí, con rotación KERI. | En software, recuperación con los ficheros; en hardware o sin ellos, identidad nueva. |
| **Clave siguiente (pre-rotación)** | 1 | Compromiso de la próxima clave de identidad. | Igual que la anterior. | Se revela al rotar. | Igual que la anterior. |
| **Clave de cifrado del mediador** *(solo Mediator Node)* | 1 clave híbrida (ML-KEM-768 + P-256) | Recibir los mensajes DIDComm de reenvío (*forward*) que se le envían para entregar en los buzones. No permite leer su contenido. | Igual que la de identidad. | Sí. | Se rota; los mensajes pendientes cifrados con la anterior se pierden. |
| **Clave TLS** *(si tiene dominio propio)* | 1 por dominio | Acceso público de lectura por HTTPS. | Software, en el nodo. | Sí, según su certificado. | Se emite otro certificado. No afecta a la identidad del nodo. |
| **Claves de transporte entre nodos** | Efímeras | Cifrado de extremo a extremo entre nodos, también a través de un Relay Node. Acuerdo de claves híbrido recomendado; obligatorio entre nodos de la misma entidad. | Memoria. | Por sesión. | No aplica. |
| **Clave del PeerId** (libp2p) | 1, ECDSA P-256 | Su identificador y su posición en la DHT, los saludos de transporte de libp2p y `peer_sig`, la firma sobre el AID que liga ambos ([nodo, 2.1](../node/index.md)). | Igual que la de identidad. | No: sustituirla da un PeerId nuevo, y el periodo de entrada vuelve a empezar. | Se genera otra, con un PeerId nuevo y un periodo de entrada nuevo. |
| **Clave de gestión** | 1 clave híbrida (ML-KEM-768 + P-256) | Recibir las peticiones cifradas de una consola de entidad, también antes de que el nodo esté vinculado a una entidad ([interfaz, 10.1](../interface/index.md)). | Igual que la de identidad. | Sí, con una versión nueva de su ficha. | Se rota; las sesiones de consola abiertas terminan. |
| **Credenciales del servicio de push** *(solo Push Node)* | 1 por publicador y plataforma | Enviar avisos. Son del publicador de la wallet, no del proyecto Almena ID. | Secreto en tiempo de ejecución. | Según el proveedor. | El módulo de push se desactiva; el nodo sigue funcionando. |

## 4. Almena Trust

Almena Trust es una entidad más: tiene las mismas claves que cualquier entidad (sección 2). Como es la raíz de confianza, SHOULD usar un umbral M de N alto y gestores en equipos separados.

## 5. Preguntas abiertas

Ninguna por ahora.

