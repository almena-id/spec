---
title: "Gobernanza"
sidebar:
  order: 13
---

Quién decide sobre la especificación, Almena Trust y la suite de conformidad, y cómo. En v2026-12-beta la gobernanza es sencilla a propósito; es un punto central aceptado por sencillez, y cada sección indica su vía de salida (P4).

## 1. Quién decide la especificación

1. **De momento, el proyecto Almena**, a través de su responsable, con la especificación en un repositorio público.
2. **Cualquiera puede proponer** un cambio, abriendo una incidencia o una petición de cambio en el repositorio.
3. Las propuestas se **debaten en abierto**, y cada decisión queda escrita con su motivo.
4. **Vía de salida.** Cuando haya varias implementaciones independientes y entidades activas, las decisiones pasan a un comité o una fundación con representación de implementadores, entidades y operadores de nodos.

## 2. Cómo cambia la especificación

1. Las versiones se llaman `vYYYY-MM`, y una versión publicada no se modifica ([convenciones, 4.1](../conventions.md)).
2. Los identificadores no se reutilizan nunca ([registros, 1](registries.md)).
3. **Mantenimiento.** Cada versión indica hasta cuándo se mantiene la anterior, **al menos 12 meses** después de publicarse la nueva, para que wallets y nodos tengan tiempo de actualizarse.

## 3. Licencia

1. La especificación y todo lo que contiene su repositorio (texto y código) se publican bajo la **Apache License 2.0**.
2. Cualquiera puede implementarla **sin pedir permiso** y sin pagar nada.

## 4. Almena Trust

1. La opera el proyecto Almena como **una entidad más**, con sus propios gestores y aprobación conjunta de varios (M de N).
2. Sus **criterios** para verificar una entidad son públicos y versionados.
3. Cada revocación de una credencial de identidad se puede **justificar** con esos criterios.
4. **Vía de salida.** Otras entidades verificadoras, reconocidas desde Almena Trust, como ya prevé la [visión](vision.md).

## 5. Suite de conformidad

La mantiene el proyecto Almena, es abierta, y sus cambios siguen las mismas versiones que la especificación ([pruebas de conformidad](conformance-tests.md)).

## 6. Preguntas abiertas

Ninguna por ahora.
