---
title: "Casos de uso de referencia"
sidebar:
  order: 6
---

Casos que ilustran lo que Almena pretende hacer posible. Son **ejemplos representativos** de familias de casos que la plataforma debe cubrir, no una lista cerrada. No son normativos: sirven para comprobar que las especificaciones permiten estos escenarios y para tomar decisiones de diseño.

Almena aspira a ser **exigente y transgresora** en lo funcional y lo técnico. Estos casos van deliberadamente más allá de lo que hacen hoy las plataformas de identidad.

---

## UC-01. Autorización de cargo sin compartir la cuenta bancaria

### Idea

Un banco es **proveedor** de un dato: la cuenta bancaria de una persona. La persona es la **propietaria** de ese dato y decide con qué entidad lo usa. Pero no comparte el dato en sí: comparte un **token de autorización** que permite a esa entidad efectuar cargos sin llegar a conocer la cuenta.

### Participantes

| Participante | Rol |
|---|---|
| Persona | Holder. Propietaria de la cuenta y quien autoriza. |
| Banco | Issuer. Proveedor del dato y emisor del token. |
| Comercio (o cualquier entidad acreedora) | Destinatario del token. Lo usa para cobrar. |

### Flujo

1. La persona tiene una relación pairwise con el banco y otra con el comercio.
2. El comercio solicita a la persona un medio de cobro.
3. La persona, desde su wallet, pide al banco un token de autorización **para ese comercio concreto**.
4. El banco genera el token con la autorización de la persona y se lo entrega a ella, que lo pasa al comercio (ver [protocolos](../protocols/index.md)).
5. El comercio recibe el token. No contiene la cuenta.
6. Cuando el comercio quiere cobrar, presenta el token al banco. El banco comprueba que el token es válido, que lo presenta la entidad a la que está ligado y que la autorización sigue vigente, y efectúa el cargo.

### Propiedades del token

- **Personal e intransferible.** Solo la entidad a la que va destinado puede usarlo. Si otro lo presenta, el banco lo rechaza.
- **No revela el dato.** El comercio nunca conoce la cuenta.
- **Revocable** en cualquier momento por la persona y por el banco, con registro en la red.
- **Renovación**: la pide el comercio al banco mientras el permiso de la persona siga vigente; cada renovación se registra.
- **Trazable.** Su emisión, cada uso y su revocación quedan registrados en la red, sin datos personales.

### Qué aporta frente a lo actual

Es un ejemplo del nivel 3 de exposición (ver [visión, 2.8](vision.md) y el principio F4): el comercio obtiene lo que necesita, poder cobrar, sin recibir el dato. Un procedimiento regulatorio podría exigir aun así un certificado de titularidad (nivel 1), que Almena también admite.

Hoy el comercio guarda el IBAN de cada cliente. Si sufre una brecha, se exponen las cuentas de todos. Con Almena, una brecha en el comercio solo expone tokens que nadie más puede usar.

### Implicaciones para la especificación

- **Credencial vs. token.** El token no es una credencial verificable clásica (no describe al holder, sino que otorga un permiso). Se modela como una credencial de tipo especial cuyo titular es el comercio.
- **Vinculación a la entidad destinataria.** El token debe estar ligado al DID público del comercio, y el banco debe poder comprobar que quien lo presenta controla ese DID.
- **Renovación.** La inicia el comercio, cada renovación genera un registro (`token.issued`) y se detiene al revocar el permiso.
- **Anonimato.** El token solo lleva una referencia al azar distinta en cada token; el comercio no conoce el pairwise de la persona con el banco, y el banco solo sabe a qué comercio autoriza ([protocolos](../protocols/index.md)).

### Alcance

Entra completo en la v2026-12-beta, incluida la relación entre entidades (comercio y banco) que exige el canje del paso 6.

---

## UC-02. Demostrar la mayoría de edad sin dar la fecha de nacimiento

### Idea

Una persona necesita demostrar a una entidad que es **mayor de edad**. La entidad solo necesita saber eso: no la fecha de nacimiento, ni el nombre, ni ningún otro dato del documento de identidad.

### Participantes

| Participante | Rol |
|---|---|
| Persona | Holder. |
| Entidad emisora (por ejemplo, una administración pública) | Issuer de una credencial de identidad que incluye la fecha de nacimiento. |
| Entidad verificadora (por ejemplo, una tienda en línea o un servicio con restricción de edad) | Verifier. |

### Flujo

1. La persona tiene en su wallet una credencial de identidad emitida por la entidad emisora, con su fecha de nacimiento.
2. La entidad verificadora solicita, dentro de su relación pairwise con la persona, una prueba de que es mayor de edad.
3. La wallet responde con el **predicado** ("mayor de edad") sin revelar la fecha. El issuer incluye en la credencial claims booleanos como `age_over_18`, y la wallet revela solo ese claim mediante divulgación selectiva (SD-JWT).
4. La entidad verificadora comprueba la prueba: que el predicado se cumple, que la credencial de origen la emitió un issuer en el que confía, que no está revocada y que pertenece a quien la presenta.
5. La operación queda registrada en la red sin datos personales.

### Qué aporta frente a lo actual

Hoy se pide una foto del documento de identidad o la fecha de nacimiento, y el verificador la guarda. Con Almena, el verificador solo obtiene un "sí" verificable. Es el nivel 3 de exposición (ver [visión, 2.8](vision.md) y el principio F4).

### Implicaciones para la especificación

- **Predicados.** El intercambio de presentación debe poder pedir y responder predicados, no solo atributos. Decidido: el **issuer precalcula los predicados** como claims booleanos (`age_over_16`, `age_over_18`, `age_over_21`…) y la wallet revela solo el necesario. Ventaja: funciona con P-256 y SD-JWT. Inconveniente: solo se pueden probar los predicados que el issuer haya incluido.
- **No correlación.** Si la wallet presenta siempre la misma credencial, los verifiers podrían correlacionar presentaciones por la firma. Decidido: el issuer emite **lotes de credenciales de un solo uso**, y la wallet usa una distinta en cada presentación.
- **Tiempo.** Un claim como `age_over_18` puede volverse cierto con el tiempo (nunca dejar de serlo). Conviene que la credencial tenga caducidad (la decide el emisor) para que se reemita con los predicados actualizados.
- **Umbral variable.** La mayoría de edad no es la misma en todos los países. La solicitud debe indicar el umbral, y el issuer debe emitir los umbrales relevantes.
- **Vinculación al holder.** La prueba debe demostrar que la credencial pertenece a quien la presenta, sin revelar su identificador con el issuer.

### Alcance

Entra en la v2026-12-beta.

