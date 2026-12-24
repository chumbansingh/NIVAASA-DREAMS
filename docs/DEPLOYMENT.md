# Deployment and operations runbook — Phase 5B

## 1. Scope and release gates

Reference topology: single Linux VPS with a supported OS, Node.js 24 LTS, PostgreSQL 18, Nginx terminating TLS and systemd supervising one API process. React is built to static files; `/api` is reverse-proxied on the **same HTTPS origin**. `nivaasa.example.invalid` is a deliberate non-resolving placeholder, not an assigned domain. Reference directories: `/srv/nivaasa`, `/etc/nivaasa/backend.env`. Never run Vite dev/preview as production hosting. No cloud service or DNS record has been provisioned.

Release gates: green CI (including fresh migrations and restricted production role smoke), verified lockfiles/dependencies, TLS certificate renewal, firewall and access controls, backup **restore** drill, offline admin recovery drill, actual client→admin→engineer→client appointment workflow and access/privacy checks. First use an isolated staging instance; do not copy real customer data into test/CI. Confirm domain, hosting, budget, email provider and retention policies before go-live. Implement and test mailbox ownership verification and administrator MFA before public release; see PRE_RELEASE_REVIEW.md. The examples assume direct public traffic to Nginx, not a CDN or multiple proxies. Reassess proxy trust and rate limiting if that changes.

## 2. Developer workflow and CI

Commit both existing lockfiles (`backend/package-lock.json` and `frontend/package-lock.json`). Phase 5B does not replace dependency versions or lockfiles. The original project archive predates backend changes; use your current local lockfile, not the original archive's backend lockfile. Check `npm ci` separately in each directory on a clean checkout; if a lockfile is missing or out of sync, reconcile it deliberately with the current package.json (e.g. `npm install --package-lock-only`, review diff and audit; then `npm ci`). On Linux runners install native optional packages normally, never copy Mac node_modules or omit optional packages. If a native Rolldown binding is missing, resolve the lockfile on the target OS and retest rather than bypassing the build.

The included GitHub Actions workflow uses Node 24 and a disposable PostgreSQL 18 service. It runs schema + 001–005, all backend and frontend tests, frontend lint, the manifest build and verification, and a production-mode smoke test with a restricted DB role. CI credentials are deliberately non-secret disposable values and must never be used elsewhere. `productionSmoke.test.js` is opt-in CI-only; it creates a temporary account in the ephemeral DB. CI does not deploy, access production, run backups or require live credentials. Review and pin trusted action revisions and container versions/digests as part of real release management. Enable required CI status checks on the protected main branch before merging. Review `npm audit --omit=dev` in both packages, resolve relevant advisories, do not blindly run `npm audit fix --force`.

## 3. Fresh database — initial production or staging only

Run as an authorized server operator. PostgreSQL listens on loopback only (or use Unix sockets for administrative tasks); firewall blocks 5432 publicly. Configure `pg_hba.conf` for local SCRAM password authentication. Database owner and runtime login must be distinct. Example via the server's PostgreSQL administrator:

```sql
CREATE ROLE nivaasa_owner LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE;
CREATE ROLE nivaasa_runtime LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE;
-- In psql, set strong unique passwords interactively with \password nivaasa_owner and \password nivaasa_runtime.
CREATE DATABASE nivaasa_dreams_prod OWNER nivaasa_owner;
REVOKE CONNECT ON DATABASE nivaasa_dreams_prod FROM PUBLIC;
GRANT CONNECT ON DATABASE nivaasa_dreams_prod TO nivaasa_owner, nivaasa_runtime;
```

Use a private operator terminal. Use password prompts or a private PostgreSQL password file (chmod 600), not password arguments or shell history. Set `PGHOST=127.0.0.1`, `PGPORT=5432`, `PGUSER=nivaasa_owner`, `PGDATABASE=nivaasa_dreams_prod` in the operator shell. From the repository root:

```sh
bash scripts/init-fresh-db.sh nivaasa_dreams_prod
psql -X -v ON_ERROR_STOP=1 -v runtime_role=nivaasa_runtime -f database/production-runtime-grants.sql
```

The initializer refuses a nonempty public schema. It runs existing transactional schema and migration files in exact order. Each commits independently: if one fails, inspect the last successful migration and repair that migration separately; **never rerun the whole sequence on a partially initialized database**. No existing dev/test migration is needed for Phase 5B. The startup check verifies selected objects and enabled audit triggers, not full schema drift. For future migrations: take tested backup, stop writes, apply only the reviewed unapplied SQL as owner, validate, apply any new runtime grants and resume only on success. Runtime role can insert audit records but cannot edit/delete them through normal grants; compromised owner or runtime credentials can still alter or fabricate history, so this is not tamper-proof external auditing. Do not give runtime owner/superuser rights. Production smoke specifically verifies runtime privileges.

## 4. Bootstrap or emergency recover administrator offline

Install backend dependencies first. On the local server only, using the database owner PG connection (explicit PGHOST, PGPORT, PGUSER, PGDATABASE and secure .pgpass), open a private interactive terminal; never run under CI, pipe output, or capture terminal logs. In `backend/`:

```sh
node scripts/admin-maintenance.js bootstrap admin@example.invalid
# OR, if an active admin already exists and recovery is authorized:
node scripts/admin-maintenance.js recover admin@example.invalid
```

Replace the illustrative email with the actual verified administrator account. Operator must confirm mode, exact database name and account. Bootstrap refuses if any administrator exists; recover refuses inactive or non-admin accounts. It writes a bcrypt hash, sets 24-hour mandatory password setup, and displays a unique temporary credential only after commit. Password hash change triggers session invalidation. Sign in over HTTPS, immediately change the temporary password, sign in again, clear terminal scrollback. Record date/operator/account/outcome in a secure external operations log; never record credentials. Direct SQL maintenance is outside application audit attribution. Lost/inactive administrator accounts require a documented owner-level authorized recovery procedure; do not use ad hoc role changes to bypass controls. Keep emergency database access secured and test recovery in staging first. Manual customer/engineer recovery via admin UI remains the supported method; independently verify the person's identity before resetting and deliver credentials privately. Do not email plaintext temporary passwords. Automated email recovery, MFA and verified email ownership are not implemented; address before wider rollout according to company security policy.

## 5. Application and reverse proxy

Install a supported Linux OS, Nginx, Node.js 24 LTS (actual binary `/usr/bin/node`, verify `node --version`), PostgreSQL client/server and Git. Use a non-root `nivaasa` service account and group. Deploy only reviewed committed source into `/srv/nivaasa`; application code is owned by a deploy/administrative account and readable (not writable) by the service account. Do not copy `.env`, local backups, Mac dependencies, or test data onto production. Keep source and DB admin scripts outside Nginx's public root. Build from the correct frontend lockfile with `VITE_API_URL=/api npm run build -- --manifest`; run `node scripts/verify-build.mjs`. Backend `npm ci --omit=dev`; frontend `npm ci` before build. Prefer building artifacts in CI and deploying immutable versions; do not replace files while they are being served. Keep older hashed assets for a grace period so open tabs can lazy-load after release; test rollback. 

Copy `backend/.env.production.example` to `/etc/nivaasa/backend.env` and set root owner, mode 600. Fill runtime database credentials, fresh JWT secret (`node -e "console.log(require('node:crypto').randomBytes(64).toString('hex'))"` in private terminal), and exact `CLIENT_ORIGINS=https://actual-domain` (no trailing slash). Local DB may use `DB_SSL=false`; remote DB requires `DB_SSL=true` and certificate trusted by Node, plus private connectivity. No SSL verification bypass. Use systemd EnvironmentFile as source of secrets; do not put secrets in Vite variables. Rotate credentials and JWT secrets with controlled restart (JWT rotation signs out all users).

Copy `deploy/systemd/nivaasa-api.service.example` to `/etc/systemd/system/nivaasa-api.service`; adjust paths only after checking host layout. Verify service account can read code and runtime dependencies. `sudo systemd-analyze verify /etc/systemd/system/nivaasa-api.service`, `sudo systemctl daemon-reload`, `sudo systemctl enable --now nivaasa-api`, `sudo journalctl -u nivaasa-api -n 100 --no-pager`. Production Node binds only 127.0.0.1. Restrict SSH access, use key-based authentication, firewall exposes only 80/443 and restricted admin SSH. Never expose port 5000. Node's in-memory per-IP limits work for one process, reset on restart and do not coordinate replicas; add shared limit storage or upstream abuse controls before scaling. 

Nginx: confirm DNS and acquire trusted TLS certificate for the real domain using your selected ACME/hosting method. The final TLS config cannot be enabled until valid cert files exist (use temporary HTTP-only ACME config if necessary). Replace every `nivaasa.example.invalid` occurrence in `deploy/nginx/nivaasa.conf.example`; copy to `/etc/nginx/conf.d/nivaasa.conf` (must be included in `http` context). Adjust cert paths, remove conflicting default server/sites, ensure `/srv/nivaasa/frontend/dist` is readable. `sudo nginx -t` then `sudo systemctl reload nginx`. Verify TLS renewal configuration and renewal test. HSTS enabled only on TLS vhost; not preloaded. Same-origin CSP permits local scripts and HTTPS images, inline styles for existing React styling. Test browser console for CSP failures with actual content; do not disable CSP as a blanket fix. Proxy replaces incoming `X-Forwarded-For`, `X-Forwarded-Proto` and `X-Forwarded-Host` rather than trusting client values. Express trusts loopback only. Avoid forwarding untrusted additional proxy chains. The API is HTTPS-only (when behind Nginx). `X-Robots-Tag: noindex, nofollow` on private routes is supplemental, not access control. Canonical URLs, sitemap and social previews need final domain and published content. SPA fallback returns HTML for arbitrary client routes; unknown routes render a noindex page client-side, not a true HTTP 404.

## 6. Smoke checks and staged release

Replace the domain below; check the real certificate using normal curl verification, never `-k` for release.

```sh
curl -i https://actual-domain/api/health
curl -i https://actual-domain/api/ready
curl -i https://actual-domain/api/auth/me
curl -i https://actual-domain/admin/dashboard
curl -i https://actual-domain/assets/missing.js
```

Expect 200, 200, 401, SPA HTML with `X-Robots-Tag: noindex, nofollow`, 404 respectively. Verify HTTP redirects to HTTPS, valid cert, no cached API data, secure HttpOnly SameSite=Lax `__Host-nivaasa_session` cookie after authenticated login, and no client token storage. `/api/health` is process liveness, `/api/ready` is simple DB connectivity (schema checked at production startup). Validate with actual users in staging: sign in and change temporary password, client consultation, admin review and assign, engineer accepts, client sees confirmation and notification, admin audit records, reject/reassign and forbidden access. Test fresh browser reload on each dashboard route, mobile screen, upload-free project image URLs, logout on all devices, old-token invalidation after password change and account deactivation/reactivation, anonymous consultation POST rejection (401), rate limiter and HTTPS. Check database backups and app errors via restricted journals and monitor both endpoints externally. Access log excludes IP, query strings and credentials; error logs may contain request paths, so restrict access and retention. Never log request bodies, cookies or secrets. Set alerting for readiness outage, repeated 5xx, disk usage, certificate expiry and backup freshness with selected monitoring service. Define incident contact and retention with management.

## 7. Backup and restore

Set explicit PG connection variables for a trusted backup role or owner (not public app role). Use compatible pg_dump/pg_restore client tools (same major or newer pg_dump than server). Store backup directory outside repo and web root, owner-only chmod 700. Use encrypted disk and separate encrypted offsite storage with access controls; PostgreSQL dump contains PII and password hashes, not JWT secret. Run:

```sh
bash scripts/backup-db.sh /secure/nivaasa-backups
```

Script creates a private custom-format archive, checks archive catalog with pg_restore -l, and atomically publishes it on success. It does **not** establish recoverability. Schedule a daily backup through systemd timer/cron only once server paths, credentials, offsite storage and alerting are configured; do not automate deletion before retention approval. Example starting retention: daily 14 days, weekly 8 weeks, monthly 12 months, subject to policy. Use point-in-time recovery/WAL archiving if RPO under 24 hours required. Roles, privileges, TLS keys, env secrets and deployment artifacts need separate protected recovery procedures; no-owner/no-acl dumps omit ownership/ACLs. Restore to a new isolated database with the correct owner, not a running production DB:

```sh
# Set PGDATABASE to the newly created isolated restore target (NOT production).
pg_restore --exit-on-error --single-transaction --no-owner --no-acl -d "$PGDATABASE" /secure/nivaasa-backups/SELECTED.dump
psql -X -v ON_ERROR_STOP=1 -v runtime_role=nivaasa_runtime -f database/production-runtime-grants.sql
```

Recreate necessary database role/connect grants first; verify schema, row counts, sample records, permissions and real staging workflow. Do not expose restored customer data. Record restore time and last verified restore date. If replacing production after an incident, stop writes, preserve broken DB/forensic copies, obtain explicit approval and follow rehearsed cutover. Do not restore over live DB or use `--clean` on active records. Backups alone do not protect against secrets exposure or host loss.

## 8. Rollback and remaining work

Tag tested release, retain immutable previous app assets and database backup. For app-only failure, roll back matching backend/frontend artifacts and restart, then run smoke checks. Do not assume an older app is compatible with a newer schema; rollback of DB changes requires a separately reviewed recovery plan (potential loss of post-backup writes). Phase 5B has no schema migration. Select hosting/domain, final email service, MFA/recovery and privacy/retention policy; run CI and actual staging verification before public release. None of these operational templates constitute completed deployment or independent security certification.
