---
title: "Nodo"
description: "almena-node: el nodo de Almena ID para macOS, con interfaz de línea de comandos y de terminal."
sidebar:
  order: 1
---

`almena-node` (`id.almena.node`) es el nodo de la plataforma Almena ID. Implementa la [especificación del nodo](/es/v2026-12-beta/node/) de la v2026-12-beta.

> **Estado:** desarrollo inicial, antes de la primera versión. El binario ya tiene sus interfaces de línea de comandos y de terminal; el nodo en sí llega a medida que avanza la implementación de la especificación.

## Forma

Un único binario de Rust (edición 2024, Rust 1.88 o posterior) con dos formas de operarlo:

- una **CLI** hecha con clap, para scripts y automatización;
- una **TUI** hecha con ratatui, para uso interactivo, con secciones de estado, identidad, pares y ajustes.

```sh
almena-node                 # abre la interfaz de terminal (por defecto)
almena-node info            # muestra la versión y el idioma
almena-node --lang es info  # en español
```

El idioma sale de `--lang`, después de `ALMENA_LANG` y después del locale del sistema; si no, inglés.

## Plataforma

| Plataforma | Versión mínima | Arquitectura |
|---|---|---|
| macOS | macOS 27 | Solo Apple Silicon (`aarch64-apple-darwin`) |

Linux, Windows y los contenedores quedan fuera por ahora. Las API exclusivas de macOS se mantienen en módulos aislados, porque los servidores Linux son un siguiente objetivo probable. Para ejecutarse como servicio en segundo plano usará launchd.

## Cumplir la especificación en un Mac

| Aspecto | Decisión |
|---|---|
| Disponibilidad ([la red](/es/v2026-12-beta/framework/network/)) | El nodo mantiene una aserción de energía para que el Mac no se duerma mientras funciona, y avisa al operador si no es posible. |
| Recursos ([la red](/es/v2026-12-beta/framework/network/)) | El nodo comprueba al arrancar el disco libre y la subida medida, y rechaza la custodia si están por debajo de los mínimos. |
| Alcanzabilidad ([la red](/es/v2026-12-beta/framework/network/)) | Los Mac detrás de NAT usan relays como describe la especificación; la exposición directa es configuración opcional. |
| Reloj ([nodo](/es/v2026-12-beta/node/)) | El servicio de hora de macOS no basta para los requisitos de reloj, así que el nodo usa su propio cliente NTS. |
| Almacenamiento protegido de claves ([inventario de claves](/es/v2026-12-beta/cryptography/keys/)) | Secure Enclave a través del Llavero cuando el algoritmo lo permite; si no, un almacén software cifrado. |
| Red ([nodo](/es/v2026-12-beta/node/)) | rust-libp2p para la capa entre pares. |

Todos los parámetros de la especificación están en un único módulo de configuración, para que un cambio de versión de la especificación no toque la lógica.

## Orden de trabajo

1. El nodo base y después el protocolo entre nodos.
2. Una función complementaria (aún sin decidir).
3. El nodo de entidad.

## Decisiones abiertas

1. **Claves post-cuánticas en el Secure Enclave.** Antes de implementar el almacenamiento de claves hay que confirmar si los algoritmos que pide la especificación pueden guardarse en el Secure Enclave.
2. **Primera función complementaria.** Aún sin decidir.
