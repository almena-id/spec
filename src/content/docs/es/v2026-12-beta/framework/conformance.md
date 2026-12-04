---
title: "Conformidad y verificación de componentes"
sidebar:
  order: 5
---

Cualquiera puede implementar un nodo o una wallet a partir de estas especificaciones. Este documento describe cómo se obtiene confianza en que esos componentes se comportan como deben.

## 1. Implementación frente a instancia

Hay que distinguir dos cosas:

- **Implementación (y versión):** el software, por ejemplo "nodo X, versión 1.4.2". Lo publica un desarrollador.
- **Instancia:** un nodo concreto en ejecución que usa una implementación. Lo opera alguien.

La verificación formal se hace sobre la **implementación y versión**, no sobre cada instancia.

## 2. Capas de verificación

```mermaid title="Tres capas de verificación"
flowchart TB
    subgraph L2["Capa 2: antes de funcionar (voluntaria)"]
        S["Implementación y versión"] --> SU["Suite de conformidad"] --> CC["Credencial de conformidad<br/>(Almena Trust)"]
    end
    subgraph L1["Capa 1: en todo lo que se recibe (siempre)"]
        R["Un nodo recibe datos"] --> V{"¿Hash, firma<br/>y formato válidos?"}
        V -- "sí" --> A["Los acepta"]
        V -- "no" --> X["Los rechaza"]
    end
    subgraph L3["Capa 3: mientras funciona (entre nodos)"]
        N1["Nodo"]:::base -- "vigila reloj, custodia,<br/>recursos y función" --> N2["Vecino"]:::base
        N2 -- "incumple, con prueba" --> E["Evidencia firmada"] --> K["Se anota; si se repite,<br/>exclusión por un tiempo creciente"]
    end
```

### Capa 1. Cada nodo valida todo lo que recibe

Un nodo MUST verificar todo lo que recibe de otros nodos o de wallets (firmas, formatos, hashes, encadenamiento de registros, vinculaciones) y MUST rechazar lo que no sea válido. Ningún nodo da por buena información solo porque venga de otro nodo. Esta capa no depende de nadie y es la base de todo lo demás.

### Capa 2. Suite de conformidad y credencial de conformidad

- Almena publica una **suite de pruebas de conformidad**, abierta, para nodos y para clientes (wallets y consolas de entidad). Sus pruebas están en [pruebas de conformidad](conformance-tests.md).
- El **desarrollador** de una implementación puede solicitar a **Almena Trust** (que, como cualquier emisor, usa las herramientas comunes de emisión) una **credencial de conformidad** sobre una implementación y versión concretas, tras superar la suite.
- Aplica a implementaciones de **nodo**, de **wallet** y de **consola de entidad**.
- Es voluntaria para el desarrollador, pero da confianza a quien elige usar esa implementación.

> **Límite.** La credencial de conformidad prueba que una implementación y versión superó la suite. **No prueba qué software ejecuta realmente un nodo concreto**: un operador puede declarar una implementación certificada y ejecutar otra. Eso lo cubre la capa 3.

### Capa 3. Vigilancia entre nodos en ejecución

Los nodos se vigilan entre sí mientras funcionan, al menos en lo que más afecta a la red:

- **Custodia:** que un custodio conserva realmente lo que tiene asignado.
- **Reloj:** que su hora no se desvía de la del resto de la red.
- **Recursos:** que los recursos que un nodo dice aportar (disponibilidad, ancho de banda, disco) son reales. Estas mediciones sirven para detectar incumplimientos y elegir bien donde hay elección (relays, gateways), y serían la base de unas recompensas futuras ([la red, 9](network.md)).

Cuando un nodo detecta un incumplimiento que otros pueden comprobar (una respuesta falsa a un reto de almacenamiento, o dos mensajes firmados que se contradicen), genera una **evidencia firmada**. Lo que solo observa él (falta de respuesta, disponibilidad, reloj) no es una evidencia: solo afecta a sus propias elecciones, y si un custodio no responde, guarda su propia copia del dato ([la red, 9](network.md)). Las consecuencias están en la sección 3.

### Clientes: sin control en ejecución

Las wallets y las consolas de entidad no se vigilan. La wallet es la herramienta que cada persona elige usar, y la consola la que eligen los gestores de cada entidad; esa elección delimita el problema: si un cliente es malo, afecta a quien lo eligió. La credencial de conformidad de la capa 2 está disponible para que los desarrolladores de clientes den confianza a sus usuarios, pero no es obligatoria. La capa 1 protege a la red frente a lo que envíe cualquier wallet.

## 3. Decisiones de la v2026-12-beta

1. **Consecuencias de una evidencia de incumplimiento (capa 3).** Primero se anota. Si se repite, el nodo queda excluido de custodia y mediación durante un tiempo que crece con cada reincidencia ([la red, 8.1](network.md)). Nadie decide: cada nodo aplica la misma regla sobre evidencias públicas y firmadas que cualquiera puede comprobar.
2. **Implementación y versión de un nodo.** El nodo las indica en su ficha del directorio. Es solo **informativo**, porque no se puede comprobar; lo que cuenta es su comportamiento, que vigilan sus vecinos.
3. **Vigencia de una credencial de conformidad.** Va ligada a una versión concreta de la implementación y a una versión de la especificación. Se **revoca** si aparece un fallo grave en esa versión, y **caduca** cuando esa versión de la especificación deja de estar soportada.
4. **Preferir, no rechazar.** En la v2026-12-beta un nodo SHOULD preferir, donde puede elegir (relays, gateways), a los nodos cuya ficha declara una implementación y versión con credencial de conformidad (solo es una declaración, punto 2), pero MUST NOT rechazar a los demás, para mantener la red abierta. Los mediadores se asignan al azar y los custodios son siempre los k más cercanos ([la red, 4](network.md)). Se podrá endurecer más adelante.

## 4. Preguntas abiertas

Ninguna por ahora.
