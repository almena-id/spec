---
title: "Wallet"
description: "La wallet de Almena ID para iPhone y Mac."
sidebar:
  order: 2
---

La wallet de Almena ID (`id.almena.wallet`) implementa la especificación del cliente en su papel de wallet ([cliente](/es/v2026-12-beta/client/)), v2026-12-beta.

> **Estado:** desarrollo inicial, antes de la primera versión. La aplicación es todavía la plantilla inicial; las funciones de la wallet llegan a medida que avanza la implementación de la especificación.

## Stack

- **Tauri 2** para ambos objetivos, con el backend en Rust.
- Frontend en **React 19 + TypeScript**, construido con Vite, dependencias con pnpm.
- Las funciones de plataforma que Tauri no cubre son **plugins nativos en Swift** detrás de una interfaz de Rust.

## Plataformas

| Plataforma | Versión mínima | Arquitectura | Dispositivos |
|---|---|---|---|
| iOS | iOS 27 | arm64 | iPhone |
| macOS | macOS 27 | Solo Apple Silicon (arm64) | Mac con chip de la serie M |

Android, los diseños específicos de iPadOS, Windows, Linux y la web quedan fuera por ahora. El código no debe impedirlos.

## Capacidades de plataforma en Apple

La especificación enumera capacidades genéricas de plataforma ([cliente, "Capacidades de la plataforma"](/es/v2026-12-beta/client/)). Las implementamos con:

| Capacidad | Tecnología de Apple |
|---|---|
| Almacén de claves por hardware | Secure Enclave, a través del Llavero y CryptoKit |
| Verificación local del usuario | LocalAuthentication: Face ID / Touch ID, con el código del dispositivo como alternativa |
| Sincronización cifrada de extremo a extremo | Llavero de iCloud |
| Notificaciones push del sistema | APNs |
| Comunicación por proximidad | Network framework / Multipeer Connectivity |
| Cámara | AVFoundation |

Antes de usar cualquier servicio de Apple, se comprueba frente a lo que la especificación permite sobre el acceso del proveedor de la plataforma a los datos.

## Idiomas

La wallet sigue el idioma del sistema y, si no, usa el inglés. Los formularios y los datos de las entidades se traducen como definen los [protocolos](/es/v2026-12-beta/protocols/).

## Desviaciones y decisiones abiertas

1. **La wallet en macOS.** La especificación del cliente sitúa la wallet en dispositivos móviles. Nosotros también apuntamos a macOS en Apple Silicon, tratando un Mac como un dispositivo más de la persona, con los mismos requisitos que un teléfono.
2. **Claves post-cuánticas en el Secure Enclave.** Antes de implementar el almacenamiento de claves hay que confirmar si los algoritmos que pide la especificación pueden guardarse en el Secure Enclave.
