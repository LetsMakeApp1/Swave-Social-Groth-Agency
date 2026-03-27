# SWAVE PRD

## Original Problem Statement
SWAVE is a SaaS growth operating system for marketing services. The current phase is final pre-launch hardening: audit the app, remove dead legacy code, stabilize communications, refine the public assessment funnel, and complete the admin-side pre-client conversion workflow.

## Product Goal
Give SWAVE operators one system to:
- capture demand from assessments, proposals, and inquiries
- qualify prospects quickly
- convert qualified leads into clients
- manage delivery, billing, communications, and client growth

## Primary Users
- **Admin / Operator:** manages leads, clients, billing, content, campaigns, and delivery
- **Prospective Client / Lead:** completes assessment, receives recommendations, requests proposals, books calls
- **Client:** logs in to track services, approvals, notifications, invoices, and progress

## Core Requirements
- Public growth assessment with lane-specific flows
- Dynamic pricing / rate-card driven recommendations
- Proposal generation with file uploads
- Strategy call booking through canonical strategy call flow
- Admin CRM-lite lead qualification layer
- Client activation / onboarding flow
- Notifications via WhatsApp/SMS fallback and email

## Current Architecture
- **Frontend:** React app on port 3000
- **Backend:** FastAPI app on port 8001 under `/api`
- **Database:** MongoDB via `MONGO_URL` and `DB_NAME`
- **Key collections:** `users`, `leads`, `assessment_results`, `proposals`, `strategy_calls`, `projects`, `notifications`

## Integrations In Use
- Twilio (WhatsApp + SMS fallback)
- Resend (email)
- Stripe / PayPal (billing)
- Emergent object storage
- OpenAI GPT-5.2 via Emergent LLM integration

## Current Status
- Pre-launch cleanup completed
- Assessment funnel refined to a shorter lane-adaptive flow
- WhatsApp notifications stabilized with SMS fallback
- **Leads admin tab completed and tested**
- **Leads pipeline upgraded to a professional 6-stage flow with lightweight automation**
- **Recurring invoice contracts implemented with duration/end-date handling and expired-contract warnings**
- **Client dashboard shell refined to a tighter premium layout matching the admin experience more closely**

## Leads Feature Scope
This is intentionally a lightweight CRM layer, not a full pipeline CRM.

Included:
- summary stats bar
- horizontal SWAVE-specific pipeline strip
- transparent 0-10 lead scoring
- quick filters + search + status/source filtering
- manual lead creation
- detailed lead view with assessment/proposal/call context
- convert-to-client action using existing SWAVE client setup patterns
- lost reasons and status history
- light automations: notes → qualified, invoice → proposal sent, convert → converted

Excluded:
- tasks
- email sequencing
- multi-stage sales pipelines
- advanced forecasting

## Lead Scoring Formula
`Budget (0-3) + Timeline (0-3) + Mindset (0-2) + Service Fit (0-2) = 0-10`

Score bands:
- **High:** 7-10
- **Medium:** 4-6
- **Low:** 0-3

## Completed Implementation Snapshot
- Removed legacy quiz/results/onboarding code and dead routes
- Consolidated call scheduling into `strategy_calls.py`
- Fixed Twilio rendering/auth/fallback issues
- Added `additional_interests` to assessment flow and results
- Added admin Leads tab with backend enrichment, scoring, filters, detail view, and conversion flow
- Refined Leads into a professional SWAVE pipeline: New, Contacted, Qualified, Proposal Sent, Converted, Lost
- Added lost-reason enforcement, pipeline history tracking, converted de-emphasis, and invoice-triggered proposal stage automation
- Added recurring invoice contract metadata: contract start, duration months, contract end, package defaults, admin override, and expired-contract warnings across admin/client billing views
- Tightened the full client dashboard shell, kept sidebar footer actions in view, removed Growth Tips / Best Times to Post, and reduced excess spacing in Growth Hub

## File References
- `/app/backend/routes/leads.py`
- `/app/backend/routes/assessment.py`
- `/app/backend/routes/strategy_calls.py`
- `/app/backend/routes/whatsapp.py`
- `/app/frontend/src/components/admin/LeadsSection.jsx`
- `/app/frontend/src/pages/AdminDashboard.jsx`
- `/app/frontend/src/config/adminConfig.js`

## Testing Status
- Iteration 59: pre-launch cleanup passed
- Iteration 60: assessment refinement passed
- Iteration 61: leads feature passed (backend + frontend)
- Iteration 62: leads pipeline refinement passed (backend + frontend)
- 2026-03-27 hotfix: client dashboard login crash (`onboardingStatus` undefined) fixed and manually re-verified
- Iteration 63: recurring invoice contract implementation passed (backend + frontend)
- Iteration 64: client shell + Growth Hub refinement passed (frontend)

## Known Mocked Areas
- Social listening data
- AI strategies data generation

## Next Build Priorities
- Replace mocked social listening with real integration
- Improve AI strategies with real data generation
- Post-launch account deletion and OAuth improvements
