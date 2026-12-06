---
title: "Nodo"
description: "almena: el nodo de Almena ID para macOS, con interfaz de línea de comandos y de terminal, y sus decisiones de implementación."
sidebar:
  order: 1
tableOfContents:
  maxHeadingLevel: 4
---

El binario `almena` (`id.almena.node`, crate `almena`) es el nodo de la plataforma Almena ID. Esta página recoge sus decisiones de implementación respecto a la especificación: qué versión implementa, en qué plataforma y cómo la cumple en ella.

No contiene contenido de la especificación. Los requisitos, protocolos, formatos y parámetros solo están en la especificación y aquí se citan con enlaces. En caso de duda, prevalece la especificación.

> **Estado:** desarrollo inicial, antes de la primera versión.

## Especificación objetivo

| | |
|---|---|
| Especificación | Almena ID |
| Versión | **v2026-12-beta** (fijada; no sigue `latest` automáticamente) |
| Inglés (referencia) | [v2026-12-beta](/v2026-12-beta/) |
| Español | [v2026-12-beta](/es/v2026-12-beta/) |
| Componente | Nodo |

Pasar a una versión más reciente de la especificación es un cambio deliberado: hay que actualizar esta página y revisar cada decisión de abajo frente a la nueva versión.

### Secciones que aplican

| Tema | Referencia |
|---|---|
| Qué debe hacer un nodo | [Especificación del nodo](/es/v2026-12-beta/node/) |
| La red y sus parámetros | [Red](/es/v2026-12-beta/framework/network/) |
| Rutas de lectura y mediación para clientes | [Interfaz nodo–cliente](/es/v2026-12-beta/interface/) |
| Algoritmos y claves | [Criptografía](/es/v2026-12-beta/cryptography/), [inventario de claves](/es/v2026-12-beta/cryptography/keys/) |
| Conformidad | [Conformidad](/es/v2026-12-beta/framework/conformance/), [pruebas de conformidad](/es/v2026-12-beta/framework/conformance-tests/) |
| Términos | [Glosario](/es/v2026-12-beta/framework/glossary/) |

## Forma

Un único binario de Rust (edición 2024, Rust 1.88 o posterior) con dos formas de operarlo:

- una **CLI** hecha con clap, para scripts y automatización;
- una **TUI** hecha con ratatui, para uso interactivo.

```sh
almena                 # abre la interfaz de terminal (por defecto)
almena info            # muestra la versión y el idioma
almena --lang es info  # en español
almena init            # primer arranque: crea la identidad del nodo
almena run             # pone el nodo en marcha (QUIC y TCP en el puerto 4710)
almena status          # pregunta al nodo en marcha cómo está
almena service install # lo arranca al iniciar sesión como LaunchAgent
almena clock           # sincroniza una vez con NTS y muestra el resultado
almena identity        # muestra AID, PeerId, KEL y claves
almena identity rotate # rota la clave del AID (el AID y el PeerId no cambian)
almena identity export ARCHIVO  # exporta, cifrada con una frase de paso
almena identity import ARCHIVO  # recupera una identidad exportada
almena entity code     # emite un código de vinculación para una entidad
almena entity          # muestra la vinculación y las claves de la entidad
```

La identidad vive en el directorio de datos, por defecto `~/Library/Application Support/id.almena.node`.

## Plataforma

| Plataforma | Versión mínima | Arquitectura |
|---|---|---|
| **macOS** | macOS 27 | **Solo Apple Silicon** (arm64, `aarch64-apple-darwin`) |

- **Solo la última versión.** La base es la versión mayor actual de macOS. Cuando Apple publica una nueva versión mayor, subimos la base tras comprobar que no se rompe nada de lo que usamos.
- **Sin Macs Intel** ni binarios universales.
- **Fuera de alcance por ahora:** Linux, Windows y contenedores. El código se mantiene portable (las API exclusivas de macOS solo en módulos aislados), porque los servidores Linux son un probable siguiente objetivo, pero todavía no compilamos ni probamos para ellos.
- **Versiones y publicaciones.** Las versiones son `año.mes.secuencial` (`2026.12.1`; la secuencia empieza en 1 cada mes), con la etiqueta `v<versión>`. Cada publicación ofrece el binario para `aarch64-apple-darwin`, firmado con un certificado Developer ID (hardened runtime) y notarizado por Apple, con su SHA-256, en las [releases del repositorio del node](https://github.com/almena-id/node/releases), generado por un workflow que se lanza a mano.
- **Forma.** Un único binario de Rust, `almena`, con una CLI (clap) y una TUI (ratatui) para operarlo. Se ejecuta en segundo plano como agente de usuario de **launchd**.

## Decisiones de implementación

Cómo cumple el nodo los requisitos de la especificación en un Mac. Todos los parámetros de la especificación viven en un único módulo de configuración (`params`), para que un cambio de versión de la especificación no toque la lógica.

### Funcionamiento en un Mac

#### Disponibilidad

Especificación: [red](/es/v2026-12-beta/framework/network/).

El nodo se ejecuta como LaunchAgent de usuario (`~/Library/LaunchAgents/id.almena.node.plist`, etiqueta `id.almena.node`): arranca al iniciar sesión, launchd lo vuelve a arrancar 30 s después de un fallo y escribe su registro en `logs/node.log` en el directorio de datos. Es un agente de usuario y no un daemon del sistema porque la clave de cifrado de la identidad está en el llavero de inicio de sesión. Mientras se ejecuta, `caffeinate -i -w <pid>` impide que el Mac entre en reposo por inactividad. Una identidad en uso en otro sitio termina el servicio con una salida correcta, para que launchd no lo vuelva a arrancar.

#### Recursos

Especificación: [red](/es/v2026-12-beta/framework/network/).

El nodo se niega a arrancar por debajo de los mínimos, y también si el disco libre del directorio de datos más lo que ocupa la custodia queda por debajo del disco declarado; lo vuelve a comprobar cada hora y avisa. La subida la declara el operador; no se mide.

#### Recursos declarados en la entrada

El operador declara el disco y la subida (`disk_gb`, `upload_mbps` en `config.toml`, o `--disk-gb`, `--upload-mbps`; por defecto los mínimos).

#### Primer arranque y configuración

Fuera de la especificación. Los ajustes del nodo viven en `config.toml` en el directorio de datos (modo 0600): idioma, disco y subida, cómo se le alcanza (`direct`, o `relays`: los indicados o dos al azar del directorio), direcciones de escucha y anunciadas, URL de lectura, dirección del gateway y TLS, nodos de arranque y la función complementaria (`none`, `mediator`, `push`, `relay` o `archive`) con la capacidad del relay o la clave APNs. `almena run` lo lee y sus flags tienen prioridad; el LaunchAgent ejecuta `almena run` sin argumentos. Sin fichero, la configuración es la que tiene `almena run` sin flags.

Al abrir la TUI en un directorio de datos sin identidad arranca un asistente de siete pasos (idioma, identidad creada o importada, recursos, alcance, función, nodos de arranque y resumen) que guarda la identidad y `config.toml` e instala el servicio. Cada paso dice qué se puede cambiar después y cómo. `almena init` sigue siendo no interactivo, para scripts. El asistente comprueba lo que necesita cada función: Mediator, Push y Archive, una URL de lectura (por ahora, alcance directo); Push, la clave APNs; Relay, alcance directo con URL de lectura HTTPS y una capacidad.

Después, los Ajustes de la TUI y `almena config [show|set|unset]` la cambian; si el servicio está en marcha, se reinicia (`launchctl kickstart -k`) para aplicar el cambio. Hay tres clases de ajuste: **cuando quieras** (idioma, recursos, alcance, direcciones, URL, TLS, nodos de arranque), sin bajar nunca el disco por debajo de lo que ya ocupa la custodia; **con aviso**, la función: dejar una que sirve a otros (buzones de un Mediator, nodos registrados en un Relay, registros de Push) muestra cuántos y pide confirmación (`--yes`); **ya conectado**, la vinculación a una entidad: Ajustes solo emite el código de vinculación cuando el nodo está en marcha con su entrada publicada. El AID y el directorio de datos son **fijos**: la clave de la identidad rota, el AID nunca se sustituye.

#### Operación

El nodo en marcha responde en un socket Unix, `control.sock` en el directorio de datos (modo 0600), con su estado en JSON; `almena status` y la TUI lo leen. Es solo local y queda fuera de la especificación. Un nodo por directorio de datos.

#### Indicadores de salud

Especificación: [nodo, 2.9](/es/v2026-12-beta/node/).

El `status` del socket de control añade `health` (funciones, entrada propia, reloj con las fuentes NTS, conectividad, la red vista desde el nodo), `disk_free` y `metrics`: contadores por minuto guardados 24 h (`minute`, `hour`, `day` y los últimos 60 minutos), las últimas 1.000 latencias del gateway (p50, p95), valores guardados minuto a minuto durante una hora (desfase NTS, conexiones, acuses de latidos, bytes en custodia, archive nodes, mensajes de entidad sin confirmar), segundos desde el último latido y la última ronda de archivo, y lo que informa cada función (`mediator`, `push`, y `entity` después de cada ronda). Todo en memoria; se pierde al reiniciar. El semáforo (`almena::health`) lo calcula la TUI a partir de ese estado con los umbrales provisionales `HEALTH_*` de `params`: el reloj más allá del 50 % del margen de 1 s avisa y más allá del margen falla; fuentes NTS que coinciden igual a 3 avisa y menos falla; menos de 5 vecinos avisa y ninguno falla; entrada ausente falla y que caduca en menos de 1 h avisa; latido sin acuses falla y con menos de k/2 avisa; evidencias avisan y la exclusión falla; disco libre por debajo del 10 % del declarado avisa y del 2 % falla; custodia por encima del 90 % de lo declarado avisa y por encima del 100 % falla; 1 desafío de almacenamiento sin responder en 24 h avisa y 3 fallan; más de un 5 % de 5xx en la última hora avisa; detrás de relays, 1 relay avisa y ninguno falla; avisan los buzones por encima del 80 % de un límite, un mediador o relay por encima del 90 % de su capacidad, registros de relay rechazados, fallos de push no menos que envíos, una ronda de archivo de hace más de 3 h, una replicación con otro nodo de entidad de hace más de 5 min, un registro esperando más de 1 h, mediadores inalcanzables y listas de revocación en el último cuarto de su validez; fallan ningún mediador alcanzable y una lista caducada. La TUI no tiene menú lateral: una cabecera (marca, AID del nodo, semáforo, tiempo activo e idioma) y sus secciones como pestañas arriba (`1`–`5` o `Tab`). Panel: una fila de indicadores (semáforo, disco libre, custodia, periodo de entrada, acuses del latido), reloj y conectividad con su última hora junto a los motivos del semáforo, y custodia y gateway con sus gráficas. Red: seis recuentos, barras por función, diversidad y el directorio de nodos como tabla. Funciones: una pestaña por función activa y la entidad (`←`/`→`), cada una con cuatro indicadores y su detalle y gráfica. Los colores siguen la identidad de Almena ID (naranja `#eb7229`) y necesitan un terminal con color de 24 bits; cada función conserva un color en todas partes (mediator naranja, relay cian, push violeta, archive verde, entidad rosa). No se miden los bytes de relay ni los circuitos abiertos.

#### Recuperación de la identidad

Especificación: [nodo, 2.1](/es/v2026-12-beta/node/).

Una identidad importada espera hasta 2 minutos al directorio y después pregunta a todos los custodios del nombre de su latido salvo a sí misma. Necesita al menos una respuesta (datos o `not_found`); si el latido más reciente tiene menos de T de antigüedad no arranca; si no, da la comprobación por superada y sugiere rotar la clave. Un nodo en marcha que ve un latido válido de su propio AID con un contador mayor que cualquiera que haya emitido (sus contadores son milisegundos, así que uno posterior a su arranque) se detiene y marca la identidad para volver a comprobarla.

#### Alcanzabilidad

Especificación: [red](/es/v2026-12-beta/framework/network/).

Los Macs detrás de NAT usan relays como describe la especificación; la exposición directa es configuración opcional.

### Reloj y claves

#### Reloj

Especificación: [nodo, 2.2](/es/v2026-12-beta/node/).

El servicio de hora de macOS no basta para los requisitos de reloj de la especificación, así que el nodo ejecuta su propio cliente NTS (RFC 8915, AES-SIV-CMAC-256) contra al menos tres servidores de operadores distintos (por defecto Cloudflare, Netnod, PTB y SIDN Labs). Mantiene su propia hora como la hora del sistema más la mediana del desfase de los servidores que coinciden, y nunca cambia el reloj del sistema.

#### Reloj frente a los vecinos

Especificación: [nodo, 2.2](/es/v2026-12-beta/node/).

Cada latido va también a hasta 8 vecinos conectados. El desfase de un vecino es su hora firmada menos la hora propia al recibirlo, corregida con la mitad del tiempo de ida y vuelta del ping; la mediana usa los vecinos oídos en los últimos 3 minutos. Tras desviarse, el nodo necesita 3 latidos seguidos dentro del margen para recuperarse y, mientras tanto, rechaza `publish` con `clock_skew`.

#### Almacenamiento de las claves del nodo

Especificación: [inventario de claves, 3](/es/v2026-12-beta/cryptography/keys/).

Las claves propias del nodo (AID, PeerId, gestión) son claves de software, para que el dueño pueda recuperar la identidad con sus archivos ([red, 6.2.1](/es/v2026-12-beta/framework/network/)). Se guardan en `identity.json`, cifradas con AES-256-GCM bajo una clave guardada en el llavero de macOS, y se pueden exportar cifradas con una frase de paso (Argon2id).

#### Claves de entidad

Especificación: [inventario de claves, 2](/es/v2026-12-beta/cryptography/keys/).

Almacenamiento protegido de claves para el nodo de entidad: el Secure Enclave del Mac mediante CryptoKit, que guarda las claves ML-DSA-65, ML-KEM-768 y P-256 que necesita el nodo de entidad ([vinculación y claves](#vinculación-y-claves)).

### Criptografía

#### KERI

Especificación: [criptografía, 4](/es/v2026-12-beta/cryptography/).

Implementación mínima propia del subconjunto que usa la especificación (claves P-256, resúmenes SHA-256, `icp`/`rot`/`ixn`, umbrales por recuento y listas planas de pesos fraccionarios), probada con vectores de keripy. Una rotación se comprueba emparejando cada clave de firma con un resumen de clave siguiente del evento de establecimiento anterior, sea cual sea su posición, para que la clave de respaldo pueda quedar en reserva y más tarde rotar sola ([cliente](/es/v2026-12-beta/client/)).

#### Firmas compuestas

Especificación: [criptografía, 2](/es/v2026-12-beta/cryptography/).

`ALM-MLDSA65-ES256` se construye como `id-MLDSA65-ECDSA-P256-SHA512` del RFC 10073 con los crates `ml-dsa` y `p256` de RustCrypto, y se prueba con los vectores del grupo de trabajo lamps. El nodo firma ML-DSA de forma determinista.

#### Cifrado DIDComm

Especificación: [criptografía, 3](/es/v2026-12-beta/cryptography/).

HPKE en modo base con KEM `0x0050`, KDF SHAKE256 (`0x0011`) y AES-256-GCM, probado con los vectores de draft-ietf-hpke-pq que incluye Go; cifrado de clave JWE como draft-ietf-jose-hpke-encrypt (`ek` por destinatario, `Recipient_structure` como `info`), probado con el vector `HPKE-8-KE` de draft-ietf-jose-hpke-pq-pqt. Escribimos `alg` `ALM-MLKEM768-P256` y aceptamos también `HPKE-8-KE`. did:peer:4 se prueba con el vector de la especificación. `ECDH-ES+A256KW` (para claves de QR) usa el Concat KDF con `apu`/`apv` vacíos y AES Key Wrap, probado con el apéndice C del RFC 7518 y el apartado 4.6 del RFC 3394, con contenido A256GCM y el `epk` en la cabecera protegida.

### Red y custodia

#### Red entre pares

Especificación: [nodo, 2.4](/es/v2026-12-beta/node/).

rust-libp2p para la capa entre pares, con los transportes que fija la especificación (QUIC v1, TCP + TLS 1.3 + yamux; `X25519MLKEM768` mediante rustls con aws-lc-rs). Por defecto el nodo escucha en el puerto 4710 (UDP para QUIC y TCP) en todas las interfaces.

#### Mensajes entre nodos

Especificación: [nodo, 6](/es/v2026-12-beta/node/).

Un comportamiento request-response de libp2p por tipo de petición, porque libp2p elige el protocolo por comportamiento; la petición y la respuesta son los bytes en bruto del JWS (como mucho 16 MiB), y una respuesta vacía son cero bytes. Un `get` se atiende sin obtener antes el KEL de quien lo pide. Un KEL que falta se pide con `get` al par que envió el mensaje o, para una entrada, al nodo que describe.

#### Contador de latido y versión de la entrada

Especificación: [nodo, 2.3](/es/v2026-12-beta/node/).

Milisegundos desde 1970 según el reloj del nodo, para que sigan creciendo entre reinicios sin guardar un contador.

#### Directorio y custodios

Especificación: [red, 4 y 8.1](/es/v2026-12-beta/framework/network/).

El nodo descarga el directorio de sus tres primeros vecinos y de nuevo cada 24 h, sigue el tema de gossipsub y calcula los custodios localmente a partir de él, con el periodo de la entrada (a partir de los acuses `seniority`, comprobados con los KEL de los firmantes; los firmantes deben estar en el directorio), la regla de red pequeña y la exclusión por evidencias.

#### Almacén de custodia

Especificación: [nodo, 2.6](/es/v2026-12-beta/node/).

Un archivo JSON por clave en `custody/` dentro del directorio de datos (nombre: SHA-256 de la clave en hexadecimal), escrito de forma atómica; los acuses de antigüedad de la entrada propia en `seniority.json`. Lo obtenido se cachea en memoria: latidos 1 minuto, datos con nombre y KEL 10 minutos, datos localizados por hash 24 h. Un custodio de una clave no reenvía un `get` de ella, así que una petición viaja como mucho un salto.

#### Tipos en custodia

Latidos, entradas de nodo, evidencias (guardadas con la entrada del nodo afectado), KEL (first-seen, duplicidad guardada como prueba, rotación de recuperación sobre interacciones), configuraciones de entidad y los datos que publican las entidades (hito 5b). Los registros caducados se eliminan en el mantenimiento horario y nunca se sirven.

#### Datos de entidad

Especificación: [red, 6.4.2, 6.4.3 y 7.1](/es/v2026-12-beta/framework/network/).

Para comprobar datos de entidad, el nodo resuelve desde la red el KEL de la entidad y cada versión sellada de su configuración y los guarda en memoria, refrescándolos una vez cuando no encuentra una clave. Los custodios de una posición de registro guardan el primer registro en `data` y cualquier otro registro distinto en `duplicity`, y los sirven todos. Un registro a tiempo necesita su registro anterior en la red; uno tardío se acepta y su acuse lleva `late`. Las cuotas por entidad y día se cuentan, sin límite hasta que la especificación fije sus valores. Las credenciales de Almena Trust se rechazan hasta que su did:keri se distribuya con la lista de arranque. Los nodos de entidad de la configuración vigente quedan fuera de los custodios de los datos de esa entidad.

#### Reequilibrio y re-replicación

Especificación: [red, 4](/es/v2026-12-beta/framework/network/).

Cada hora, para cada clave guardada, el nodo calcula los k custodios más cercanos saltándose los que llevan 1 h en silencio (según su último latido en la red, leído como mucho cada 5 minutos) y entrega los datos a cada uno que aún no haya acusado una copia. Un nodo que ya no está en el conjunto borra su copia cuando todos la han acusado y ninguno ha dejado de responder a un desafío. Los acuses todavía no viajan con la copia.

#### Desafíos de almacenamiento

Especificación: [nodo, 6.5](/es/v2026-12-beta/node/).

Una vez al día, para hasta 64 claves guardadas al azar, se desafía a otro custodio activo elegido al azar. Una prueba incorrecta para la versión que firmó el custodio es evidencia `custody`; una versión válida distinta se reconcilia (se queda la más reciente en ambos lados). Dos latidos con el mismo contador o dos entradas con la misma versión vistos por un custodio son evidencia `duplicity`.

#### Gateway

Especificación: [nodo, 2.5](/es/v2026-12-beta/node/), [interfaz, 6](/es/v2026-12-beta/interface/).

axum sobre el runtime tokio del nodo, por defecto en `0.0.0.0:4711`. HTTPS con rustls cuando el operador da un certificado y una clave (`--tls-cert`, `--tls-key`, PEM; HTTP/2 y HTTP/1.1); si no, HTTP plano para un proxy inverso o relay que termine TLS. Las rutas de datos buscan en la custodia y la caché del nodo y, si no, lo obtienen de los custodios, comprobando lo que obtienen. `GET /1.0/directory?q=` responde `not_found` hasta que haya una función Archive Node a la que reenviarlo. `POST /1.0/records` admite como mucho 64 KiB.

### Funciones complementarias

#### Mediator Node

Especificación: [nodo, 3.1](/es/v2026-12-beta/node/), [interfaz, 2 a 5](/es/v2026-12-beta/interface/).

Se activa con `almena run --mediator`; la URL DIDComm es el primer `--read-url` más `/1.0/didcomm`. La clave de cifrado del mediador se genera con la identidad (y se añade a los almacenes antiguos al cargarlos), y se guarda y exporta con ella. Los buzones viven en `mailboxes/` (un directorio por dueño, un archivo por mensaje). Límites a la espera de pruebas de rendimiento, como valores provisionales en `params`: 1.000 mensajes pendientes y 100 MB por buzón, 4 MiB por mensaje (cabe una petición con 700 KiB de adjuntos, que van en base64 tres veces), como mucho 16 MiB de mensajes por entrega (al menos uno), 10.000 buzones por nodo, 20 buzones por dirección y día, 600 mensajes por dirección y minuto, dificultad de la prueba de trabajo de 20 bits, buzón eliminado tras un año sin recogidas. Todavía no se pide prueba de trabajo por mensaje. La entrega en vivo solo por WebSocket.

#### Avisos push

Especificación: [interfaz, 7](/es/v2026-12-beta/interface/).

`push_url` debe ser `https://`. Cada aviso es un `POST` vacío sobre HTTP/1.1 con `TTL: 86400`, `Urgency: normal` y `Authorization: vapid t=<JWT>, k=<clave>`; el JWT es ES256 con `kid` `<AID>#<s>`, `exp` 12 horas después, `aud` el origen de la URL y `sub` el DID del mediador. Como mucho un aviso por buzón y minuto; los mensajes dentro de la ventana se agrupan en un solo aviso al final de ella. Un `404` o `410` elimina la URL; los demás fallos solo se registran (sin reintento). Raíces Web PKI, tiempo límite de 10 s.

#### Push Node

Especificación: [nodo, 3.3](/es/v2026-12-beta/node/), [interfaz, 7.2](/es/v2026-12-beta/interface/).

Se activa con `almena run --push --apns-key <.p8> --apns-key-id <id> --apns-team <id> --apns-topic <bundle id>` y al menos un `--read-url` (la `push_url` cuelga del primero); no se puede combinar con `--mediator`, y la entrada declara `function` `push`. Solo se admite APNs. Los registros se guardan en un archivo por id en `push/` (0600); el `token` debe ser hexadecimal (como mucho 200 caracteres) y el `mediator` un Mediator Node del directorio; si no, `not_found`. Un aviso se comprueba con la clave vigente del mediador en su KEL (cacheada y leída de nuevo de la red una vez si no coincide) y el `aud` del token debe ser el origen de la `push_url`; los fallos responden `401` (token incorrecto) o `403` (otro nodo u otra clave). Como mucho un aviso por URL y minuto (`429` `rate_limited`). La entrega abre una conexión HTTP/2 con APNs por aviso (token de proveedor ES256 reutilizado 40 min, `apns-push-type` `alert`, prioridad 10, caducidad 24 h, `apns-collapse-id` `almena`) con la carga `{"aps": {"alert": {"loc-key": "ALMENA_NEW_MESSAGES"}, "mutable-content": 1}}`: la wallet traduce el texto y su extensión de notificaciones recoge los buzones. `410`, `BadDeviceToken` o `DeviceTokenNotForTopic` de APNs eliminan el registro y el aviso responde `410`; los demás fallos responden igualmente `201`. El registro todavía no tiene límite de frecuencia.

#### Relay Node

Especificación: [red, 6.3](/es/v2026-12-beta/framework/network/), [nodo, 3.4 y 6.8](/es/v2026-12-beta/node/).

Un Relay Node se activa con `almena run --relay-capacity <nodos>` y un `--read-url` `https://` (su dominio; el `read_url` que da a los nodos es el primero más `/n/<AID>`); la dirección de circuito que da es su primera dirección declarada más `/p2p/<su PeerId>/p2p-circuit`. El Circuit Relay v2 de libp2p funciona con sus límites por defecto. Un registro se guarda en memoria mientras el nodo sigue conectado; un nodo ya registrado no cuenta dos veces frente a `capacity`. El relay reenvía `/n/<AID>` y todo lo que cuelga de ahí, con cualquier método, abriendo un stream por petición; responde `502` cuando no puede abrir el stream. Un nodo detrás de relays se arranca con `--relay <multiaddr>/p2p/<PeerId>` (repetible): esos relays los fija el operador. Con `--behind-relays` el nodo además elige relays al azar entre las entradas vigentes del directorio que declaran `relay` hasta tener 2, prefiriendo uno cuyo rango de direcciones (IPv4 /16, IPv6 /32) no tenga ninguno de sus relays; marca la primera dirección que no sea de circuito de la entrada, lo intenta como mucho 4 veces por minuto y aparta durante una hora un relay que falla o responde `relay_full`. Un relay perdido se sustituye en la siguiente ronda. Cada minuto reserva un circuito y se registra en cada relay en el que no esté registrado (hasta 5 intentos de `relay-register`, separados 1 s); su entrada declara entonces solo las direcciones de circuito y sus URL de lectura más las de los relays, y se renueva cada vez que gana o pierde un relay. Solo acepta streams de relay de sus relays registrados, quita `/n/<AID propio>` de la ruta y toma la dirección del cliente de `Forwarded`.

#### Archive Node

Especificación: [nodo, 3.2, 2.5 y 6.9](/es/v2026-12-beta/node/), [interfaz, 6](/es/v2026-12-beta/interface/).

Se activa con `almena run --archive` y un `--read-url` (donde responde a las búsquedas); no se puede combinar con otra función. Guarda su copia en el almacén de custodia y nunca la entrega en el mantenimiento horario. Un minuto después de arrancar, y después cada hora, pide su inventario a cada nodo vigente del directorio y obtiene con `get` cada clave que le falta o cuyo hash difiere; cada elemento pasa por las mismas comprobaciones que una publicación (incluidos first-seen y duplicidad del KEL) y conserva los acuses de los custodios y la `duplicity` que llegó con él. Todo nodo responde a `inventory` (mensaje firmado, comprobado como cualquier otro) con sus claves en custodia no caducadas, ordenadas por clave. La búsqueda lee en cada petición las entradas de directorio en custodia (todavía sin índice aparte), buscando cada palabra de `q` en `legal_name`, `trade_name`, `domain`, `sector` y `country` normalizados (minúsculas, sin los acentos latinos comunes); un `q` vacío responde `400`. Los demás nodos reenvían una búsqueda por HTTPS a la primera URL de lectura de un Archive Node al azar (15 s) y responden `not_found` ante cualquier fallo.

### El nodo de entidad

#### Vinculación y claves

Especificación: [nodo, 4](/es/v2026-12-beta/node/), [red, 6.4](/es/v2026-12-beta/framework/network/).

Todo lo de la entidad vive en `entity/` en el directorio de datos. `almena entity code` emite el código de vinculación; solo se guarda su SHA-256 (`entity/binding.json`, modo 0600), un código nuevo sustituye a uno sin usar y los códigos no caducan. El almacenamiento protegido de claves es el **Secure Enclave** del Mac mediante CryptoKit (macOS 26 o posterior), al que se llega por un puente en Swift (`swift/Enclave.swift`, compilado por `build.rs`): una clave de firma compuesta es una clave ML-DSA-65 del enclave más una clave de firma P-256 del enclave, y la clave de cifrado híbrida es una clave ML-KEM-768 del enclave más una clave de acuerdo P-256 del enclave; el representante compuesto y el combinador del KEM se calculan fuera, sobre lo que devuelve el enclave. El nodo solo guarda los blobs opacos del enclave (`entity/keys/`), utilizables únicamente en ese Mac, así que las claves no se pueden recuperar en otro sitio: un nodo perdido se sustituye como dice la especificación, quitando sus claves con M de N. Todas las claves de firma (emisión, registro, titular) son compuestas. Las compilaciones sin `swiftc` (pruebas, otros sistemas) recurren a claves de software, que no son almacenamiento protegido de claves y se informan como tales. Cada clave guarda el almacenamiento en que se creó y siempre se usa a través de él, así que las claves de software se siguen abriendo en una compilación con el enclave.

#### Almacén de la entidad y recogida

Especificación: [red, 6.4 y 6.4.1](/es/v2026-12-beta/framework/network/).

El nodo es su propio almacén de la entidad: `entity/store/`, un archivo por registro (con el nombre del SHA-256 de su id), AES-256-GCM con nonce aleatorio y la colección y el nombre de archivo como AAD; la clave del almacén, de 32 bytes, se sella con HPKE para la clave de cifrado de entidad del nodo (`store.key`), así que solo el Secure Enclave de este nodo la recupera. Mientras está vinculado, `almena run` lee la configuración vigente de la entidad cada 60 s, encuentra en ella sus propias claves de cifrado y de titular, abre el buzón de la entidad en cada mediador configurado (Coordinate Mediation con prueba de trabajo, con el did:keri como destinatario), firma sus peticiones con su clave `#holder-<n>`, recoge los mensajes de 50 en 50 y guarda cada mensaje descifrado con el id de su adjunto (un id ya guardado no se vuelve a guardar). Cada mensaje guardado anota el nodo que lo recogió (`by`). El único nodo vinculado de la entidad confirma (borra) lo que guarda; con varios, un nodo solo confirma los mensajes cuya copia le llegó de otro nodo por replicación, así que un mensaje sale del buzón cuando está en dos nodos. Mientras otro nodo está caído, los 10 primeros mensajes que no ha recogido retienen la entrega del buzón. Un mensaje que no puede descifrar se guarda con el error, para que no se recoja eternamente. Cliente HTTPS: HTTP/1.1 sobre rustls con raíces Web PKI.

#### Registros de actividad y anclaje de la auditoría

Especificación: [red, 7](/es/v2026-12-beta/framework/network/).

Cada nodo de entidad escribe su propia cadena, firmada con su clave `#record-<n>` (compuesta). Un registro se guarda en el almacén de la entidad (`records`) antes de que avance la cabeza de la cadena, y se vuelve a publicar cada minuto hasta que la red lo acusa. La sal y los detalles de cada registro quedan en el almacén (`salts`) hasta que se borran. El registro interno de auditoría es una cadena de solo añadir en el almacén: entradas `{seq, prev, time, action, actor, details, approval}`, hash = SHA-256 del texto JCS en CESR, `actor` la clave del gestor o `node`; el nodo registra él mismo `node.bound` la primera vez. Ancla el registro (`audit.anchored` con `audit_seq` y `audit_hash`) cuando aún no hay anclaje, 24 h después del último y tras cualquier cambio en el KEL de la entidad, comprobado cada minuto.

#### Canal de gestión

Especificación: [interfaz, 10](/es/v2026-12-beta/interface/).

Las rutas bajo `/1.0/manage/` las sirve el mismo gateway que las rutas de lectura. `session_key` y `reply_key` en el cuerpo que abre una sesión son JWK públicas (`EC` P-256 y `AKP` `ALM-MLKEM768-P256`). El `@target-uri` de una petición debe ser una de las URL de lectura declaradas más la ruta y la consulta (o, si no hay ninguna declarada, `https://` o `http://` más `Host`). Las sesiones viven en memoria (un reinicio las termina), indexadas por el `did:key` de la clave de sesión, como mucho 64 a la vez; una clave que ya tiene sesión no puede abrir otra. El modo de creación gasta el código de vinculación (uno no válido responde `nonce_invalid`, un nodo ya vinculado `request_rejected`). El modo gestor recibe `presentations` y `nonce`: el nodo usa la presentación que emitió su entidad (clave del emisor según la configuración en vigor en su `iat`), la rechaza si está revocada en sus listas de estado (las de los demás nodos llegan por replicación), comprueba el Key Binding JWT (`aud` el `did:key` de la sesión, `nonce` el del cuerpo, `iat` dentro de 5 minutos) y asocia `manager_key` al KEL vigente (directamente o mediante `next_digest`). Cada nonce abre una sesión (se recuerda 10 minutos). Con una regla `session.open` la sesión espera (202) a esa operación. Abrir y cerrar sesiones de gestor queda en el registro de auditoría (`session.opened`, `session.closed` con `by` `console` o `wallet`); `session-end` desde la wallet solo termina una sesión si se abrió con una credencial emitida sobre esa relación. El modo de recuperación necesita un nodo vinculado a una entidad cuyo KEL tenga clave de respaldo; su sesión solo lee `GET /1.0/manage/entity` y sus propias operaciones, solo prepara `kel.recover` y se registra como `session.opened` con actor `recover`. Las operaciones preparadas viven en memoria y pertenecen a la sesión que las preparó; las solicitudes de aprobación caducan a la hora (provisional). Códigos de estado: 401 para `unauthorized` e `invalid_signature`, 403 `request_rejected`, 404 `not_found`, 429 `rate_limited` y 400 en los demás casos. Colecciones: `requests` son los mensajes DIDComm guardados (estado `received`, o `unreadable` cuando no se pudieron descifrar), `records` llevan el JWS del registro con su sal y sus detalles (estado `published` o `pending`), `audit` las entradas del registro de auditoría (estado `logged`), `forms` cada versión publicada de formulario, por hash (estado `active` o `inactive`, objeto `{code, version, jws}`); `relationships` y `credentials` están vacías hasta que se expongan esas colecciones. Tiempo de inactividad de 15 minutos y 100 elementos por página, valores provisionales en `params`. `GET /1.0/manage/events` sigue el registro de cambios del almacén, así que también avisa de los cambios replicados desde los demás nodos de la entidad; un socket abierto no mantiene viva su sesión. Envía un ping cada 30 segundos y comprueba cada 5 segundos que su sesión sigue abierta, no espera aprobación y sigue usándolo (valores provisionales en `params`).

#### Alta de la entidad

Especificación: [cliente, alta de entidad](/es/v2026-12-beta/client/), [interfaz, 10.3](/es/v2026-12-beta/interface/).

En una sesión en modo de creación, `entity.create` hace que el nodo genere sus cuatro claves de uso diario (o reutilice las que ya tiene mientras no está vinculado), tome el `endpoint_sig` de cada mediador de su entrada vigente y prepare la incepción (`kt` 1, `nt` `["1","1"]` sobre la clave siguiente del gestor y la clave de respaldo), la primera configuración (versión 1, `n` 0 para cada clave, sin reglas de aprobación) y el `ixn` que la sella. Cuando llega la aprobación del gestor fundador, comprueba el JWS y las dos firmas indexadas, se vincula, abre el almacén de la entidad, registra `entity.create` en el registro de auditoría con la aprobación y su petición, y publica el KEL y la configuración. Hasta que ambos se acusan los guarda en `entity/sign-up.json` (datos públicos) y reintenta cada minuto.

En una sesión en modo de recuperación, `kel.recover` comprueba que `backup_key` es la clave con la que se compromete el último resumen siguiente del KEL, que las claves que se quitan son firmantes y que la clave del gestor nuevo y los dos resúmenes nuevos son nuevos; prepara la rotación de [interfaz, 10.3](/v2026-12-beta/interface/) y responde con la `approval-request`. La aprobación llega a `POST …/operations/{id}/approvals` con `backup_signature`: el nodo comprueba el JWS, el `event_signature` del gestor nuevo y la firma de la clave de respaldo (cada una en el índice de su clave en `k`), guarda el KEL nuevo en `published/entity`, como hace `config.update`, y la operación, hecha, en `operations` con las claves quitadas en `revoke`, y registra `kel.recover` en el registro de auditoría con la clave del gestor nuevo como actor. La ronda de servicio lo publica y, mientras la red no lo tenga, usa el KEL firmado para responder a la `request` de credencial del gestor nuevo (reconocido por `manager_key`); las credenciales de las claves quitadas se revocan.

#### Credenciales y listas de revocación

Especificación: [protocolos](/es/v2026-12-beta/protocols/), [red, 6.4.3](/es/v2026-12-beta/framework/network/).

SD-JWT VC (`typ` `dc+sd-jwt`, resúmenes SHA-256 ordenados en `_sd`, solo los claims de primer nivel divulgables de forma selectiva), firmadas con la clave de emisión compuesta del nodo y `kid` `<did>#issuing-<n>`; Key Binding JWT con `typ` `kb+jwt`, `iat`, `aud`, `nonce` y `sd_hash`. Las listas de revocación usan 1 bit por credencial y 131.072 entradas por lista; cada credencial toma una entrada libre al azar, y se empieza una lista nueva cuando la actual está medio llena. El JWT de la lista tiene `exp` 24 h después de `iat` y `ttl` 1 h (provisional). La asignación y los estados se guardan en el almacén de la entidad (`status`). zlib mediante `miniz_oxide`.

#### Relaciones y credenciales de gestor

Especificación: [protocolos](/es/v2026-12-beta/protocols/).

Cada minuto, después de recoger, el nodo comprueba la firma de cada mensaje nuevo con el did:peer:4 del remitente (la forma larga en el primer mensaje y después la relación guardada). Una `request` con `manager` la responde el propio nodo: el primer mensaje crea la relación (`relationships`, con su registro `relationship.created`), y el nodo emite la credencial de gestor (copia única, se exige `holder_key_storage` `hardware`) con su registro `credential.issued`, o responde con un informe de problema que lleva el recibo de la relación. Una `request` cuyo `manager` lleva `code` (un invitado) necesita una invitación abierta y sin caducar, una clave que aún no esté en el KEL y un resumen `next`; el nodo gasta la invitación, responde un `ack` (`urn:almena:msg:exchange:1.0:ack`, con el recibo de la relación si se acaba de crear; estado del mensaje `accepted`) y prepara el `kel.rotate` que añade la clave, a nombre del gestor que creó la invitación. La credencial de gestor se emite sobre esa relación, con el `next` del invitado como `next_digest`, una vez firmada la rotación. Una `request` con formulario y un `cancel` siguen lo descrito en [peticiones de formulario, respuestas y el mostrador](#peticiones-de-formulario-respuestas-y-el-mostrador); cualquier otro mensaje espera a la consola como `pending`. Las respuestas se firman con `#holder-<n>`, se cifran para la clave `keyAgreement` de la relación y se reenvían por el mediador de la persona, cuya URI debe ser la que firma su entrada. El `ref` de los detalles de `credential.issued` es `{uri, idx}` de la entrada de la lista de estado; el cuerpo de `issue` lleva `credentials`, `issuance` (la referencia de la emisión) y `receipts`. Las listas de revocación se publican cuando cambian y cuando ha pasado la mitad de su validez.

#### Peticiones de formulario, respuestas y el mostrador

Especificación: [protocolos, intercambio](/es/v2026-12-beta/protocols/), [interfaz, 10.3](/es/v2026-12-beta/interface/).

Cada versión publicada de formulario se guarda por hash en `forms`, así que las peticiones hechas con una versión anterior se siguen respondiendo. Una persona sin relación se guarda en `peers` (did:peer:4 largo y buzón) hasta la respuesta final, que crea la relación. Una petición por hilo: una petición completa sustituye a la que esperaba presentaciones (estado `replaced`). Los adjuntos se comprueban contra el formulario antes de responder nada: el valor de cada campo de adjunto nombra un adjunto del cuerpo, cuyos bytes están en un formato que acepta el campo (el `media_type` declarado debe coincidir con ellos), cuyo `byte_count` es su longitud y cuyo tamaño no pasa de `max_size`; un adjunto que no nombra ningún campo, o cualquiera de estos fallos, se rechaza con `invalid_format`. Cualquier nodo se niega a guardar un formulario cuyos campos de adjunto no tengan formatos de la lista cerrada o un `max_size`, o sumen más de 700 KiB. El nodo responde por sí mismo: un error de protocolo es un informe de problema (estado `refused`); un formulario o camino que pide credenciales y llegó sin presentaciones recibe una `presentation-request` con un nonce aleatorio de 16 bytes válido 10 minutos, guardado en `nonces` por hilo (estado `waiting`); en otro caso, un `ack` (estado `pending`, con los claims divulgados de cada presentación en `verified`). Una presentación se comprueba con la clave `#issuing-<n>` del emisor en su `iat`, su `exp`, un Key Binding JWT cuyo `aud` es el did:keri de la entidad y cuyo `nonce` es el del hilo (un token cuyo `cnf.kid` es esta entidad va sin él); una clave de titular (`cnf.jwk`) es ES256 o compuesta `ALM-MLDSA65-ES256` (`kty` `AKP`), y el Key Binding JWT se comprueba con su algoritmo, y su lista de revocación (las propias desde el almacén, las demás leídas de la red y comprobadas con la configuración del emisor); una lista que no se puede leer la rechaza con `not_found`. La cobertura DCQL solo comprueba `meta.vct_values` por consulta de credencial o por opción obligatoria de `credential_sets`; las rutas de claims todavía no se comparan. `request.respond` emite 10 copias con una entrada de estado, cada una ligada en orden a una clave de titular, con `holder_key_storage` y `exp` divulgados y cada claim de `claims` tras una divulgación; el almacén guarda los claims para `refill`, que vuelve a emitir 10 copias con la misma entrada de estado, `exp` y claims (nuevo `iat`), solo sobre la relación donde se emitió y solo para credenciales emitidas con un formulario (una credencial de gestor responde `not_found`). `counter.contact` necesita un `link` sin caducar y un formulario activo; la `presentation-request` se dirige al `did:key` del QR, cifrada con `ECDH-ES+A256KW` (`kid` `<did:key>#<multibase>`), y se reenvía con `next` igual a ese `did:key` por el mediador del QR; el `result` de la operación es `{thid}`.

#### Cerrar una relación y cambiar su buzón

Especificación: [protocolos, mensajes sencillos 3 y 4](/es/v2026-12-beta/protocols/).

El nodo responde él mismo al `close` y al `mailbox-change` de una persona, en la ronda que los recoge; sobre una relación desconocida el mensaje queda `rejected`. `close`: con `revoke`, se revoca cada credencial emitida en la relación y aún no revocada (entrada de la lista de estado, registro `credential.revoked` con `{parties, ref}`); después el registro `relationship.ended` con `{parties, thid}`; un `ack` con `receipts` (los de las revocaciones y el de `relationship.ended`) va al buzón de la relación; con `erase`, se borran las sales cuyos `details.parties` incluyen el did:peer:4 de la persona (los registros quedan, sin poder probarse); la relación sale de `relationships` a `ended-relationships` (`{created, ended, by, erased, revoked}`), así que un primer mensaje posterior del mismo did:peer:4 abre una relación nueva. Con `revoke` se revocan también los permisos de token concedidos en la relación ([tokens de autorización](#tokens-de-autorización)). `mailbox-change`: `mailbox.uri` debe ser la `didcomm_url` que el mediador nombrado firma en el directorio, o el mensaje queda `rejected`; sin `from`, o con un `from` ya pasado, el buzón cambia en el acto; si no, se guarda como `mailbox_change {mailbox, from}` y lo aplica la primera ronda después de `from`.

#### Tokens de autorización

Especificación: [protocolos, token de autorización](/es/v2026-12-beta/protocols/), [interfaz, 10.3](/es/v2026-12-beta/interface/).

**Como banco.** El `token-request` de una persona se responde en la ronda que lo recoge, sin que lo apruebe ningún gestor: el comercio tiene que ser un did:keri distinto del de la propia entidad cuya configuración se resuelve, `credential` una emisión de esta entidad en la misma relación (no una credencial de gestor) que no esté revocada, y `until`, si viene, una fecha futura (`YYYY-MM-DD`, el permiso acaba al final de ese día en UTC) o una hora RFC 3339; si no, un problem report (`invalid_format`, `not_found` o `credential_revoked`). El permiso se guarda en `token-permissions` con una referencia aleatoria, con la persona, el comercio, la credencial y `until`; cada token tiene su propia entrada en la lista de estado y un `ref` aleatorio (`{iss, iat, exp, vct, cnf: {kid: <comercio>}, ref, status}`, sin divulgaciones), dura 30 días, nunca más allá de `until`, y se responde con un `issue` que lleva `credentials`, `permission` y el recibo de `token.issued` (`{parties, ref: <ref del token>, thid}`). Revocar un permiso, desde la persona (`token-revoke`, que se responde con un `ack` que lleva `permission` y los recibos), desde un gestor (`credential.revoke` con `permission`, que envía un `revoke-notice` con `permission`) o por un `close` con `revoke`, revoca todos sus tokens en la lista de estado y escribe `token.revoked` con `{parties, ref: <permiso>}`. Los mensajes de una entidad (`from` un did:keri) se comprueban con la clave `#holder-<n>` del remitente vigente en `created_time`; el primer `token-renew` o `token-redeem` abre la relación entre entidades, con `relationship.created` en la primera respuesta. `token-renew` obtiene un token nuevo mientras el permiso esté en vigor, y `credential_revoked` si no. `token-redeem` se responde con un `result` y el recibo de `token.redeemed` (`{parties, ref, thid}`), o `request_rejected`; cada id de mensaje se guarda en `token-charges`, y un id repetido se descarta sin respuesta. Ejecutar el pago queda fuera del nodo.

**Como comercio.** Un token recibido en el `request` de un formulario (su `cnf.kid` es la entidad) se comprueba como cualquier presentación sin el Key Binding JWT y se guarda en `tokens` (estado `held`), junto con el banco. Cada ronda de servicio renueva, a través de los mediadores del banco, cada token al que le queden menos de 7 días, como mucho una vez por hora, y marca `expired` el que lleve 30 días caducado. `token.redeem` envía el cobro y lo guarda en los `redeems` del token (`sent`, y luego `done` o `rejected` con los recibos del banco); una respuesta `credential_revoked` a una renovación marca el token `revoked`. Los mensajes a otra entidad se cifran para cada clave `#enc-<nodo>` de su configuración y se entregan a sus mediadores, como a una persona.

#### Incidentes

Especificación: [incidentes, 2 y 6](/es/v2026-12-beta/framework/incidents/), [protocolos](/es/v2026-12-beta/protocols/), [interfaz, 6 y 10.3](/es/v2026-12-beta/interface/).

Cada emisión de `credentials` y cada token de `token-permissions` guarda `kid`, la clave de emisión que firmó sus copias; una recarga lo actualiza. `incident.publish` deja `reissue` fuera del aviso y, cuando es `true`, guarda una tarea en `incident-reissue` con el hash del aviso. En cada ronda, cuando la red ha confirmado el aviso, el nodo al que corresponde ese hash envía, una sola vez, un `incident-notice` `{notice, issuances}` a cada relación abierta con credenciales no revocadas, no caducadas y que no son de gestor, cuyo `kid` nombra alguna de las `keys` del aviso (se comparan por `<uso>-<n>`; una emisión sin `kid` cuenta como firmada con una clave comprometida), y `{notice, tokens}` a cada comercio cuyo token más reciente de un permiso en vigor se firmó así, con el `ref` de cada token. La tarea guarda a cuántas relaciones y comercios llegó. Como comercio, el `incident-notice` de un banco marca los tokens de la lista que tiene de ese banco, y la ronda siguiente los renueva con `token-renew` les quede lo que les quede. La pasarela sirve los avisos en `GET /1.0/incidents/{hash}`.

#### Aprobaciones

Especificación: [protocolos, gestión de la entidad](/es/v2026-12-beta/protocols/), [interfaz, 10.3](/es/v2026-12-beta/interface/).

Las operaciones preparadas en una sesión de gestor se guardan en la colección `operations` del almacén (sobreviven a un reinicio). En cada ronda de servicio (cada minuto) el nodo envía cada `approval-request` una vez a las relaciones de los gestores vigentes que permite la regla, tomadas de las credenciales de gestor que ha emitido y no ha revocado (un gestor se asocia al KEL vigente por `manager_key` o por `next_digest`). El `thid` del mensaje es el `approval_id`; una `approval` solo cuenta si llega por la relación del gestor cuya clave la firma, una vez por gestor. Una ejecución fallida deja la operación en `failed`. Operaciones ejecutadas hasta ahora: `session.open`, `credential.revoke`, `kel.rotate` y `manager.remove` (dos rondas: la segunda `approval-request` tiene `approval_id` `<id>.2` y va a quienes participaron; el contenido de `kel.rotate` es `{remove, add: [{key, next}], kt, backup}` con `kt` un recuento y `backup` ausente (se mantiene), un resumen nuevo (se sustituye) o `null` (se quita), el de `manager.remove` la clave; los gestores son los firmantes del KEL (las claves de `k` sin las de peso `"0"` del final, que la rotación deja fuera) y el KEL tiene un resumen siguiente por firmante, más el resumen de respaldo al final si lo tiene; el nuevo `nt` da `1/kt` a la clave siguiente de cada gestor y `1` a la de respaldo; las credenciales de un gestor eliminado se revocan una vez firmado el evento; una vez firmado el evento, cada gestor que reveló una clave en la primera ronda recibe una credencial de gestor nueva para ella (misma clave de titular, leída del `cnf` de la credencial anterior; hilo nuevo), y emitir cualquier credencial de gestor sobre una relación revoca las anteriores en ella, con sus recibos `credential.revoked` en el mismo `issue`), `config.update` (aprobarla exige el `event_signature` sobre el evento de interacción; el nuevo KEL y las configuraciones se guardan en `published/entity` hasta que la red acusa ambos), `request.respond` y `counter.contact` ([peticiones de formulario, respuestas y el mostrador](#peticiones-de-formulario-respuestas-y-el-mostrador)), `manager.invite` (contenido `{name?, role?}`, regla de flujo de aprobación; una vez aprobada, la vista de la operación lleva `result.link`, el enlace `almena://invite` cuyo parámetro `manager` es un código aleatorio de 16 bytes en base64url; el almacén solo guarda su SHA-256 en `invites`, abierto 7 días y gastado por la primera petición que lo use), `directory.update`, `form.publish`, `form.withdraw`, `vct.publish` e `incident.publish` (`credential.revoke`: lista de estado, registro `credential.revoked` con `{parties, ref}` y un `revoke-notice` con `issuance`, `reason` y `receipts`; con `permission`, el permiso de token, como en [tokens de autorización](#tokens-de-autorización)), `token.redeem` (`{token, amount, concept}`, resultado `{thid}`); las demás responden `request_rejected`. Los datos de entidad publicados se firman con la clave de emisión de este nodo y se guardan en la colección `published` del almacén (`directory`, `form:<code>`, `vct:<vct>`, `incident:<hash>`); cada ronda de servicio publica lo que aún no tiene acuse. El nodo comprueba cada documento con el mismo validador que usa cualquier nodo antes de guardarlo. Las operaciones terminadas van al registro de auditoría con la petición y cada JWS de aprobación.

#### Varios nodos vinculados

Especificación: [red, 6.4.1](/es/v2026-12-beta/framework/network/), [nodo, 6.7](/es/v2026-12-beta/node/), [interfaz, 10.3](/es/v2026-12-beta/interface/).

Los nodos de una entidad hablan por el protocolo de streams de libp2p `/almena/entity/1.0.0`, aparte de los protocolos de la red: una petición y una respuesta por stream, cada una una trama con una longitud de 4 bytes big-endian (como mucho 16 MiB) y un JWE compacto (`ALM-MLKEM768-P256`) de un JWS compacto, 30 s como mucho. `config.update` con `bind {node, code}`: el nodo de entidad busca la entrada del nodo en el directorio, marca sus direcciones y envía `{type: "bind", entity, from, node, code, iat}` firmado con su clave `#holder-<n>` y cifrado para la `management_key` del nodo. El nodo solo lo acepta de un nodo que figure en la configuración de la entidad con esa clave de titular, dentro de los 5 minutos de `iat`, mientras no esté vinculado y con su código de vinculación pendiente (que se gasta sea cual sea el resultado); entonces genera un juego nuevo de claves de uso diario y responde `{type: "bound", entity, node, keys: {encryption, issuing, record, holder}}` firmado con su nueva clave de titular y cifrado para la clave de cifrado del remitente; un rechazo es JSON sin firmar `{type: "error", code}` (`invalid_format`, `request_rejected`, `nonce_invalid`). El código no se guarda en la operación. La nueva configuración añade el nodo a `nodes` y sus claves con el siguiente `n` libre de cada uso; `unbind` quita el nodo y sus claves y se rechaza si no quedaría ningún nodo. Un nodo que se une se vincula en su siguiente ronda una vez que la configuración en vigor lo incluye, y desiste a las 24 h. Un nodo vinculado recuerda la última versión que lo incluía; cuando una versión posterior lo deja fuera, se desvincula y mueve todo lo que guardaba de la entidad (claves, almacén, registros) a `entity/retired/<AID>-<segundos>/`.

#### Replicación del almacén y asignación de mensajes

Especificación: [red, 6.4.1](/es/v2026-12-beta/framework/network/), [nodo, 6.7](/es/v2026-12-beta/node/).

Cada registro del almacén de la entidad lleva la hora de su último cambio (milisegundos) y un número de cambio local; un borrado deja una marca. El almacén mantiene un feed de cambios (`store/changes/<número>`, cifrado como los registros) y una época (aleatoria, `store/seq`) que cambia cuando el almacén empieza de nuevo. En cada ronda, un nodo con otros en la configuración pide a cada uno, por `/almena/entity/1.0.0`, `{type: "changes", entity, from, node, epoch, since, iat}` (firmado con su clave de titular y cifrado para la clave de cifrado del otro); la respuesta `{type: "changes", entity, node, epoch, changes, last, more}` lleva hasta 200 cambios u 8 MiB, como mucho 20 páginas por nodo y ronda, y el nodo guarda su cursor por nodo en `entity/cursors.json` (otra época empieza desde 0). Gana el cambio posterior (por hora y después por el SHA-256 del valor); las listas de revocación fusionan sus entradas revocadas y asignadas. Lo que un nodo escribe en su propia cadena (`meta`, `records`, `salts`, `audit`) sigue siendo suyo: los demás guardan una copia en `<colección>-of` bajo `<AID>:<id>`. Cada nodo mantiene su propio registro de auditoría y lo ancla en su propia cadena de registros; la colección `audit` muestra las entradas de todos los nodos por hora (las de los demás con id `<AID>:<seq>`). Un hilo (`thid`, o el id del mensaje) lo atiende el nodo vivo (este, o uno con una entrada vigente en el directorio) con el SHA-256 más alto de `<hilo> 0x00 <AID>`; las operaciones usan su `approval_id`, por donde llegan sus aprobaciones. Antes de atender un mensaje el nodo lo marca `taken {by, at}`; un mensaje que ha tomado otro nodo se le deja durante 10 minutos.

## Orden de trabajo

1. El nodo base y después el protocolo entre nodos. Hecho.
2. Las funciones complementarias. Hecho: Mediator, Push, Relay y Archive ([funciones complementarias](#funciones-complementarias)).
3. El nodo de entidad. Hecho ([el nodo de entidad](#el-nodo-de-entidad)).

## Idiomas

- **El inglés es el idioma por defecto y el español el segundo.** Todo texto que la CLI y la TUI muestran al operador pasa por `src/i18n/`; nada está fijado en un idioma. El idioma sale de `--lang`, `ALMENA_LANG` o el locale del sistema; si no, inglés.
- Los mensajes de protocolo, los códigos de error, las respuestas de la API, las claves de configuración y los registros para máquinas nunca se traducen.
- El código, los identificadores, los comentarios y la documentación están en inglés.

## Conformidad

- Cada requisito que implementamos está cubierto por pruebas que enlazan a la sección de la especificación que comprueban.
- Aspiramos a superar la suite pública de pruebas de conformidad para nodos y, cuando sea estable, a pedir una credencial de conformidad para una versión concreta de esta implementación ([conformidad](/es/v2026-12-beta/framework/conformance/)).
- Cuando se publique en el catálogo de implementaciones de la especificación, la entrada declarará `kind: node`, `platforms: [macOS]` y `specVersion: "2026-12-beta"`.

## Desviaciones y decisiones abiertas

1. **Claves poscuánticas en el Secure Enclave.** Resuelta: CryptoKit guarda claves ML-DSA-65 y ML-KEM-768 en el Secure Enclave en macOS 26 o posterior, así que las claves del nodo de entidad viven ahí ([vinculación y claves](#vinculación-y-claves)). Las claves propias del nodo son claves de software ([almacenamiento de las claves del nodo](#almacenamiento-de-las-claves-del-nodo)).
2. **Primera función complementaria.** Resuelta: primero el Mediator Node y después Push, Relay y Archive; las cuatro están implementadas.
