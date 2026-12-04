---
title: "Plataforma Almena ID"
description: "Nuestra implementación de la especificación Almena ID: componentes, estado y cómo se relacionan."
sidebar:
  order: 0
  label: "Visión general"
---

La **plataforma Almena ID** es nuestra propia implementación de la [especificación Almena ID](/es/latest/). Estas páginas documentan cómo está construida y qué decisiones toma. No definen nada: los requisitos, protocolos, formatos y parámetros solo están en la especificación y, cuando ambas difieren, prevalece la especificación. Como cualquier otra implementación, la plataforma no tiene ningún privilegio frente a las demás ([visión](/es/latest/framework/vision/)).

## Componentes

| Componente | Identificador | Papel en la especificación | Plataformas | Estado |
|---|---|---|---|---|
| [Nodo](node/) | `id.almena.node` | Nodo | macOS 27, Apple Silicon | Desarrollo inicial |
| [Wallet](wallet/) | `id.almena.wallet` | Cliente, papel de wallet | iOS 27, macOS 27 (Apple Silicon) | Desarrollo inicial |

La **consola de entidad**, el otro cliente que define la especificación, todavía no tiene implementación.

## Versión objetivo

Todos los componentes fijan la **v2026-12-beta** de la especificación. No siguen `latest` automáticamente: pasar a una versión más reciente es un cambio deliberado, revisado frente a cada decisión de implementación.

## Cómo se relacionan los componentes

La wallet y el nodo solo se conocen a través de la [interfaz nodo–cliente](/es/v2026-12-beta/interface/): la wallet tiene sus buzones en Mediator Nodes y lee la red mediante las rutas `/1.0/…` de cualquier nodo. Ningún componente depende de que el otro sea nuestro: nuestra wallet funciona con cualquier nodo conforme, y nuestro nodo atiende a cualquier cliente conforme.

## Reglas comunes

- **Idiomas.** El inglés es el idioma por defecto y el español el segundo. Todo texto que se muestra a un usuario pasa por una capa de traducción. El código, los identificadores, los comentarios, los registros y los mensajes de protocolo están en inglés y nunca se traducen.
- **Conformidad.** Cada requisito implementado está cubierto por pruebas que enlazan a la sección de la especificación que comprueban. Cada componente aspira a superar la suite pública de conformidad y, cuando sea estable, a pedir una credencial de conformidad ([conformidad](/es/v2026-12-beta/framework/conformance/)).
- **Primero Apple.** Los primeros objetivos son las plataformas de Apple en su última versión mayor, solo Apple Silicon. El código se mantiene portable para que puedan seguir otras plataformas.
- **Licencia.** Apache License 2.0.
