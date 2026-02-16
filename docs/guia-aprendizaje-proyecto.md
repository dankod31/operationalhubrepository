# Guía para aprender el proyecto — 3i BAIRD Lab Operational Hub

Esta guía te ayuda a entender la estructura, el flujo y las piezas clave del proyecto.

---

## 1. ¿Qué es este proyecto?

Es un **dashboard de centro de mando** (Fase 1) para uso interno en **3ibairdlab.com**. Sirve para:

- Ver el progreso general del lab (tracks, modelos, tareas).
- Gestionar tareas por track (Infrastructure, Knowledge, Dataset).
- Controlar acceso por roles: **admin**, **dev**, **viewer**.

**Stack actual:** Node.js (servidor HTTP nativo), HTML/CSS/JS en el frontend, datos en archivos JSON.

---

## 2. Estructura de carpetas

```
operationalhub/
├── server.js          ← Backend: API, auth, servir archivos
├── package.json       ← Scripts y dependencias (solo Node, sin npm extra)
├── data/
│   ├── users.json     ← Usuarios y contraseñas hasheadas (PBKDF2)
│   └── hub-data.json  ← Tracks, tareas, modelos, work products
├── public/
│   ├── index.html     ← Una sola página: login + dashboard
│   ├── css/styles.css ← Estilos (tema oscuro, cards, progreso)
│   └── js/app.js      ← Lógica del frontend (vistas, llamadas API)
└── docs/
    ├── phase2-roadmap.md
    └── guia-aprendizaje-proyecto.md  ← Esta guía
```

**Orden sugerido para leer:** `README.md` → `server.js` → `public/js/app.js` → `public/index.html` → `data/hub-data.json`.

---

## 3. Flujo de la aplicación

### 3.1 Arranque

1. Ejecutas `npm start` → se lanza `node server.js`.
2. El servidor escucha en `http://localhost:3000` (o el `PORT` que definas).
3. Al abrir `/`, el servidor sirve `public/index.html`.

### 3.2 Autenticación

1. **Frontend** (`app.js`): al cargar la página se llama a `GET /api/session`.
2. Si no hay sesión válida → se muestra la vista de **login** (`#login-view`).
3. El usuario envía usuario y contraseña con **POST** a `/api/auth/login`.
4. **Backend** (`server.js`):
   - Lee `data/users.json`.
   - Comprueba usuario y contraseña con `verifyPassword()` (PBKDF2).
   - Si es correcto: crea una sesión en memoria, genera una cookie `hub_session` (HttpOnly, SameSite=Strict) y responde con los datos del usuario.
5. El frontend guarda el estado, oculta login, muestra dashboard y llama a `loadHubData()`.

### 3.3 Dashboard (datos del hub)

1. **Frontend** llama a `GET /api/hub` (con la cookie de sesión).
2. **Backend**:
   - Comprueba sesión con `getSession(req)`.
   - Lee `data/hub-data.json`.
   - Ajusta los datos según el rol con `sanitizeDataForRole()`:
     - **viewer**: solo lectura (tasks no editables).
     - **admin** / **dev**: pueden editar estado de tareas.
3. El frontend recibe JSON con: `tracks`, `tasks`, `models`, `workProducts`, `overallProgress`, `currentUser`, `permissions`.
4. **app.js** pinta:
   - Anillo de progreso global.
   - Estado de Model A y Model B.
   - Cards de los 3 tracks (con botón "View Details").
   - Lista de work products.
   - Panel de detalle del track seleccionado con tablero de tareas (Not Started / In Progress / Completed).

### 3.4 Actualizar una tarea

1. Usuario con rol **admin** o **dev** cambia el `<select>` de estado de una tarea.
2. **Frontend** envía **POST** a `/api/tasks/update` con `{ taskId, status }`.
3. **Backend**:
   - Comprueba sesión y que el rol no sea `viewer`.
   - Valida que `status` sea uno de: `Not Started`, `In Progress`, `Completed`.
   - Busca la tarea en `hub-data.json`, actualiza `status` y, si aplica, `dateStarted` o `dateCompleted`.
   - Guarda el JSON en disco con `saveJson()`.
4. El frontend vuelve a cargar datos con `loadHubData()` y re-renderiza.

---

## 4. Archivos clave y qué hace cada uno

### `server.js`

| Sección / función | Qué hace |
|-------------------|----------|
| `loadJson` / `saveJson` | Leer y escribir JSON en `data/`. |
| `parseCookies` | Extraer cookies de la cabecera para leer `hub_session`. |
| `verifyPassword` | Comparar contraseña con el hash PBKDF2 en `users.json`. |
| `getSession` | Validar cookie, comprobar expiración, refrescar TTL. |
| `requireAuth` | Si no hay sesión, responde 401 y devuelve `null`. |
| `sanitizeDataForRole` | Añade `editable` y `permissions` según rol. |
| Rutas `POST /api/auth/login` | Login y creación de sesión + cookie. |
| Rutas `POST /api/auth/logout`, `GET /api/session` | Cerrar sesión y consultar sesión actual. |
| `GET /api/hub` | Datos del hub filtrados por rol. |
| `POST /api/tasks/update` | Actualizar estado de una tarea y persistir en `hub-data.json`. |
| `pathname === '/'` y archivos estáticos | Sirve `index.html` y archivos de `public/`. |

### `public/js/app.js`

| Variable / función | Qué hace |
|--------------------|----------|
| `state` | Objeto global: `data` (respuesta de `/api/hub`), `selectedTrack`, `user`. |
| `request(path, options)` | Wrapper de `fetch` que hace JSON y lanza si `!response.ok`. |
| `setView(authenticated)` | Muestra login o dashboard según sesión. |
| `renderOverall`, `renderModels`, `renderTracks`, `renderWorkProducts` | Rellenan las secciones del dashboard con los datos del hub. |
| `renderTrackDetail()` | Pinta el detalle del track y el tablero de tareas (columnas por estado). |
| `taskCard(task)` | Genera HTML de una tarea; si hay permiso `write`, incluye el `<select>` para cambiar estado. |
| `loadHubData()` | Llama a `/api/hub`, guarda en `state.data`, llama a `renderDashboard()`. |
| `initialize()` | Al cargar la página: `GET /api/session` y, si está autenticado, muestra dashboard y carga datos. |
| Listeners del formulario de login y del botón logout | Envían login/logout y actualizan la vista. |

### `data/hub-data.json`

- **phase**, **overallProgress**: texto de fase y porcentaje global.
- **tracks**: array de tracks (id, name, purpose, completion, currentMilestone, targetCompletion, lead).
- **models**: Model A y Model B con status y lastUpdated.
- **workProducts**: enlaces a informes, presentaciones, datasets, logs.
- **tasks**: tareas con id, trackId, title, description, owner, status, dateStarted, dateCompleted.

El backend modifica solo `tasks` (status y fechas) al usar `/api/tasks/update`.

### `data/users.json`

- Array de usuarios: `username`, `passwordHash` (formato `salt:hash` PBKDF2), `role` (`admin`|`dev`|`viewer`), opcionalmente `displayName`.

Cuentas de prueba (cambiar en producción):  
`admin` / `Admin@3i2026`, `dev` / `Dev@3i2026`, `viewer` / `Viewer@3i2026`.

---

## 5. Cómo probar mientras aprendes

1. **Arrancar:** en la raíz de `operationalhub` ejecuta `npm start`.
2. **Login:** abre `http://localhost:3000`, inicia sesión con `admin` / `Admin@3i2026`.
3. **Dashboard:** revisa progreso global, modelos, tracks y work products.
4. **Detalle de track:** en un track pulsa "View Details" y mira el tablero de tareas.
5. **Editar tarea:** con admin o dev, cambia el estado en un desplegable; recarga la página y comprueba que el cambio está en `data/hub-data.json`.
6. **Rol viewer:** cierra sesión, entra con `viewer` / `Viewer@3i2026` y comprueba que no ves desplegables de estado (solo lectura).

---

## 6. Próximos pasos (Fase 2)

En `docs/phase2-roadmap.md` se describe la evolución hacia base de datos, OAuth y mejoras de seguridad. La Fase 1 está pensada para migrar después a Express, Postgres y un proveedor de identidad sin reescribir toda la lógica.

---

## Resumen en una frase

**Backend (`server.js`)** expone login, sesión, datos del hub y actualización de tareas; **frontend (`app.js` + `index.html`)** muestra login o dashboard según la sesión y pinta tracks, modelos, tareas y work products usando los datos de `data/hub-data.json` y los permisos por rol.

Si quieres profundizar en una parte concreta (por ejemplo solo auth, solo tareas o solo frontend), dime cuál y lo vemos paso a paso.
