---
title: "Nodo"
description: "almena: el nodo de Almena ID para macOS, con interfaz de línea de comandos y de terminal."
sidebar:
  order: 1
---

El binario `almena` (`id.almena.node`) es el nodo de la plataforma Almena ID. Implementa la [especificación del nodo](/es/v2026-12-beta/node/) de la v2026-12-beta.

> **Estado:** desarrollo inicial, antes de la primera versión. El binario ya tiene sus interfaces de línea de comandos y de terminal; el nodo en sí llega a medida que avanza la implementación de la especificación.

## Forma

Un único binario de Rust (edición 2024, Rust 1.88 o posterior) con dos formas de operarlo:

- una **CLI** hecha con clap, para scripts y automatización;
- una **TUI** hecha con ratatui, para uso interactivo, con secciones de estado, identidad, pares y ajustes.

```sh
almena                 # abre la interfaz de terminal (por defecto)
almena info            # muestra la versión y el idioma
almena --lang es info  # en español
almena init            # primer arranque: crea la identidad del nodo
almena run             # pone el nodo en marcha (QUIC y TCP en el puerto 4710)
almena clock           # sincroniza una vez con NTS y muestra el resultado
almena identity        # muestra AID, PeerId, KEL y claves
almena identity rotate # rota la clave del AID (el AID y el PeerId no cambian)
almena identity export ARCHIVO  # exporta, cifrada con una frase de paso
almena identity import ARCHIVO  # recupera una identidad exportada
```

La identidad vive en el directorio de datos, por defecto `~/Library/Application Support/id.almena.node`.

El idioma sale de `--lang`, después de `ALMENA_LANG` y después del locale del sistema; si no, inglés.

## Plataforma

| Plataforma | Versión mínima | Arquitectura |
|---|---|---|
| macOS | macOS 27 | Solo Apple Silicon (`aarch64-apple-darwin`) |

Linux, Windows y los contenedores quedan fuera por ahora. Las API exclusivas de macOS se mantienen en módulos aislados, porque los servidores Linux son un siguiente objetivo probable. Funciona en segundo plano como agente de usuario de launchd.

## Cumplir la especificación en un Mac

| Aspecto | Decisión |
|---|---|
| Disponibilidad ([la red](/es/v2026-12-beta/framework/network/)) | `almena service install` ejecuta el nodo como LaunchAgent de usuario: arranca al iniciar sesión, launchd lo vuelve a arrancar si falla y su registro va a `logs/node.log` en el directorio de datos. Mientras funciona, el nodo impide que el Mac entre en reposo por inactividad con `caffeinate`. |
| Recursos ([la red](/es/v2026-12-beta/framework/network/)) | El nodo no arranca por debajo de los mínimos, ni si el disco libre más lo que ocupa la custodia es menor que el disco declarado; lo vuelve a comprobar cada hora. El operador declara la subida. |
| Operación | `almena status` y la TUI leen el estado del nodo en marcha por un socket local en su directorio de datos, que solo puede leer su propietario. |
| Recuperación de la identidad ([nodo, 2.1](/es/v2026-12-beta/node/)) | Una identidad importada solo arranca después de leer en la red su último latido y comprobar que tiene más de 24 h. Un nodo que ve un latido más reciente firmado con su propia identidad se detiene. |
| Alcanzabilidad ([la red](/es/v2026-12-beta/framework/network/)) | Los Mac detrás de NAT usan relays como describe la especificación; la exposición directa es configuración opcional. |
| Reloj ([nodo](/es/v2026-12-beta/node/)) | El servicio de hora de macOS no basta para los requisitos de reloj, así que el nodo usa su propio cliente NTS contra al menos tres servidores de operadores distintos. Lleva su propia hora como la del sistema más la mediana del desfase de los servidores que coinciden, y nunca cambia el reloj del sistema (`almena clock` muestra cada servidor y el resultado). |
| Claves del nodo ([inventario de claves](/es/v2026-12-beta/cryptography/keys/)) | Claves en software, para que el propietario pueda recuperar la identidad con sus archivos ([la red, 6.2.1](/es/v2026-12-beta/framework/network/)): cifradas con AES-256-GCM con una llave guardada en el Llavero de macOS, y exportables cifradas con una frase de paso. |
| Claves de la entidad ([inventario de claves](/es/v2026-12-beta/cryptography/keys/)) | Secure Enclave a través del Llavero cuando el algoritmo lo permite; se decide al construir el nodo de entidad. |
| KERI ([criptografía](/es/v2026-12-beta/cryptography/)) | Implementación propia mínima del subconjunto que usa la especificación, con umbrales ponderados y la clave de respaldo en reserva, probada con vectores de keripy. |
| Firmas compuestas ([criptografía](/es/v2026-12-beta/cryptography/)) | `ALM-MLDSA65-ES256` como en el RFC 10073, probada con los vectores de sus autores. |
| Red ([nodo](/es/v2026-12-beta/node/)) | rust-libp2p con QUIC v1 y TCP + TLS 1.3 + yamux, con acuerdo de claves híbrido. `almena run` escucha por defecto en el puerto 4710 (UDP y TCP). |
| Directorio, latidos y ficha ([nodo, 2.3 y 6](/es/v2026-12-beta/node/)) | El nodo en marcha descarga el directorio de nodos de sus vecinos, publica su ficha y un latido cada minuto, y compara su reloj con el de sus vecinos. La ficha declara el disco y la subida que aporta el operador (`--disk-gb`, `--upload-mbps`). |
| Custodia ([nodo, 2.6](/es/v2026-12-beta/node/)) | El nodo guarda los latidos, fichas de nodo, evidencias y KEL de los que es custodio en `custody/`, dentro de su directorio de datos, así que la custodia sobrevive a los reinicios. Cada hora entrega copias a los custodios nuevos y sustituye a los silenciosos; una vez al día reta a otros custodios. |
| Pasarela ([nodo, 2.5](/es/v2026-12-beta/node/), [interfaz, 6](/es/v2026-12-beta/interface/)) | Todo nodo sirve las rutas de lectura y `POST /1.0/records`, por defecto en el puerto 4711: por HTTPS con el certificado que le da el operador (`--tls-cert`, `--tls-key`), o por HTTP sin TLS detrás de un proxy o relay que termina el TLS. El operador declara la URL pública con `--read-url`. |
| Mediator Node ([nodo, 3.1](/es/v2026-12-beta/node/), [interfaz, 2 a 5](/es/v2026-12-beta/interface/)) | `almena run --mediator` convierte el nodo en Mediator Node: aloja buzones DIDComm en su URL pública por HTTPS y WebSocket, pide una prueba de trabajo para abrir uno, guarda 30 días un mensaje no recogido y lo borra cuando su destinatario confirma que lo recibió. No puede leer los mensajes. |
| Avisos push ([interfaz, 7](/es/v2026-12-beta/interface/)) | Cuando una wallet ha dado una URL de push a su buzón, cada mensaje nuevo envía allí un aviso vacío firmado con la clave del nodo (VAPID), como mucho uno por minuto y buzón. Si el servicio de push dice que la URL ya no existe, se quita. |
| Nodo de entidad: vinculación y claves ([nodo, 4](/es/v2026-12-beta/node/), [la red, 6.4](/es/v2026-12-beta/framework/network/)) | `almena entity code` da al operador un código de vinculación de un solo uso, su consentimiento para vincular el nodo a una entidad; `almena entity` muestra la vinculación y las claves. Las claves de cifrado, emisión, registro y titular de la entidad se generan y se usan dentro del Secure Enclave del Mac (macOS 26 o posterior), así que nunca salen de él. |
| Almacén de la entidad y recogida de mensajes ([la red, 6.4 y 6.4.1](/es/v2026-12-beta/framework/network/)) | Una vez vinculado, el nodo recoge cada minuto los mensajes de la entidad en sus mediadores, los descifra con su propia clave y los guarda en el almacén de la entidad, en el propio nodo, cifrados en reposo con una clave que solo su Secure Enclave puede recuperar. Los borra del buzón una vez guardados si es el único nodo de la entidad; la coordinación entre varios nodos de entidad aún no está disponible. |
| Canal de gestión ([interfaz, 10](/es/v2026-12-beta/interface/)) | La consola de entidad llega al nodo por las rutas bajo `/1.0/manage/`, en el mismo puerto que las rutas de lectura. Cada petición va firmada con la clave de sesión de la consola y cada cuerpo va cifrado de extremo a extremo, así que un relay o proxy delante no puede leerlos. Las sesiones terminan tras 15 minutos sin peticiones y cuando el nodo se reinicia. Disponible ya: abrir una sesión en modo creación con el código de vinculación del nodo, leer el estado y el almacén de la entidad, crear la entidad (el nodo prepara sus primeros eventos del KEL y su configuración, y los publica cuando el gestor fundador los aprueba desde su cartera) y cerrar la sesión. El acceso de gestores, la recuperación y las demás operaciones llegarán más adelante. |
| Datos de entidades ([la red, 6.4.2, 6.4.3 y 7.1](/es/v2026-12-beta/framework/network/)) | Antes de guardar datos de una entidad, el nodo obtiene de la red su KEL y sus configuraciones selladas y comprueba la firma con la clave que se aplicaba a la hora del dato. Guarda todos los registros distintos de una posición, acepta los registros tardíos y los marca, elimina los registros cuando caducan y nunca custodia datos de una entidad de la que es nodo de entidad. |

Todos los parámetros de la especificación están en un único módulo de configuración, para que un cambio de versión de la especificación no toque la lógica.

## Orden de trabajo

1. El nodo base y después el protocolo entre nodos.
2. Una función complementaria (aún sin decidir).
3. El nodo de entidad.

## Decisiones abiertas

1. **Claves post-cuánticas en el Secure Enclave.** Antes de implementar el almacenamiento de claves del nodo de entidad hay que confirmar si los algoritmos que pide la especificación pueden guardarse en el Secure Enclave.
2. **Primera función complementaria.** Aún sin decidir.
