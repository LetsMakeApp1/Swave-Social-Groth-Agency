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
- **Full system flow documentation generated for the current Questionnaire → Lead → Client journey**
- **Client Billing, Content Hub, Calendar view, and My Services now match the compact premium dashboard treatment**
- **Assessment recommendations now resolve to one primary service, up to two secondary suggestions, and a selective strategy-call requirement**
- **Assessment questionnaire copy and lane-focus UX refreshed without changing backend contracts, scoring, or submission structure**
- **System flow documentation refreshed so questionnaire wording and timeline behavior match the live form again**
- **System flow documentation also now reflects the live results-page language: Main Solution, Also Worth Improving Next, and selective CTA paths**
- **Build-related recommendations now always force strategy-call classification, while social/operations behavior remains unchanged**
- **Project Delivery Workflow System added for newly created structured projects, with stages, updates, feedback, approvals, and notifications**
- **Workflow-enabled projects now support lightweight per-stage target dates with clean status labels and admin editing**
- **2026-03-28 stability QA pass completed for the Project Delivery Workflow System; backend and frontend workflow flows re-verified with no reproducible regression**
- **Homepage redesigned into a premium diagnostic-first experience using the new provided background and logo assets, while preserving routing, auth-aware header behavior, reviews API, and dynamic branding support**
- **2026-03-28 rate card refactor completed: fixed admin rate-card save/update bug, removed user-facing Legacy Pricing + Posting Limits tabs, expanded the rate-card service schema to the new detailed delivery/pricing fields, and switched assessment/intelligence/recommendation pricing reads onto the rate card**
- **2026-03-28 login/signup funnel tightened: removed the public create-account CTA from login, redirected `/register` to `/login`, and aligned login support links to the blue assessment-first accent styling**
- **2026-03-28 billing + proposals workflow fixed: invoice creation now reads live Rate Card entries, invoice viewing is viewport-constrained, and converted proposals can reliably open their linked invoices**
- **2026-03-29 lead → client workflow upgraded: converting a lead now refreshes admin state professionally, opens the new client profile automatically, and preserves tier/status/source data correctly in Clients**
- **2026-03-29 homepage-first Public Site CMS added: Settings now includes a structured Public Site editor with draft/publish, rollback, homepage section controls, managed CTA/SEO fields, and image upload support via public-site media storage**
- **2026-03-29 Public Site CMS extended across the remaining funnel pages: `/book-call`, `/start`, and assessment intro/help copy now use the same draft/publish/rollback workflow with dedicated admin tabs and managed SEO/media support**
- **2026-03-29 Admin-only draft preview added for all CMS-managed public pages: editors can now open draft previews in a new tab or an inline preview panel before publishing**
- **2026-03-29 Project workflow polished end-to-end for admin and client: approvals/revisions now follow proper review-stage guardrails, project events surface in the live notification center, and both dashboards show clearer next-step guidance**
- **2026-03-29 Automations upgraded into a real operations workspace: Settings > Automations now includes editable stalled-review reminder settings, working rule editing, manual run controls, scheduler health, and live email/in-app reminder handling for review bottlenecks**
- **2026-03-29 Campaigns and Content admin workflows upgraded to production-ready quality: campaign edits now persist cleanly, orphan campaigns are handled safely, and Content now shows rich client metadata with working previews**
- **2026-03-29 Content moved to launch-ready operations quality: bulk actions, dedicated audit history, Canva preview links, and fixed upload preview handling now work across admin and client content flows**
- **2026-03-30 Homepage refinement pass: softened card shadows (layered 8px+32px), button hover transitions (translateY(-1px)+scale(1.02) with smooth cubic-bezier easing), normalized mobile spacing (py-16/lg:py-24 across all sections), and rewrote proof+testimonials copy to premium founder-oriented tone**
- **2026-03-30 Branding logo upload fixed: resolved corrupted storage file, added cache-busting to BrandingContext and SettingsSection, changed logo serve header to no-cache, added upload size validation**
- **2026-03-30 Logo badge cleanup: removed hex-soft backgrounds, borders, and gradient containers from logo badges across all pages (sidebar, homepage, footer, services, book-call, client dashboard)**
- **2026-03-30 Admin UI tightening: sidebar narrowed (w-56), nav items compacted, header bar reduced, KPI cards tightened (text-xl values), duplicate section headings removed across all tabs, main content padding reduced, stat cards across Leads/Billing/Content tightened for a professional, world-class look**
- **2026-03-30 Admin UI pass 2: KPI cards reduced to text-lg with px-3/py-2.5, Client Health rows compacted (7px avatars, 11px text, inline flex layout), pipeline cards tightened (text-lg counts, px-3/py-2.5 padding), all panel headers unified to text-sm/text-[11px], New Leads KPI fixed to count from leads collection instead of assessment_results**
- **2026-03-30 Admin UI pass 3: Extended tight UI to ALL admin pages — text-2xl→text-lg on all stat numbers, space-y-6→space-y-3, gap-6→gap-3, p-6→p-4 across Communications, Automations, SocialListening, Campaigns, Proposals, Requests, Team, Clients, Content, Invoices, Settings. Pipeline Lost stage moved inline as 6th stage in single row**
- **2026-03-30 Rate Card CSV export/import: Added `GET /api/rate-card/export-csv` and `POST /api/rate-card/import-csv` endpoints. Single CSV with [TIERS] and [SERVICES] sections, pipe-delimited lists. Frontend Export CSV + Import CSV buttons added to Rate Card settings header. Full round-trip tested.**
- **2026-04-01 Admin approvals preview fix: restored the dead Preview action in the admin Approvals tab by adding a working modal preview with caption/status/media metadata, Canva-link access, resilient media URL normalization, and a graceful fallback when media cannot render.**
- **2026-04-01 Client data integrity overhaul**: Extended cascade delete (`DELETE /admin/clients/{id}`) to cover ALL 20+ collections (projects, campaigns, upgrade_requests, service_requests, user_achievements, growth_plans, reviews, credential_logs, pending_emails, workflow_reminders, etc.); fixed `support_messages` delete using correct `user_id` field; extended archive cascade (`PUT /admin/clients/{id}/archive`) to cascade `archived: true` into content_posts, invoices, proposals, projects, campaigns, support_messages, upgrade_requests, and service_requests; reactivate un-archives all cascaded data; fixed "Unknown Client" in admin Messages by falling back to message's stored `business_name`/`user_email`; enriched `/admin/messages` endpoint with live client metadata; cleaned all test/orphan data (14 messages, 11 proposals, 46 projects, 37 payments, 8 upgrade requests, 11 service requests, etc.)
- **2026-04 Privacy Policy page created**: Added `/privacy` route with `PrivacyPage.jsx` containing all 8 required sections (Introduction, Information We Collect, How We Use Your Information, Third-Party Services, Data Storage & Security, Your Rights & Control, Data Deletion, Contact Information). Uses SWAVE dark theme styling, header with logo + back link, proper data-testids. Footer legal link verified working.
- **2026-04 Terms of Service page created**: Added `/terms` route with `TermsPage.jsx` containing all 10 sections (Acceptance, Services Provided, User Responsibilities, Payments & Billing, Third-Party Integrations, Intellectual Property, Termination, Limitation of Liability, Changes to Terms, Contact). Same layout/styling as Privacy page. Footer legal link verified working.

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
- Added `/app/memory/system_flow_documentation.md` documenting the exact current Questionnaire → Results → Recommendations → Rate Card → Leads → Calls → Clients flow
- Applied compact premium UI polish to client Billing, Content Hub header/calendar surfaces, and My Services cards for denser, more consistent presentation
- Added rate-card-driven service classification metadata (`service_tag`, `service_type`, `requires_strategy_call`) and assessment priority logic for `primary_service_tag` + `secondary_service_tags`
- Updated results page CTA behavior so strategic services route into the strategy-call path while quick-win/project services can proceed with Start Now / Request Proposal without forcing a call
- Extended lead records and admin lead views with `primary_intent`, `primary_service_tag`, `secondary_service_tags`, and `requires_strategy_call`
- Refined the assessment questionnaire wording across welcome, lane_focus, and growth phases to be more consultative while preserving field names, validation, scoring inputs, and downstream mappings
- Moved the build-lane timeline question earlier in the UX (same `timeline` field) while keeping compatibility with existing validation and payloads
- Updated `/app/memory/system_flow_documentation.md` to reflect the refreshed questionnaire wording, field-label mappings, build timeline behavior, and current questionnaire-related limitations
- Completed a final documentation pass aligning the architecture doc with the live results-page / CTA wording and the updated end-to-end lead paths
- Tightened service classification so build-lane `brand_strategy` now behaves like other build services (`website_build`, `app_development`) and requires a strategy call before direct onboarding
- Extended the existing project system (without replacing it) with `project_type`, workflow stage presets, structured stage objects, progress tracking, updates, client feedback, approvals, and notification hooks for new workflow-enabled projects
- Added workflow UI to client `My Services` project detail and admin client project management while keeping legacy projects on a simpler fallback display
- Added optional `target_date` to workflow stage objects, surfaced target dates and `On track / Approaching / Overdue` status in project timelines, and enabled per-stage admin date editing for `workflow_version=2` projects only
- Rebuilt `/app/frontend/src/pages/HomePage.jsx` into a strategy-led luxury SaaS homepage with upgraded hero, proof, testimonials, services, CTA, and footer layout while preserving `navigate('/start')`, `navigate('/book-call')`, `handleDashboardClick`, `GET /api/reviews`, fallback testimonials, mobile menu animation, and `AppLogo`
- Standardized homepage service-card routing to `/start` so the public funnel is now consistent and no longer points at the unused `/assessment?service=...` query path
- Refined the homepage hero so the uploaded SWAVE lockup is centered, larger, and visually integrated into the page background, then reduced the proof stats to more modest figures better suited to a starting/growing business
- Tightened the homepage hero spacing, removed the service-card “Starts with diagnosis” kicker, and added homepage service-to-lane routing so service cards pass through `/start`, auto-select the correct lane, skip redundant lane-choice/welcome steps, and land directly in the correct assessment flow
- Updated the build and operations lane entry flow so both now skip the redundant welcome question and were re-verified to complete all the way to `/assessment/results/:id` like the social lane
- Refined `/app/frontend/src/pages/GrowthAssessmentPage.jsx` with a more premium, mobile-friendly assessment shell, clearer phase copy, stronger hierarchy, tailored lane context, and safer sticky footer spacing without changing logic or API behavior
- Aligned `/app/frontend/src/pages/AssessmentResultsPage.jsx` to the upgraded homepage visual system with a premium hero, redesigned section cards, and a clearer next-steps area while preserving CTA logic, recommendations, and live results rendering
- Unified the visual style of `/app/frontend/src/pages/LoginPage.jsx`, `/app/frontend/src/pages/RegisterPage.jsx`, and `/app/frontend/src/pages/BookCallPage.jsx` so the public funnel now shares the same premium visual language as the homepage and results screens without changing auth or booking logic
- Completed a final micro-copy pass across the assessment labels and option text to make the questionnaire more concise, founder-friendly, and easier to scan on mobile while keeping scoring, APIs, and routes intact
- Polished the homepage motion/details by stabilizing testimonial height during carousel transitions, replacing abrupt anchor jumps with smoother eased scrolling across public homepage links, and moving the proof-graph Before/After labels outside the chart for cleaner mobile readability
- Fixed the admin rate-card save failure by correcting the protected `/api/rate-card` auth dependency chain that was causing 422 validation errors on save
- Reworked the Rate Card settings experience into a single source-of-truth editor with bundled tier limits, detailed service line-item schema fields, and removed the visible Legacy Pricing / Posting Limits tabs from Settings navigation
- Updated backend pricing consumers so `assessment.py`, `client_intelligence.py`, and `recommendation_engine.py` now read pricing from the normalized `rate_card` document instead of legacy `admin_settings.pricing`
- Removed the visible "Don’t have an account? Create one" prompt from login, bolded/recolored the “Build my growth plan” link, recolored the forgot-password link, and redirected the public `/register` route back to `/login`
- Updated the assessment results “Start Now” fallback so it no longer points users into public account creation after signup removal
- Replaced the hardcoded invoice/proposal service catalog with a shared frontend catalog builder that reads live data from `/api/rate-card/`, including current service entries and tier/setup pricing
- Fixed invoice viewing to render from `line_items` correctly and constrained the invoice modal with internal scrolling so it no longer overflows the available screen
- Completed the proposal-to-invoice workflow by wiring converted proposals to open linked invoices from the proposal detail pane and keeping invoice creation aligned to the Rate Card catalog
- Fixed the lead-to-client admin workflow so successful conversion refreshes both leads and clients, switches the admin into the new client profile, and shows a success handoff instead of leaving stale UI behind
- Corrected converted client enrichment so tier/status/source display properly in Clients instead of falling back to blank or misleading values after a lead conversion
- Aligned backend lead conversion onboarding/strategy flags more coherently and improved service-created project naming to use normalized Rate Card service names
- Added new backend collections / configs for public publishing:
  - `public_site_content` for structured draft/published page content by page key
  - `public_site_media` for homepage/public image assets with labels, alt text, and storage references
- Added homepage-first admin publishing UI under Settings → Public Site with structured sections for header, hero, proof, testimonials, how-it-works, services overview, final CTA, footer, and homepage SEO/meta
- Added explicit Save Draft, Publish, and Roll Back flows so homepage edits do not go live accidentally and admins can restore the previous published snapshot
- Updated the public homepage to read managed content from the new public-site system while preserving reviews API integration, branding/logo rendering, auth-aware header behavior, and existing CTA route support
- Added managed homepage media handling with upload / replace / remove using the existing object-storage pattern and public media serving endpoints
- Services Pages / Global Public Content tabs were added as phase-two placeholders so the same schema/editor architecture can extend cleanly after homepage review
- Extended the Public Site editor beyond Homepage + Services by adding dedicated Book a Call and Assessment Funnel tabs with draft/publish/rollback controls, extra editable fields, and matching SEO/media support
- Updated `/app/frontend/src/pages/BookCallPage.jsx` to consume managed public CMS content for hero, expectations, scheduler labels, form copy, success-state copy, and SEO/meta
- Updated `/app/frontend/src/pages/BusinessLanePage.jsx` and `/app/frontend/src/pages/GrowthAssessmentPage.jsx` to consume managed `/start` content for lane-selection copy plus assessment welcome/business/focus/growth/contact intro/help text
- Added admin-session draft preview support across Homepage, Services, Book a Call, Start, and Assessment pages using `?preview=draft`, plus inline iframe preview and open-in-new-tab controls directly inside the Public Site editor
- Strengthened the project workflow backend so client approvals/revision requests are only allowed during review/final-approval stages, empty workflow messages are rejected, and project notifications now flow into the main notification system with project-specific routing
- Improved the client-side project experience with clearer next-action summaries, target-date visibility, last visible update context, and properly gated approve/revision controls
- Improved the admin-side project management tab with clearer project summaries, safer stage-control states, and cleaner project update handling
- Rebuilt the Automations workspace so Settings > Automations now exposes the full rules list, rule editor, stalled-review reminder settings, health visibility, event log, and “Run all automations” controls
- Added editable stalled-review reminder settings covering projects, content approvals, and proposal reviews, with configurable hours, channel toggles, recipient toggles, and monitored workflow toggles
- Implemented actual email sending for automation email actions using the existing Resend setup when available, with graceful fallback to pending email records when email delivery cannot run
- Added automated stalled-review reminder execution into the backend scheduler and manual automation run path, with reminder event persistence and health metadata in scheduler logs
- Updated Campaigns so PATCH now returns the enriched updated campaign, legacy/orphan campaigns can still be renamed safely, client reassignment is supported, and the admin UI keeps cards/detail state in sync after edits and status changes
- Updated Content admin data + UI so posts now include enriched client/campaign metadata, richer detail context, working auto-selected previews, normalized stale upload URLs, and updated save responses for cleaner admin editing flows
- Added launch-ready Content operations features: bulk status updates / bulk approve / bulk scheduling / bulk client+campaign assignment, dedicated audit history, per-post audit summaries, Canva preview link support, and fixed upload preview handling for newly uploaded and existing media
- Added content audit logging on admin updates, bulk actions, and client approval/feedback actions so review history is now traceable end to end
- Added client-facing Canva preview access and upload URL normalization so client content previews remain usable even when older media URLs point at stale preview hosts

## File References
- `/app/backend/routes/leads.py`
- `/app/backend/routes/assessment.py`
- `/app/backend/routes/strategy_calls.py`
- `/app/backend/routes/whatsapp.py`
- `/app/backend/routes/proposals.py`
- `/app/backend/routes/rate_card.py`
- `/app/frontend/src/pages/AssessmentResultsPage.jsx`
- `/app/frontend/src/pages/GrowthAssessmentPage.jsx`
- `/app/frontend/src/components/admin/LeadsSection.jsx`
- `/app/frontend/src/components/client/BillingSection.jsx`
- `/app/frontend/src/components/client/ContentCalendar.jsx`
- `/app/frontend/src/components/client/ContentSection.jsx`
- `/app/frontend/src/components/client/ProjectsSection.jsx`
- `/app/frontend/src/components/project/projectWorkflow.js`
- `/app/frontend/src/components/project/ProjectStageTimeline.jsx`
- `/app/frontend/src/components/project/ProjectUpdatesFeed.jsx`
- `/app/frontend/src/components/project/ProjectFeedbackList.jsx`
- `/app/backend/routes/projects.py`
- `/app/backend/shared/project_workflow.py`
- `/app/frontend/src/pages/AdminDashboard.jsx`
- `/app/frontend/src/pages/ClientDashboard.jsx`
- `/app/frontend/src/config/adminConfig.js`
- `/app/frontend/src/pages/HomePage.jsx`
- `/app/frontend/src/lib/assessmentFlow.js`
- `/app/frontend/src/pages/BusinessLanePage.jsx`
- `/app/frontend/src/pages/GrowthAssessmentPage.jsx`
- `/app/frontend/src/pages/AssessmentResultsPage.jsx`
- `/app/frontend/src/pages/LoginPage.jsx`
- `/app/frontend/src/pages/RegisterPage.jsx`
- `/app/frontend/src/pages/BookCallPage.jsx`
- `/app/frontend/src/pages/BusinessLanePage.jsx`
- `/app/frontend/src/components/admin/PublicSiteEditor.jsx`
- `/app/frontend/src/lib/publicSiteDefaults.js`
- `/app/backend/shared/public_site_defaults.py`
- `/app/frontend/src/components/client/ProjectsSection.jsx`
- `/app/frontend/src/components/admin/ClientProfileSection.jsx`
- `/app/frontend/src/components/shared/NotificationCenter.jsx`
- `/app/frontend/src/components/project/projectWorkflow.js`
- `/app/backend/routes/projects.py`
- `/app/backend/routes/push_notifications.py`
- `/app/backend/tests/test_project_workflow.py`
- `/app/frontend/src/components/admin/AutomationsSection.jsx`
- `/app/backend/routes/automations.py`
- `/app/backend/server.py`
- `/app/backend/tests/test_automations_reminders.py`
- `/app/frontend/src/components/admin/CampaignsSection.jsx`
- `/app/backend/routes/campaigns.py`
- `/app/frontend/src/components/admin/ContentSection.jsx`
- `/app/backend/routes/admin.py`
- `/app/backend/tests/test_campaigns_content_admin.py`
- `/app/frontend/src/components/client/ContentSection.jsx`
- `/app/backend/routes/client.py`
- `/app/backend/tests/test_content_upgrade_iteration70.py`
- `/app/memory/system_flow_documentation.md`

## Testing Status
- Iteration 59: pre-launch cleanup passed
- Iteration 60: assessment refinement passed
- Iteration 61: leads feature passed (backend + frontend)
- Iteration 62: leads pipeline refinement passed (backend + frontend)
- 2026-03-27 hotfix: client dashboard login crash (`onboardingStatus` undefined) fixed and manually re-verified
- Iteration 63: recurring invoice contract implementation passed (backend + frontend)
- Iteration 64: client shell + Growth Hub refinement passed (frontend)
- 2026-03-27: manual frontend smoke test passed for client login → My Services → Content Hub calendar → Billing using `testclient@swave.com`
- 2026-03-27: backend verification passed for client dashboard APIs, seeded projects, and seeded invoices via `deep_testing_backend_v2`
- 2026-03-27: user chose to skip the extra dedicated frontend testing pass after smoke verification
- 2026-03-27: assessment alignment pass verified by frontend tester on strategic vs quick-win result pages and admin leads visibility
- 2026-03-27: backend tester verified rate-card classification, strategic lead→call flow, quick-win lead creation path, and admin lead API visibility
- 2026-03-27: questionnaire UX refresh verified across social, build, and operations lanes; all three complete `/start → assessment → results` successfully
- 2026-03-27: backend verification confirmed questionnaire copy changes did not alter API contracts, scoring inputs, `service_tags`, or `primary_service_tag` behavior
- 2026-03-27: targeted classification update verified — build-lane `brand_strategy` now requires a call, while social-lane `brand_strategy` remains no-call
- 2026-03-27: project workflow frontend verified in both client and admin views (stage timeline, progress, updates, feedback, approvals, admin controls)
- 2026-03-27: project workflow backend verified end-to-end (stage presets, project creation, stage transitions, feedback/approval persistence, notifications, and compatibility with legacy project endpoints)
- 2026-03-28: target-date extension verified in client/admin UI and backend APIs; legacy project fallback remained intact
- 2026-03-28: backend stability QA re-passed for workflow APIs (22/22 checks) including auth, stage actions, target dates, feedback, approvals, persistence, and legacy fallback
- 2026-03-28: frontend workflow QA re-verified for client and admin views; client workflow passed in the testing agent, and admin workflow was manually reproduced and validated via exact `view-client-*` actions, Projects tab rendering, target-date save, client-visible updates, and feedback resolution
- 2026-03-28: homepage redesign smoke-tested on live preview for hero load, `/start` CTA routing, and service-card routing
- 2026-03-28: focused homepage frontend QA passed (27/27) covering logged-out + logged-in header states, anchors, reviews carousel, mobile menu behavior, `/start` funnel CTAs, and `/book-call` routing
- 2026-03-28: homepage refinement QA re-passed for centered hero logo treatment, toned-down proof stat values, `/start` routing preservation, and `/book-call` CTA behavior
- 2026-03-28: homepage-to-assessment QA passed for service-card lane mapping, visible `/start` auto-routing handoff, redundant welcome-step skipping, and manual build/operations lane entry
- 2026-03-28: manual build and operations lane flows were browser-verified to complete successfully to `/assessment/results/:id`
- 2026-03-28: assessment UI + results page redesign passed focused frontend QA, including build/operations completion, mobile layout safety, sticky footer usability, live results rendering, and CTA behavior
- 2026-03-28: public funnel polish passed focused frontend QA for `/login`, `/register`, `/book-call`, and the final assessment micro-copy pass, including mobile layout checks, booking flow validation, and preserved auth/CTA behavior
- 2026-03-28: homepage polish QA passed for stable testimonial height, smoother anchor scrolling, corrected proof-chart label placement, and no mobile regressions
- 2026-03-28: manual backend verification passed for `/api/rate-card/`, `/api/rate-card/services/{id}`, `/api/rate-card/tiers/{tier_id}`, and `/api/assessment/pricing` after the save-bug fix
- 2026-03-28: frontend smoke test passed for admin login → Settings → Rate Card render on the live preview
- 2026-03-28: dedicated frontend QA passed for Settings → Rate Card, including removal of Legacy Pricing / Posting Limits tabs, tier editor rendering, expanded service editor rendering, and no blocking console/layout issues
- 2026-03-28: dedicated backend QA passed for normalized rate-card responses, authenticated save/update routes, expanded schema persistence, assessment pricing integration, and rate-card-based tier limit reads
- 2026-03-28: frontend QA passed for login/signup-removal changes, including hidden signup CTA, `/register` → `/login` redirect, and blue accent styling on login support links
- 2026-03-28: manual billing QA passed for Rate Card-driven invoice item selection, invoice modal viewport fit, converted proposal invoice viewing, and a full proposal → invoice conversion using test proposal `Proposal Workflow QA`
- 2026-03-28: dedicated frontend QA passed for billing/proposals on live preview, confirming Rate Card invoice options, invoice modal sizing, and converted-proposal invoice access
- 2026-03-28: dedicated backend QA passed for `/api/rate-card/`, `/api/admin/invoices`, `/api/admin/invoices/{id}`, `/api/proposals`, `/api/proposals/{id}`, and proposal invoice linking endpoints
- 2026-03-29: manual live-browser lead conversion QA passed for lead search → convert modal → client profile handoff using test lead `lead.ui.7331e6@example.com`
- 2026-03-29: dedicated frontend QA passed for the full lead → client workflow, including auto-navigation into the new client profile and correct starter tier display
- 2026-03-29: dedicated backend QA passed for lead creation, lead conversion, converted client list enrichment, client profile retrieval, and converted lead linkage
- 2026-03-29: manual backend verification passed for `/api/admin/public-site/homepage`, `/api/public-site/homepage`, draft save, publish, rollback, and homepage media listing
- 2026-03-29: frontend smoke test passed for Settings → Public Site editor load on live preview
- 2026-03-29: dedicated frontend QA passed for the homepage-first Public Site CMS, including save draft, publish, rollback, public homepage rendering, and preserved CTA routing
- 2026-03-29: dedicated backend QA passed for homepage content fetch/save/publish/rollback plus public-site media list endpoints; route conflict on `/admin/public-site/media` was corrected during verification
- 2026-03-29: manual smoke test passed for public `/start` and `/book-call` after CMS extension
- Iteration 65: dedicated backend + frontend QA passed for the Public Site CMS extension to `/book-call` and `/start`, including admin draft/publish/rollback, public rendering, assessment intro/help wiring, and Homepage/Services regression coverage
- Iteration 66: dedicated backend + frontend QA passed for admin-only draft preview across all CMS-managed public pages, including inline preview, new-tab preview URLs, assessment lane previews, and published-mode regression coverage
- 2026-03-29: manual API verification passed for admin/client project workflow guardrails using a temporary QA client (early approval blocked, review-stage revision allowed, approval blocked while feedback open, approval succeeds after admin resolves feedback, project notifications visible in `/api/notifications`)
- 2026-03-29: browser smoke tests passed for client My Services project workflow and admin client Projects tab
- Iteration 67: dedicated backend + frontend QA passed for the full project workflow audit — admin project controls, client project view, approval/revision guardrails, feedback resolution, target dates, project notifications, and UI rendering all verified
- 2026-03-29: manual API verification passed for editable automations reminder settings, manual automation run, scheduler health, and live stalled-review reminder creation for the QA project
- 2026-03-29: browser smoke test passed for Settings > Automations > Review Reminders workspace load
- Iteration 68: dedicated backend + frontend QA passed for the upgraded Automations workspace — rules tab, reminder settings, rule editor, manual run, event log, and client notification-center reminders all verified
- 2026-03-29: manual API verification passed for campaign save persistence and enriched content payloads (client_name/media_count/platforms)
- 2026-03-29: browser smoke tests passed for Campaigns and Content admin sections, including fixed content preview rendering after URL normalization
- Iteration 69: dedicated backend + frontend QA passed for Campaigns and Content admin quality — campaign name editing, orphan campaign handling, content preview, metadata display, and content edit/create/status flows all verified
- 2026-03-29: manual API verification passed for content upload URL fixes, bulk approve actions, audit-history recording, and Canva preview link persistence
- Iteration 70: dedicated backend + frontend QA passed for the launch-ready Content upgrade — bulk actions, audit history, Canva preview links, fixed media previews, and client-side Canva access all verified
- 2026-04-01: admin approvals preview bug fixed and verified via live browser smoke test (preview modal opens from Approvals, renders content, and supports close/approve actions)
- 2026-04-01: specialist frontend verification passed for the admin Approvals preview flow; targeted backend sanity check also passed for `/api/admin/content`
- 2026-04-01: **Client onboarding completion loop fixed**: removed the strict 5-step validation gate from `POST /api/onboarding/complete`; the endpoint now auto-marks all checklist steps and sets `onboarding_complete`, `subscription_status: active`, and `organization_status: active` in a single write — eliminating the infinite redirect loop
- 2026-04-01: **Rate-card-driven plan recommendation added**: new `GET /api/onboarding/recommended-plan` endpoint scores the client's onboarding answers (platform count, posting frequency, content types) and maps them to the best-fit tier from the live rate card; Step 5 of `ClientOnboardingChecklist.jsx` now renders the dynamic recommendation with pricing, features, and a "View all plan options" expandable section
- 2026-04-01: **Post-onboarding dashboard cleanup**: `GrowthHub.jsx` and `ClientDashboard.jsx` now gate the "Complete Account Setup" banner, sidebar "Account Setup" button, and "Getting Started Progress" bar behind `user.onboarding_complete === false`, so completed clients see a clean Growth Hub without stale onboarding prompts
- 2026-04-01: **First-login copy polish**: onboarding welcome header updated to "A few quick steps and your growth engine is live. This takes under 3 minutes."; Step 5 CTA copy updated to "Click Complete Setup to start working with your SWAVE team."
- Iteration 74: dedicated backend (14/14) + frontend QA passed for the full onboarding flow — step saving, plan recommendation scoring, completion redirect, re-login non-loop, skip flow, and dashboard banner gating all verified
- **2026-04-18: Multi-user client team access (Growth=2, Scale=5)**: new `/api/team/*` endpoints with 4 roles (Manager, Marketing, Accountant, Viewer), role-based permission matrix, owner-only invite/remove/role-change, Resend welcome emails, new `TeamSection.jsx` UI with seat counter + role reference + invite modal, sidebar nav filtered by permissions (billing/profile/plan/team hidden from team members), team members scoped to owner's data via `parent_user_id` + `is_client_team_member` flag, admin tier downgrade blocked if team count exceeds new tier's seat limit, cascade delete extended to team members.
- Iteration 75: dedicated backend (16/17 passed, 1 skipped) + frontend QA passed for client team access — roles, invite, permissions, seat limits, scoping, role restrictions, UI filtering, and downgrade blocking all verified. Testing agent fixed a missing `is_client_team_member` field on `/api/auth/me` response.
- **2026-04-18: Team Audit Trail tab + Force Password Change flow**: new `GET /api/team/audit` aggregates content approvals/feedback, invoice payments, and logins for the owner + each team member with actor metadata and relative timestamps; `TeamSection.jsx` now has Members / Audit Trail tabs with icons per event type. New `POST /api/auth/change-password` (verifies current, enforces 8+ chars, clears `must_change_password`). New `ForcePasswordChangeModal` blocks the client dashboard for team members with temp passwords until they set a new one; `AuthContext` exposes `refreshUser` for post-change refresh.
- Iteration 76: dedicated backend (13/13) + frontend QA passed for the audit trail + force-password-change features — audit endpoint owner-only, events sorted newest-first with full actor metadata, change-password validations, blocking modal on first login, successful re-login without modal, all verified.
- **2026-04-18: Content management bug fixes (4 issues)**: (1) Hashtag generator now uses topic-specific AI prompt instead of generic marketing hashtags, with smarter keyword-based fallback; (2) Date/time picker preserves local time using formatLocalDateTime() instead of UTC-shifting toISOString(); (3) Create/Edit Post modals now use responsive sizing (max-w-lg → sm:max-w-2xl → lg:max-w-4xl) for proper mobile usability; (4) Edit save handler no longer creates duplicate posts for additional platforms — only updates the existing post. Duplicate posts in DB cleaned up.
- Iteration 77: dedicated backend (7/7) + frontend QA passed for all 4 content management bug fixes — topic-specific hashtags, timezone-preserving dates, responsive modals, and non-duplicating edit saves all verified.
- **2026-04-19: Logo flash fix**: BrandingContext now caches logo URL in localStorage for instant load on subsequent visits; AppLogo renders invisible placeholder while branding loads instead of flashing the old fallback logo.
- **2026-04-19: Meta/Instagram Integration Foundation (Phase 1 + Phase 2)**: Production-grade integration layer scaffolded and ready for activation once Meta Developer App credentials are configured.
  - **Backend** (`/app/backend/routes/meta_integration.py`): 12 new endpoints — OAuth connect/callback flow, connection status, disconnect, admin reconnect-request, admin connection health dashboard, publish job creation, publish eligibility check, retry-publish, publish status. Background jobs for scheduled publishing (every 2min) and token health/refresh (daily).
  - **Data model**: `connected_accounts` collection with encrypted token storage, readiness classification, platform metadata. `content_posts` extended with `platform_publish_status`, `platform_post_id`, `platform_error`, `platform_published_at`, `platform_container_id`, `publish_attempt_count`, `last_publish_attempt_at`.
  - **Content workflow**: Extended with `publishing` and `publish_failed` states. Existing non-platform workflow unchanged.
  - **Frontend**: `ConnectedAccounts.jsx` in client ProfileSettings, `PlatformStatusCard.jsx` in admin client profiles, `PublishStatusBadge.jsx` on content items, "Publish to IG" button on approved posts, "Connect Instagram" CTA in onboarding step 3.
  - **Security**: Fernet-encrypted token storage, CSRF state validation on OAuth, no token leakage to frontend.
- Iteration 78: dedicated backend (17/17) + frontend QA passed for Meta integration — all endpoints validated, UI components verified, no regressions to auth/content/onboarding.
- **2026-04-27: Real Platform Insights (replaces mocked social listening)**:
  - **Backend** (`/app/backend/routes/platform_insights.py`): New `platform_insights` collection for daily metric snapshots. 4 new endpoints: account insights, summary, sync-now, client-metrics. Sync engine pulls real data from Meta Graph API (followers, media count, impressions, reach, post-level likes/comments). Background job runs every 6 hours + manual sync for admin.
  - **Mocked data removal**: Replaced `social_listening_scraper_task` (random.choice/random.randint fake data) with real platform sync job. The old mocked scraper no longer generates any fake social insights.
  - **Admin**: SocialListeningSection.jsx completely rewritten to show real Platform Insights — connected accounts overview, per-client metrics grid (followers, impressions, reach, likes, comments), published content performance, follower trend chart. Clean "No Connected Accounts" empty state.
  - **Client**: GrowthHub.jsx now fetches real platform metrics and displays Instagram connection card with followers, impressions, and SWAVE-published post count.
  - **Content**: Post-level `platform_metrics` (likes, comments) synced from real Instagram data for published posts.
- Iteration 79: dedicated backend (18/18) + frontend QA passed — all platform insights endpoints validated, admin/client UI verified, no mocked data remains in replaced sections, no regressions.
- **2026-04-27: Real-Data AI Strategy Engine**: New `/app/backend/routes/ai_strategies.py` module replaces the old rule-based social-listening strategies with a GPT-5.2 powered engine that composes context from 7 live data sources (client profile, assessment results, connected accounts, platform insights, content performance, projects, rate card services). Strategies are grounded, specific, and never invent metrics. Frontend `AIStrategyPanel.jsx` shows strategies in admin client profiles (compact) and Analytics > Platform Insights (full). Client endpoint `GET /client/my-strategy` provides simplified view. Rule-based fallback ensures output even if LLM fails.
- Iteration 80: dedicated backend (21/21) + frontend QA passed — AI strategy engine verified with real GPT-5.2 calls, different clients get different strategies, missing data properly identified in confidence_notes, no invented metrics.

## Known Mocked Areas
- ~~Social listening data~~ — **REPLACED** with real platform insights from connected Instagram accounts (2026-04-27)
- ~~AI strategies data generation~~ — **REPLACED** with real-data AI strategy engine using GPT-5.2 (2026-04-27). Composes context from 7 live data sources, never invents metrics.

## Documentation Deliverables
- 2026-03-31: Created `/app/memory/SWAVE_MIGRATION_AUDIT.md` covering source export, env inventory, database/storage handoff, integrations, background jobs, webhooks, DNS/URL requirements, AI usage, live-vs-mocked systems, Emergent-specific dependencies, readiness checklist, risks, and final migration verdict.

## Next Build Priorities
- **P0:** Meta/Instagram Integration — Activation: Configure META_APP_ID + META_APP_SECRET, complete Business Verification, submit App Review for Advanced Access
- **P1:** Phase 3 — Instagram Insights & Reporting (replace mocked social listening with real metrics)
- **P1:** Improve AI strategies with real data generation
- **P1:** Keep `/app/memory/system_flow_documentation.md` in sync with the new primary/secondary recommendation and selective call rules
- **P2:** Team member — self-serve change password (already available via `/auth/change-password`; just add a voluntary UI entry in the avatar menu)
- **P2:** Add client self-delete account option
- **P2:** Implement OAuth flows for social media platforms (TikTok, LinkedIn)
- **P2:** Create and send automated weekly performance reports
- **P2:** Add automatic email status updates for upgrade/service requests
- **P2:** Refactor large client components (`SettingsSection.jsx`, `ClientProfileSection.jsx`)

## Meta Integration Activation Checklist
Once Meta Developer App setup is complete:
1. Set `META_APP_ID` and `META_APP_SECRET` in `/app/backend/.env`
2. Set `FRONTEND_URL` to production domain
3. Configure OAuth redirect URI in Meta Developer Console: `https://{domain}/api/integrations/meta/callback`
4. Complete Business Verification in Meta Business Manager
5. Submit App Review for: `instagram_basic`, `pages_show_list`, `pages_read_engagement`, `instagram_content_publish`, `pages_manage_posts`
6. Test with dev-mode test users (up to 5)
7. Once approved: publish goes live with zero code changes
