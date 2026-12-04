---
title: "Fricciones con la regulación"
sidebar:
  order: 11
---

Registro de los puntos en los que el diseño de Almena se encuentra con la regulación, como pide [visión, 5.3](vision.md): qué dice la norma, qué hace Almena y por qué. Es informativo y **no es asesoramiento jurídico**: cada entrada debe revisarla un experto antes de publicar la especificación.

Almena es global. Esta versión cubre los tres marcos europeos que más afectan a su diseño (RGPD, eIDAS 2 y PSD2); otras regiones se añaden a medida que se analizan (sección 4).

**Estado de cada entrada:** *alineado* (el diseño ya cumple), *divergencia aceptada* (Almena hace otra cosa a propósito, con una justificación y una vía de salida) o *pendiente de revisión* (necesita la opinión de un experto).

## 1. RGPD (Reglamento General de Protección de Datos de la UE)

| ID | Qué dice la norma | Qué hace Almena | Estado |
|---|---|---|---|
| G-01 | Derecho de supresión: los datos personales deben poder borrarse. | Los registros de actividad son inmutables, pero solo llevan un hash con sal. Borrar la sal (entidad y wallet) deja el registro anónimo ([la red, 7.4](network.md)). | Pendiente de revisión |
| G-02 | Los datos seudonimizados siguen siendo datos personales. | Para quien tiene la sal (la entidad y la persona) un registro está seudonimizado; para los nodos y cualquier otro es anónimo, porque nunca tienen la sal. | Pendiente de revisión |
| G-03 | Quien trata datos personales debe tener un papel (responsable o encargado) y una base legal. | Los custodios y archivos solo guardan datos públicos sin datos personales. Los **mediadores** ven la dirección IP y la actividad de los buzones: son los que más probablemente se consideren encargados, y los operan voluntarios sin contrato con la persona. | Pendiente de revisión |
| G-04 | Las transferencias de datos personales fuera de la UE necesitan garantías. | La red es global. Los mensajes van cifrados de extremo a extremo y el mediador no puede leerlos; lo que cruza fronteras en claro son metadatos (dirección IP, horas). | Pendiente de revisión |
| G-05 | Información al interesado y minimización. | Cada campo de un formulario declara su finalidad, y la wallet muestra exactamente qué se comparte y para qué antes de aprobar ([protocolos](../protocols/index.md)). La preferencia por pruebas en lugar de datos (F4) minimiza. | Alineado |
| G-06 | Derecho de acceso y portabilidad. | La persona guarda sus credenciales y el historial de cada relación en su wallet, con los recibos. | Alineado |
| G-07 | La entidad responde de los datos que recibe. | Almena no interviene en lo que la entidad hace con los datos (P10). | Alineado |

## 2. eIDAS 2 y la Cartera Europea de Identidad Digital (EUDI)

| ID | Qué dice el marco | Qué hace Almena | Estado |
|---|---|---|---|
| E-01 | La cartera EUDI emite y presenta con OpenID4VCI y OpenID4VP. | DIDComm v2 para todos los intercambios. Usa el mismo formato de credencial (SD-JWT VC) y el mismo lenguaje de consulta (DCQL), así que es posible un puente entre los dos mundos. | Divergencia aceptada. Vía de salida: un perfil o un puente a OpenID4VCI/VP en una versión posterior. |
| E-02 | Las carteras EUDI las certifican los Estados miembros y son las únicas que pueden guardar el PID (datos de identificación de la persona). | Una wallet de Almena no es una cartera EUDI. No la sustituye: puede convivir con ella en el mismo teléfono. | Divergencia aceptada |
| E-03 | Emisores y partes usuarias se registran y figuran en listas de confianza, con certificados X.509. | Almena Trust verifica la identidad legal y el dominio de una entidad; las entidades usan did:keri. Almena Trust no es un prestador cualificado de servicios de confianza. | Divergencia aceptada. Vía de salida: una entidad puede ligar su did:keri con su certificado X.509 en una credencial. |
| E-04 | Las partes usuarias registran qué datos pedirán y para qué. | Cada formulario declara los datos y su finalidad, de forma pública y firmada. No es un registro oficial. | Alineado en parte |
| E-05 | Un nivel de garantía alto exige hardware seguro certificado para las claves de titular. | El chip seguro es la norma; sin él, se permite un almacén cifrado por software, con aviso. La wallet declara dónde están las claves, el emisor lo escribe en cada copia y el verificador decide; es una declaración, no una prueba certificada ([cliente](../client/index.md)). | Divergencia aceptada |
| E-06 | Los algoritmos criptográficos de la arquitectura (ARF) son clásicos. | Firmas compuestas poscuánticas (ML-DSA-65 + ES256) y cifrado híbrido. Un verificador EUDI no entiende la firma compuesta. | Divergencia aceptada. Vía de salida: emitir solo con ES256 donde la interoperabilidad lo exija ([criptografía](../cryptography/index.md)). |
| E-07 | No vinculación mediante lotes de credenciales de un solo uso. | Lotes de copias, que comparten su posición en la lista de revocación ([visión, 5.2](vision.md)). | Alineado en parte |

## 3. Pagos (PSD2 de la UE)

| ID | Qué dice la norma | Qué hace Almena | Estado |
|---|---|---|---|
| P-01 | Autenticación reforzada del cliente en los pagos, con excepciones para cobros iniciados por el comercio bajo un mandato. | El token es un permiso que la persona concede una vez, con biometría o PIN, y después el comercio cobra sin la persona ([UC-01](use-cases.md)). Encaja en el modelo de cobro iniciado por el comercio; cómo se ejecuta el pago es asunto del banco (P10). | Pendiente de revisión |

## 4. Otras regiones

Las leyes de protección de datos, identidad electrónica y pagos de otras regiones se analizarán en versiones posteriores. Hasta entonces, una entidad aplica la ley que le corresponda (P10), y las medidas generales de Almena (minimización, consentimiento, cifrado, supresión por la sal) están pensadas para no depender de una región concreta.

## 5. Preguntas abiertas

1. **Revisión experta.** Todas las entradas *pendientes de revisión* necesitan una opinión jurídica antes de publicar la especificación.
