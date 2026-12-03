---
title: "Compromiso de claves e incidentes"
sidebar:
  order: 10
---

Qué hace cada participante cuando una clave, un nodo o un dispositivo se compromete o se pierde. Completa el [modelo de amenazas](threat-model.md) (T-10, T-11 y T-15).

## 1. Principios

1. **Cada uno es responsable de lo suyo (P10).** Una entidad que sufre un incidente decide, a través de sus gestores, qué revoca, a quién desactiva y a quién avisa. La red ofrece las herramientas; no decide por la entidad.
2. **Los gestores son el ancla.** Las claves de uso diario (emisión, registro, cifrado) nunca controlan una entidad. Su control está en las claves de rotación de los gestores, en sus wallets. Por eso un incidente de una entidad se contiene con una **rotación KERI firmada por los gestores** ([cliente](../client/index.md)).
3. **Lo firmado sigue valiendo.** Una rotación quita claves de ahí en adelante. Lo que la entidad firmó antes (credenciales, registros) sigue siendo verificable con su KEL y sigue siendo válido hasta que la propia entidad lo revoque o lo anule.
4. **La persona no tiene que entender el incidente.** Su wallet hace lo necesario y solo le cuenta lo que cambia para ella.

**De un vistazo.**

| Incidente | Quién actúa | Primer paso | Sección |
|---|---|---|---|
| Nodo de entidad o claves de uso diario comprometidos | Los gestores de la entidad | Rotación que quita esas claves | 2 |
| Dispositivo de un gestor perdido o robado | Los demás gestores | Decidir si quitan su clave | 3 |
| Teléfono de una persona perdido o robado | La persona | Revocar la clave de dispositivo desde otro dispositivo | 4 |
| Semilla de una persona expuesta | La persona | Crear un perfil nuevo | 4 |
| Otro nodo o Almena Trust | Su operador, o Almena Trust como entidad | Rotar su clave | 5 |

## 2. Nodo de entidad o claves de uso diario comprometidos

Se aplica cuando un nodo de entidad, o el almacenamiento protegido donde guarda las claves de emisión, de registro o de cifrado, cae en manos ajenas, o hay una sospecha razonable de ello.

1. **Contener.** Los gestores vinculan un nodo de entidad nuevo, o usan otro ya vinculado, y firman desde sus wallets, con el umbral M de N, una **rotación** que quita el nodo comprometido y sus claves y autoriza las claves del nodo nuevo ([cliente, recuperación de una entidad](../client/index.md)). Desde entonces, esas claves no pueden firmar nada nuevo.
2. **Decidir qué revocar.** Los gestores deciden si revocan credenciales concretas (por ejemplo, las emitidas mientras duró el compromiso) con la revocación habitual, y si desactivan a un gestor afectado. Es decisión y responsabilidad de la entidad.
3. **Reemitir, si la entidad lo decide.** Si quiere que los titulares tengan copias firmadas con las claves nuevas, envía a cada uno un mensaje **`incident-notice`**. Al recibirlo, la wallet pide copias nuevas con un `refill` por cada credencial indicada, sin que la persona tenga que hacer nada; las copias nuevas mantienen el mismo estado y el mismo registro ([protocolos](../protocols/index.md)). Un titular entidad (por ejemplo, un comercio con un token) hace lo mismo con `token-renew`.
4. **Registros.** Si la entidad encuentra registros que no escribió ella, los **anula** con `record.voided` ([la red, 7.3](network.md)).
5. **Avisar.** La entidad MAY publicar un **aviso de incidente** (sección 6), que la wallet muestra a las personas que tienen relación con ella. Si el almacén de la entidad quedó expuesto, avisar a los afectados y a las autoridades es responsabilidad de la entidad, según la ley que le aplique.

```mermaid title="Respuesta de una entidad a un nodo o una clave comprometidos"
flowchart TB
    A["Compromiso detectado o sospechado"] --> B["Los gestores firman una rotación (M de N) que quita el nodo y sus claves"]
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
2. Los demás gestores deciden si **quitan su clave** con una rotación y **revocan** la credencial de gestor de ese dispositivo ([cliente, claves de gestor](../client/index.md)). Si lo hacen, las sesiones de consola abiertas con él terminan.
3. Si el gestor tiene otro dispositivo, conserva su voto con él. Si no, los demás lo vuelven a añadir cuando tenga uno nuevo.
4. **Umbral alcanzado por un atacante.** Si alguien consigue claves suficientes para alcanzar el umbral, controla la entidad. La clave de respaldo fuera de línea (SHOULD, [cliente](../client/index.md)) existe precisamente para que los gestores legítimos puedan rotar antes. Si la entidad ha perdido el control, Almena Trust revoca su credencial de identidad y la entidad tiene que crear una identidad nueva.

## 4. Teléfono de una persona perdido o robado

1. Las claves están protegidas por el chip y por biometría o PIN ([cliente](../client/index.md)).
2. Desde otro dispositivo, la persona **revoca la clave de dispositivo** del perdido, para que ya no pueda usarse.
3. Si no tiene otro dispositivo, recupera con sus guardianes o con su kit de recuperación, y la wallet pide a cada emisor **copias nuevas** de sus credenciales. Las copias del teléfono perdido no se pueden presentar sin sus claves de titular.
4. **Semilla expuesta.** Si la persona cree que alguien ha obtenido su semilla, la wallet MUST permitirle crear un **perfil nuevo** y pasar a él sus relaciones, una a una, cerrando las antiguas e iniciando otras nuevas. Eso cambia los identificadores con cada entidad.

## 5. Otros nodos y Almena Trust

1. **Un nodo que no es de entidad.** Su operador rota su clave; el AID se mantiene. Si perdió el control, empieza una identidad nueva. Nadie más tiene que hacer nada, porque todo lo que sirve un nodo se verifica por hash y firma (conformidad, capa 1).
2. **Almena Trust.** Es una entidad como cualquier otra: resuelve su incidente con su propia rotación y decide, como cualquier entidad, si revoca o reemite credenciales de identidad.

## 6. Aviso de incidente

Dato opcional de la red de tipo `urn:almena:data:incident:1` ([registros, 6](registries.md)), firmado por la entidad con una clave vigente tras la rotación:

1. La entidad (did:keri) y el número de orden del evento de rotación del KEL que resuelve el incidente.
2. Las claves comprometidas (sus identificadores en el KEL).
3. El **inicio estimado** del compromiso (UTC), si la entidad lo conoce.
4. Un texto para las personas, traducido con etiquetas BCP 47, que la wallet les muestra.

Se publica en la entrada del directorio de la entidad y queda en la red.

El mensaje **`incident-notice`** (entidad → titular) lleva la referencia al aviso de incidente y la lista de emisiones que la entidad quiere reemitir para ese titular.

## 7. Preguntas abiertas

Ninguna por ahora.
