# JubaSkills Hub

**Juba National Vocational Centre (Juba, South Sudan)**  
Web-based Learning Management System (LMS) and Institutional Management Platform.

## Technology Stack
- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, React Router, Lucide React, Recharts, React Hook Form, Zod
- **Backend:** Node.js, Express, TypeScript, Prisma ORM, Zod, express-session, connect-pg-simple, bcryptjs, helmet, multer
- **Database:** PostgreSQL (Supabase compatible)

## Monorepo Structure
```
juba-skills-hub/
├── frontend/                 # Vite + React SPA (port 5173)
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── features/
│   │   ├── hooks/
│   │   ├── services/         # Centralized API service (api.ts)
│   │   ├── contexts/         # AuthContext
│   │   ├── types/
│   │   ├── utils/
│   │   ├── routes/
│   │   └── styles/
│   ├── index.html
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── .env.example
│   └── package.json
├── backend/                  # Express REST API (port 4000)
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   ├── src/
│   │   ├── config/           # env, prisma client
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── routes/           # auth, dashboard, core
│   │   ├── middleware/       # errorHandler, auth (requireAuth, requireRoles)
│   │   ├── validators/
│   │   ├── utils/
│   │   ├── types/
│   │   ├── generated/        # (gitignored) Prisma Client output
│   │   └── server.ts
│   ├── .env                  # (gitignored) copy from .env.example
│   ├── .env.example
│   ├── tsconfig.json
│   └── package.json
├── docs/
│   └── ARCHITECTURE.md
├── .env.example              # Root/shared reference
├── .gitignore
├── package.json              # npm workspaces: frontend, backend
├── package-lock.json
└── README.md
```

## Prerequisites
- **Node.js** 18 or newer (tested with Node 26)
- **npm** 9 or newer
- A **Supabase PostgreSQL** instance (or any PostgreSQL database)

## Installation

Run all commands from the repository root (`B:\Projects\juba-skills-hub`) unless noted otherwise.

### 1. Install dependencies
```bash
# From the repo root (installs root + frontend + backend workspaces)
npm install
```

### 2. Configure environment
```bash
# Backend (required to run the API)
cp backend/.env.example backend/.env
# Edit backend/.env and enter your Supabase PostgreSQL credentials and SESSION_SECRET.

# Frontend (optional; VITE_API_BASE_URL defaults to /api, proxied to localhost:4000 in dev)
cp frontend/.env.example frontend/.env.local
```

Never commit `.env` files — they are listed in `.gitignore`. Do not overwrite an existing `backend/.env`; only create it from `.env.example` if it is missing.

## Environment Configuration

### Root — `.env.example`
Shared reference values (`NODE_ENV`, `DATABASE_URL`, `DIRECT_URL`, `PORT`, `FRONTEND_URL`, `SESSION_SECRET`, `SESSION_COOKIE_NAME`, `SESSION_MAX_AGE_MS`, seed credentials, upload limits, `VITE_API_BASE_URL`).

### Backend — `.env` / `.env.example`
Required for the API. Loads via `dotenv` in `backend/src/config/env.ts` before the app initializes. Key variables:
- `DATABASE_URL` — Supabase transaction-mode pooler connection string (port 6543, `?pgbouncer=true`) used by Prisma and the session store.
- `DIRECT_URL` — Supabase session-mode pooler (port 5432) used for Prisma migrations.
- `PORT` — API port (default `4000`).
- `FRONTEND_URL` — CORS origin (default `http://localhost:5173`).
- `SESSION_SECRET` — long random secret; change in production.
- `SESSION_COOKIE_NAME` — session cookie name (default `juba_skills_sid`).
- `SEED_SUPER_ADMIN_EMAIL` / `SEED_SUPER_ADMIN_PASSWORD` — initial super admin bootstrap (no default production password is hardcoded).

### Frontend — `.env.example` / `.env.local`
Vite only exposes variables prefixed with `VITE_`. Set `VITE_API_BASE_URL` to your backend API base (e.g. `http://localhost:4000/api`). In development the Vite proxy forwards `/api` to `http://localhost:4000`.

## Supabase Setup
1. Create a Supabase project with PostgreSQL.
2. Note the **connection string** under Settings → Database → "Connection string" → "URI" (use the **Transaction mode** pooler port 6543 with `?pgbouncer=true` for `DATABASE_URL`, and **Session mode** port 5432 for `DIRECT_URL`/migrations).
3. Paste both into `backend/.env` (`DATABASE_URL`, `DIRECT_URL`).
4. Set `SESSION_SECRET` to a long random value.

## Prisma Setup
The schema is at `backend/prisma/schema.prisma` (PostgreSQL provider, Prisma 6). The Prisma Client is generated into `node_modules/@prisma/client` and imported as `@prisma/client` throughout the backend.

From the repo root:

```bash
# Validate the schema
npx prisma validate          # (run from backend/), or:
npm run db:generate          # also validates implicitly

# Generate Prisma Client
npm run db:generate

# Apply migrations to the database (uses DIRECT_URL / session pooler)
npm run db:migrate           # `prisma migrate deploy`

# Seed roles, institution settings, academic year/term, departments, and the
# initial SUPER_ADMIN (from SEED_SUPER_ADMIN_* env vars; idempotent, safe to re-run)
npm run db:seed
```

Do not reset or destroy the database. Migrations and seed are additive/idempotent.

## Development Commands
All commands run from the repository root (`B:\Projects\juba-skills-hub`):

| Command | Description | Directory |
|---------|-------------|-----------|
| `npm install` | Install all workspace dependencies | root |
| `npm run dev` | Start frontend (5173) + backend (4000) together | root |
| `npm --workspace frontend run dev` | Start frontend only | frontend/ |
| `npm --workspace backend run dev` | Start backend only (tsx watch) | backend/ |
| `npm run typecheck` | TypeScript check for frontend + backend | root |
| `npm --workspace frontend run typecheck` | Frontend typecheck only | frontend/ |
| `npm --workspace backend run typecheck` | Backend typecheck only | backend/ |
| `npm run db:generate` | Generate Prisma Client | root |
| `npm run db:migrate` | Deploy Prisma migrations | root |
| `npm run db:seed` | Seed the database | root |
| `npm run prisma:generate` | Alias for `db:generate` | root |
| `npm run prisma:migrate` | Alias for `db:migrate` | root |
| `npm run prisma:seed` | Alias for `db:seed` | root |

Backend health check: `GET http://localhost:4000/api/health`

## Production Build Commands
From the repository root:

```bash
# TypeScript checks
npm run typecheck

# Build backend (tsc → backend/dist) and frontend (vite build → frontend/dist)
npm run build
```

Backend start (production): `npm --workspace backend run start` → `node dist/server.js` (runs on `PORT`).  
Frontend preview: `npm --workspace frontend run preview` → `vite preview`.

## Authentication & Administrator Seed
- Registration/login call the actual backend (`/api/auth/*`); passwords are hashed with bcryptjs (cost 12).
- Sessions use `express-session` with `connect-pg-simple` (PostgreSQL session store) and HttpOnly, SameSite cookies.
- Protected routes enforce `requireAuth`; role-based access uses `requireRoles(...)`.
- The seed (`backend/prisma/seed.ts`) creates/updates the initial `SUPER_ADMIN` using `SEED_SUPER_ADMIN_EMAIL` and `SEED_SUPER_ADMIN_PASSWORD` from `backend/.env`. It uses `upsert` so re-running does **not** create duplicate administrator accounts. No default production password is hardcoded.

## Troubleshooting
- **`import.meta.env` TypeScript error:** ensure `frontend/src/vite-env.d.ts` exists with `/// <reference types="vite/client" />`.
- **Tailwind styles not applied:** ensure `frontend/postcss.config.js` exists (required by Tailwind v3 + Vite).
- **Backend cannot find Prisma Client:** run `npm run db:generate` so the client is present in `node_modules/@prisma/client`.
- **Backend startup fails on module resolution:** rebuild with `npm --workspace backend run build` after regenerating Prisma Client.
- **Health endpoint returns 503/degraded:** the API cannot reach the Supabase database — verify `DATABASE_URL`/`DIRECT_URL` in `backend/.env` and that the database allows connections from your IP.
- **CORS errors from the frontend:** confirm `FRONTEND_URL` in `backend/.env` matches the frontend origin (`http://localhost:5173` in dev).
