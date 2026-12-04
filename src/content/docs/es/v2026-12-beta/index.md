---
title: "Almena ID"
sidebar:
  order: 0
  label: "Introducción"
---

Almena es una plataforma descentralizada y de código abierto, inicialmente de identidad, que permite intercambiar datos mediante credenciales verificables sin que se repliquen en los sistemas de terceros. Su propósito es que sus integrantes trabajen intercambiando la menor cantidad de datos posible, o haciéndolos visibles y usables solo por quien se autorice. Sus principios fundacionales son trazabilidad, anonimato, seguridad y verificar sin exponer el dato.

**Almena ID** es el nombre de la plataforma y de sus especificaciones; "Almena" a secas es su forma corta (Almena Trust, la red de Almena). Las especificaciones forman su estándar público y no contienen código. Las implementaciones se desarrollan aparte. El objetivo de las especificaciones es que cualquier persona pueda construir un componente compatible (un nodo, una wallet o una consola de entidad) leyendo solo estos documentos.

> Estado: propuesta de la v2026-12-beta: completa y abierta a revisión; los valores numéricos son provisionales hasta las pruebas de rendimiento.

## Elementos de la plataforma

| Elemento | Qué es | Especificación |
|---|---|---|
| **Nodo** | El elemento sobre el que vive la red. | [`node/`](node/) |
| **Cliente** | Los elementos que permiten a los usuarios interactuar con la red: la wallet (móvil, para personas) y la consola de entidad (escritorio, para entidades). | [`client/`](client/) |
| **Interfaz nodo–cliente** | El transporte que comparten ambos (buzón y recogida de mensajes) y la interfaz de gestión de la consola de entidad. Es lo único que un lado necesita conocer del otro. | [`interface/`](interface/) |
| **Protocolos** | Los mensajes entre participantes: intercambio, token de autorización, recibos de registro. | [`protocols/`](protocols/) |
| **Criptografía** | Los algoritmos, el cifrado, las firmas y la derivación de claves que usan todos los componentes, incluida la transición a la criptografía poscuántica. | [`cryptography/`](cryptography/) |

Quien implemente un cliente solo necesita leer `framework/`, `cryptography/`, `interface/`, `protocols/` y `client/`. Quien implemente un nodo solo necesita `framework/`, `cryptography/`, `interface/` y `node/` (que incluye el protocolo entre nodos), y además `protocols/` si el nodo se configura como nodo de entidad.

## Estructura del repositorio

```
framework/ Lo común a todo: visión, principios, red, conformidad, glosario, casos de
           uso, registros, modelo de amenazas, incidentes, regulación, ciclo de vida
           de la persona, gobernanza y referencias
interface/ Transporte entre nodo y cliente
protocols/ Mensajes entre participantes (personas y entidades)
cryptography/ Algoritmos, cifrado, firmas e inventario de claves
node/ Especificación del nodo, incluido el protocolo entre nodos
client/ Especificación del cliente
conventions.md Cómo se escriben, versionan y traducen las especificaciones
```

## Por dónde empezar

1. [Visión y alcance](framework/vision.md)
2. [Principios](framework/principles.md)
3. [Glosario](framework/glossary.md)
4. [La red](framework/network.md)
5. [Conformidad y verificación](framework/conformance.md) y su [lista de pruebas](framework/conformance-tests.md)
6. [Casos de uso de referencia](framework/use-cases.md)
7. [Criptografía](cryptography/index.md) y su [inventario de claves](cryptography/keys.md) (anexo informativo)
8. [Registros de identificadores](framework/registries.md)
9. [Modelo de amenazas](framework/threat-model.md) y [compromiso de claves e incidentes](framework/incidents.md)
10. [Fricciones con la regulación](framework/regulation.md)
11. [Ciclo de vida de la persona](framework/person-lifecycle.md)
12. [Gobernanza](framework/governance.md)
13. [Referencias](framework/references.md)
14. [Convenciones](conventions.md)

