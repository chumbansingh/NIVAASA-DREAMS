# Nivaasa Dreams Private Limited — PERN application

Architecture, engineering and construction consultancy website and business workspace.

## Stack and architecture

PostgreSQL 18 (reference version), Express 5, React/Vite and Node.js 24 LTS; plain JavaScript ES modules. No token in localStorage: JWT in an HttpOnly cookie. All API routes return `{ success, message, data, errors? }`. Business code follows routes → controllers → services → parameterized queries. Frontend uses shared API modules, auth context, role guards, lazy routes and reusable data hooks.

| Account | Capabilities |
| --- | --- |
| Client | Public registration, consultation requests, own appointments, notifications, account/password |
| Engineer | Admin-provisioned temporary credential, accept/reject/complete assigned meetings, own history/profile |
| Admin | Users, staff, services, projects, consultations, scheduling, inbox, audit history, recovery |

Appointment requests are coordinated by admins. Engineers have independent calendars; database constraints prevent overlapping reserved slots. New consultation requests require a signed-in client or administrator. Historical guest submissions remain available to administrators and are not retrospectively attached to client accounts; the contact form remains public. Logout revokes all sessions of the current credential version, and account deactivation revokes previous sessions. All displayed meeting times are Nepal time. Notifications are persistent in-app only; automated email/SMS are not configured. Image assets are URLs or existing public paths, not uploads.

## Local development (existing Phase 5A installation)

Prerequisites: Node 24 LTS (or your tested compatible newer release), npm, PostgreSQL, psql. Keep `backend/.env` private. Use `backend/.env.example` as the local template. Use distinct `nivaasa_dreams_dev` and `nivaasa_dreams_test` databases. The backend needs all four migrations. Do **not** rerun the base schema or previous migrations on an existing database.

```sh
# Project root; install only when needed, using committed lockfiles.
cd backend && npm ci
# Separate terminal from project root:
cd frontend && npm ci
```

Existing databases: check migrations using `cd backend && DB_NAME=nivaasa_dreams_test node scripts/check-test-schema.js`. For a **fresh, dedicated empty database only**, use `scripts/init-fresh-db.sh` with explicit PGHOST, PGPORT, PGUSER, PGDATABASE and exact database argument. The connection role must own the database/schema. See [deployment runbook](docs/DEPLOYMENT.md). It does not seed users automatically.

Backend: `cd backend && npm run dev` (port 5000). Frontend: `cd frontend && npm run dev` (http://localhost:5173). API is proxied at `/api`. Backend `CLIENT_ORIGINS=http://localhost:5173`; frontend `VITE_API_URL=/api` or omit it. Do not switch between localhost and 127.0.0.1 in browser URLs. Generate unique JWT secret using Node crypto; never share or commit credentials.

## Verification

```sh
cd backend
DB_NAME=nivaasa_dreams_test npm test
# new policy-only tests, no database required:
node --test tests/deploymentPolicy.test.js
```

```sh
cd frontend
npm test
npm run lint
npm run build -- --manifest
node scripts/verify-build.mjs
npm run preview
```

Run the actual three-account workflow on the development environment as well. Backend regression expected 85 tests (82 previous + 3 registration policy tests); frontend 47 tests. The CI-only production smoke test creates disposable records and is intentionally excluded from the local suite.

## Source and database layout

- `backend/config`, `routes`, `controllers`, `services`, `db/queries`, `validators`, `middleware`: API.
- `frontend/src`: public site, client, engineer and administrator workspaces.
- `database/schema.sql`, `database/migrations/001...004`: apply in order on fresh DB only; `seed.sql` is legacy initial seed. Prefer interactive `backend/scripts/admin-maintenance.js` for new production installation after migration 004.
- `scripts/`: safe fresh DB initialization and backup tools.
- `deploy/`: Nginx and systemd templates for one Linux host.
- `.github/workflows/ci.yml`: disposable PostgreSQL regression + frontend build and production-style API smoke; no deployment secrets or automatic deployment.

## Release operations

Read [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) before any public release. Phase 5B provides templates only: no server or domain has been selected or configured. Production API expects one local TLS reverse proxy, binds to 127.0.0.1, requires HTTPS, validates key schema objects, and offers `/api/health` (liveness) and `/api/ready` (database connectivity). Credentials, certificate keys, backups and production environment files must never be committed.

Before go-live: complete CI, staging deployment, permission smoke, restore drill, real HTTPS and three-role checks, recovery drills, dependency review and privacy/retention policy. Manual administrator-assisted recovery is the current product design; MFA, mailbox ownership verification and automated verified email recovery are not implemented. Known email-domain typos are rejected for new accounts, but this does not verify mailbox ownership. Public release remains on hold pending the release gates in docs/PRE_RELEASE_REVIEW.md. Do not interpret this repository as independently security-certified.
