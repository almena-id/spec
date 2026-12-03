---
title: "Modelo de amenazas"
sidebar:
  order: 9
---

Este documento describe **qué protege Almena, frente a quién y qué no protege**. Cada documento de la especificación tiene sus propias consideraciones de seguridad y privacidad; este las reúne y es la referencia para revisarlas. Es informativo: los requisitos están en los documentos a los que enlaza.

## 1. Qué se protege

| Activo | Por qué importa |
|---|---|
| **Las claves de una persona** (semilla, claves de titular, claves de gestor) | Quien las tiene actúa como la persona o como gestor. |
| **Los datos de una persona** (campos, credenciales, adjuntos) | Son datos personales; solo la persona decide quién los ve (F4). |
| **La no vinculación** de una persona entre entidades | Nadie fuera de una relación puede ligar datos a la persona (F2). |
| **El control de una entidad** (su KEL y sus claves) | Quien lo tiene emite credenciales y firma registros en su nombre. |
| **Los datos privados de una entidad** (almacén de la entidad) | Son los datos de la entidad y de sus clientes. |
| **La integridad de los registros** | Son la prueba de que una operación existió (F1). |
| **La disponibilidad de la red** | Sin ella nadie puede verificar nada. |

## 2. Quién podría atacar

| ID | Adversario | Qué puede hacer |
|---|---|---|
| A1 | **Una entidad curiosa o deshonesta** | Pedir más datos de los que necesita, guardarlos, intentar ligar a la persona con otras entidades, negar o alterar sus registros. |
| A2 | **Varias entidades que se ponen de acuerdo** | Juntar lo que saben de una misma persona para ligarla. |
| A3 | **Un nodo malicioso** (custodio, mediador, pasarela o relay) | Retener o no servir datos, servir datos viejos o falsos, observar tráfico y metadatos, mentir sobre su reloj o sus recursos. |
| A4 | **Muchos nodos bajo un mismo control** (Sybil) | Intentar ser todos los custodios de un dato o todos los mediadores de una persona. |
| A5 | **Alguien que observa la red** | Ver quién habla con quién y cuándo, sin poder leer el contenido. |
| A6 | **Alguien con el teléfono de una persona** (robo, pérdida, préstamo) | Intentar usar la wallet. |
| A7 | **Un suplantador** | Hacerse pasar por una entidad conocida con un enlace, un QR o un nombre parecido (*phishing*). |
| A8 | **Un gestor deshonesto o coaccionado** | Aprobar operaciones que perjudican a la entidad. |
| A9 | **Un Almena Trust comprometido** | Emitir una credencial de identidad a una entidad que no es quien dice. |
| A10 | **Un futuro ordenador cuántico** | Guardar tráfico ahora para descifrarlo después, o falsificar firmas clásicas. |

## 3. Supuestos

1. Los **algoritmos criptográficos** de [criptografía](../cryptography/index.md) se mantienen, y los híbridos se mantienen si al menos una de sus dos partes lo hace.
2. El **chip seguro** de los dispositivos no deja salir las claves.
3. El **sistema operativo** de la persona no está comprometido. Si lo está, Almena no puede protegerla (sección 5).
4. Entre los **k custodios** de un dato, al menos **uno** es honesto y está disponible.
5. Hay **watchers KERI** que no controla la misma entidad a la que vigilan.
6. La persona **elige su wallet** y confía en ella, y los gestores eligen su consola (P10).

## 4. Amenazas y mitigaciones

| ID | Amenaza | Quién | Mitigación | Qué queda |
|---|---|---|---|---|
| T-01 | Una entidad pide más datos de los necesarios | A1 | Cada campo declara su finalidad, y la wallet muestra exactamente qué se comparte y para qué antes de aprobar ([protocolos, intercambio](../protocols/index.md)). | La persona puede aprobar sin leer. La wallet puede avisar, no impedirlo. |
| T-02 | Varias entidades ligan a una persona | A2 | did:peer:4 distinto para cada entidad, credenciales por copia, una referencia aleatoria en cada token ([visión, 5.2](vision.md)). | Los datos que identifican por sí mismos (nombre, número de documento) ligan si la persona los comparte con ambas. |
| T-03 | Se copia y reutiliza una presentación | A1, A5 | Clave de titular en el chip, nonce y audiencia en el Key Binding JWT ([protocolos, intercambio](../protocols/index.md)). | Nada conocido. |
| T-04 | Se roba y usa un token | A1, A5 | El token está ligado al did:keri del comercio; solo él puede cobrarlo, firmando el mensaje; los mensajes repetidos se rechazan. | Si se comprometen las claves del comercio, ver T-10. |
| T-05 | Una entidad niega o cambia un registro | A1 | Registros encadenados y firmados, guardados en k custodios ajenos a la entidad; la persona guarda el recibo y lo publica si falta; los watchers detectan la duplicidad ([la red, 7](network.md)). | Nada conocido. |
| T-06 | Un nodo sirve datos falsos | A3 | Todo se verifica por hash y firma en quien lo recibe ([conformidad, capa 1](conformance.md)). | Un nodo puede no responder o servir algo antiguo; se mitiga preguntando a otros nodos. |
| T-07 | Los custodios dejan de guardar datos | A3, A4 | k copias, re-replicación a la hora, retos de almacenamiento, Archive Nodes ([la red, 4 y 5](network.md)). | Si desaparecen los k antes de re-replicar, el dato depende de archivos y cachés. |
| T-08 | Un mediador liga las relaciones de una persona | A3 | Cada relación en uno de 3 mediadores al azar, conexiones separadas y recogida a horas no sincronizadas ([interfaz, 11](../interface/index.md)). | El anonimato frente a la red (la dirección IP) queda fuera de v2026-12-beta. |
| T-09 | Alguien se hace con la mayoría de custodios de un dato | A4 | Periodo de entrada, recursos probados, diversidad de red, custodios elegidos por hash ([la red, 6.2.2](network.md)). | Un adversario muy grande podría lograrlo; lo limita el supuesto 4. |
| T-10 | Se roban las claves de uso diario de una entidad | A3, A8 | Claves en el HSM del nodo de entidad; las claves de rotación están en las wallets de los gestores; rotación con prerrotación ([la red, 6.4](network.md)). | Hasta rotar, el ladrón puede firmar en nombre de la entidad. La respuesta está en [incidentes, 2](incidents.md). |
| T-11 | Se pierde o roban el teléfono de una persona | A6 | Biometría o PIN en cada operación sensible, claves en el chip, recuperación desde otro dispositivo o con guardianes ([cliente](../client/index.md)). | Las copias de credenciales del teléfono siguen ahí hasta que la persona recupera y la entidad las revoca. |
| T-12 | Recuperación engañando a los guardianes | A6 | 3 de 5 guardianes, cada uno verificando a la persona por otro canal ([cliente](../client/index.md)). | Ingeniería social contra 3 guardianes a la vez. |
| T-13 | Alguien se hace pasar por una entidad | A7 | La wallet comprueba el did:keri y la credencial de Almena Trust (identidad legal y dominio) antes de mostrar nada ([cliente](../client/index.md)). | Un nombre parecido a uno real, con su propia credencial de Almena Trust. La wallet muestra el nombre legal verificado. |
| T-14 | Se engaña a un gestor para que inicie sesión en una consola que no es suya | A7 | El código de inicio de sesión caduca en minutos; la wallet recuerda al gestor que escanee solo códigos de su propia pantalla; las sesiones activas se listan y se pueden cerrar; una sesión solo lee y prepara, y las aprobaciones se firman siempre aparte en la wallet ([cliente](../client/index.md)). | Durante la sesión, la otra consola puede leer los datos de la entidad. |
| T-15 | Un gestor deshonesto | A8 | El flujo de aprobación que configura la entidad (firmas conjuntas), pesos por persona en el KEL, auditoría interna firmada por cada gestor ([cliente](../client/index.md)). | Si la entidad configura un solo gestor, ese gestor puede hacerlo todo. Es decisión de la entidad (P10). |
| T-16 | Almena Trust emite una identidad falsa | A9 | La credencial es pública y revocable, y todo verificador ve quién la emitió; Almena Trust no hace falta para el resto de la red ([visión](vision.md)). | Hasta que se detecta y revoca, la entidad falsa parece verificada. |
| T-17 | Tráfico guardado para la era cuántica | A10 | Cifrado híbrido ML-KEM-768 + P-256 y firmas compuestas ([criptografía](../cryptography/index.md)). | El primer mensaje en el mostrador y la presentación de inicio de sesión no llevan nada secreto. |
| T-18 | Saturación de la red | A3, A4 | Cuotas por entidad y día, límites por nodo y evidencias de mal comportamiento ([la red, 10](network.md)). | Un ataque distribuido grande. |

## 5. Fuera del alcance de v2026-12-beta

1. **Un dispositivo comprometido.** Si un atacante controla el sistema operativo de la persona, ve lo que ella ve.
2. **La coacción.** Alguien que obliga a la persona a aprobar algo.
3. **El anonimato frente a la red.** Ocultar la dirección IP al mediador y a los nodos.
4. **El análisis global del tráfico.** Un observador que ve a la vez todo el tráfico de la red.
5. **Lo que la entidad hace con los datos** una vez recibidos. Es su responsabilidad y lo regula la ley que le aplique (P10).

## 6. Preguntas abiertas

Ninguna por ahora. La respuesta a incidentes está en [compromiso de claves e incidentes](incidents.md).
