---
title: "Compromiso de claves e incidentes"
sidebar:
  order: 10
---

Qué hace cada participante cuando una clave, un nodo o un dispositivo se compromete o se pierde. Completa el [modelo de amenazas](threat-model.md) (T-10, T-11 y T-15).

## 1. Principios

1. **Cada uno es responsable de lo suyo (P10).** Una entidad que sufre un incidente decide, a través de sus gestores, qué revoca, a quién desactiva y a quién avisa. La red ofrece las herramientas; no decide por la entidad.
2. **Los gestores son el ancla.** Las claves de uso diario (emisión, registro, cifrado) nunca controlan una entidad. Su control está en las claves de rotación de los gestores, en sus wallets. Por eso un incidente de una entidad se contiene con un **evento del KEL firmado por los gestores**: una versión nueva de su configuración para las claves de uso diario ([la red, 6.4.2](network.md)), o una rotación para las claves de los gestores ([cliente](../client/index.md)).
3. **Lo firmado sigue valiendo.** Quitar una clave solo actúa de ahí en adelante. Lo que la entidad firmó antes (credenciales, registros) sigue siendo verificable con su KEL y su configuración y sigue siendo válido hasta que la propia entidad lo revoque o lo anule.
4. **La persona no tiene que entender el incidente.** Su wallet hace lo necesario y solo le cuenta lo que cambia para ella.

**De un vistazo.**

| Incidente | Quién actúa | Primer paso | Sección |
|---|---|---|---|
| Nodo de entidad o claves de uso diario comprometidos | Los gestores de la entidad | Configuración nueva sin esas claves | 2 |
| Dispositivo de un gestor perdido o robado | Los demás gestores | Decidir si quitan su clave | 3 |
| Teléfono de una persona perdido o robado | La persona | Recuperar en un dispositivo nuevo y pedir copias nuevas | 4 |
| Semilla de una persona expuesta, o su teléfono pudo desbloquearse | La persona | Empezar de nuevo con una semilla nueva y cerrar las relaciones antiguas con `revoke` | 4 |
| Otro nodo o Almena Trust | Su operador, o Almena Trust como entidad | Rotar su clave | 5 |

## 2. Nodo de entidad o claves de uso diario comprometidos

Se aplica cuando un nodo de entidad, o el almacenamiento protegido donde guarda las claves de emisión, de registro o de cifrado, cae en manos ajenas, o hay una sospecha razonable de ello.

1. **Contener.** Los gestores vinculan un nodo de entidad nuevo, o usan otro ya vinculado, y firman desde sus wallets, con el umbral M de N, una **versión nueva de la configuración** que quita el nodo comprometido y sus claves y añade las claves del nodo nuevo ([la red, 6.4.2](network.md); [cliente, recuperación de una entidad](../client/index.md)). Desde entonces, esas claves no pueden firmar nada nuevo.
2. **Decidir qué revocar.** Los gestores deciden si revocan credenciales concretas (por ejemplo, las emitidas mientras duró el compromiso) con la revocación habitual, y si desactivan a un gestor afectado. Es decisión y responsabilidad de la entidad.
3. **Reemitir, si la entidad lo decide.** Si quiere que los titulares tengan copias firmadas con las claves nuevas, envía a cada uno un mensaje **`incident-notice`**. Al recibirlo, la wallet pide copias nuevas con un `refill` por cada credencial indicada, sin que la persona tenga que hacer nada; las copias nuevas mantienen el mismo estado y el mismo registro ([protocolos](../protocols/index.md)). Un titular entidad (por ejemplo, un comercio con un token) hace lo mismo con `token-renew`. La entidad lo pide al publicar el aviso (`reissue`, [interfaz, 10.3](../interface/index.md)): cuando la red tiene el aviso, su nodo envía el mensaje a cada titular de lo que está en vigor y se firmó con las claves comprometidas.
4. **Registros.** Si la entidad encuentra registros que no escribió ella, los **anula** con `record.voided` ([la red, 7.3](network.md)).
5. **Avisar.** La entidad MAY publicar un **aviso de incidente** (sección 6), que la wallet muestra a las personas que tienen relación con ella. Si el almacén de la entidad quedó expuesto, avisar a los afectados y a las autoridades es responsabilidad de la entidad, según la ley que le aplique.

```mermaid title="Respuesta de una entidad a un nodo o una clave comprometidos"
flowchart TB
    A["Compromiso detectado o sospechado"] --> B["Los gestores aprueban (M de N) una configuración sin el nodo ni sus claves"]
    B --> C["Esas claves no firman nada nuevo; lo que firmaron antes sigue valiendo"]
    subgraph decide["La entidad decide cada medida (P10)"]
    D["¿Revocar credenciales concretas?"] -- "sí" --> D1["Revocación habitual"]
    E["¿Dar copias nuevas a los titulares?"] -- "sí" --> E1["incident-notice: cada wallet pide refill"]
    F["¿Registros que no escribió?"] -- "sí" --> F1["record.voided"]
    G["¿Avisar?"] -- "sí" --> G1["Aviso de incidente en la red, que las wallets muestran"]
    end
    C --> D & E & F & G
```

## 3. Dispositivo de un gestor perdido o robado

1. El dispositivo pide biometría o PIN antes de firmar, y las claves no salen de su chip, así que un ladrón no puede usarlo sin más.
2. Los demás gestores deciden si **quitan su clave** con una rotación y **revocan** la credencial de gestor de ese dispositivo ([cliente, claves de gestor](../client/index.md)). Si lo hacen, las sesiones de consola abiertas con él terminan. Si sin ese dispositivo no llegan al umbral, por ejemplo porque la entidad tiene un solo gestor, usan la **clave de respaldo**.
3. Se vuelve a añadir al gestor cuando tenga un dispositivo nuevo: lo hacen los demás, o la propia recuperación si se usó la clave de respaldo.
4. **Umbral alcanzado por un atacante.** Si alguien consigue claves suficientes para alcanzar el umbral, controla la entidad. La clave de respaldo permite a los gestores legítimos rotar antes, y esa rotación anula además lo que el atacante firmó con las claves vigentes (recuperación de KERI). Si el atacante rota primero, KERI no permite deshacerlo: la entidad ha perdido el control, Almena Trust revoca su credencial de identidad y la entidad tiene que crear una identidad nueva.
5. **Hoja de respaldo perdida o robada.** Los gestores la sustituyen por una hoja nueva con una rotación, y si pudo ser robada, en el acto ([cliente, claves de gestor](../client/index.md)).

## 4. Teléfono de una persona perdido o robado

1. Las claves están protegidas por el chip y por biometría o PIN ([cliente](../client/index.md)).
2. Recupera en un dispositivo nuevo con la sincronización de la plataforma o su kit de recuperación, y la wallet pide a cada emisor **copias nuevas** de sus credenciales. Las copias del teléfono perdido no se pueden presentar sin sus claves de titular.
3. **Semilla expuesta.** Si la persona cree que alguien ha obtenido su semilla, o que el teléfono perdido pudo desbloquearse, la wallet MUST permitirle empezar de nuevo con una **semilla nueva** y pasar a ella sus relaciones, una a una, cerrando las antiguas con `revoke` e iniciando otras nuevas ([protocolos](../protocols/index.md)). Eso cambia los identificadores con cada entidad, y cada emisor revoca lo que emitió en la relación antigua, así que las copias en manos de otro dejan de valer.

## 5. Otros nodos y Almena Trust

1. **Un nodo que no es de entidad.** Su operador rota su clave; el AID se mantiene. Si perdió el control, empieza una identidad nueva. Nadie más tiene que hacer nada, porque todo lo que sirve un nodo se verifica por hash y firma (conformidad, capa 1).
2. **Almena Trust.** Es una entidad como cualquier otra: resuelve su incidente con su propia rotación y decide, como cualquier entidad, si revoca o reemite credenciales de identidad.

## 6. Aviso de incidente

Dato opcional de la red de tipo `urn:almena:data:incident:1` ([registros, 6](registries.md)), firmado por la entidad con una clave vigente tras el cambio:

1. La entidad (did:keri) y el número de orden del evento del KEL que resuelve el incidente (el sello de la configuración nueva o la rotación).
2. Las claves comprometidas (sus identificadores en la configuración o en el KEL).
3. El **inicio estimado** del compromiso (UTC), si la entidad lo conoce.
4. Un texto para las personas, traducido con etiquetas BCP 47, que la wallet les muestra.

Su formato está en [la red, 6.4.3](network.md). Se publica en la red como dato localizado por su hash, que queda ahí, y la entidad MUST añadir ese hash a la lista `incidents` de su entrada del directorio ([la red, 1.1.1](network.md)), de la que MUST NOT quitarlo. Un verificador MAY leer esa lista cuando verifica algo firmado con una clave que un aviso da como comprometida, y tener en cuenta el inicio estimado del compromiso.

El mensaje **`incident-notice`** (entidad → titular) lleva el hash del aviso de incidente y lo que la entidad quiere reemitir para ese titular: emisiones para una persona, tokens para un titular entidad ([protocolos](../protocols/index.md)). La wallet además lee la lista `incidents` de las entidades con las que la persona tiene relación y le muestra cada aviso publicado desde que empezó la relación, haya llegado o no un mensaje.

## 7. Preguntas abiertas

Ninguna por ahora.
