# RUIIDOTIBIO — DIGITAL LIFE ARCHIVE
Sitio estático (HTML/CSS/JS, sin dependencias) + Control Center local. Requiere Node 18+.

## Comandos
- `npm install` (opcional: instala `sharp` para optimizar imágenes y crear miniaturas al subirlas)
- `npm run admin` → Control Center en http://127.0.0.1:4174/admin (solo tu computadora)
- Vista previa del sitio con borradores: botón "Vista previa" (http://127.0.0.1:4174/preview/)
- `npm run build` → genera `dist/` (solo contenido publicado y medios usados)
- `npm run preview` → revisa `dist/` en http://127.0.0.1:4173
- `npm test` → prueba de humo (seguridad, guardado, build)

## Flujo de publicación
1. `npm run admin`, edita y pulsa Guardar. 2. Vista previa. 3. "Generar sitio" (o `npm run build`).
4. Sube el repo a GitHub (rama `main`) y activa Pages → Source: GitHub Actions; el workflow `.github/workflows/pages.yml` publica `dist/`.
   Con otro hosting estático, sube el contenido de `dist/`.

## Dónde vive todo
`content/site.json` (textos, páginas, tema) · `content/media/` (imágenes/videos) · `content/_history/` (privado, no se publica).
Borradores (`draft`) nunca salen en el build. Exportar/Importar maneja el JSON; los medios se copian con la carpeta `content/media`.

## Seguridad
Servidor en 127.0.0.1; verifica Host, Origin y cabecera propia en escrituras; rutas protegidas contra traversal; el build falla si detecta archivos privados.
