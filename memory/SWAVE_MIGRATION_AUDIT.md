# SWAVE Migration Handoff + Custody Audit

**Prepared:** 2026-03-31  
**Scope:** Documentation-only migration and custody audit for the current SWAVE codebase.  
**Change policy:** No application code was modified for this audit.

## Executive Snapshot

- **Overall portability:** The React + FastAPI + MongoDB application is portable.
- **Migration posture:** **Conditionally ready** — the app can be moved, but several infrastructure assumptions are currently Emergent-specific.
- **Highest-risk dependencies:** Emergent Object Storage, Emergent LLM key usage, platform ingress behavior for `/api`, embedded `customer-assets.emergentagent.com` URLs, and in-process background jobs.
- **Current mocked / simulated areas:** social listening capture, AI strategies in social listening, parts of analytics/engagement reporting, and WhatsApp delivery when Twilio is not configured.

---

## 1. Source Code Export

### What to export

Export these as separate custody bundles:

1. **Application source bundle**
   - `/app/backend/`
   - `/app/frontend/`
   - `/app/memory/` (handoff docs, roadmap, credentials, prior build context)
2. **Database bundle**
   - MongoDB dump for the active database defined by `DB_NAME`
3. **Local file bundle**
   - `/app/backend/uploads/`
   - `/app/backend/backups/`
4. **Remote object-storage bundle**
   - Proposal attachments
   - Public-site media
   - Branding/logo assets
5. **Secrets bundle**
   - Export variable names and re-enter real values in your own secret manager

### What not to treat as source of truth

- `node_modules`, caches, and local test artifacts
- Preview-only runtime assumptions
- Emergent preview URLs
- Any secrets embedded in local `.env` files — rotate them on migration

### Current important entrypoints

- Backend entrypoint: `/app/backend/server.py`
- Frontend entrypoint: `/app/frontend/src/App.js`
- Shared DB config: `/app/backend/shared/database.py`

### Suggested export commands

```bash
tar --exclude='node_modules' \
    --exclude='.git' \
    --exclude='.emergent' \
    --exclude='.pytest_cache' \
    --exclude='.ruff_cache' \
    -czf swave-source-export.tar.gz /app/backend /app/frontend /app/memory

tar -czf swave-local-uploads.tar.gz /app/backend/uploads /app/backend/backups
```

### Recommended custody structure after export

- `swave-source-export.tar.gz`
- `swave-mongodb-dump/`
- `swave-local-uploads.tar.gz`
- `swave-object-storage-export/`
- `swave-secrets-inventory.md`

---

## 2. Environment Variables Inventory

**Important:** Secret values are intentionally omitted. Rotate everything during migration.

### Backend `.env` variables currently configured

| Variable | Purpose | Migration note |
|---|---|---|
| `MONGO_URL` | MongoDB connection string | Must point to your owned MongoDB instance |
| `DB_NAME` | Active MongoDB database name | Keep same name if restoring without code changes |
| `CORS_ORIGINS` | Allowed browser origins | Update for new frontend domain(s) |
| `STRIPE_API_KEY` | Stripe checkout/webhook integration | Replace with your own Stripe key |
| `JWT_SECRET` | JWT signing secret | Rotate and preserve securely |
| `JWT_ALGORITHM` | JWT algorithm | Usually portable as-is |
| `JWT_EXPIRATION_HOURS` | Access-token lifetime | Reconfirm desired expiry policy |
| `RESEND_API_KEY` | Transactional email sending | Replace with your own key |
| `SENDER_EMAIL` | From-address for email | Re-verify sender/domain outside Emergent |
| `PAYPAL_CLIENT_ID` | PayPal integration | Replace with your own PayPal app |
| `PAYPAL_SECRET` | PayPal integration secret | Rotate and replace |
| `PAYPAL_MODE` | Sandbox/live toggle | Confirm production setting |
| `TWILIO_ACCOUNT_SID` | Twilio account | Replace with your own account |
| `TWILIO_AUTH_TOKEN` | Twilio auth | Rotate and replace |
| `TWILIO_WHATSAPP_NUMBER` | Twilio sender number | Must exist in your Twilio account |
| `FRONTEND_URL` | Public frontend URL used in emails/links | Must be updated to new domain |
| `ADMIN_EMAIL` | Admin notification target | Confirm ownership |
| `REACT_APP_BACKEND_URL` | Backend base URL referenced from backend env | Normalize during migration |
| `EMERGENT_LLM_KEY` | Emergent-managed LLM key | **Non-portable; replace** |
| `EMERGENT_API_KEY` | Emergent-managed AI key | **Non-portable; replace** |
| `AWS_ACCESS_KEY_ID` | S3-compatible backup access | Replace with your own storage credentials |
| `AWS_SECRET_ACCESS_KEY` | S3-compatible backup secret | Rotate and replace |
| `BACKUP_S3_BUCKET` | Backup bucket/container | Recreate in your owned storage |
| `BACKUP_S3_REGION` | Backup storage region | Update for your target provider |
| `BACKUP_S3_ENDPOINT` | S3-compatible endpoint | Required if using B2/MinIO/other S3-compatible storage |
| `BACKUP_RETENTION_DAYS` | Backup retention window | Reconfirm desired policy |

### Frontend `.env` variables currently configured

| Variable | Purpose | Migration note |
|---|---|---|
| `REACT_APP_BACKEND_URL` | Browser API base URL | Must point to your new public backend/API origin |
| `WDS_SOCKET_PORT` | Dev server socket behavior | Dev-only; not needed in production builds |
| `ENABLE_HEALTH_CHECK` | Frontend health-check behavior | Reconfirm if still needed |

### Variables referenced in code but not necessarily populated in `.env`

| Variable | Where referenced | Note |
|---|---|---|
| `SENTRY_DSN` | `backend/server.py` | Optional error tracking; configure if retaining Sentry |
| `ENCRYPTION_KEY` | `backend/utils/encryption.py` | Critical if you need to decrypt stored social-account credentials |
| `BACKEND_URL` | backend/frontend references | Standardize if used in your own deployment |
| `APP_VERSION`, `ENVIRONMENT` | UI/runtime metadata | Optional |

### Environment risks observed

- Some backend modules still include **fallback defaults** in code for secrets/URLs. Migration should treat env completion as mandatory.
- Secrets should be moved into a proper secret manager (Vault, AWS Secrets Manager, Doppler, 1Password Secrets Automation, etc.).
- Do **not** copy existing secret values forward without rotation.

---

## 3. Database Handoff

### Database platform

- **Engine:** MongoDB
- **Client library:** Motor / PyMongo
- **Primary config source:** `/app/backend/shared/database.py`

### Core business collections

These are the highest-priority collections to preserve for continuity:

- `users`
- `leads`
- `assessment_results`
- `rate_card`
- `invoices`
- `payment_transactions`
- `proposals`
- `projects`
- `content_posts`
- `strategy_calls`
- `client_onboarding`
- `onboarding_progress`
- `public_site_content`
- `public_site_media`
- `social_listening_configs`
- `social_insights`
- `notifications`
- `client_notifications`
- `automation_rules`
- `automation_events`
- `scheduled_tasks`
- `scheduler_logs`
- `system_logs`

### Additional referenced collections

The code also references many operational/support collections, including:

`auth_logs`, `campaign_notifications`, `campaigns`, `client_assets`, `credential_access_logs`, `drip_campaigns`, `email_logs`, `error_logs`, `extra_services`, `growth_plans`, `media_files`, `message_templates`, `monthly_reports`, `onboarding_checklist_data`, `password_resets`, `paypal_payments`, `pending_emails`, `project_stage_presets`, `quiz_results`, `reviews`, `service_requests`, `social_accounts`, `support_messages`, `tasks`, `team_invites`, `upgrade_requests`, `user_achievements`, `user_streaks`, `whatsapp_incoming`, `whatsapp_logs`, `workflow_logs`, `workflow_reminder_events`.

### Database-coupled data you must preserve carefully

- `public_site_media.storage_path`
- `proposals.attachments[].storage_path`
- `admin_settings.branding.logo_storage_path`
- Local upload references under `/api/uploads/...`
- Encrypted onboarding/social credentials stored via `password_encrypted` and `two_factor_encrypted`

### Export / restore example

```bash
mongodump --uri="$MONGO_URL" --db="$DB_NAME" --out ./swave-mongodb-dump

mongorestore --uri="<new-mongo-uri>" --nsInclude="${DB_NAME}.*" ./swave-mongodb-dump
```

### Existing backup evidence found in workspace

- Local backup directory: `/app/backend/backups`
- Observed archives: **2 files**, approx **1.28 MB total**

### Database migration cautions

- Preserve the **same DB name** initially if you want a low-friction cutover.
- Keep `ENCRYPTION_KEY` or the exact secret derivation path if any stored credentials must remain decryptable.
- Expect URL/path remapping work after object-storage migration.

---

## 4. File / Object Storage Handoff

SWAVE currently uses **three different storage patterns**.

### A. Local filesystem uploads

- Directory: `/app/backend/uploads`
- Served from: `/api/uploads/*`
- Used for:
  - admin media uploads
  - some client assets
  - avatar/media uploads
  - temporary files subject to retention cleanup
- Observed snapshot: **72 files**, approx **257.46 MB**

### B. Emergent Object Storage (**non-portable**)

- Helper: `/app/backend/utils/storage.py`
- API base: `https://integrations.emergentagent.com/objstore/api/v1/storage`
- Auth source: `EMERGENT_LLM_KEY`
- Used for:
  - proposal attachments
  - public-site media uploads
  - branding/logo assets

### C. S3-compatible backup storage

- Service implementation: `/app/backend/services/backup_service.py`
- Uses `boto3`
- Configured by `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `BACKUP_S3_BUCKET`, `BACKUP_S3_REGION`, `BACKUP_S3_ENDPOINT`

### Hardcoded remote asset dependency observed

The codebase contains embedded `customer-assets.emergentagent.com` URLs in:

- public site defaults
- branding/logo fallbacks
- some email templates
- assessment/login backgrounds

### Migration actions required

1. Copy `/app/backend/uploads` to your owned persistent storage.
2. Export every object referenced in:
   - `public_site_media`
   - `proposals.attachments`
   - branding settings
3. Replace Emergent object storage with S3/GCS/Azure/MinIO.
4. Update database records and code defaults that still point to `customer-assets.emergentagent.com`.
5. Reconfirm retention rules for temporary media and backups.

### Blocker severity

**High** — this is the largest custody risk in the app after secrets.

---

## 5. Deployment Architecture

### Current architecture

- **Frontend:** React app
- **Backend:** FastAPI app
- **Database:** MongoDB
- **Realtime:** WebSockets
- **Background processing:** in-process `asyncio.create_task(...)` jobs started from FastAPI startup

### Current routing assumption

- Browser traffic goes to one public origin.
- Requests under `/api/*` are routed to FastAPI.
- Non-`/api` routes are served by the React frontend.

### Current runtime expectations from the codebase / platform

- Backend process listens as the API app.
- Frontend is separately served.
- Reverse proxy or ingress must support:
  - HTTP routing for `/api/*`
  - WebSocket upgrades for `/api/ws` and `/api/ws/notifications/{user_id}`

### What you must recreate outside Emergent

- Reverse proxy behavior for `/api`
- Process supervision for frontend and backend
- Environment injection
- TLS/SSL
- Persistent storage for uploads
- Cron/worker strategy for background jobs
- Monitoring and centralized logs

### Suggested target deployment patterns

Any of the following can work:

- Docker Compose + Nginx + managed MongoDB
- Kubernetes + ingress + persistent volumes
- Separate frontend hosting + backend app service + managed MongoDB

### Important note

There is **no evidence of a dedicated worker service** in the repo. All schedulers currently live inside the API process, which is acceptable for a single-instance deployment but fragile for horizontal scaling.

---

## 6. 3rd-Party Integrations

| Integration | Purpose | Where used | Portability |
|---|---|---|---|
| MongoDB | Primary database | backend shared DB and all route modules | Portable |
| Emergent Object Storage | File/object storage | `backend/utils/storage.py`, public site, proposals, branding | **Non-portable** |
| Emergent LLM + `emergentintegrations` | AI content/report/growth plan generation | `routes/ai_content.py`, `routes/client_intelligence.py` | **Non-portable key path** |
| OpenAI GPT-5.2 via Emergent wrapper | LLM model used by SWAVE | AI content, monthly reports, growth plans | Portable concept, current implementation is platform-coupled |
| Stripe | Card checkout and webhook processing | `routes/payments.py` | Portable |
| PayPal | Alternative payment flow | `routes/payments.py` | Portable |
| Resend | Transactional email | `server.py`, `routes/auth.py`, `routes/proposals.py`, `routes/admin.py`, `routes/client_intelligence.py` | Portable |
| Twilio | WhatsApp/SMS notifications | `routes/whatsapp.py` | Portable |
| S3-compatible storage | Backup target | `services/backup_service.py` | Portable |
| Sentry (optional) | Error tracking | `backend/server.py` via `SENTRY_DSN` | Portable if configured |

### Integration ownership notes

- Stripe/PayPal/Resend/Twilio/AWS-style credentials must all be replaced with keys you directly control.
- Emergent-managed services must be fully removed or reimplemented before final cutover.

---

## 7. Background Jobs

All of the following are started inside `startup_tasks()` in `/app/backend/server.py`.

| Task | Cadence / trigger | Purpose | Migration concern |
|---|---|---|---|
| `cleanup_expired_media_task` | Hourly | Removes temporary local uploads and logs cleanup | Needs persistent file access |
| `check_overdue_invoices_task` | Hourly | Marks pending invoices overdue | Safe to move to cron/worker |
| `auto_invoice_scheduler_task` | Hourly check | Auto-generates monthly invoices | Must avoid duplicate runs in multi-instance setup |
| `drip_campaign_scheduler_task` | Every 30 min | Processes drip campaigns | Better as dedicated worker |
| `payment_reminder_scheduler_task` | Hourly | Sends payment reminder emails | Depends on email service and correct `FRONTEND_URL` |
| `social_listening_scraper_task` | Every 4 hrs | Generates simulated social insights | Currently mocked/simulated |
| `automation_rules_scheduler_task` | Every 2 hrs | Evaluates automation rules and reminders | Better as dedicated worker |
| `daily_backup_scheduler_task` | Daily at 2 AM UTC | Creates DB backup and uploads to S3-compatible storage | Needs owned storage and `mongodump` availability |
| `send_lead_notification_email` | Fire-and-forget task on lead create | Sends lead email asynchronously | Fine in app, but queueing is safer at scale |

### Migration recommendation

Move these into a **separate scheduler/worker** or orchestrated cron system before running multiple backend replicas.

---

## 8. Webhooks

### Confirmed inbound webhook endpoints

| Endpoint | Provider | Purpose |
|---|---|---|
| `POST /api/webhook/stripe` | Stripe | Marks transactions/invoices paid after checkout |
| `POST /api/whatsapp/webhook` | Twilio WhatsApp | Receives inbound WhatsApp messages and command replies |

### Operational requirements

- Both endpoints must be reachable over the public internet.
- Stripe webhook signing must continue to work in the new public URL shape.
- Twilio must be re-pointed to the new webhook URL.
- Ensure TLS is valid before updating providers.

### Recommendation

Create a provider migration checklist before cutover so webhook URLs are switched only after the new environment is healthy.

---

## 9. DNS / URL Requirements

### Required public URL behaviors

1. A public origin for the React app
2. Backend API available under `/api`
3. WebSockets available under:
   - `/api/ws`
   - `/api/ws/notifications/{user_id}`
4. Public media paths available under:
   - `/api/uploads/*`
   - `/api/public-site/media/{id}`

### Variables tied to URL correctness

- `REACT_APP_BACKEND_URL`
- `FRONTEND_URL`
- `CORS_ORIGINS`

### URLs that must be remapped off Emergent

- `customer-assets.emergentagent.com` asset references
- `integrations.emergentagent.com` object-storage API usage
- Any preview-domain links stored in email templates or content defaults

### DNS / proxy recommendation

Use either:

- **Single-domain pattern:** `app.yourdomain.com` serving frontend and proxying `/api` to backend
- **Dual-domain pattern:** frontend on one domain and backend on another, with updated CORS + `REACT_APP_BACKEND_URL`

Single-domain is the easiest drop-in migration because it matches the current routing assumption.

---

## 10. AI Usage

### Confirmed AI-backed features

| Feature | File | Current implementation |
|---|---|---|
| Content generation | `backend/routes/ai_content.py` | `LlmChat(...).with_model("openai", "gpt-5.2")` |
| Hashtag generation | `backend/routes/ai_content.py` | Same provider path |
| Monthly report writing | `backend/routes/ai_content.py` | Same provider path |
| Growth plan generation | `backend/routes/client_intelligence.py` | Same provider path using `EMERGENT_API_KEY` |

### Current AI dependency model

- Wrapper library: `emergentintegrations`
- Model family in use: **OpenAI GPT-5.2** through Emergent integration helpers
- Auth: `EMERGENT_LLM_KEY` and `EMERGENT_API_KEY`

### What is not present

- No vector database dependency observed
- No embedding pipeline observed
- No model fine-tuning assets observed

### Migration action

Replace the current Emergent-managed key path with direct provider credentials and corresponding owned integration code/config.

---

## 11. Live vs Mocked Systems

| Area | Status | Notes |
|---|---|---|
| Auth / users / sessions | Live | JWT-based auth is operational |
| MongoDB-backed core CRUD | Live | Main business flows persist to MongoDB |
| Stripe checkout/webhook | Live-capable | Real integration code exists; confirm whether your keys are still test/sandbox |
| PayPal | Live-capable | Real integration code exists; mode depends on env |
| Resend email | Live-capable | Used across onboarding, password reset, billing, proposals |
| WebSockets / notifications | Live | Backend and frontend both implement realtime updates |
| Public-site CMS | Live | Persists content/media references to MongoDB/object storage |
| Local uploads | Live | Files served from `/api/uploads/*` |
| Social listening capture | **MOCKED / simulated** | Background task generates random insights instead of pulling platform APIs |
| Social-listening AI strategies | **MOCKED / heuristic** | Rule-based summaries, not a real external AI/social data pipeline |
| Client analytics | **Partially simulated** | Fills gaps with random engagement values |
| Admin analytics | **Partially simulated** | Fills gaps with random engagement values |
| WhatsApp send behavior | Mixed | Live when Twilio is configured; returns `mocked: true` when not configured |

### Practical interpretation

SWAVE is not fully “fake,” but several analytics/listening surfaces are still presentation-grade or simulated rather than sourced from live social APIs.

---

## 12. Emergent-Specific Dependencies

These items must be treated as platform-coupled and replaced or recreated.

### A. Emergent Object Storage

- `backend/utils/storage.py`
- `integrations.emergentagent.com/objstore/...`
- `customer-assets.emergentagent.com/...`

### B. Emergent LLM key path

- `EMERGENT_LLM_KEY`
- `EMERGENT_API_KEY`
- `emergentintegrations` wrapper usage for GPT-5.2 features

### C. Emergent routing assumptions

- `/api` prefix ingress behavior
- Preview-domain behavior
- Process supervision / orchestration expectations currently handled by the platform

### D. Embedded Emergent-hosted asset URLs

- Homepage/background image defaults
- Brand/logo fallbacks
- Some email/logo assets

### Migration consequence

The **code logic is portable**, but the **currently hosted assets, LLM keying, and ingress assumptions are not**.

---

## 13. Migration Readiness Checklist

### Code & configuration

- [ ] Export backend, frontend, and memory docs
- [ ] Exclude caches, local dependencies, and preview-only artifacts
- [ ] Recreate env vars in your own secret manager
- [ ] Rotate all secrets before first external deployment

### Database

- [ ] Run full MongoDB dump
- [ ] Restore into owned MongoDB target
- [ ] Verify critical collections (`users`, `leads`, `assessment_results`, `rate_card`, `invoices`, `public_site_*`, `proposals`)
- [ ] Preserve decryptability of stored credentials via `ENCRYPTION_KEY` / secret continuity

### Files & assets

- [ ] Copy `/app/backend/uploads`
- [ ] Export `/app/backend/backups`
- [ ] Export all Emergent object-storage files referenced by DB
- [ ] Replace hardcoded Emergent asset URLs in defaults/settings/content

### Infrastructure

- [ ] Set up reverse proxy for `/api`
- [ ] Enable WebSocket proxying
- [ ] Configure HTTPS
- [ ] Add persistent file storage
- [ ] Decide worker/cron strategy for schedulers
- [ ] Set up logs, metrics, and alerts

### Integrations

- [ ] Recreate Stripe webhook
- [ ] Recreate Twilio webhook
- [ ] Reconnect Resend sender/domain
- [ ] Replace Emergent LLM usage with owned provider credentials
- [ ] Confirm PayPal sandbox/live mode
- [ ] Confirm backup bucket and retention behavior

### Verification

- [ ] Login works for admin and client
- [ ] Public site loads correctly with migrated assets
- [ ] Proposal attachments download correctly
- [ ] Public-site media renders correctly
- [ ] Invoice checkout + webhook update succeeds
- [ ] Background jobs run once, not many times per replica
- [ ] WebSocket notifications connect over `wss://`

---

## 14. Risks / Blockers

### High

1. **Emergent object storage dependency**
   - Asset custody is split across local files and Emergent-hosted object storage.
2. **Emergent LLM key dependency**
   - AI features depend on non-portable keying/integration patterns.
3. **Embedded Emergent asset URLs**
   - Public-facing images/logos still point to Emergent-hosted domains.

### Medium

4. **In-process schedulers**
   - Multiple backend replicas could duplicate cron-like work.
5. **Fallback defaults in code**
   - Several modules still fall back to default secrets/URLs if env is missing.
6. **Encrypted credential continuity**
   - Losing `ENCRYPTION_KEY` / compatible secret derivation may strand stored encrypted credentials.
7. **Static admin setup secret route exists**
   - A one-time admin setup endpoint contains a hardcoded shared secret in code and should be rotated/disabled before public migration.
8. **Analytics/listening accuracy gaps**
   - Some dashboards are simulated rather than sourced from real platform APIs.

### Low

9. **Large local workspace footprint**
   - Exports should be curated; the raw workspace includes caches, tests, and artifacts not needed for production custody.

---

## 15. Final Verdict

### Verdict: **Amber / Conditionally Ready for Migration**

SWAVE is **not locked in at the code level**. The core product architecture — React frontend, FastAPI backend, MongoDB persistence, payments, email, and WebSocket notifications — can be migrated into an environment you control.

However, the migration is **not yet a pure lift-and-shift** because the current app still depends on:

- Emergent-hosted object storage and asset URLs
- Emergent-managed LLM credentials/integration path
- Emergent-style `/api` ingress assumptions
- In-process schedulers that should be reviewed before scaling

### Final custody position

- **Ownable:** source code, MongoDB data model, business logic, payment/email/Twilio integrations, frontend/backend architecture
- **Must be replaced/recreated:** Emergent storage, Emergent LLM key path, preview ingress behavior, embedded Emergent asset URLs

### Estimated migration complexity

- **Operational migration:** moderate
- **Suggested engineering effort:** roughly **8–16 hours** for an experienced full-stack / DevOps engineer, assuming prompt access to replacement credentials and storage targets

### Bottom line

You can take full ownership of SWAVE, but you should treat the migration as a **controlled infrastructure replacement exercise**, not just a repo export.
