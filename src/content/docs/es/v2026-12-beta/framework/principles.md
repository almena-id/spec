---
title: "Principios"
sidebar:
  order: 2
---

Este documento tiene dos partes. Los **principios fundacionales** definen qué es Almena y no se negocian. Los **principios de diseño** guían cómo se escriben las especificaciones.

Los principios fundacionales prevalecen sobre los de diseño. Entre ellos no hay un orden de prioridad: se aplican juntos, y F2 marca el límite de F1 (lo que se registra para la trazabilidad nunca puede romper el anonimato). Si dos principios de diseño entran en conflicto, gana el que aparece antes.

**De un vistazo.**

| | Principio | En una línea | Ejemplo |
|---|---|---|---|
| F1 | Trazabilidad | Las operaciones relevantes quedan registradas en la red y se pueden probar. | El banco registra `credential.issued`; la persona guarda el recibo. |
| F2 | Anonimato | Nadie fuera de una relación puede ligar datos a la persona. | Un did:peer:4 distinto con cada entidad. |
| F3 | Seguridad y no replicación | Cada uno guarda sus datos; se muestran, no se copian. | La red no guarda datos personales. |
| F4 | Verificar sin exponer | Probar sin revelar el dato siempre que se pueda. | `age_over_18` en lugar de la fecha de nacimiento. |
| P1 | Lo mínimo que funcione | Pequeño e implementable antes que completo. | Ante la duda, una pregunta abierta. |
| P2 | Sencillo para la persona | Usable sin conocimientos técnicos. | La persona nunca ve claves ni ficheros. |
| P3 | Separación nodo–cliente | Solo se conocen por la interfaz. | Una wallet funciona con cualquier nodo conforme. |
| P4 | Descentralización | Nada imprescindible; un punto central se justifica y tiene vía de salida. | Mediadores asignados al azar. |
| P5 | El qué, no el cómo | Comportamiento observable, no detalles internos. | No se impone lenguaje ni base de datos. |
| P6 | Verificable | Todo requisito se puede comprobar desde fuera. | Las pruebas de conformidad. |
| P7 | Estándares abiertos | Adoptar antes que inventar. | SD-JWT VC, DIDComm v2, KERI. |
| P8 | Seguridad y privacidad desde el diseño | Cada documento dice qué expone y a quién. | Secciones de «Consideraciones de seguridad y privacidad». |
| P9 | Evolución compatible | Las versiones conviven. | `GET /1.0/info` y tipos versionados. |
| P10 | Cada uno responde de lo suyo | Almena conecta; no arbitra. | La entidad decide qué revoca tras un incidente. |

## Principios fundacionales

### F1. Trazabilidad

Las operaciones relevantes entre participantes se registran en la red, de forma que se puedan **demostrar** después: quién hizo qué, cuándo y con qué resultado, en la medida en que lo permita F2.

*En la práctica:* cada especificación indica qué operaciones generan un registro en la red y qué contiene ese registro. Toda operación registrada lleva una marca de tiempo en UTC, emitida por un nodo con el reloj sincronizado; sin tiempo fiable no hay trazabilidad.

### F2. Anonimato

**Nadie fuera de una relación pairwise puede relacionar datos con el holder.** Solo las dos partes de la relación saben quién es la persona en ella; para cualquier otro (otra entidad, un nodo, un observador de la red) los datos y registros de esa relación no se pueden vincular con la persona ni con sus otras relaciones. Por eso la persona usa un *identificador pairwise* distinto en cada relación.

El anonimato protege a las **personas físicas**. Las entidades son públicas por diseño: su DID document es público y su identidad no necesita protegerse.

F2 trata de **datos**, no de la red:

| Parte | Qué cubre |
|---|---|
| **Garantía** | Los identificadores, los registros, las credenciales y el contenido de los mensajes MUST NOT permitir a nadie fuera de la relación, ni siquiera a un nodo, vincular datos con la persona o relacionar dos relaciones suyas. |
| **Metadatos de red** | La dirección IP, las horas, qué buzones recoge una wallet y el servicio de push se mitigan donde sale barato (3 mediadores al azar, conexiones separadas, recogida a horas distintas, [interfaz, 11](../interface/index.md)). El riesgo que queda está documentado ([modelo de amenazas](threat-model.md)) y nunca justifica requisitos duros. |
| **Excepción aceptada** | Las copias de un lote comparten su posición en la lista de revocación, así que dos entidades que junten lo recibido podrían relacionar dos presentaciones ([visión, 5.2](vision.md)). |

*En la práctica:* un diseño que deja vincular datos fuera de la relación rompe F2; uno que solo deja metadatos de red lo documenta y lo mitiga donde sale barato.

### F3. Seguridad y no replicación de datos

Cada participante es propietario de sus datos y los conserva. Los datos **no se replican** en los sistemas de otros participantes: se presentan mediante credenciales verificables cuando hacen falta. La red no guarda ningún dato personal.

*En la práctica:* si un diseño obliga a que un participante guarde una copia de los datos de otro, debe justificarse o descartarse.

### F4. Verificar sin exponer

Siempre que sea posible, un participante debe poder **demostrar algo sin revelar el dato** que lo sustenta: que es mayor de edad sin dar su fecha de nacimiento, que tiene una cuenta válida sin dar el número, o autorizar un cargo sin entregar la cuenta.

La credencial verificable clásica, que contiene el dato, sigue existiendo, porque hay procedimientos regulatorios que la exigen (por ejemplo, un certificado de titularidad de cuenta). Pero es el nivel mínimo, no el objetivo: Almena aspira a ir más allá y ofrecer más seguridad.

*En la práctica:* cada especificación de intercambio SHOULD permitir, por este orden de preferencia: una prueba o un token que no revele el dato; la divulgación selectiva de solo los atributos necesarios; y, cuando la norma lo exija, la credencial completa.

> **Cómo conviven F1 y F2 (criterio).** Lo que se registra en la red lo firma la **entidad**, cuya identidad es pública, de modo que cualquiera puede verificarlo. La parte de la **persona** solo es vinculable y verificable dentro de la relación, o por un tercero (por ejemplo, un auditor) al que una de las partes decida aportar la prueba. El modelo de registro que aplica este criterio está en [la red, sección 7](network.md).

## Principios de diseño

### P1. Lo mínimo que funcione

Cada especificación define lo **mínimo necesario** para que funcione. Es preferible una especificación pequeña que se pueda implementar a una completa que nadie termine.

*En la práctica:* ante la duda, se deja fuera y se apunta como pregunta abierta.

### P2. Sencillo para la persona usuaria

El cliente, y en especial la experiencia de la **persona usuaria**, MUST poder usarse sin conocimientos técnicos. Si algo obliga a la persona a entender claves, ficheros o conceptos técnicos, se rediseña o se automatiza. El principio no se aplica igual a toda la plataforma: el **gestor de entidad** se supone más preparado, porque realiza operaciones propias de una entidad.

*En la práctica:* toda operación de la persona en el cliente se revisa pensando en alguien sin formación técnica; la gestión de entidades puede pedir más conocimiento.

### P3. Separación entre nodo y cliente

El nodo y el cliente solo se conocen a través de la *interfaz nodo–cliente*. Ninguno depende de cómo está construido el otro. Las claves y los datos privados de una persona viven solo en su wallet, nunca en un nodo. Una entidad tiene **uno o varios nodos de entidad**, que actúan en su nombre con la autorización de sus gestores (M de N, en la configuración de la entidad): guardan sus claves de uso diario y son la única vía a su almacén. La consola de entidad no guarda nada y trabaja a través de esos nodos; las claves de rotación de los gestores se quedan en sus wallets.

*En la práctica:* si para implementar un cliente hay que leer la especificación del nodo, la interfaz está incompleta.

### P4. Descentralización

Ningún nodo, organización o servicio es imprescindible para que la red funcione. No hay operaciones que solo pueda hacer un participante privilegiado.

*En la práctica:* cualquier diseño que introduzca un punto central (un registro único, un servidor de arranque obligatorio, una clave maestra) debe justificarse explícitamente o descartarse. Si P1 lleva a aceptar uno para simplificar, MUST documentarse junto con la forma de eliminarlo más adelante. Almena Trust **no** es un punto central: solo verifica ciertas entidades y la red funciona sin ella (ver [visión](vision.md)).

### P5. Especificar el qué, no el cómo

Las especificaciones describen el **comportamiento observable**: qué mensajes se intercambian, qué resultados se esperan y qué errores existen. No imponen lenguajes, librerías, bases de datos ni arquitecturas internas.

*En la práctica:* dos implementaciones muy distintas por dentro son igual de válidas si se comportan igual por fuera.

### P6. Verificable

Cada requisito normativo (MUST, SHOULD) debe poder comprobarse desde fuera de la implementación. Si no se puede comprobar, no es un requisito útil.

*En la práctica:* la meta a medio plazo es que cada especificación pueda acompañarse de pruebas de conformidad.

### P7. Reutilizar estándares abiertos

Cuando ya exista un estándar abierto y maduro que resuelva un problema, se adopta en lugar de inventar uno propio, con preferencia por los de grandes organismos como W3C. Lo que Almena defina por su cuenta se publica como parte de su estándar, abierto y reutilizable. Aun así, prima el sentido común: si un estándar choca con los principios fundacionales o complica sin aportar, es posible apartarse de él documentando el motivo.

*En la práctica:* antes de definir un formato, un protocolo o un esquema criptográfico, se revisa si ya existe.

### P8. Seguridad y privacidad desde el diseño

Es la aplicación de F2 y F3 a cada documento. Cada especificación indica qué datos expone, a quién y qué ocurre si un participante se comporta de forma maliciosa.

*En la práctica:* cada especificación normativa incluye una sección de **Consideraciones de seguridad y privacidad**.

### P9. Evolución compatible

La red tendrá nodos y clientes de distintas versiones al mismo tiempo. Las especificaciones deben permitir que convivan y que se puedan añadir capacidades sin romper las existentes.

*En la práctica:* el contrato nodo–cliente incluye desde el principio un mecanismo de versión o de negociación de capacidades.

### P10. Cada uno es responsable de lo suyo

Almena es una **pasarela de interconexión y comunicación verificada**, no un árbitro. Cada participante decide y responde de lo que le corresponde: cada entidad, de cómo elabora sus credenciales, cómo verifica la información, su flujo de aprobación y su disponibilidad. La red solo garantiza lo suyo: que las identidades, los mensajes y los registros sean verificables.

*En la práctica:* la especificación no impone a las entidades cómo deben hacer su trabajo; se limita a lo necesario para que la interconexión sea verificable. El cliente MAY advertir de un riesgo, pero no bloquea decisiones que son responsabilidad del participante.

## Preguntas abiertas

Ninguna por ahora.
