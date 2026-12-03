---
title: "Inventario de claves"
sidebar:
  order: 1
---

Este anexo **no añade requisitos**: resume qué claves existen según lo decidido hasta ahora en el resto de documentos, para tomar decisiones con la foto completa. Si algo de aquí contradice a otro documento, prevalece el otro documento y este anexo se corrige.

Los algoritmos se especifican en [criptografía](index.md). "Hardware" significa almacén de claves en hardware del dispositivo, sin posibilidad de extraer la clave; "sincronizada" significa copiada entre los dispositivos de la misma persona con cifrado de extremo a extremo ([cliente](../client/index.md)).

## 1. Persona

| Clave | Cuántas | Para qué | Dónde vive | ¿Rota? | Si se pierde |
|---|---|---|---|---|---|
| **Semilla** | 1 por persona | Origen de las claves de relación (SLIP-10 sobre P-256, solo *hardened*). Las de titular **no** salen de ella. | Sincronizada o transferida entre los dispositivos de la persona; partes Shamir en los guardianes si hay recuperación social. | No. | Recuperación desde otro dispositivo, guardianes (3 de 5) o kit BIP39 ([cliente](../client/index.md)). |
| **Clave de dispositivo** | 1 por dispositivo | Desbloquear la wallet con verificación del usuario y autorizar la vinculación de otros dispositivos. | Hardware, en ese dispositivo. | No; se sustituye con el dispositivo. | Se revoca desde otro dispositivo. No se pierde nada más. |
| **Claves de relación** (did:peer:4) | 3 por relación: firma (*authentication*) y un par de cifrado híbrido, P-256 y ML-KEM-768 (*keyAgreement*) | Firmar y cifrar los mensajes DIDComm de esa relación. | Derivadas de la semilla y del did:keri de la entidad, así que son **siempre las mismas** para cada entidad. | No: el identificador es estable. | Se regeneran desde la semilla. |
| **Claves de titular** (vinculación de la credencial, `cnf` de SD-JWT VC) | 1 por cada copia del lote: 10 por credencial y dispositivo | Demostrar en una presentación, con un Key Binding JWT, que la credencial es de quien la presenta. | Hardware, en el chip seguro del dispositivo. ML-DSA-65 + ES256 si el chip lo admite; ES256 si no. No exportables y nunca se sincronizan. Cada uso exige huella o PIN. | No; se piden copias nuevas al emisor. | La wallet pide al emisor copias nuevas, con claves nuevas, al cambiar de dispositivo o tras recuperar. |
| **Clave efímera de vinculación** | 1 por transferencia | Canal cifrado al vincular un dispositivo nuevo, con acuerdo de claves híbrido. | Memoria; se descarta al terminar. | No aplica. | No aplica. |

Ejemplo: una persona con 2 dispositivos, 10 relaciones y 5 credenciales en lotes de 10 tiene 2 claves de dispositivo, 30 claves de relación y 50 claves de titular en cada dispositivo. Para ella todo esto es invisible: la wallet lo gestiona sola.

**Derivación de las claves de relación.** Ver [criptografía, 5](index.md).

## 2. Entidad y sus gestores

| Clave | Cuántas | Para qué | Dónde vive | ¿Rota? | Si se pierde |
|---|---|---|---|---|---|
| **Claves de gestor** (claves de firma vigentes del KEL de la entidad) | 1 por cada dispositivo móvil de cada gestor y entidad, con pesos para que cada gestor cuente como un voto | Firmar los eventos del KEL (alta y baja de gestores, nodos, testigos y mediadores) con el umbral M de N, y las aprobaciones del gestor sobre las operaciones de la entidad. | Hardware, en la wallet del gestor en ese dispositivo. ML-DSA-65 + ES256 si el chip lo admite; ES256 si no. Nunca se sincronizan, y nunca están en un nodo ni en la consola. | Sí, con rotación KERI. | Los demás gestores la retiran con una rotación. Se recomienda una clave de reserva fuera de línea en el umbral. |
| **Claves siguientes (pre-rotación)** | 1 por cada clave vigente | Compromiso previo de las claves que sustituirán a las vigentes; en el KEL solo se publica su hash. | Hardware, en el mismo dispositivo. | Se revelan al rotar y se generan otras nuevas. | Igual que la vigente. |
| **Clave de titular de la credencial de gestor** | 1 por cada dispositivo de cada gestor y entidad | Presentar la credencial de gestor, por ejemplo para iniciar sesión en la consola. | Hardware, en el chip seguro del dispositivo. | No; la entidad emite una credencial nueva. | La entidad emite una credencial de gestor nueva al dispositivo nuevo. |
| **Clave de cifrado de la entidad** (*keyAgreement* de su DID document) | 1 par híbrido (P-256 y ML-KEM-768) por cada nodo de entidad | Recibir los mensajes DIDComm cifrados que le envían los holders. DIDComm cifra en dos capas: el sobre para el mediador (clave de cifrado del mediador) y el contenido para la entidad; cada destinatario sabe qué clave usar por el `kid`. | Cada una en el almacenamiento protegido de claves de su nodo de entidad (HSM o equivalente), autorizada con M de N en el KEL; nunca se comparte. El holder cifra para todas a la vez ([la red, 6.4.1](../framework/network.md)). | Sí, con rotación KERI. | Si cae un nodo, los demás descifran con sus propias claves; la del nodo perdido se retira con M de N. |
| **Clave de emisión** (`iss` = did:keri, `kid` según el KEL) | 1 o más | Firmar las credenciales que emite la entidad, incluidas las credenciales de gestor. Se recomienda ML-DSA-65 + ES256. | En el almacenamiento protegido de claves del nodo de entidad, generada en el alta o la recuperación de la entidad y autorizada con M de N en el KEL. | Sí. | Se retira con M de N y el nodo genera otra. Las credenciales ya emitidas siguen siendo verificables con el KEL. |
| **Clave de registros** | 1 o más | Firmar los registros de operación y los recibos ([la red, 7](../framework/network.md)). Se recomienda ML-DSA-65 + ES256. | En el almacenamiento protegido de claves del nodo de entidad, igual que la de emisión. | Sí. | Igual que la de emisión. |
| **Clave del almacén** | 1 o más | Cifrar en reposo el almacén de la entidad ([la red, 6.4](../framework/network.md)). | Solo en los nodos de entidad. | Sí. | Sin ella no se puede leer el almacén: la guardan los nodos de entidad para que perder uno no la pierda. |
| **Clave de sesión de la consola** | 1 por sesión de consola | Recibir la presentación de inicio de sesión y firmar las peticiones de la consola al nodo de entidad durante la sesión. | Memoria de la consola; se descarta al terminar la sesión. | No aplica. | Termina la sesión; la persona vuelve a iniciarla. |

> **Claves de uso diario.** Las claves de cifrado, emisión y registros se usan de forma **automática y continua**, así que no pasan por las firmas M de N de los gestores en cada uso. El nodo de entidad las genera y las guarda en un almacenamiento protegido de claves: se generan en el flujo de alta de la entidad, tanto al crearla como al recuperarla, y se autorizan y revocan con M de N en el KEL ([la red, 6.4](../framework/network.md)). Las **claves de rotación** son las de los gestores y se quedan en sus wallets.

Una entidad que actúa como **holder** usa su did:keri público, porque las entidades no necesitan anonimato; no tiene claves de relación pairwise. Sus credenciales (incluido un token de autorización del que es titular) se atan a una clave de su did:keri que el nodo de entidad guarda en un almacenamiento protegido de claves, sin lotes de copias.

## 3. Nodo

| Clave | Cuántas | Para qué | Dónde vive | ¿Rota? | Si se pierde |
|---|---|---|---|---|---|
| **Clave de identidad del nodo** (AID transferible) | 1 | Firmar latidos, mensajes entre nodos, pruebas de almacenamiento, evidencias, recibos de ancho de banda, su ficha del directorio de nodos, `GET /1.0/info` y, en un Mediator Node, su *endpoint* y los avisos push. | Hardware si el equipo lo permite; si no, software. Sus ficheros permiten la recuperación por el propietario ([la red, 6.2.1](../framework/network.md)). | Sí, con rotación KERI. | Recuperación con los ficheros; sin ellos, identidad nueva. |
| **Clave siguiente (pre-rotación)** | 1 | Compromiso de la próxima clave de identidad. | Igual que la anterior. | Se revela al rotar. | Igual que la anterior. |
| **Clave de cifrado del mediador** *(solo Mediator Node)* | 1 par híbrido (P-256 y ML-KEM-768) | Recibir los mensajes DIDComm de reenvío (*forward*) que se le envían para entregar en los buzones. No permite leer su contenido. | Igual que la de identidad. | Sí. | Se rota; los mensajes pendientes cifrados con la anterior se pierden. |
| **Clave TLS** *(si tiene dominio propio)* | 1 por dominio | Acceso público de lectura por HTTPS. | Software, en el nodo. | Sí, según su certificado. | Se emite otro certificado. No afecta a la identidad del nodo. |
| **Claves de transporte entre nodos** | Efímeras | Cifrado de extremo a extremo entre nodos, también a través de un Relay Node. Acuerdo de claves híbrido recomendado; obligatorio entre nodos de la misma entidad. | Memoria. | Por sesión. | No aplica. |
| **Credenciales del servicio de push** *(solo Push Node)* | 1 por publicador y plataforma | Enviar avisos. Son del publicador de la wallet, no de Almena Network. | Secreto en tiempo de ejecución. | Según el proveedor. | El módulo de push se desactiva; el nodo sigue funcionando. |

## 4. Almena Trust

Almena Trust es una entidad más: tiene las mismas claves que cualquier entidad (sección 2). Como es la raíz de confianza, SHOULD usar un umbral M de N alto y gestores en equipos separados.

## 5. Preguntas abiertas

Ninguna por ahora.

