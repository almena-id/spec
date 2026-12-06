---
title: "Ciclo de vida de la persona"
sidebar:
  order: 12
---

Qué ocurre cuando una persona se da de baja de Almena, cuando es menor, cuando alguien actúa en su nombre y cuando fallece. La regla es la misma en todos los casos: **ningún mecanismo nuevo**, y cada entidad decide lo que es suyo (P10).

## 1. Baja

1. No hay **ninguna cuenta central** que borrar: lo que la persona tiene en Almena es su wallet y sus relaciones.
2. La wallet MUST permitir a la persona **cerrar todas sus relaciones de una vez**. Envía un `close` a cada entidad, con `erase` si la persona pide la supresión de sus datos, y cada entidad registra `relationship.ended` ([protocolos](../protocols/index.md)).
3. Después la wallet borra la semilla, las credenciales y las **sales** de los recibos. Sin las sales, los registros de la persona en la red quedan anónimos ([la red, 7.4](network.md)).
4. Lo que cada entidad deba conservar por ley es responsabilidad suya.
5. **Cerrar sesión en un dispositivo no es irse.** No cierra ninguna relación ni borra nada de lo que guarda la sincronización ([cliente, Cambio de dispositivo, 7](../client/index.md)).

## 2. Menores

1. La red no hace nada especial con los menores. Un menor MAY tener su propia wallet si su plataforma y la ley que le aplica lo permiten.
2. La edad se prueba con una credencial, preferiblemente un predicado como `age_over_NN` ([registros, 4](registries.md)), para no revelar la fecha de nacimiento (F4).
3. Si una entidad atiende a menores, y en qué condiciones, lo decide la entidad.

## 3. Actuar en nombre de otro (representación)

Cubre a padres o tutores de un menor, tutores legales y apoderados.

1. **Nadie usa las claves de otro.** El representante actúa con **su propia wallet** y sus propias relaciones.
2. **Credencial de representación.** Quien tiene autoridad para ello (por ejemplo, un notario, un juzgado, un registro civil o la propia entidad) emite al representante una credencial de tipo `urn:almena:vct:representation:1` ([registros, 3](registries.md)). Indica:
   1. **A quién representa**, con los datos que el emisor considere necesarios (por ejemplo, nombre y documento de identidad).
   2. **Para qué**: el alcance, en texto, y opcionalmente las entidades o los tipos de credencial que cubre.
   3. **Hasta cuándo**, si tiene caducidad, y su referencia de revocación, como cualquier credencial.
3. **Uso.** Cuando el formulario de una entidad lo pide, el representante presenta esa credencial en el intercambio normal. La entidad decide si la acepta y para qué.
4. **La persona representada** no necesita wallet. Si la tiene, sus relaciones son suyas y no se comparten con el representante.
5. **Fin.** El emisor revoca la credencial cuando termina la representación (por ejemplo, cuando el menor alcanza la mayoría de edad o se retira el poder).

```mermaid title="Actuar en nombre de otro"
sequenceDiagram
    %% kinds: W=wallet A=entity E=entity
    actor R as Representante
    participant W as Wallet del representante
    participant A as Autoridad (notario, juzgado, registro…)
    participant E as Entidad
    A->>W: issue: credencial de representación (a quién, para qué, hasta cuándo)
    Note over R,E: Más tarde, ante una entidad
    E->>W: presentation-request (el formulario pide representación)
    W->>R: Muestra qué se compartirá
    R->>W: Aprueba
    W->>E: request con la credencial de representación
    E->>E: La comprueba y decide si la acepta y para qué
    E->>W: result (+ recibos)
    Note over A,W: Cuando termina la representación, la autoridad revoca la credencial
```

## 4. Fallecimiento

1. La red no hace nada: **los herederos no reciben claves** ni acceso a la wallet.
2. Cada entidad revoca lo que le corresponda cuando se le comunique por las vías legales, y actúa según su ley.
3. Las credenciales quedan en un teléfono bloqueado y no se pueden presentar sin la biometría o el PIN del titular. Los registros siguen siendo anónimos para quien no tenga la sal.
4. Si los herederos necesitan actuar ante una entidad, lo hacen como representantes (sección 3), con la credencial que emita quien tenga autoridad.

## 5. Preguntas abiertas

Ninguna por ahora.
