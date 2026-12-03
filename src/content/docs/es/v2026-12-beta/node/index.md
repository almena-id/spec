---
title: "Especificación del nodo"
sidebar:
  order: 0
  label: "Especificación"
---

Requisitos que debe cumplir un nodo conforme. No depende de nada en `client/`.

Este documento **reúne en forma de requisitos** lo ya decidido en [la red](../framework/network.md), la [interfaz](../interface/index.md) y [conformidad](../framework/conformance.md). El motivo de cada decisión está en esos documentos; aquí solo se dice qué debe hacer un nodo. Incluye también el **protocolo entre nodos** (sección 6), porque solo lo implementan nodos.

## 1. Qué es un nodo conforme

Un nodo conforme:

1. Cumple **todas** las funcionalidades del *nodo base* (sección 2).
2. MAY activar **una sola** funcionalidad complementaria: Mediator, Archive, Push o Relay (sección 3). MUST NOT activar más de una.
3. MAY configurarse además como *nodo de entidad* (sección 4), con independencia de lo anterior.
4. Implementa el protocolo entre nodos (sección 6) y las rutas de lectura de la interfaz.

## 2. Nodo base (Almena Node)

### 2.1. Identidad

1. En su primer arranque, el nodo MUST generar su clave y su identidad: un **AID de KERI transferible** ([la red, 6.2](../framework/network.md)).
2. MUST conservar esa identidad entre arranques y MAY rotar su clave sin cambiar de identificador.
3. Su identificador de red (*PeerId*) MUST estar ligado a su AID con una asociación firmada ([la red, 1.1.1](../framework/network.md)).
4. **Recuperación con los mismos ficheros de identidad** ([la red, 6.2.1](../framework/network.md)): antes de operar, el nodo MUST comprobar con varios nodos que el último latido de esa identidad tiene más de **T** de antigüedad (5.1). Si está activa, MUST NOT arrancar. Si un nodo ve latidos más recientes firmados con su propia identidad, MUST detenerse. Tras una recuperación SHOULD rotar la clave.

### 2.2. Reloj

1. El nodo MUST sincronizar su reloj con **NTS** contra al menos **3 fuentes independientes**, con el objetivo de estar a menos de **100 ms** de la hora real ([la red, 6.2.3](../framework/network.md)).
2. MUST calcular su desviación respecto a la **mediana de al menos 5 vecinos**, a partir de la hora firmada de sus latidos.
3. Si se aleja más de **1 s** de esa mediana, MUST dejar de escribir registros y de custodiar hasta volver al margen durante varios latidos seguidos.
4. MUST rechazar un registro cuya hora se aleje más de 1 s de la suya.

### 2.3. Latidos y ficha

1. Un nodo activo MUST emitir un **latido** firmado con un contador creciente y su hora **cada minuto** (6.1).
2. MUST publicar en la DHT su **ficha** firmada (dirección, URL de lectura, funcionalidad complementaria si la tiene, fecha de entrada, e implementación y versión a título informativo) y renovarla antes de que caduque a las **24 h** ([la red, 8.1](../framework/network.md)).
3. Para darse de baja SHOULD publicar una **ficha de baja** firmada.
4. Durante el **periodo de entrada** (7 días) funciona, pero no es custodio ni mediador.

### 2.4. DHT y consultas

1. El nodo MUST participar en la DHT. Se recomienda (SHOULD) **libp2p** con **Kademlia** ([la red, 1.1.1](../framework/network.md)).
2. MUST responder a cualquier consulta de la red: si no tiene el dato, lo localiza, lo trae y lo sirve. MAY guardarlo en caché un máximo de **24 h**.
3. MUST verificar por hash y firma todo lo que recibe, venga de un custodio, de una caché o de una wallet, y MUST rechazar lo que no sea válido ([conformidad, capa 1](../framework/conformance.md)).

### 2.5. Acceso público de lectura (gateway)

1. El nodo MUST ofrecer las **rutas de lectura** de la [interfaz, 6](../interface/index.md), incluida `GET /1.0/info` ([interfaz, 8](../interface/index.md)), directamente o a través de un Relay Node.
2. Un nodo expuesto directamente SHOULD usar su propio dominio y certificado TLS.
3. Una búsqueda en el directorio de entidades la resuelve un Archive Node; los demás nodos MUST reenviarla.
4. Las auditorías internas de las entidades y los buzones MUST NOT tener ruta pública.

### 2.6. Custodia

1. El nodo MUST aceptar la custodia que le asigne la red: es custodio de un dato si está entre los **k** nodos elegibles más cercanos a su hash, saltando los de una misma red o detrás del mismo relay y los nodos de entidad de la propia entidad ([la red, 4](../framework/network.md)).
2. MUST aportar los **mínimos** de la v2026-12-beta: 10 GB de disco, 2 Mbps de subida y 95 % de disponibilidad ([la red, 5.1](../framework/network.md)).
3. Si uno de los k custodios de un dato lleva **1 hora sin latidos** y él es el siguiente más cercano, MUST copiarlo de los demás (**re-replicación**).
4. MUST responder a los **retos de almacenamiento** (6.5).
5. Antes de guardar un registro de actividad MUST comprobar su firma con las claves vigentes del KEL de la entidad, la continuidad de su cadena de hashes, su hora (2.2) y la cuota de la entidad (2.8). Si falla algo, MUST rechazarlo.
6. MUST NOT ofrecer ninguna operación de borrado o modificación de registros ([la red, 7.3](../framework/network.md)).

### 2.7. Vigilancia entre nodos

1. El nodo MUST vigilar a sus vecinos en reloj, disponibilidad, custodia y funcionalidad declarada, y generar una **evidencia firmada** cuando detecte un incumplimiento ([conformidad, capa 3](../framework/conformance.md)).
2. MUST aplicar la misma regla de consecuencias que el resto: anotar, y ante reincidencia excluir de custodia y mediación durante un tiempo creciente ([conformidad, 3](../framework/conformance.md)).
3. Donde puede elegir (mediadores, relays, gateways), SHOULD preferir a los nodos con credencial de conformidad, pero MUST NOT rechazar a los que no la tienen. Los custodios son siempre los k más cercanos.

### 2.8. Límites

1. MUST aplicar las **cuotas por entidad y día** (publicaciones y espacio) y rechazar lo que las supere con el error `quota_exceeded` ([la red, 10](../framework/network.md)). Los valores se fijarán con pruebas de rendimiento.

## 3. Funcionalidades complementarias

### 3.1. Mediator Node

1. Aloja buzones DIDComm de personas y entidades y ofrece lo descrito en la [interfaz, 2 a 5 y 7](../interface/index.md): Coordinate Mediation 3.0, Message Pickup 3.0, HTTPS (MUST) y WebSocket sobre TLS (SHOULD).
2. Es **solo transporte**: MUST NOT procesar, transformar ni conservar los mensajes fuera del buzón ([la red, 6.0](../framework/network.md)).
3. MUST conservar un mensaje no recogido al menos **30 días** y borrarlo al confirmarse su recepción.
4. Si tiene una URL de push para un buzón, SHOULD enviar un aviso **vacío** a esa URL al llegar un mensaje, como máximo uno por minuto y buzón, firmado al estilo VAPID ([interfaz, 7](../interface/index.md)). MUST NOT conocer el token del sistema operativo.
5. SHOULD exponerse directamente y no detrás de un relay.
6. MUST respetar el tope de buzones por nodo (por fijar con pruebas de rendimiento).

### 3.2. Archive Node

1. Guarda una **copia completa** de todo lo público de la red y construye sobre ella el índice de búsqueda ([la red, 6](../framework/network.md)).
2. MUST NOT guardar buzones ni nada privado.

### 3.3. Push Node

1. Avisa a las wallets de su publicador cuando un mediador se lo pide ([interfaz, 7](../interface/index.md)). Solo él conoce el token del sistema operativo.

### 3.4. Relay Node

1. Reenvía el tráfico de nodos que no pueden exponerse, sin poder leerlo: el tráfico MUST ir cifrado de extremo a extremo ([la red, 6.3](../framework/network.md)).
2. Indica en su ficha cuántos nodos puede atender.
3. Un nodo que dependa de relays SHOULD usar **dos**, elegidos al azar y en redes distintas.

## 4. Nodo de entidad

Un papel adicional de un nodo, autorizado por la entidad con M de N en su KEL y revocable. Toda entidad tiene al menos uno ([la red, 6.4](../framework/network.md)).

1. Recoge los mensajes de la entidad de sus buzones, los descifra y los guarda en el **almacén de la entidad**, que puede ser él mismo o al que accede. Es la única vía a ese almacén. Nada de ello va a la red.
2. MUST mantener las claves y los datos de la entidad separados de los que usa en la red.
3. Genera y guarda las claves de **cifrado, emisión y registros** de la entidad, y la clave con la que actúa como holder, en un **almacenamiento protegido de claves** (un módulo de seguridad hardware o equivalente). La clave de cifrado es un par híbrido (P-256 y ML-KEM-768); las claves de firma SHOULD ser compuestas ML-DSA-65 + ES256 ([criptografía](../cryptography/index.md)). MUST NOT guardar las claves de rotación de los gestores ([inventario de claves](../cryptography/keys.md)).
4. Escribe los registros de actividad de la entidad y su **auditoría interna**, y publica el **anclaje** de la auditoría cada 24 h y tras cada cambio en el KEL ([la red, 7](../framework/network.md)).
5. Guarda las credenciales de la entidad cuando actúa como holder ([protocolos](../protocols/index.md)).
6. Ofrece la **interfaz de gestión** a la consola de entidad: comprueba el inicio de sesión de la consola, abre sesiones, prepara operaciones, pide a los gestores sus aprobaciones y ejecuta la operación cuando se alcanza el umbral ([interfaz, 10](../interface/index.md)).
7. Solo acepta vincularse a una entidad con el consentimiento de su operador.
8. **Varios nodos de entidad** ([la red, 6.4.1](../framework/network.md)): cada uno tiene su propia clave de cifrado; no se borra un mensaje del buzón hasta que esté en el almacén de la entidad; cómo se coordinan entre ellos queda a cargo de la implementación, por un canal cifrado de extremo a extremo separado de la red.
9. La red no premia ni penaliza a un nodo por ser nodo de entidad.

## 5. Parámetros

Los valores de la v2026-12-beta están en [la red, 5.1](../framework/network.md). Son provisionales hasta las pruebas de rendimiento.

## 6. Protocolo entre nodos

Mensajes que intercambian los nodos. Todos van firmados con la clave del nodo que los emite.

**Formato.** Cada mensaje es **JSON firmado como JWS**, igual que las credenciales y DIDComm, y viaja por **libp2p** con un protocolo de petición y respuesta por cada tipo de mensaje (6.1 a 6.7). Si las pruebas de rendimiento lo piden, se MAY pasar más adelante a CBOR sin cambiar el contenido.

**Cifrado.** El canal entre nodos SHOULD usar un acuerdo de claves híbrido (ML-KEM-768 con X25519 o P-256). El canal entre nodos de la misma entidad (6.7) lleva datos privados, así que MUST ser híbrido ([criptografía](../cryptography/index.md)).

**Cabecera común.** Todo mensaje lleva su tipo, su versión, el AID del nodo emisor, un identificador único y la hora.

### 6.1. Latido

Contiene el AID del nodo, un contador creciente y su hora. Sirve para la disponibilidad, la recuperación de identidad (2.1) y la vigilancia del reloj (2.2).

### 6.2. Ficha y baja

La ficha del directorio de nodos (2.3) y la ficha de baja. Se publican en la DHT.

### 6.3. Consulta y obtención

Localizar un dato en la DHT por su hash y traerlo de un custodio o de una caché.

### 6.4. Publicación y custodia

Entrega de un dato a sus k custodios. Cada custodio lo valida (2.6) y responde con un **acuse firmado** o un rechazo con su motivo. La entrega lleva el hash del dato y el propio dato; el acuse lleva el AID del custodio, el hash y la hora.

### 6.5. Reto de almacenamiento

Una vez al día, un vecino elegido al azar pide a cada custodio un **trozo al azar** de un dato con su camino del **árbol de Merkle**. Si responde bien, queda una constancia firmada; si falla, el vecino genera una evidencia y se re-replica el dato ([la red, 9](../framework/network.md)). El reto lleva el hash del dato y qué trozo se pide; la respuesta lleva el trozo y su camino en el árbol de Merkle.

```mermaid title="Reto de almacenamiento y re-replicación"
sequenceDiagram
    %% kinds: V=base C=base N=base
    participant V as Vecino (al azar)
    participant C as Custodio
    participant N as Siguiente nodo más cercano
    Note over V,C: Una vez al día
    V->>C: Reto: hash del dato + trozo al azar
    alt Respuesta correcta
        C->>V: Trozo + ruta Merkle
        V->>V: Lo comprueba con el hash
        V-->>C: Acuse firmado
    else Respuesta incorrecta o sin respuesta
        V->>V: Genera una evidencia firmada (6.6)
        V->>N: Evidencia
        N->>N: Copia el dato de los demás custodios
    end
    Note over C,N: También si un custodio pasa 1 h sin latidos
```

### 6.6. Evidencia de incumplimiento

Evidencia firmada sobre un nodo concreto (reloj, disponibilidad, custodia o funcionalidad declarada), comprobable por cualquiera. Lleva el AID del nodo afectado, el tipo de incumplimiento y los mensajes firmados que lo demuestran.

### 6.7. Entre nodos de una misma entidad

Su contenido queda a cargo de la implementación (sección 4). Van por un canal cifrado de extremo a extremo, separado de la red, con acuerdo de claves híbrido.

## 7. Consideraciones de seguridad y privacidad

- **Lo que ve un custodio:** solo información pública, firmada y sin datos personales. Puede retenerla pero no falsificarla; lo mitigan las k copias, las cachés y los Archive Nodes.
- **Lo que ve un mediador:** mensajes cifrados, y cuándo y cuánto se usa cada buzón y desde qué dirección IP ([interfaz, 11](../interface/index.md)). Por eso una persona reparte sus relaciones entre sus 3 mediadores.
- **Lo que ve un relay:** con quién se comunica el nodo y cuánto tráfico mueve, nunca el contenido.
- **Nodo de entidad:** es el único que tiene datos descifrados, y solo de su entidad. Su seguridad es responsabilidad de la entidad (P10).
- **Identidades múltiples:** se frenan con el periodo de entrada, los recursos demostrados y la diversidad por red ([la red, 6.2.2](../framework/network.md)).

## 8. Preguntas abiertas

Ninguna por ahora.
