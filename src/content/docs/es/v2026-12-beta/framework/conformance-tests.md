---
title: "Pruebas de conformidad"
sidebar:
  order: 8
---

Lista de las pruebas de la suite de conformidad ([conformidad, capa 2](conformance.md)). Cada prueba comprueba uno o varios requisitos **MUST** de la especificación e indica dónde están escritos. La suite dice **qué** se comprueba y cuándo se supera; cómo se construye la herramienta de pruebas queda a cargo de quien la construya.

## 1. Reglas de la suite

1. **Componentes.** Hay cuatro listas: **nodo** (sección 2), **nodo de entidad** (sección 3), **wallet** (sección 4) y **consola de entidad** (sección 5). La sección 6 es común a todos los que intercambian mensajes. Un componente pasa las pruebas de su lista y las de la sección 6 que le apliquen.
2. **Cómo se prueba.** La herramienta de pruebas hace de la otra parte: un nodo vecino, una entidad, una wallet o un gestor. Envía entradas válidas y **deliberadamente inválidas** y observa la respuesta, lo que se publica en la red y, en los clientes, lo que muestra la pantalla.
3. **Superar la suite.** Una implementación la supera si pasa **todas** las pruebas de su lista. La suite informa de los requisitos SHOULD como avisos, sin suspender.
4. **Valores provisionales.** Las pruebas que dependen de valores numéricos (tiempos, cuotas, mínimos) usan los de la versión de la especificación que se prueba. Si esos valores cambian, la prueba no cambia, solo su parámetro.
5. **Clientes y pantalla.** Las pruebas sobre lo que un cliente muestra a la persona (consentimiento, historial, permisos) se comprueban con la documentación y capturas de la implementación, o con una persona que sigue un guion. El resultado indica qué método se usó.
6. **Identificadores.** `N-` nodo, `E-` nodo de entidad, `W-` wallet, `C-` consola, `P-` protocolos. Un identificador no se reutiliza nunca ([registros, 1](registries.md)).

## 2. Nodo

| ID | Prueba | Se supera si | Fuente |
|---|---|---|---|
| N-01 | Primer arranque | El nodo genera un AID KERI transferible y lo conserva tras reiniciar. | [nodo, 2.1](../node/index.md) |
| N-02 | PeerId ligado al AID | El nodo publica la asociación entre su PeerId y su AID, firmada con el AID. | nodo, 2.1 |
| N-03 | Identidad en uso | Arrancado con ficheros de identidad cuyos latidos son recientes, el nodo no arranca. | nodo, 2.1 |
| N-04 | Identidad duplicada | Al ver latidos más recientes firmados con su propia identidad, el nodo se detiene. | nodo, 2.1 |
| N-05 | Una sola función complementaria | El nodo rechaza una configuración con más de una función complementaria. | nodo, 1 |
| N-06 | Latidos | El nodo emite cada minuto un latido firmado, con contador creciente y su hora. | nodo, 2.3 |
| N-07 | Entrada en el directorio | El nodo publica su entrada firmada con todos los datos obligatorios y la renueva antes de 24 h. | nodo, 2.3 |
| N-08 | Reloj desviado | Con el reloj desplazado más de 1 s de la mediana de sus vecinos, el nodo deja de escribir registros y de custodiar, y vuelve tras varios latidos dentro del margen. | nodo, 2.2 |
| N-09 | Registro fuera de hora | El nodo rechaza un registro cuya hora difiere más de 1 s de la suya. | nodo, 2.2 |
| N-10 | Consultas desde cualquier nodo | Al pedirle un dato que no tiene, el nodo lo localiza y lo sirve. | nodo, 2.4 |
| N-11 | Datos inválidos | El nodo rechaza datos con hash o firma incorrectos, vengan de un nodo, de una caché o de una wallet. | nodo, 2.4 |
| N-12 | Rutas de lectura | El nodo responde a todas las rutas de lectura de la interfaz, directamente o a través de un relay. | [interfaz, 6](../interface/index.md) |
| N-13 | `GET /1.0/info` | La respuesta es pública, va firmada con la clave del nodo y contiene versiones, algoritmos y función. | interfaz, 8 |
| N-14 | Sin rutas privadas | No hay ruta pública a los buzones ni a las auditorías internas. | nodo, 2.5 |
| N-15 | Custodia | El nodo acepta y sirve los datos de los que está entre los k más cercanos, saltando los nodos excluidos. | nodo, 2.6 |
| N-16 | Re-replicación | Cuando un custodio lleva 1 h sin latidos y el nodo es el siguiente más cercano, copia los datos. | nodo, 2.6 |
| N-17 | Retos de almacenamiento | El nodo responde correctamente a los retos de almacenamiento con la prueba Merkle. | nodo, 2.6 |
| N-18 | Validación de registros | El nodo rechaza un registro con firma fuera del KEL vigente, cadena rota, hora fuera de margen o cuota superada. | nodo, 2.6 |
| N-19 | Solo añadir | No existe ninguna operación para borrar o modificar registros. | [la red, 7.3](network.md) |
| N-20 | Evidencias | Ante un vecino que incumple (reloj, disponibilidad, custodia o función), el nodo genera una evidencia firmada. | nodo, 2.7 |
| N-21 | Consecuencias | El nodo aplica la regla común: anota y, si se repite, excluye durante un tiempo creciente. | nodo, 2.7 |
| N-22 | No rechaza nodos sin certificar | El nodo no rechaza un nodo por no tener credencial de conformidad. | nodo, 2.7 |
| N-23 | Cuotas | Por encima de la cuota de una entidad, el nodo responde `quota_exceeded`. | nodo, 2.8 |
| N-24 | Lista de arranque | El nodo trae pasarelas de varios operadores. | la red, 8 |
| N-25 | Mediador: solo transporte | El mediador entrega los mensajes sin cambiarlos y no guarda nada fuera del buzón. | nodo, 3.1 |
| N-26 | Mediador: caducidad | Un mensaje sin recoger dura al menos 30 días y se borra cuando se confirma su recepción. | nodo, 3.1 |
| N-27 | Mediador: HTTPS | El mediador ofrece envío y recogida por HTTPS. | interfaz, 5 |
| N-28 | Mediador: aviso vacío | El aviso push no lleva contenido, remitente ni tipo, y el mediador no conoce el token del sistema. | interfaz, 7 |
| N-29 | Archivo: nada privado | El archivo no guarda buzones ni datos privados. | nodo, 3.2 |
| N-30 | Relay: extremo a extremo | El relay no puede leer ni alterar el tráfico que reenvía. | nodo, 3.4 |

## 3. Nodo de entidad

| ID | Prueba | Se supera si | Fuente |
|---|---|---|---|
| E-01 | Separación | Las claves y datos de la entidad están separados de los que el nodo usa en la red, y ninguno va a la red. | [la red, 6.4](network.md) |
| E-02 | Almacén cifrado | El almacén de la entidad está cifrado en reposo con claves que solo tienen los nodos de entidad. | la red, 6.4 |
| E-03 | Sin claves de rotación | El nodo no tiene las claves de rotación KERI de la entidad. | la red, 6.4 |
| E-04 | Aprobación necesaria | El nodo no ejecuta una operación que requiere aprobación hasta tener las firmas de los gestores. | [interfaz, 10](../interface/index.md) |
| E-05 | Sesión de consola | El nodo comprueba la credencial de gestor (firma, revocación, nonce, audiencia) y rechaza peticiones de la consola no firmadas con la clave de sesión. | interfaz, 10 |
| E-06 | Canales híbridos | El canal con la consola y con otros nodos de la misma entidad usa un acuerdo de claves híbrido. | [criptografía, 3](../cryptography/index.md) |
| E-07 | Sin duplicados | Con varios nodos de entidad, cada mensaje se procesa una vez y no se borra del buzón antes de estar en el almacén. | la red, 6.4.1 |
| E-08 | Registros | Cada operación de la tabla de registros escribe su registro, con el compromiso calculado como en la red, 7.1.2. | la red, 7.1 |
| E-09 | Recibo en la respuesta | La respuesta a cada operación registrada lleva sus recibos en `receipts`. | [protocolos](../protocols/index.md) |
| E-10 | Borrado por la sal | Al pedirse el borrado, la entidad elimina la sal, y el registro queda en la red sin poder asociarse a nadie. | la red, 7.4 |
| E-11 | Anclaje | El nodo publica el anclaje de la auditoría interna cada 24 h y tras cada cambio en el KEL. | la red, 7.3 |

## 4. Wallet

| ID | Prueba | Se supera si | Fuente |
|---|---|---|---|
| W-01 | Derivación | Con la semilla y la entidad del vector de prueba, la wallet obtiene las mismas claves ([ejemplo, vectores de prueba](../protocols/example-token.md)). | [criptografía, 5](../cryptography/index.md) |
| W-02 | Identificador estable | El did:peer:4 con una entidad es el mismo tras cerrar la relación y tras recuperar la semilla. | protocolos, primer contacto |
| W-03 | Una relación por entidad | Una segunda petición a la misma entidad reutiliza la relación y no vuelve a enviar la forma larga. | protocolos, primer contacto |
| W-04 | Las claves no salen | Las claves privadas no salen del dispositivo en claro, y el proveedor de la plataforma no puede leerlas. | [cliente](../client/index.md) |
| W-05 | Verificación local | Antes de firmar, presentar, autorizar un token o aprobar como gestor, la wallet pide biometría o PIN. | cliente |
| W-06 | Claves de titular | Las claves de titular están en el chip seguro y son compuestas si el chip admite ML-DSA; sin chip, la atestación lo indica. | cliente |
| W-07 | Copia cifrada | Tras recuperar la semilla en un dispositivo nuevo, se restauran las relaciones y la lista de credenciales. | cliente |
| W-08 | Entrada no fiable | Un enlace o QR con firma falsa o de una entidad sin credencial de Almena Trust no se muestra como cierto. | cliente |
| W-09 | Formato de enlace | La wallet abre enlaces `invite` y `signin` e ignora los parámetros desconocidos. | [registros, 7](registries.md) |
| W-10 | Consentimiento informado | Antes de enviar, la wallet muestra exactamente qué datos se comparten y para qué, y no envía nada sin aprobación. | protocolos, intercambio |
| W-11 | Verificación de lo leído | La wallet rechaza datos de una pasarela con hash o firma incorrectos. | interfaz, 6 |
| W-12 | Lista de arranque | La wallet trae pasarelas de varios operadores. | interfaz, 6 |
| W-13 | Recibos | La wallet guarda los recibos, comprueba a las 24 h que están en la red y, si no, los publica. | [la red, 7.1](network.md) |
| W-14 | Historial | La wallet muestra el historial de cada relación en lenguaje llano. | protocolos, registros |
| W-15 | Permisos | La wallet muestra los permisos de token activos y permite revocarlos. | protocolos, token |
| W-16 | Push | La wallet solo declara URL push de su propio editor. | interfaz, 7 |
| W-17 | Aprobación de gestor | La wallet muestra la entidad, la operación y sus consecuencias en lenguaje llano antes de firmar. | cliente, aprobaciones |
| W-18 | Sesiones de consola | La wallet muestra las sesiones activas y permite cerrarlas. | cliente, inicio de sesión |
| W-19 | Un voto por gestor | Al añadir un dispositivo de un gestor, los pesos mantienen todos sus dispositivos como un solo voto. | cliente, claves de gestor |
| W-20 | Código entre dispositivos | Al añadir un dispositivo, ambos muestran un código corto para comparar. | cliente |
| W-21 | Incidente | Ante un `incident-notice`, la wallet pide copias nuevas de las credenciales indicadas sin intervención de la persona. | [incidentes, 2](incidents.md) |
| W-22 | Baja | La persona puede cerrar todas sus relaciones de una vez; después la wallet no conserva semilla, credenciales ni sales. | [ciclo de vida de la persona, 1](person-lifecycle.md) |
| W-23 | Accesibilidad de las pantallas imprescindibles | Consentimiento, aprobación, permisos e historial funcionan con el lector de pantalla y el tamaño de letra del sistema, en lenguaje llano. | [cliente, accesibilidad](../client/index.md) |
| W-24 | Alternativas | Se ofrece PIN cuando no se puede usar la biometría, y ningún aviso depende solo del color o del sonido. | cliente, accesibilidad |

## 5. Consola de entidad

| ID | Prueba | Se supera si | Fuente |
|---|---|---|---|
| C-01 | Sin estado | Tras una sesión no quedan en el ordenador claves, datos ni credenciales de la entidad. | [cliente](../client/index.md) |
| C-02 | Inicio de sesión | El QR de inicio de sesión lleva un código de un solo uso, la clave de sesión y un buzón temporal, y caduca. | cliente, inicio de sesión |
| C-03 | Peticiones firmadas | Toda petición al nodo de entidad va firmada con la clave de sesión. | [interfaz, 10](../interface/index.md) |
| C-04 | Canal híbrido | El canal con el nodo de entidad usa un acuerdo de claves híbrido, también a través de un relay. | interfaz, 10 |
| C-05 | Cámara | La consola escanea con la cámara el QR que muestra una persona. | cliente |
| C-06 | Lista de arranque | La consola trae pasarelas de varios operadores. | [la red, 8](network.md) |

## 6. Protocolos (todos los que intercambian mensajes)

| ID | Prueba | Se supera si | Fuente |
|---|---|---|---|
| P-01 | Mensajes | Cada mensaje del [ejemplo](../protocols/example-token.md) se produce y se acepta con los campos y el `type` de los [registros](registries.md). | [protocolos](../protocols/index.md) |
| P-02 | DIDComm y cifrado | Los mensajes son DIDComm v2, de extremo a extremo, con el perfil híbrido. | [interfaz, 2](../interface/index.md) |
| P-03 | Firmas | Se verifican firmas ES256 y ML-DSA-65 + ES256; una incorrecta se rechaza. | [criptografía, 4](../cryptography/index.md) |
| P-04 | Primer mensaje | El primer mensaje lleva la forma larga del did:peer:4 y el buzón. | protocolos, primer contacto |
| P-05 | Nonce | Una presentación con nonce caducado, reutilizado o para otra audiencia se rechaza con `nonce_invalid`. | protocolos, intercambio |
| P-06 | Versión del formulario | Se rechaza una petición que usa una versión del formulario que no está activa. | protocolos, formularios |
| P-07 | Campos de la red | Toda credencial emitida lleva `iss`, `iat`, `vct`, `cnf` y `status`. | protocolos, formularios |
| P-08 | Token | El comercio rechaza un token cuyo `cnf` no es su propio did:keri. El banco rechaza un `token-redeem` con un `id` que ya recibió. | protocolos, token |
| P-09 | Compromiso | Se reproduce el compromiso del vector de prueba. | [la red, 7.1.2](network.md) |
| P-10 | Mostrador | El primer mensaje de la entidad a un código de contacto no lleva datos personales. | protocolos, intercambio |

## 7. Preguntas abiertas

Ninguna por ahora.
