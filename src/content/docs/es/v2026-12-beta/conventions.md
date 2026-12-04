---
title: "Convenciones"
sidebar:
  order: 99
---

Reglas para escribir y mantener las especificaciones de Almena.

## 1. Idioma

- La versión canónica de cada especificación será el **inglés**, con traducción al **español**.
- **Fase actual:** las especificaciones se redactaron primero en español. La versión en inglés se generó a partir de la española y desde entonces es la de referencia. Si las dos difieren, prevalece la inglesa.
- Cada idioma tiene su propia carpeta, con los mismos nombres de fichero: `src/content/docs/v2026-12-beta/framework/vision.md` (inglés) y `src/content/docs/es/v2026-12-beta/framework/vision.md` (español).
- Los nombres de carpetas y ficheros van **siempre en inglés**, aunque el contenido esté en español.

## 2. Lenguaje normativo

Las especificaciones usan las palabras clave de [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) y [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174), escritas en mayúsculas y en inglés para que no haya ambigüedad en ninguna de las dos versiones:

| Palabra clave | Significado |
|---|---|
| **MUST** / **MUST NOT** | Obligatorio. Una implementación que no lo cumpla no es conforme. |
| **SHOULD** / **SHOULD NOT** | Recomendado. Solo puede ignorarse con un motivo justificado y entendiendo las consecuencias. |
| **MAY** | Opcional. |

Solo tienen valor normativo cuando aparecen en mayúsculas. El resto del texto es explicativo.

## 3. Tipos de documento

| Tipo | Para qué sirve | ¿Normativo? |
|---|---|---|
| **Marco** | Lo que hay en `framework/`: visión, principios, red, conformidad, glosario, casos de uso. | Solo sus requisitos transversales escritos con MUST, MUST NOT, SHOULD o MAY, que aplican a todos los componentes. El resto es explicativo. |
| **Especificación** | Lo que una implementación debe hacer para ser conforme. | Sí |
| **Nota** | Justificaciones, alternativas descartadas, ejemplos. | No |

## 4. Estado

Los documentos no llevan cabecera propia: su estado y su versión son los de la versión de la especificación a la que pertenecen (4.1). Una versión de la especificación está en uno de estos estados:

- **borrador:** en construcción, puede cambiar por completo.
- **propuesta:** completa y abierta a revisión.
- **estable:** se puede implementar. Los cambios incompatibles requieren una versión nueva.
- **obsoleta:** sustituida por una versión posterior, que se enlaza.

### 4.1. Versiones de la especificación

- La especificación en su conjunto se publica en **versiones con el año y el mes** de publicación: `vAAAA-MM`. No todos los meses hay versión.
- Mientras una versión es todavía un borrador abierto a cambios lleva el sufijo **`-beta`**: `vAAAA-MM-beta`, por ejemplo `v2026-12-beta`. Una versión beta puede cambiar sin aviso; pierde el sufijo cuando se cierra.
- Cada versión es un conjunto completo y cerrado de documentos. Una versión nueva copia la anterior y cambia lo necesario; las versiones anteriores siguen publicadas.
- **`latest`** apunta siempre a la versión más reciente.
- La versión anterior se mantiene al menos 12 meses después de publicarse una nueva ([gobernanza, 2](framework/governance.md)).

## 5. Independencia entre nodo y cliente

- Un documento de `client/` MUST NOT depender de un documento de `node/`, y viceversa.
- Todo lo que ambos necesiten compartir va en `framework/` (requisitos transversales), `cryptography/` (algoritmos y claves), `interface/` (transporte nodo–cliente) o `protocols/` (mensajes entre participantes).
- El protocolo entre nodos va en `node/`, porque solo lo implementan nodos.
- Si al escribir una especificación hace falta referirse al otro lado, es señal de que falta algo en `interface/` o en `protocols/`.

## 5.1. Especificación frente a implementación

- La especificación dice **qué** debe hacer un componente conforme. Cómo se construye, despliega u opera es implementación.
- Este repositorio contiene solo la especificación. Las ideas y decisiones de implementación (tecnología, plataformas, despliegue, el nombre de una implementación concreta) no van aquí: pertenecen al proyecto de cada implementación.
- Si una idea de implementación se convierte en requisito, se escribe en la especificación como requisito, independiente de cualquier implementación.

## 6. Fechas, horas e idioma de los protocolos

- Toda marca de tiempo en un mensaje, registro o ejemplo MUST seguir [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339) en UTC con el sufijo `Z`, por ejemplo `2026-11-27T12:39:38Z`. No se usan desplazamientos horarios ni horas locales. La excepción son los campos que define un estándar externo, que conservan su formato: `created_time` y `expires_time` de DIDComm e `iat`, `exp` y `nbf` de JWT son segundos desde 1970 UTC, igual que el parámetro `exp` de los enlaces profundos ([registros, 7](framework/registries.md)) y el `created_time` de los mensajes entre nodos, cuya cabecera copia a propósito la de DIDComm ([nodo, 6](node/index.md)).
- Todo **código** (nombres de campos, tipos de mensaje, tipos de credencial, códigos de error, estados) va en **inglés**. Los **valores** de los datos (por ejemplo, el nombre de una persona) no se traducen nunca. La traducción es responsabilidad exclusiva de la capa de presentación de cada aplicación y no se especifica en los protocolos.
- Cuando una especificación necesite referirse a un idioma, usará etiquetas [BCP 47](https://www.rfc-editor.org/info/bcp47) (por ejemplo `en`, `es`, `pt-BR`).

## 7. Formato

- Markdown, una frase o idea por párrafo corto.
- Los términos definidos en el [glosario](framework/glossary.md) se escriben en *cursiva* la primera vez que aparecen en un documento.
- Las preguntas sin resolver se recogen al final de cada documento en una sección **Preguntas abiertas**.

## 8. Diagramas

- Los diagramas se escriben en Mermaid dentro del Markdown, para que se revisen y se traduzcan como el texto.
- Cada tipo de recurso tiene siempre el mismo color, la misma forma y el mismo icono, en todos los diagramas y en los dos idiomas. Cada diagrama lleva una leyenda con los tipos que muestra.
- Un diagrama nuevo marca cada recurso con su tipo: en un diagrama de flujo, con la forma del nodo y `:::tipo`; en un diagrama de secuencia, con un comentario `%% kinds: W=wallet E=entity`, y una persona es un `actor`.
- Un diagrama demasiado ancho para leerse se divide o se dibuja en vertical.

```mermaid title="Tipos de recurso en los diagramas"
flowchart TB
    subgraph persons["Personas"]
        P(["Persona"]):::person
        W("Wallet"):::wallet
    end
    subgraph entities["Entidades"]
        C[["Consola de entidad"]]:::console ~~~ E["Nodo de entidad"]:::entity
        S[("Almacén de entidad")]:::store ~~~ T["Almena Trust"]:::trust
    end
    subgraph network["Nodos de la red"]
        B["Nodo base"]:::base ~~~ U["Push Node"]:::push
        M["Mediator Node"]:::mediator ~~~ R["Relay Node"]:::relay
        A["Archive Node"]:::archive ~~~ N["Red Almena"]:::network
    end
    persons ~~~ entities ~~~ network
```
