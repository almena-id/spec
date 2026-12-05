---
title: "Wallet"
description: "La wallet de Almena ID para iPhone y iPad y la consola de entidad para Mac, y sus decisiones de implementación."
sidebar:
  order: 2
---

El cliente de Almena ID (`id.almena.wallet`) es un único código con dos interfaces: la **wallet** en iPhone y iPad y la **consola de entidad**, sin estado, en el Mac. Esta página recoge sus decisiones de implementación respecto a la especificación: qué versión implementa, en qué plataformas y cómo la cumple en ellas.

No contiene contenido de la especificación. Los requisitos, protocolos, formatos y parámetros solo están en la especificación y aquí se citan con enlaces. En caso de duda, prevalece la especificación.

> **Estado:** desarrollo inicial, antes de la primera versión.

## Especificación objetivo

| | |
|---|---|
| Especificación | Almena ID |
| Versión | **v2026-12-beta** (fijada; no sigue `latest` automáticamente) |
| Inglés (referencia) | [v2026-12-beta](/v2026-12-beta/) |
| Español | [v2026-12-beta](/es/v2026-12-beta/) |
| Componente | Cliente: papel de wallet (iPhone, iPad) y papel de consola de entidad (Mac) |

Pasar a una versión más reciente de la especificación es un cambio deliberado: hay que actualizar esta página y revisar cada decisión de abajo frente a la nueva versión.

### Secciones que aplican

| Tema | Referencia |
|---|---|
| La wallet como cliente | [Especificación del cliente, "Wallet"](/es/v2026-12-beta/client/) |
| Comunicación con los nodos | [Interfaz nodo–cliente](/es/v2026-12-beta/interface/) |
| Emisión, presentación y otros flujos | [Protocolos](/es/v2026-12-beta/protocols/) |
| Algoritmos y claves | [Criptografía](/es/v2026-12-beta/cryptography/), [inventario de claves](/es/v2026-12-beta/cryptography/keys/) |
| Accesibilidad | [Especificación del cliente, "Accesibilidad"](/es/v2026-12-beta/client/) |
| Conformidad | [Conformidad](/es/v2026-12-beta/framework/conformance/), [pruebas de conformidad](/es/v2026-12-beta/framework/conformance-tests/) |
| Términos | [Glosario](/es/v2026-12-beta/framework/glossary/) |

## Plataformas

Las plataformas iniciales son solo de Apple, en sus últimas versiones.

| Plataforma | Versión mínima | Arquitectura | Dispositivos |
|---|---|---|---|
| **iOS / iPadOS** | 27 | arm64 | iPhone, iPad |
| **macOS** | macOS 27 | **Solo Apple Silicon** (arm64) | Mac con chip de la serie M |

**Un código, dos clientes.** La compilación móvil (iPhone, iPad) es la **wallet**. La compilación de escritorio (Mac) es la **consola de entidad** ([cliente, "Consola de entidad"](/es/v2026-12-beta/client/)): sin estado, se inicia sesión en ella con un código QR desde la wallet y nunca es un dispositivo de la wallet. El front end elige su interfaz con el comando `platform_info`, que responde según el objetivo de compilación.

**La consola en la barra de menús.** En el Mac la app pone además un icono en la barra de menús: cerrar la ventana la oculta y la app sigue funcionando en segundo plano; el icono de la barra de menús vuelve a mostrar la ventana y su menú cierra la app. Sigue sin tener estado: lo que contiene una sesión vive solo en memoria y desaparece al salir o al cerrar sesión.

- **Solo las últimas versiones.** La base es la versión mayor actual de cada sistema. Cuando Apple publica una nueva versión mayor, subimos la base tras comprobar que no se rompe nada de lo que usamos.
- **Sin Macs Intel.** Las compilaciones de macOS son solo para `aarch64-apple-darwin`; sin binarios universales.
- **Fuera de alcance por ahora:** Android, Windows, Linux y la web. El código no debe impedirlos, pero no compilamos ni probamos para ellos.

## Stack

- **Tauri 2** para ambos objetivos, con el backend en Rust.
- Front end **React 19 + TypeScript**, compilado con Vite y con dependencias gestionadas por pnpm.
- Las funciones de plataforma que Tauri no cubre son **plugins nativos en Swift** detrás de una interfaz en Rust.
- El protocolo y la criptografía viven en el crate `wallet-core`, independiente de Tauri ([código común](#código-común)).

## Capacidades de plataforma en Apple

La especificación del cliente enumera capacidades de plataforma genéricas ([cliente, "Capacidades de plataforma"](/es/v2026-12-beta/client/)). Las implementamos con:

| Capacidad | Tecnología de Apple |
|---|---|
| Almacén de claves por hardware | Secure Enclave, mediante el llavero y CryptoKit |
| Verificación local del usuario | LocalAuthentication: Face ID / Touch ID, con el código del dispositivo como alternativa |
| Sincronización cifrada de extremo a extremo | Llavero de iCloud |
| Notificaciones push del sistema | APNs |
| Comunicación de proximidad | Network framework / Multipeer Connectivity |
| Cámara | AVFoundation |

Antes de usar cualquier servicio de Apple, hay que contrastarlo con lo que permite la especificación sobre el acceso del proveedor de la plataforma a los datos.

## Decisiones de implementación

### Código común

- **Código propio.** La wallet no depende del crate del nodo. Su protocolo y su criptografía viven en `core/` (crate `wallet-core`), Rust puro con RustCrypto, sin Tauri, para que compile para iOS y macOS y se pruebe por separado. Se comprueba con los mismos vectores de prueba publicados que el nodo (keripy, draft-irtf-cfrg-concrete-hybrid-kems, draft-ietf-hpke-pq, draft-ietf-jose-hpke-pq-pqt, RFC 10073).
- **Las claves del almacén por hardware se quedan ahí.** `wallet-core` llega a ellas mediante sus traits `Signer` y `Decapsulator`; la app los implementa sobre su plugin de plataforma.

### La wallet (iPhone, iPad)

- **Almacén local (solo la wallet).** Un archivo por colección en el directorio de datos de la app, cada uno cifrado con AES-256-GCM bajo una clave de almacén aleatoria ligada al nombre de la colección. La clave del almacén vive en el llavero de iOS, `AfterFirstUnlockThisDeviceOnly` y nunca sincronizada, para que los mensajes se puedan recoger con el teléfono bloqueado y una copia de seguridad restaurada no pueda abrir el almacén: la wallet pasa a un dispositivo nuevo por migración, nunca copiando archivos. La consola no guarda almacén.
- **Clave del dispositivo y desbloqueo.** La clave del dispositivo es una clave P-256 creada en el Secure Enclave (plugin de Swift `plugins/enclave`) con verificación del usuario en cada uso (`userPresence`: Face ID, Touch ID o el código). La wallet se desbloquea firmando con ella un desafío nuevo, al abrir la app y tras 5 minutos en segundo plano; mostrar el kit de recuperación lo vuelve a pedir. En una compilación de depuración en el simulador, que no tiene enclave, la clave se crea por software; una compilación de release se niega.
- **Semilla.** La semilla vive en el llavero, `WhenUnlockedThisDeviceOnly` y nunca sincronizada (hasta que se añada la sincronización de la plataforma, hito W9), y solo se lee después de verificar la firma de la clave del dispositivo.
- **Pantalla del kit de recuperación.** Las palabras se ocultan mientras se graba o se duplica la pantalla y se descartan cuando la app pasa a segundo plano; una portada oculta la app en la captura del selector de apps.
- **Gateways.** La lista de arranque es `src-tauri/bootstrap.json`: gateways HTTPS de varios operadores y los gateways de una red de desarrollo, que pueden usar HTTP plano y solo se usan en compilaciones de depuración. El directorio de nodos se lee de todos los gateways que responden, al menos dos, y cada entrada, acuse y evidencia se verifica con el KEL de su firmante, que lleva `GET /1.0/nodes`. Una red de desarrollo también debe servir sus rutas de lectura por TLS, porque el `didcomm_url` de un Mediator Node se construye a partir de su URL de lectura HTTPS; el simulador o el teléfono tienen que confiar en su autoridad de certificación.
- **Relaciones y buzones.** Una relación existe en cuanto su buzón está abierto: su did:peer:4 se deriva de la semilla para la entidad, y su buzón se obtiene en uno de los 3 mediadores de la persona elegido al azar, con Coordinate Mediation 3.0 y la prueba de trabajo. Solo se guarda el registro; las claves se vuelven a derivar cada vez.
- **Bandeja de salida y de entrada.** Un mensaje para una entidad se firma con la clave de la relación, se cifra para los nodos de la entidad y se guarda en la bandeja de salida hasta que lo toma uno de los mediadores de la entidad; se reintenta a los 30 s, duplicando el intervalo hasta una hora, durante 7 días. Los mensajes recogidos se descifran y se comprueban con una clave de titular de la configuración vigente de la entidad antes de entrar en la bandeja de entrada; solo entonces se confirman al mediador. El did:keri de la entidad se resuelve en los gateways y se verifican su KEL, su configuración y cualquier prueba de duplicidad; no se usa el documento DID que envía un gateway.
- **Recogida.** La wallet recoge todos los buzones al abrirse y al volver a primer plano, y mantiene un WebSocket por mediador con entrega en vivo mientras está abierta y desbloqueada.
- **Push.** El Push Node del editor es `push` en `bootstrap.json`. Para cada relación la wallet registra allí el token de APNs, indicando el mediador del buzón, y declara la URL a ese mediador con `push-set`; cuando cambia el token vuelve a registrarse y elimina el registro anterior. El aviso no tiene contenido: su texto sale del `Localizable.strings` de la app (`ALMENA_NEW_MESSAGES`), y al abrirlo se abre la wallet, que recoge sus buzones una vez desbloqueada.
- **Enlaces y códigos QR.** Los enlaces `almena://` llegan a la wallet desde el sistema (el esquema se registra con el plugin deep-link), la cámara (el plugin barcode-scanner, solo códigos QR) o un campo donde se pega un enlace, que es el camino que nunca necesita cámara. `wallet-core` los lee (`links`): los parámetros desconocidos se ignoran, uno repetido o un escape roto se rechaza, los enlaces tienen como mucho 2.048 bytes, y un código (`contact`, `migrate`, `signin`) no debe haber caducado ni caducar más de 6 minutos después (los códigos duran 5). Nada se muestra como cierto hasta que se comprueba: para una invitación se resuelve la entidad y se verifica su credencial de Almena Trust (`GET /1.0/trust/{did}`) con el did:keri de Almena Trust, `trust` en `bootstrap.json` (`development_trust` en compilaciones de depuración), y se lee su entrada `status` en la propia lista de revocación de Almena Trust (`GET /1.0/status/{AID}/{número}`, la lista más reciente que se verifica entre las respuestas de todos los gateways). Sin Almena Trust, o si la credencial falta, está revocada, no se sostiene o no se puede leer su lista, la persona ve un aviso. El inicio de sesión, la migración y las invitaciones de gestor se reconocen y llegan en hitos posteriores.
- **Código de mostrador.** La wallet crea una clave P-256, abre un buzón en uno de sus mediadores elegido al azar para un did:peer:4 efímero con el `did:key` de esa clave como destinatario, y muestra el enlace `almena://contact` como código QR (nivel M, dibujado en `src/lib/qr.ts`) con el enlace al lado. Mira el buzón cada 3 segundos; la `presentation-request` de la entidad se descifra (`ECDH-ES+A256KW`), se comprueba con una clave de titular de la entidad y se muestra con la identidad de la entidad para que la persona la acepte o la rechace. Todo se guarda solo en memoria y se descarta después; una petición aceptada espera a su formulario.
- **Claves de gestor.** Para cada entidad que gestiona, la wallet crea tres claves del Secure Enclave con verificación del usuario en cada uso: la clave de gestor, su clave de prerrotación y la clave de titular de la credencial de gestor, separada de la clave de gestor. Una verificación cubre todas las firmas de un paso (`signMany` en el plugin del enclave reutiliza el contexto de autenticación): por ejemplo, el `jws` y el `event_signature` de una aprobación. En la primera ronda de una rotación la wallet revela su clave siguiente y crea una nueva; las claves avanzan cuando la rotación está en el KEL.
- **Aprobaciones.** Las `approval-request` salen de la bandeja de entrada a su propia colección. Cada una se vuelve a comprobar al mostrarla y al responderla (`digest`, `expires`, que la regla nombre la clave del gestor y, para `config.update` y las rotaciones, que el evento sea el que describe el contenido y extienda el KEL); lo que lee la persona sale de `operation`, `content` y `event`, con el `summary` del nodo mostrado aparte. `kel.recover` se aprueba desde la consola en modo de recuperación (W5b).
- **Inicio de sesión en la consola.** La wallet responde a un código `signin` con una `request` DIDComm en claro (`thid` el `nonce` del código, `body.presentations` un SD-JWT con Key Binding JWT por cada entidad elegida) cifrada con `ECDH-ES+A256KW` para el `did:key` de la clave de sesión y reenviada al buzón del código, igual que la entidad escribe a un código de mostrador. Los códigos en modo `recover` llegan más tarde (W5b).
- **Fundar una entidad.** Un código `create` crea las tres claves del gestor fundador y abre el canal de la sesión: un buzón temporal en uno de los mediadores de la wallet (`reply_to`, guardado como mucho una hora y solo en memoria). La `request` lleva `body.manager {key, next}` y `body.reply_to`. La consola entrega por ese canal la `approval-request` del nodo para `entity.create`; la wallet comprueba que la incepción lleva su clave, su resumen siguiente y el resumen de respaldo, que el segundo evento sella la configuración y que los mediadores son los pedidos. Aprobar firma ambos eventos, la aprobación y la prueba de la petición de credencial de gestor con una sola verificación; la petición espera en la bandeja de salida hasta que la red tiene la entidad.
- **Sesiones.** La wallet lista las sesiones de consola que abrió en las últimas 24 horas, advirtiendo de que pueden haber terminado (la entidad fija el límite de inactividad), y termina una con `session-end`.

### La consola (Mac)

- **No guarda nada.** La clave de sesión (ES256, también la clave del código de inicio de sesión), la clave de respuesta (`ALM-MLKEM768-P256`) y todas las vistas viven solo en memoria; cerrar sesión termina cada sesión con los nodos (`DELETE …/sessions/current`).
- **Canal de gestión.** Cada petición se firma con HTTP Message Signatures (RFC 9421, `ecdsa-p256-sha256`, cubriendo `@method`, `@target-uri` y `content-digest`, con `created`, `nonce` y el `did:key` de la sesión como `keyid`); cada cuerpo es un JWE compacto para la clave de gestión del nodo, tomada de su entrada de nodo, y cada respuesta uno para la clave de respuesta. Los errores anteriores a una sesión se leen en claro.
- **Inicio de sesión.** El código (QR de nivel M y enlace, renovado cuando caduca) tiene un buzón temporal en un mediador al azar. Cada presentación se comprueba (clave de emisión del emisor, `vct`, Key Binding con `aud` la clave de sesión, `nonce`, `iat` dentro de 5 minutos, `sd_hash`, la clave de gestor vigente o prerrotada, lista de estado) antes de abrir una sesión `manager` en un nodo vinculado a esa entidad. La consola vuelve a preguntar al nodo mientras la entidad pide a otros gestores que aprueben la sesión.
- **Panel.** Por entidad: gestores, umbral y clave de respaldo según el KEL; configuración (nodos, mediadores, reglas de aprobación); las colecciones del almacén con paginación. Operaciones que se preparan aquí: `directory.update`, `manager.invite`, `manager.remove`, `kel.rotate`, `config.update`, `credential.revoke`, `request.respond` e `incident.publish`; la consola sigue cada una con su regla hasta que termina y muestra el enlace de invitación como código QR. Los formularios y tipos llegan en W6 y el mostrador en W7. El nodo todavía no ofrece el WebSocket de gestión, así que la consola consulta periódicamente.
- **Creación.** Cuando la wallet responde a un código `create`, la consola toma el código de vinculación del nodo, abre una sesión `create`, asigna tres mediadores al azar y crea la clave de respaldo: 32 bytes aleatorios como escalar P-256, mostrados como 24 palabras BIP39 y un código QR con el AID de la entidad. La hoja se muestra una sola vez; la clave se olvida cuando la persona confirma que la ha guardado. Después la consola entrega la `approval-request` al canal de la wallet y transmite su aprobación al nodo.

## Idiomas

- **El inglés es el idioma por defecto y el español el segundo.** Todo texto de cara al usuario pasa por la capa de traducción; nada está fijado en un idioma. Añadir un idioma no debe exigir cambios de código fuera de esa capa.
- La wallet sigue el idioma del sistema; si no, inglés.
- Cómo se traducen los formularios y los datos de las entidades lo define la especificación ([protocolos](/es/v2026-12-beta/protocols/)); lo seguimos.
- El código, los identificadores, los comentarios, la documentación y los registros están en inglés.

## Conformidad

- Cada requisito que implementamos está cubierto por pruebas que enlazan a la sección de la especificación que comprueban.
- Aspiramos a superar la suite pública de pruebas de conformidad para wallets y, cuando sea estable, a pedir una credencial de conformidad para una versión concreta de esta implementación ([conformidad](/es/v2026-12-beta/framework/conformance/)).
- Cuando se publique en el catálogo de implementaciones de la especificación, la entrada declarará `kind: client`, `platforms: [iOS, macOS]` y `specVersion: "2026-12-beta"`.

## Desviaciones y decisiones abiertas

1. **Claves poscuánticas en el Secure Enclave.** Hay que confirmar si los algoritmos que pide la especificación se pueden guardar en el Secure Enclave de iOS 27 / macOS 27 antes de implementar el almacenamiento de claves.
