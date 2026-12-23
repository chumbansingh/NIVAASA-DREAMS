# Nivaasa Dreams — Pre-release review

## Scope and decision
Source review of the reconstructed application through Phase 5B, including previous hotfixes and migrations 001–004. The review is not a penetration test, an independent security certification, or a review of the current live server. No production data, server, repository, or database was changed. The release remains on hold until the open security and operational gates are satisfied.

## Findings and corrections in this package
| Priority | Finding | Evidence and correction | Acceptance criterion |
|---|---|---|---|
| High | Anonymous consultations accepted | POST route used optional authentication; service accepted null owner. Replace with protected client/admin route and verify credential version, role, business access, registered email and account lock in transaction. | Anonymous POST 401; engineer/restricted account 403; authenticated eligible user owns new request. |
| High | Logout only cleared browser cookie | No server-side revocation. Increment credential version conditionally within transaction. Stale token cannot revoke a subsequent session. UI confirms all-device logout. | Previous tokens rejected; fresh login valid; replayed stale logout cannot invalidate fresh login. |
| High | Reactivation could restore prior sessions | Deactivation did not rotate credential version. Increment when active becomes inactive through user management. | Previous cookie remains invalid after reactivation. |
| High | Domain typos accepted in account creation | Syntax alone cannot distinguish a misspelled provider domain. Targeted exact-match list on frontend and backend; suggestions without silent correction. Applies to new client and staff accounts. | gml.com, gmil.com etc rejected; legitimate corporate domains and plus addresses allowed; legacy login unaffected. |
| Medium | Password controls wrapped and differed by screen | Shared inset eye/eye-off button, independent visibility, 44px target, explicit label, native keyboard button. | Login, registration, confirmation, password change, staff provisioning and recovery display consistently. |
| Medium | Consultation login lost service selection | Preserve safe internal consultation destination and numeric service ID through login and registration; restrict role and force password setup first. | Original eligible consultation route restored, external redirects rejected. |
| Medium | Registration name/phone validation | Reject control characters in name and enforce a minimum digit count on optional phone. | Bad input rejected by server and form feedback where applicable. |
| Medium | Duplicate submit and uncertain network outcomes | Auth form synchronous in-flight guard, disabled inputs; mutation network error advises checking status before retry. | Repeated auth submit blocked while pending; no automatic mutation retries. Not durable idempotency. |
| Medium | Private consultation metadata | Mark consultation page noindex in React and Nginx template. | Page and server headers appropriate; auth, not indexing metadata, controls access. |

Historical guest consultations remain available to admins, not auto-linked by email. Public contact enquiries remain permitted. Existing typo-domain accounts are not silently altered. Logout deliberately revokes all sessions of the current credential version, rather than only the current device. API-managed deactivation revokes sessions; direct SQL maintenance must explicitly revoke credentials when disabling accounts. In-flight requests may still finish. No schema or dependency changes in this patch.

## Open release risks and required next work
| Priority | Open finding / limitation | Required work and release acceptance |
|---|---|---|
| Critical | Email ownership not verified; typo detection cannot prove mailbox exists or belongs to user. | Select transactional email provider and verified sending domain; implement expiring random single-use token stored as hash, resend throttling, verification status and gated business access. Decide how existing accounts verify or correct email. Test delivery, replay, expiry, wrong-account token and resend limits. |
| High | Manual recovery remains operationally dependent on identity verification. No self-service verified email recovery. | Document and test identity verification, recovery procedures, delivery, account enumeration-safe responses and administrator emergency recovery. Avoid plaintext passwords in email or logs. |
| High | Administrator MFA not implemented. | Implement and test MFA and secure recovery before exposing privileged production accounts. |
| High | Account enumeration on duplicate registration (409). | Design generic responses with verified email flow, rate limit and timing review; avoid disclosing whether address is registered. |
| High | In-memory IP rate limits; no shared store, account-based throttle or adaptive abuse controls. | Review password abuse, registration and public contact spam; use account and IP limits, shared storage if scaling beyond one process, monitoring. |
| High | Actual end-to-end integration unverified here. | Run all migrations and test suite on real PostgreSQL, actual Vite build, CI restricted-role smoke, actual browser three-account workflow and cross-role negative tests. |
| High | Hosting, TLS, backup restore, dependency audit, monitoring not yet verified. | Complete staging, lockfile audit, least-privilege checks, restoration drill, certificate and incident process. |
| Medium | Password minimum and bcrypt byte limit enforced, but no breached-password screening. | Review policy, implement privacy-preserving screening, test password managers and Unicode handling. |
| Medium | No durable consultation/contact idempotency. | Define idempotency key scope and retry semantics; test duplicate click, retry after timeout and concurrent requests. |
| Medium | Other tabs may display stale account data until next API call; ordinary API authorization remains server-side. | Test multi-tab state, 401 handling and privacy on shared devices. Consider per-device revocation rather than all-device logout if requested. |
| Medium | Existing account email is read-only; typo correction requires verified workflow. | Implement verified email change and collision handling, with security notification and old-address policy. |
| Medium | External project image URLs, no managed image uploads. | Decide allowed media origins, privacy and storage; validate file type/size, enforce safe storage if uploads added. |
| Medium | No final privacy/retention and deletion procedure. | Define consent, retention, data access/deletion, backup retention and access responsibilities with company. |
| Medium | Accessibility and UX tested only on selected components and widths. | Full keyboard/screen reader/contrast/form error review, Safari and mobile device tests, actual performance audit; no claim of WCAG certification. |

## Existing controls reviewed
Server-side role checks and explicit field projection; parameterized queries; transaction and exclusion constraints for appointment lifecycle; bcrypt and signed JWT cookies; trusted Origin checks and restricted CORS; production loopback and proxy settings; rate limits; audit context and privacy fields. These are positive controls in the reviewed source, not proof that every route or configuration is free of vulnerabilities. The review found no reason to change the validated appointment status transitions or engineer calendar constraints in this patch.

## Verification and acceptance
Executed: frontend 47 tests, ESLint, backend 12 policy unit tests (including 3 registration tests), isolated Chromium auth/consultation interactions with mock API and router adapter at 320/390/768/1440 px. The full Vite build and PostgreSQL integration remain local/CI gates. Backend full expected count 85. Run the complete backend and frontend regression commands from README. In real development browser: check independent eye controls, typo rejected by API, valid corporate registration, anonymous consultation rejection, service selection preserved after login, client request/admin assignment/engineer acceptance/client confirmation, contact still public, forced-password roles denied, old tokens rejected after logout/deactivation, notification privacy and audit history. Do not merge or deploy if a gate fails. No production deployment is authorized in this refinement.
