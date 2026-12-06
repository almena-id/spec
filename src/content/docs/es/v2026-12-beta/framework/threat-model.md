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
| **El control de una entidad** (su KEL, sus claves y su hoja de respaldo) | Quien lo tiene emite credenciales y firma registros en su nombre. |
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
| A11 | **Una persona deshonesta o una wallet manipulada** | Copiar, prestar o vender sus propias credenciales, o mentir sobre dónde están sus claves. |

## 3. Supuestos

1. Los **algoritmos criptográficos** de [criptografía](../cryptography/index.md) se mantienen, y los híbridos se mantienen si al menos una de sus dos partes lo hace.
2. El **chip seguro** de los dispositivos no deja salir las claves.
3. El **sistema operativo** de la persona no está comprometido. Si lo está, Almena no puede protegerla (sección 5).
4. Entre los **k custodios** de un dato, al menos **uno** es honesto y está disponible.
5. La **duplicidad** la detectan nodos que la entidad no controla: los custodios de su KEL, asignados por la red (supuesto 4), y al menos un **Archive Node** honrado ([la red, 7.3](network.md)).
6. La persona **elige su wallet** y confía en ella, y los gestores eligen su consola (P10).

## 4. Amenazas y mitigaciones

| ID | Amenaza | Quién | Mitigación | Qué queda |
|---|---|---|---|---|
| T-01 | Una entidad pide más datos de los necesarios | A1 | Cada campo declara su finalidad, y la wallet muestra exactamente qué se comparte y para qué antes de aprobar ([protocolos, intercambio](../protocols/index.md)). | La persona puede aprobar sin leer. La wallet puede avisar, no impedirlo. |
| T-02 | Varias entidades ligan a una persona | A2 | did:peer:4 distinto para cada entidad, credenciales por copia, una referencia aleatoria en cada token ([visión, 5.2](vision.md)). | Los datos que identifican por sí mismos (nombre, número de documento) ligan si la persona los comparte con ambas. Las copias de una credencial comparten su posición en la lista de revocación, así que verificadores que junten lo recibido pueden ligarlas (aceptado, [visión, 5.2](vision.md)). |
| T-03 | Se copia y reutiliza una presentación | A1, A5 | Clave de titular en el chip, nonce y audiencia en el Key Binding JWT ([protocolos, intercambio](../protocols/index.md)). | Nada conocido. |
| T-04 | Se roba y usa un token | A1, A5 | El token está ligado al did:keri del comercio; solo él puede cobrarlo, firmando el mensaje; los mensajes repetidos se rechazan. | Si se comprometen las claves del comercio, ver T-10. |
| T-05 | Una entidad niega o cambia un registro | A1 | Registros encadenados y firmados, guardados en k custodios ajenos a la entidad; la persona guarda el recibo y lo publica si falta; los Archive Nodes detectan la duplicidad ([la red, 7](network.md)). | Nada conocido. |
| T-06 | Un nodo sirve datos falsos | A3 | Todo se verifica por hash y firma en quien lo recibe ([conformidad, capa 1](conformance.md)). | Un nodo puede no responder o servir algo antiguo; se mitiga preguntando a otros nodos. |
| T-07 | Los custodios dejan de guardar datos | A3, A4 | k copias, re-replicación a la hora, retos de almacenamiento, Archive Nodes ([la red, 4 y 5](network.md)). | Si desaparecen los k antes de re-replicar, el dato depende de archivos y cachés. |
| T-08 | Un mediador liga las relaciones de una persona | A3 | Cada relación en uno de 3 mediadores al azar, tomados de un directorio de nodos reunido de varios gateways ([la red, 8](network.md)), conexiones separadas y recogida a horas no sincronizadas ([interfaz, 11](../interface/index.md)). | El anonimato frente a la red (la dirección IP) queda fuera de v2026-12-beta. |
| T-09 | Alguien se hace con la mayoría de custodios de un dato | A4 | Periodo de entrada, custodia demostrada, diversidad de red, custodios elegidos por hash ([la red, 6.2.2](network.md)). | Un adversario muy grande podría lograrlo; lo limita el supuesto 4. |
| T-10 | Se roban las claves de uso diario de una entidad | A3, A8 | Claves en el HSM del nodo de entidad; las claves de rotación están en las wallets de los gestores; los gestores las quitan con una versión nueva de la configuración ([la red, 6.4.2](network.md)). | Hasta que se quitan, el ladrón puede firmar en nombre de la entidad. Después aún puede publicar registros firmados con la clave antigua, pero llegan marcados como **tardíos**, con una hora de llegada posterior al cambio ([la red, 6.2.3](network.md)). La respuesta está en [incidentes, 2](incidents.md). |
| T-11 | Se pierde o roban el teléfono de una persona | A6 | Biometría o PIN en cada operación sensible, claves en el chip, recuperación con la sincronización de la plataforma o con el kit de recuperación ([cliente](../client/index.md)). | Las copias de credenciales del teléfono siguen ahí hasta que la persona recupera y la entidad las revoca. |
| T-12 | Retirada: la recuperación con guardianes no forma parte de la v2026-12-beta ([cliente](../client/index.md)). | — | — | — |
| T-13 | Alguien se hace pasar por una entidad | A7 | La wallet comprueba el did:keri y la credencial de Almena Trust (identidad legal y dominio) antes de mostrar nada ([cliente](../client/index.md)). | Un nombre parecido a uno real, con su propia credencial de Almena Trust. La wallet muestra el nombre legal verificado. |
| T-14 | Se engaña a un gestor para que inicie sesión en una consola que no es suya | A7 | El código de inicio de sesión caduca en minutos; la wallet recuerda al gestor que escanee solo códigos de su propia pantalla; las sesiones activas se listan y se pueden cerrar; una sesión solo lee y prepara, y las aprobaciones se firman siempre aparte en la wallet; la entidad MAY exigir la aprobación de otro gestor para abrir una sesión ([cliente](../client/index.md)). | Durante la sesión, la otra consola puede leer todos los datos descifrados de la entidad, también los de todos sus clientes: es la fuga más grave que puede sufrir una entidad. Solo lo impide la aprobación de otro gestor, si la entidad la exige. |
| T-15 | Un gestor deshonesto | A8 | El flujo de aprobación que configura la entidad (firmas conjuntas), pesos por persona en el KEL, auditoría interna firmada por cada gestor ([cliente](../client/index.md)). | Si la entidad configura un solo gestor, ese gestor puede hacerlo todo. Es decisión de la entidad (P10). |
| T-16 | Almena Trust emite una identidad falsa | A9 | La credencial es pública y revocable, y todo verificador ve quién la emitió; Almena Trust no hace falta para el resto de la red ([visión](vision.md)). | Hasta que se detecta y revoca, la entidad falsa parece verificada. |
| T-17 | Tráfico guardado para la era cuántica | A10 | Cifrado híbrido ML-KEM-768 + P-256 y firmas compuestas ([criptografía](../cryptography/index.md)). | El primer mensaje en el mostrador y la presentación de inicio de sesión no llevan nada secreto. Hasta que CESR defina ML-DSA, los eventos del KEL se firman solo con P-256: la pre-rotación protege el control de la entidad, pero no lo que se firma con las claves vigentes ([criptografía, 4](../cryptography/index.md)). |
| T-18 | Saturación de la red | A3, A4 | Cuotas por entidad y día, límites por nodo y evidencias de mal comportamiento ([la red, 10](network.md)). | Un ataque distribuido grande. |
| T-19 | Una wallet declara chip pero guarda las claves en software | A11 | Claves de titular en el chip, con huella o PIN en cada presentación; la declaración viaja en cada copia y cada verificador decide ([cliente](../client/index.md)). | Es una declaración, no una prueba: una wallet manipulada puede mentir y permitir copiar la credencial a otro dispositivo. Una prueba firmada por quien publica la wallet queda para una versión posterior. |
| T-20 | Unos nodos acusan a uno honrado para que lo excluyan | A3, A4 | Solo tienen consecuencias para todos las evidencias que cualquiera puede comprobar: una respuesta falsa a un reto o dos mensajes firmados que se contradicen. La falta de respuesta solo cuenta para quien la observa ([la red, 8.1](network.md)). | Un nodo que no responde a algunos vecinos no queda excluido: dejan de elegirlo y guardan su propia copia de sus datos. |
| T-21 | Alguien se hace con la hoja de respaldo de una entidad | A8 | Se guarda fuera de línea, en papel; en el alta la consola explica que quien la tiene controla la entidad; los gestores la sustituyen con una rotación si pudo ser robada, y una entidad con varios gestores puede quitarla ([cliente](../client/index.md)). | Quien la use primero toma el control: en KERI, una rotación no se puede deshacer con otra ([incidentes, 3](incidents.md)). |
| T-22 | Un emisor sabe cuánto usa una persona una credencial | A1 | La recarga solo muestra que se agotaron las copias, no dónde ni a quién se presentaron ([protocolos](../protocols/index.md)). | El emisor puede estimar con qué frecuencia la usa la persona (aceptado). |
| T-23 | Alguien cuenta las operaciones de una entidad | A5 | Los registros solo llevan códigos, marcas de tiempo, claves y hashes con sal: ni quién es la otra parte ni qué se compartió ([la red, 7.1](network.md)). | Cualquiera puede contar las operaciones de una entidad por código y por hora, por ejemplo cuántas cuentas abre un banco. Las entidades no necesitan anonimato (F2), pero pueden querer discreción comercial (aceptado). |
| T-24 | Una consola que presta su conexión en un mostrador observa o bloquea el tráfico de la wallet | A1, A5 | TLS de extremo a extremo entre la wallet y cada nodo; la consola solo retransmite a las URL de lectura de la red; el enlace sirve a un solo intercambio, termina tras entregar el `request` y solo se empareja con quien conoce el código ([protocolos](../protocols/index.md)). | La entidad sabe qué gateways y qué mediador usa la wallet, cuándo y cuánto, y puede negarse a retransmitir: entonces no hay intercambio, como sin conexión (aceptado). |

## 5. Fuera del alcance de v2026-12-beta

1. **Un dispositivo comprometido.** Si un atacante controla el sistema operativo de la persona, ve lo que ella ve.
2. **La coacción.** Alguien que obliga a la persona a aprobar algo.
3. **El anonimato frente a la red.** Ocultar la dirección IP al mediador y a los nodos.
4. **El análisis global del tráfico.** Un observador que ve a la vez todo el tráfico de la red.
5. **Lo que la entidad hace con los datos** una vez recibidos. Es su responsabilidad y lo regula la ley que le aplique (P10).

## 6. Preguntas abiertas

Ninguna por ahora. La respuesta a incidentes está en [compromiso de claves e incidentes](incidents.md).
