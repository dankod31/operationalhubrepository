# 3i BAIRD Lab Operational Hub (Phase 1)

Phase 1 command-center dashboard for internal use at **3ibairdlab.com**.

## Phase 1 Scope Delivered
- Secure login with role-based access (`admin`, `dev`, `viewer`)
- Main dashboard with overall readiness progress
- Three track cards (Infrastructure, Knowledge, Dataset)
- Model A and Model B status panel
- Work product links section (reports, presentations, datasets, simulations, logs)
- Track detail view with milestone info + task board (Not Started / In Progress / Completed)
- Task status updates for `admin` and `dev`; read-only visibility for `viewer`
- Lightweight architecture ready to scale to DB + OAuth in Phase 2

---

## Suggested Tech Stack (Phase 1)
- **Frontend:** Vanilla HTML/CSS/JS (no dependency lock-in, fast deploy)
- **Backend:** Node.js native `http` server (`server.js`)
- **Data store:** JSON files (`data/hub-data.json`, `data/users.json`)
- **Auth strategy:** session cookie (`HttpOnly`, `SameSite=Strict`) + PBKDF2 password hashing

Why this stack now:
- Works on basic Node hosting (including Hostinger Node app setup)
- Minimal operational overhead
- Easy migration path to Express/Postgres/Auth provider later

---

## Information Architecture & UI Layout
1. **Login View**
   - Username + password
   - Error handling for invalid credentials
2. **Main Dashboard**
   - Overall circular progress indicator
   - Model status cards (Model A and Model B)
   - Three track cards with completion and details button
   - Work products list
3. **Track Detail Section**
   - Track purpose, current milestone, target completion
   - Progress bar
   - Task board grouped by status
   - Status update dropdown (restricted by role)

Visual design language:
- Dark mode command-center theme
- Clean minimalist cards
- Subtle blue/teal/green neon accents
- Minimal animation, high readability

---

## Basic Architecture Diagram

```text
┌────────────────────────────────────────────────────────┐
│ Browser (Dashboard UI: index.html + app.js + styles)  │
└───────────────────────────┬────────────────────────────┘
                            │ HTTPS
                            ▼
┌────────────────────────────────────────────────────────┐
│ Node.js App (server.js)                               │
│  - Auth endpoints (/api/auth/login, /logout, /session)│
│  - Data API (/api/hub)                                │
│  - Task update API (/api/tasks/update)                │
│  - Static asset serving                               │
└───────────────────────────┬────────────────────────────┘
                            │ Read/Write
                            ▼
┌────────────────────────────────────────────────────────┐
│ JSON Data Layer                                        │
│  - data/users.json (RBAC users + hashed passwords)     │
│  - data/hub-data.json (tracks, tasks, model status)    │
└────────────────────────────────────────────────────────┘
```

---

## Folder Structure

```text
operationalhub/
├── server.js
├── package.json
├── README.md
├── data/
│   ├── users.json
│   └── hub-data.json
├── public/
│   ├── index.html
│   ├── css/styles.css
│   └── js/app.js
└── docs/
    └── phase2-roadmap.md
```

---

## Starter Accounts (Phase 1)
For initial internal testing, these users are seeded:
- `admin` / `Admin@3i2026`
- `dev` / `Dev@3i2026`
- `viewer` / `Viewer@3i2026`

> Change passwords immediately before production use.

---

## Local Deployment

### Prerequisites
- Node.js 18+

### Run
```bash
npm start
```

Open `http://localhost:3000`.

---

## Demo estática para GitHub Pages (mostrar a cliente)

En la carpeta **`docs/`** hay un empaquetado estático para publicar en GitHub Pages (sin Node.js ni login real):

- **Contenido:** `docs/index.html`, `docs/css/`, `docs/js/`, `docs/data/demo-data.json`
- **Uso:** En el repo → **Settings** → **Pages** → Source: **Deploy from a branch** → Branch: `main`, folder: **/docs**
- **URL resultante:** `https://<usuario>.github.io/operationalhub/`

Instrucciones detalladas en `docs/GITHUB-PAGES.md`.

---

## Hostinger Deployment (Node.js)
1. Push this repo to GitHub.
2. In Hostinger hPanel, create/select Node.js app.
3. Connect Hostinger to GitHub repo branch.
4. Set startup file to `server.js`.
5. Set environment variable: `PORT` (Hostinger usually injects this automatically).
6. Ensure app root includes `data/` write permission if task status updates are needed.
7. Enable SSL in hPanel for `3ibairdlab.com`.
8. Deploy and verify:
   - `/` loads dashboard login
   - role-based access works
   - task updates persist in `data/hub-data.json`

### Security hardening for Hostinger (Phase 1)
- Force HTTPS at domain level
- Restrict direct public directory listing
- Rotate default credentials
- Backup `data/` folder daily

---

## Optional Enhancements (Recommended)
- Auto-calculate overall progress from weighted task completion
- JSON config editor for non-developer updates
- Basic chart module (task burndown by track)
- Change log/version history for task edits
- API token layer for future integrations

---

## Phase 2 Upgrade Path Summary
See `docs/phase2-roadmap.md` for details.
