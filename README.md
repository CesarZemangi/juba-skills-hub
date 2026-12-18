# JubaSkills Hub

**Juba National Vocational Centre (Juba, South Sudan)**  
Web-based Learning Management System (LMS) and Institutional Management Platform.

## Technology Stack
- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, React Router, Lucide React, Recharts, React Hook Form, Zod
- **Backend:** Node.js, Express, TypeScript, Prisma ORM, Zod, express-session, connect-pg-simple, bcryptjs, helmet, multer
- **Database:** PostgreSQL (Supabase compatible)

## Monorepo Structure
- `frontend/` — Staff/Admin & Student LMS web application
- `backend/` — REST API, session auth, RBAC, Prisma schema, migrations, seed script
- `docs/` — Architecture, API, and deployment notes

## Installation & Setup
1. Copy `.env.example` to `.env` (and `backend/.env` if running backend commands standalone) and fill in your Supabase PostgreSQL credentials and `SESSION_SECRET`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Generate Prisma client, run migrations, and seed initial roles, settings, and Super Admin:
   ```bash
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   ```
4. Start development servers:
   ```bash
   npm run dev
   ```
5. Build for production:
   ```bash
   npm run typecheck
   npm run build
   ```

## Administrator Account Setup
The seed script creates/updates the initial `SUPER_ADMIN` account using `SEED_SUPER_ADMIN_EMAIL` and `SEED_SUPER_ADMIN_PASSWORD` from your environment (no hardcoded production secrets). Change the password immediately after first login.

## Testing & Verification
- TypeScript checks: `npm run typecheck`
- Production builds: `npm run build`
- API health check: `GET /api/health`
