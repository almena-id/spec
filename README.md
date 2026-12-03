# Almena Network

Especificaciones de Almena, publicadas como sitio de documentación con [Starlight](https://starlight.astro.build/).

## Dónde está el contenido

```
src/content/docs/
  index.mdx            Portada en inglés (idioma de referencia)
  v2026-12-beta/            Edición inglesa de la v2026-12-beta (la de referencia)
  es/
    index.mdx          Portada en español
    v2026-12-beta/          Edición española de la v2026-12-beta
      index.md         Introducción
      conventions.md   Convenciones
      framework/  interface/  protocols/  node/  client/
```

- **Versiones:** se nombran con el año y el mes de publicación (`vAAAA-MM`, con el sufijo `-beta` mientras es un borrador abierto a cambios; no todos los meses hay versión). Cada versión es una carpeta (`v2026-12-beta/`) y una parte de la URL (`/es/v2026-12-beta/…`). La lista ordenada está en `src/versions.mjs`: para publicar una versión nueva, copia la carpeta de la última en inglés y en español con el nuevo nombre y añádela al principio de esa lista. `/latest/` redirige a la más reciente, y el selector de la barra lateral cambia de versión.
- **Idiomas:** el inglés va en la raíz y el español en `es/`, con los mismos nombres de fichero. Si a una página en español le falta traducción, Starlight muestra la inglesa.
- **Estilo:** inspirado en el tema Terminal Noir (fondo casi negro o papel cálido, grises, un único acento ámbar; titulares con serif Newsreader, texto con Inter y etiquetas con JetBrains Mono). Está todo en `src/styles/almena.css`; las fuentes vienen de los paquetes `@fontsource-variable`.
- Los enlaces entre documentos se escriben como enlaces relativos a ficheros `.md` (`../framework/vision.md`); `plugins/remark-md-links.mjs` los convierte en URLs del sitio.

## Diagramas

Los diagramas de secuencia y de flujo se escriben como código [Mermaid](https://mermaid.js.org/) dentro del Markdown, en un bloque con un título opcional, que sale como pie:

````md
```mermaid title="Primer contacto"
sequenceDiagram
    participant W as Wallet
    participant E as Entidad
    W->>E: request
    E-->>W: ack
```
````

`plugins/remark-mermaid.mjs` convierte el bloque y `src/components/Mermaid.astro` lo dibuja en el navegador con los colores del tema (claro u oscuro), y lo vuelve a dibujar al cambiar de tema. Cada diagrama va en las dos lenguas y debe reflejar fielmente el texto de la especificación.

## Comandos

Con [Task](https://taskfile.dev) (`task` lista todas):

```bash
task dev           # servidor local en http://localhost:4321
task build         # genera el sitio estático en dist/
task preview       # sirve el sitio ya generado
task check-links   # genera el sitio y comprueba que no hay enlaces internos rotos
task clean         # borra dist/ y la caché
```

Sin Task: `npm install`, `npm run dev` y `npm run build`.

## Notas de implementación

El sitio contiene solo la especificación Almena Network. Lo que se sacó de ella por ser de implementación (Almena ID, tecnología, plataformas, despliegue) está en `IMPLEMENTATION-NOTES.md`. Ese fichero no se publica y está pensado para llevarlo al proyecto de la implementación.

## Ecosistema (catálogo de implementaciones)

La página Ecosistema (`/ecosystem/`, `/es/ecosystem/`) lista las implementaciones de nodo y de cliente. Cada implementación es un fichero YAML en `src/content/implementations/`; copia `_template.yaml` (los ficheros que empiezan por `_` no se publican). El menú superior está en `src/components/SocialIcons.astro`.
