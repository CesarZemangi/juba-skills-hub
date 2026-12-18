# JubaSkills Hub Architecture

## Roles & RBAC
- `SUPER_ADMIN`, `ADMINISTRATOR`, `REGISTRAR`, `FINANCE_OFFICER`, `INSTRUCTOR`, `STUDENT`
- Enforced server-side via `requireAuth` and `requireRoles` middleware on every protected route.

## Security & Compliance
- Passwords hashed with `bcryptjs` (cost 12).
- HttpOnly, SameSite session cookies.
- Helmet security headers, CORS allowlist, rate limiting, Zod request validation, Prisma parameterized queries.
- Configurable currencies (`SSP`, `USD`) with explicit admin-configured exchange rates; external payment gateways remain disabled until configured.
- Certificates require verified completion & assessment thresholds and support public verification by certificate number.
