# Ferry Log

Ferry logging application for TxDOT's Galveston-Bolivar and Port Aransas ferries. Containerized React + Express + PostgreSQL deployment with Microsoft Entra ID authentication.

This is a Docker-deployed sibling of the [Ferry-Log-PPA](https://github.com/srogillio/Ferry-Log-PPA) Power Apps build.

## Stack

- **Frontend**: React 18 + Vite + TypeScript, served by nginx
- **Backend**: Node 20 + Express + TypeORM
- **Database**: PostgreSQL 16
- **Auth**: Microsoft Entra ID via MSAL (frontend) and JWT validation against Entra JWKS (backend)
- **Container orchestration**: docker compose

## Local development with Docker

### 1. Register two apps in Microsoft Entra

The app needs a SPA registration (frontend) and an API registration (backend) in your Entra tenant.

**API app registration:**
1. Azure Portal → Entra ID → App registrations → New registration.
2. Name: `Ferry Log API`. Supported account types: single tenant.
3. After creation, note the **Application (client) ID** — this is your `AZURE_API_AUDIENCE` value (prefix it with `api://`, e.g. `api://1234abcd-...`).
4. Expose an API → Set Application ID URI → accept the default (`api://<client-id>`).
5. Add a scope: `access_as_user`. Admin + user consent. Display name "Access Ferry Log".

**SPA app registration:**
1. New registration. Name: `Ferry Log SPA`.
2. Redirect URI: type **Single-page application**, URL `http://localhost:8080`.
3. After creation, note the **Application (client) ID** — this is your `VITE_AZURE_SPA_CLIENT_ID`.
4. API permissions → Add a permission → My APIs → `Ferry Log API` → Delegated → `access_as_user`.
5. Grant admin consent.

### 2. Configure environment

```bash
cp .env.example .env
```

Fill in `.env`:
- `AZURE_TENANT_ID` — your tenant GUID
- `AZURE_API_AUDIENCE` — `api://<api-client-id>`
- `VITE_AZURE_TENANT_ID` — same tenant GUID
- `VITE_AZURE_SPA_CLIENT_ID` — SPA app client ID
- `VITE_AZURE_API_SCOPE` — `api://<api-client-id>/access_as_user`

To skip Entra setup during early local development, set `ALLOW_ANONYMOUS=true` in `.env` — every request is treated as a "Dev User" without token validation. Don't enable this in any deployed environment.

### 3. Start

```bash
docker compose up --build
```

- Frontend: http://localhost:8080
- Backend: http://localhost:3001
- Health check: http://localhost:3001/healthz
- Postgres: localhost:5432 (`ferrylog`/`ferrylog`/`ferrylog`)

The backend runs `synchronize: true` on first boot to create the schema and seeds the 7 ferries plus demo employees. To re-seed, drop the postgres volume: `docker compose down -v`.

## Working on the code without Docker

Backend:
```bash
cd backend
npm install
DB_HOST=localhost ALLOW_ANONYMOUS=true npm run dev
```

Frontend:
```bash
cd frontend
npm install
npm run dev
```

The Vite dev server proxies `/api` to `http://localhost:3001`.

## Project structure

```
Ferry-Log/
├── frontend/      React + Vite + MSAL
├── backend/       Express + TypeORM + jose
├── docker-compose.yml
└── .env.example
```

## API surface

All routes live under `/api` and require a valid Bearer token (unless `ALLOW_ANONYMOUS=true`).

| Method | Path | Notes |
|---|---|---|
| GET | `/api/ferries` | List ferries |
| POST/PUT/DELETE | `/api/ferries[/:id]` | Manage ferries |
| GET | `/api/trips` | List trips, filter by `ferryId`, `startDate`, `endDate` |
| GET | `/api/trips/summary` | Aggregated trip counts |
| POST/PUT/DELETE | `/api/trips[/:id]` | Manage trips |
| GET | `/api/users/me` | Current authenticated user (auto-provisioned on first call) |
| GET | `/api/users` | All users |
| GET | `/api/employees?location=...` | Ferry crew picker |
| GET/POST/PUT/DELETE | `/api/shifts[/:id]` | Manage shifts |
| GET | `/api/shifts/:id/persons` | Person assignments on a shift |
| GET | `/api/shifts/:id/notes` | Notes attached to a shift |
| POST/PUT/DELETE | `/api/shift-persons[/:id]` | Person-shift assignments |
| POST/DELETE | `/api/shift-notes[/:id]` | Shift notes |
| GET/POST/DELETE | `/api/inspections` | Vessel inspections |
| GET/POST/PUT/DELETE | `/api/crew-templates[/:id]` | Saved crew configurations |
| GET | `/api/crew-templates/:id/members` | Members of a template |
| POST/DELETE | `/api/crew-template-members[/:id]` | Template member rows |

## Deployment notes

- The backend uses `synchronize: true` for the schema. For production, generate TypeORM migrations and disable sync (`DB_SYNC=false`).
- The frontend bundle bakes the `VITE_*` env vars at build time. Rebuild the frontend image whenever those values change.
- nginx forwards the `Authorization` header from the SPA to the backend; the backend validates against Entra's published JWKS — no client secret needs to be stored.
