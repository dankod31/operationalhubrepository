# Publicar la demo en GitHub Pages

Esta carpeta `docs/` es una **versión estática** del Operational Hub para enseñar la interfaz a un cliente. No usa servidor Node.js ni login real.

## Contenido de la demo

- **index.html** — Portada con botón "Ver dashboard demo"
- **data/demo-data.json** — Datos de ejemplo (tracks, modelos, tareas, work products)
- **css/styles.css** — Estilos del dashboard
- **js/app.js** — Lógica en modo estático (cambios de estado solo en memoria)

## Cómo publicar en GitHub Pages

1. **Sube el repositorio a GitHub** (si aún no está):
   ```bash
   git add .
   git commit -m "Añadir build estático para GitHub Pages"
   git push origin main
   ```

2. **Activa GitHub Pages en el repositorio:**
   - Ve a **Settings** → **Pages**
   - En **Source** elige: **Deploy from a branch**
   - En **Branch** selecciona `main` y la carpeta **/docs**
   - Guarda (**Save**)

3. **Espera 1–2 minutos.** La URL quedará:
   - `https://<tu-usuario>.github.io/operationalhub/`

4. **Comparte ese enlace** con tu cliente. Al abrirlo verán la portada; al pulsar "Ver dashboard demo" se carga el dashboard con datos de ejemplo.

## Nota

- Los cambios de estado de tareas (dropdown) solo se ven en la sesión actual; al recargar la página se restablecen.
- Para la app completa con login y persistencia, hay que desplegar el Node.js (por ejemplo en Hostinger) como se indica en el README principal.
