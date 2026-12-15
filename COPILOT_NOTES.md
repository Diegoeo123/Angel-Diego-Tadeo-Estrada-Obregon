# Notas para GitHub Copilot — RUIIDOTIBIO

Lee este archivo completo antes de proponer cambios. Responde en español.

## Qué es el proyecto
Sitio personal con forma de cámara digital compacta (2002–2006). Sitio público 100 % estático (`site/`) + administrador local (`control-center/`). Sin frameworks ni dependencias de runtime; la única dependencia opcional es `sharp` (solo en el admin).

## Mapa de archivos
- `site/` → sitio público (`index.html`, `style.css`, `app.js`). Estado de la cámara en `app.js` (modos REC / PLAY / CAM).
- `content/site.json` → TODO el contenido (textos, páginas, tema). `content/media/` → imágenes, GIF y videos. `content/_history/` → privado.
- `control-center/server.js` → servidor local en 127.0.0.1:4174. `admin.html` → panel. `edit.js` → modo edición en vivo.
- `scripts/build.js` → genera `dist/` (solo publicado). `scripts/test.js` → pruebas de humo (`npm test`).

## Reglas que no se rompen
1. El servidor escucha SOLO en `127.0.0.1`. No cambiar a `0.0.0.0` ni añadir CORS.
2. Todo endpoint que escribe exige `Origin` local y la cabecera `X-RCC: 1`. No quitar esas comprobaciones.
3. `dist/` nunca contiene `control-center/`, `_history/`, `edit.js`, claves ni originales. El build falla si los detecta.
4. Sin contraseñas, tokens ni claves en JS público. No agregar login "en el cliente": en un sitio estático es falso.
5. Contenido editable va en `content/site.json`, nunca escrito dentro del código.
6. Sin autoplay de video. Sin librerías pesadas. Mantén `site/` por debajo de ~60 KB sin contar medios.
7. Respeta `prefers-reduced-motion` en toda animación nueva.

## Modo administrador (solo para el dueño)
- Es el MODO EDICIÓN: se abre con `npm run admin` y entrando a `http://127.0.0.1:4174/preview/` → botón "✎ EDITAR".
- El servidor inyecta `edit.js` únicamente en `/preview/`. Por eso el sitio publicado no tiene forma de entrar al modo edición: la seguridad es que el código no existe en producción, no una contraseña.
- Edita lo que se ve en la cámara: título, introducción, tipo y estado de la página; en cada elemento texto, enlace (https, mailto, YouTube), imagen o GIF (se sube con `/api/upload`), estado y orden. Guardar escribe `content/site.json` y crea historial.
- Si hay que endurecerlo: añadir un token aleatorio en `content/.admin-token` (ignorado por git), exigirlo en la cabecera de escrituras y mostrarlo en consola al arrancar. Nunca versionarlo.
- GIF: permitidos (`.gif`), se guardan sin recomprimir. Sugerir máximo ~1.5 MB por GIF.

## Modo cámara (CAM)
- MODE cicla REC → PLAY → CAM. En CAM se pide la cámara (`getUserMedia`, requiere HTTPS o localhost). Si se niega o no existe, OK abre selector de foto.
- `retro()` en `app.js` aplica: recorte 4:3, zoom digital, 320×240 reescalado sin suavizado, tono cálido, ruido, viñeta y fecha naranja. Se exporta JPEG calidad .6; OK descarga.
- Mejoras posibles: carrete de fotos en memoria, filtros alternos (B/N, sepia), temporizador de 3 s, flash simulado. Mantener todo en el cliente: las fotos NO se suben a ningún servidor.
- Safari antiguo no soporta `ctx.filter`: ya hay degradación; no añadir librerías por eso.

## Checklist de optimización (hacer en este orden)
1. Imágenes: usar `npm install` para activar `sharp` (WebP 1600 px + miniatura 480 px). Reconvertir las existentes. Añadir `width`/`height` o `aspect-ratio` a cada `<img>` para evitar saltos.
2. Carga: mantener `loading="lazy"` en miniaturas; el primer render no debe descargar medios. Videos con `preload="none"`. Considerar `decoding="async"`.
3. JS: no añadir dependencias. Si `app.js` supera ~25 KB, dividir modo CAM en un módulo cargado con `import()` solo al entrar a CAM.
4. CSS: evitar `filter`/`box-shadow` costosos sobre áreas grandes en animación; animar solo `transform` y `opacity`.
5. Caché: en hosting propio, `Cache-Control: immutable` para `media/` con nombre con hash; `no-cache` para `content.json` e `index.html`.
6. `content.json`: si crece mucho, dividir por sección y cargar cada una al entrar.
7. Fuentes: usar tipografías del sistema (ya es así); no cargar webfonts.
8. Medir: Lighthouse móvil ≥ 95 en Rendimiento y Accesibilidad. Probar con la CPU a 4× de ralentización.
9. Accesibilidad: foco visible, botones con `aria-label`, texto alternativo editable por imagen (campo `alt` pendiente en el esquema).

## Flujo de trabajo
Antes de cada cambio: `npm test`. Después: `npm run build && npm run preview`. No avances si alguna prueba falla. Explica qué archivos tocaste.

## Pendientes sugeridos
- Campo `alt` por imagen y editor en modo edición.
- Reordenar páginas desde el modo edición (hoy está en `/admin`).
- Exportar/importar incluyendo medios en un `.zip`.
- Sonidos retro opcionales (apagados por defecto).
