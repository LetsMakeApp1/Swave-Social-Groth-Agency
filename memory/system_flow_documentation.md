# SWAVE System Flow Documentation

_Generated from the current codebase. This describes how the system works today without proposing changes._

## 1. Public entry points and top-level routes

The current public acquisition flow starts from lane selection and routes into the assessment funnel.

- **Lane entry**: the assessment page reads `location.state?.lane` in `/app/frontend/src/pages/GrowthAssessmentPage.jsx`
- **Assessment page**: `/assessment`
- **Results page**: `/assessment/results/:resultId`
- **Book call page CTA target**: `/book-call`
- **Account creation CTA target**: `/register`
- **Existing account CTA target**: `/login`
- **Custom proposal CTA**: opens `CustomProposalModal` and submits to `/api/proposals/request`

Primary backend services involved in this path:

- `/api/assessment/*`
- `/api/rate-card/*`
- `/api/proposals/*`
- `/api/strategy-calls/*`
- `/api/auth/*`
- `/api/admin/leads/*`
- `/api/admin/invoices`

Main collections touched end-to-end:

- `assessment_results`
- `leads`
- `strategy_calls`
- `proposals`
- `users`
- `projects`
- `invoices`
- `email_logs`
- `client_notifications`
- `payment_transactions`

---

## 2. Questionnaire structure and lane-adaptive flow

The frontend assessment is a **5-phase flow** in `GrowthAssessmentPage.jsx`:

1. `welcome`
2. `business`
3. `lane_focus`
4. `growth`
5. `contact`

Current supported lanes:

- `social`
- `build`
- `operations`

All three lanes currently keep the same 5-phase order, but the copy and the `lane_focus` questions change.

### Phase requirements

#### Welcome
- Required: `primary_goal`

#### Business
- Required: `business_name`
- Required: at least one `business_type`
- Required: `business_stage`
- Required: `current_state`

#### Lane focus
- **Social lane** requires:
  - `social_platforms`
  - `posting_frequency`
  - `social_struggle`
- **Build lane** requires:
  - `build_situation`
  - `build_goal`
  - `branding_readiness`
- **Operations lane** requires:
  - `ops_manual_tasks`
  - `ops_time_drain`

#### Growth
- Required: `budget_range`
- Required: `investment_mindset`
- Required: `timeline`

#### Contact
- Required: `contact_name`
- Required: `email`

### Core answer groups collected

- Business profile
- Goals and current state
- Digital presence
- App interest
- Operations inputs
- Growth intent
- Additional interests
- Contact details
- Lane-specific detail answers

The page blocks progress until required fields for the current phase are filled.

---

## 3. Frontend answer mapping before submission

Before calling the backend, the frontend transforms answers into a normalized payload.

### Service tag generation

`computeServiceTags(data)` in `GrowthAssessmentPage.jsx` derives `service_tags` from:

- posting frequency
- content help needed
- website status
- app interest
- selected challenges
- automation wants
- primary goal
- current state
- lane-specific answers

Current output tags used downstream:

- `social_management`
- `content_creation`
- `website_build`
- `conversion_optimization`
- `app_development`
- `automation_setup`
- `brand_strategy`

### Lane-specific backward-compatibility mapping

The frontend also maps lane answers into older scoring fields before submit:

#### Social lane
- `social_struggle` may append mapped legacy `challenges`
  - `low_engagement` → `no_social`
  - `no_strategy` → `no_social`
  - `no_time` → `time_wasted`
  - `wrong_audience` → `no_leads`
  - `no_growth` → `no_social`

#### Build lane
- `build_situation` maps to `website_status`
  - `no_site` → `none`
  - `improve` → `basic`
  - `rebuild` → `outdated`
  - `app` → `modern`
- `build_features` populate `website_needs`
- `build_situation === 'app'` forces `app_interest = 'ready'`
- `build_goal` may append legacy challenges
  - `get_found` → `no_website`
  - `generate_leads` → `no_leads`
  - `sell_online` → `no_leads`
- `build_timeline` fills `timeline` if not already set

#### Operations lane
- `ops_manual_tasks` becomes `wants_automation`
- `ops_time_drain` may append legacy challenges
  - `manual_data` → `time_wasted`
  - `chasing_payments` → `manual_bookings`
  - `client_comms` → `no_followup`
  - `scheduling_chaos` → `manual_bookings`
  - `reporting` → `time_wasted`

### Submit request

The frontend posts the final payload to:

- `POST /api/assessment/submit`

On success it routes to:

- `/assessment/results/{id}`

---

## 4. Backend assessment engine and persistence

The backend model lives in `/app/backend/routes/assessment.py` as `AssessmentSubmission`.

### Recommendation calculations performed on submit

When `POST /api/assessment/submit` runs, it performs:

1. `get_pricing_config()`
2. `determine_tier(submission)`
3. `calculate_readiness_score(submission)`
4. `determine_website_package(submission, tier, website_packages)`
5. `determine_app_package(submission, tier, app_packages)`
6. `generate_insights(submission, tier)`
7. `generate_challenge_solutions(submission)`
8. `calculate_investment(tier_info, website_pkg, app_pkg)`

### Current readiness score logic

`calculate_readiness_score()` starts from `50` and adjusts using:

- `business_stage`
- `investment_mindset`
- `timeline`
- `decision_maker`
- number of `challenges`

Output is clamped to `0-100`.

### Current tier logic

`determine_tier()` scores from:

- `budget_range`
- `business_stage`
- `primary_goal`
- `investment_mindset`
- count of `wants_automation`

Tier output:

- `starter`
- `growth`
- `scale`

### Assessment result document shape

The saved `assessment_results` document includes:

- `id`
- `lane`
- `current_state`
- `service_tags`
- `additional_interests`
- contact fields
- business fields
- `recommended_tier`
- `tier_details`
- `readiness_score`
- `social_media`
- `website_recommendation`
- `app_recommendation`
- `insights`
- `challenges_addressed`
- `investment_breakdown`
- `setup_investment`
- `monthly_investment`
- raw `submission`
- `created_at`
- `status: "new"`

Read endpoint:

- `GET /api/assessment/result/{result_id}`

---

## 5. Results page generation and recommendation assembly

The results page is in `/app/frontend/src/pages/AssessmentResultsPage.jsx`.

It loads:

- `GET /api/assessment/result/{resultId}`
- `GET /api/rate-card/`

### How the page turns result data into the displayed plan

It does not render raw backend copy only. It derives its own display content from maps.

#### Situation summary
Built by `generateSituationSummary(result)` from:

- `submission.business_type`
- `current_state`
- `primary_goal`
- `business_name`

#### Problem statements
Built by `generateProblems(serviceTags, lane)` using `TAG_PROBLEMS` and lane priority order.

#### Recommended actions
Built by `generateActions(serviceTags, lane)` from the problem action copy.

#### Expected outcomes
Built by `generateOutcomes(serviceTags, lane)` using `TAG_OUTCOMES`.

#### Rate card matching
`matchRateCardServices()`:

1. merges `service_tags` with tags implied by `additional_interests`
2. maps tags to rate-card IDs using `TAG_TO_RATE_CARD`
3. filters active services from `/api/rate-card/`
4. deduplicates by category
5. sorts by lane relevance

This is the bridge from questionnaire answers to visible, priced service recommendations.

### Result page sections currently shown

1. Your Current Situation
2. What's Holding You Back
3. What You Should Do Next
4. Recommended Services
5. Expected Outcomes
6. What You May Also Want to Improve
7. Next Steps

---

## 6. CTA behavior from the results page

The result page exposes four forward actions.

### A. Get This Plan by Email
- Frontend handler: `handleEmailPlan()`
- Backend endpoint: `POST /api/assessment/result/{result_id}/email-estimate`

### B. Book Your Strategy Call
- Frontend handler: `handleBookCall()`
- Behavior: client-side navigation to `/book-call`
- Navigation state includes:
  - `assessmentId`
  - full result payload
  - `flowType: 'strategy_call'`

### C. Start Now
- Frontend handler: `handleStartNow()`
- Backend endpoint: `POST /api/assessment/result/{result_id}/create-lead`
- If backend responds `status === 'exists'`, user is routed to `/login`
- Otherwise user is routed to `/register` with assessment-derived prefill

Register navigation state includes:

- `email`
- `business_name`
- `contact_name`
- `phone`
- `tier`
- `assessment_id`
- `from_assessment: true`
- `requires_strategy_call: true`
- `lane`

### D. Request Custom Proposal
- UI component: `RequestProposalButton`
- Opens `CustomProposalModal`
- Backend endpoint: `POST /api/proposals/request`

---

## 7. Email plan flow and exact behavior

When the user clicks **Get This Plan by Email**, `/api/assessment/result/{id}/email-estimate` does the following:

1. loads the `assessment_results` document
2. requires an email on the result
3. requires `RESEND_API_KEY`
4. loads the master rate card from `db.rate_card`
5. maps `service_tags` to a smaller email-specific service ID map
6. builds HTML email content
7. sends through Resend
8. writes a log entry into `email_logs`

The email currently contains:

- business name
- contact name
- primary lane label
- matched services with setup/monthly pricing when available
- button back to `/assessment/results/{result_id}`

Email log document fields include:

- `id`
- `type: "assessment_estimate_email"`
- `result_id`
- `email`
- `tier`
- `sent_at`

---

## 8. Lead creation, qualification, and pipeline logic

The lightweight CRM layer lives in `/app/backend/routes/leads.py`.

### Result-to-lead creation

`POST /api/assessment/result/{result_id}/create-lead`:

1. loads the assessment result
2. checks if a `users` record already exists for the email
3. if yes, returns `status: "exists"`
4. checks if a lead already exists
5. if yes, updates limited assessment linkage fields and returns `status: "updated"`
6. otherwise creates a new lead with source `assessment`

New assessment lead fields include:

- `status: "new"`
- `status_history` seeded with `mode: "auto_assessment"`
- `onboarding_status: "assessment_completed"`
- `subscription_status: "pending"`
- `organization_status: "lead"`
- `assessment_result_id`
- `recommended_tier`
- `readiness_score`
- `service_tags`
- `additional_interests`

### Lead score formula

The admin pipeline uses:

`Budget (0-3) + Timeline (0-3) + Mindset (0-2) + Service Fit (0-2)`

Score bands:

- `high`: 7-10
- `medium`: 4-6
- `low`: 0-3

### Pipeline stages

Valid statuses:

- `new`
- `contacted`
- `qualified`
- `proposal_sent`
- `converted`
- `lost`

Lost reasons:

- `no_budget`
- `not_ready`
- `ghosted`

### Built-in automations

#### Notes → Qualified
If admin updates a lead with non-empty `notes` while status is `new` or `contacted`, and no explicit status is supplied, the backend auto-moves the lead to `qualified` with:

- `qualification_mode: "auto_notes"`
- status history entry `mode: "auto"`

#### Invoice creation → Proposal Sent
When admin creates an invoice in `/api/admin/invoices`, the backend calls `move_related_lead_to_proposal_sent()`.

That function:

- finds the latest open lead for the same email
- skips leads already in `proposal_sent`, `converted`, or `lost`
- sets status to `proposal_sent`
- records `proposal_sent_at`
- stores `latest_invoice_id` when available
- appends status history with `mode: "auto_invoice"`

#### Manual conversion
`POST /api/admin/leads/{lead_id}/convert` converts the lead to a real client user and marks lead status `converted`.

### Lead reporting endpoints

- `GET /api/admin/leads/stats`
- `GET /api/admin/leads`
- `GET /api/admin/leads/{lead_id}`
- `PUT /api/admin/leads/{lead_id}`
- `POST /api/admin/leads`
- `POST /api/admin/leads/{lead_id}/convert`

---

## 9. Proposal request flow

The custom proposal flow is intentionally lightweight and manual.

### Frontend

`CustomProposalModal.jsx` collects:

- `name`
- `email`
- `business_name`
- `description`
- optional `attachments`
- optional `user_id`
- optional `assessment_id`

Allowed attachments:

- images
- PDF
- Word docs
- plain text
- CSV

Client-side limits:

- max 10MB per file
- max 5 files retained in the UI

### Backend

`POST /api/proposals/request`:

1. accepts multipart form data
2. uploads attachments to object storage under `proposals/{proposal_id}`
3. stores a `proposals` document with `status: "new"`
4. emails a confirmation to the requester
5. creates an admin notification
6. emails the admin inbox

Proposal statuses currently used:

- `new`
- `reviewing`
- `converted`
- `closed`

Supporting endpoints:

- `GET /api/proposals/`
- `GET /api/proposals/my-proposals?email=...`
- `GET /api/proposals/{proposal_id}`
- `PUT /api/proposals/{proposal_id}/status`
- `PUT /api/proposals/{proposal_id}/link-invoice`
- `GET /api/proposals/{proposal_id}/attachment/{index}`

### Proposal → client delivery linkage

If admin links an invoice using `/api/proposals/{proposal_id}/link-invoice`:

- proposal is marked `converted`
- `converted_invoice_id` is saved
- the system tries to auto-create a `projects` record for the matching client email

---

## 10. Strategy call scheduling and outcome flow

The canonical strategy-call workflow lives in `/app/backend/routes/strategy_calls.py`.

### Scheduling

Primary endpoint:

- `POST /api/strategy-calls/schedule`

Assessment wrapper endpoint:

- `POST /api/assessment/result/{result_id}/schedule-call`

The assessment wrapper just delegates into the canonical strategy-call route.

### What scheduling does

When a call is scheduled:

1. assessment is loaded by `assessment_id`
2. contact info falls back to the assessment if not sent in request
3. a `strategy_calls` document is created with `status: "scheduled"`
4. the linked assessment is updated with:
   - `strategy_call_scheduled: true`
   - `strategy_call_id`
5. a confirmation email is sent
6. an admin notification is created
7. reminder records are scheduled for 24h and 1h before the call when parsing succeeds

### Outcome handling

Admin closes the call with:

- `POST /api/strategy-calls/{call_id}/outcome`

Supported outcomes:

- `approved`
- `follow_up`
- `not_interested`

#### Approved outcome
Current behavior:

1. marks the call completed
2. stores approved services
3. loads the linked assessment
4. auto-creates an invoice in `db.invoices`
5. generates a frontend payment link `/pay/{invoice_id}`
6. emails the client with onboarding/payment next steps
7. creates an admin notification

#### Follow-up outcome
Current behavior:

1. marks the call completed
2. stores `follow_up_link`
3. stores optional `follow_up_date`
4. emails a rescheduling link
5. creates an admin reminder notification

#### Not interested outcome
Current behavior:

1. marks the call completed
2. sends a thank-you email
3. points the lead toward lower-commitment alternatives

Reminder endpoint:

- `POST /api/strategy-calls/{call_id}/send-reminder`

---

## 11. Registration, login, and the lead → client transition

There are two distinct ways someone becomes a client user.

### Path A: Self-registration from the results page

After **Start Now**, the frontend routes to register with assessment data in navigation state.

`POST /api/auth/register` then:

1. checks if email already exists
2. sets `tier = "pending"` when `requires_strategy_call` is true
3. optionally loads the linked assessment
4. creates a `users` document
5. pre-seeds `onboarding_checklist_data` from the assessment when available
6. updates the lead record with:
   - `converted: True`
   - `user_id`
   - `converted_at`
7. creates a welcome `client_notifications` item
8. sends a Resend welcome email in the background
9. returns JWT + user payload

Important current status values for a self-registered user:

- `onboarding_status: "converted"`
- `subscription_status: "pending"`
- `organization_status: "onboarding"`
- `requires_strategy_call` may still be true
- `service_activation_approved` is false when strategy call is required

### Path B: Admin conversion from the leads pipeline

`POST /api/admin/leads/{lead_id}/convert`:

1. checks for existing user
2. loads linked assessment if present
3. optionally calculates assigned service totals from the rate card
4. creates a client user with temp password
5. optionally auto-creates `projects` for assigned services
6. marks the lead `converted`
7. sends a welcome email with temp password when Resend is configured

Important current status values for an admin-converted user:

- `role: "client"`
- `subscription_status: "pending"`
- `organization_status: "active"` if onboarding skipped, otherwise `"onboarding"`
- `onboarding_status: "skipped"` or `"pending"`
- `service_activation_approved: true`
- `strategy_call_completed: true`

### Login

`POST /api/auth/login`:

- verifies bcrypt password
- updates `last_login_at`
- returns JWT + user state used for dashboard navigation

Read-current-user endpoint:

- `GET /api/auth/me`

---

## 12. Client dashboard: what the client sees after conversion

The client shell lives in `/app/frontend/src/pages/ClientDashboard.jsx`.

### Initial data load

On authenticated load, the dashboard requests:

- `GET /api/client/profile`
- `GET /api/client/usage`
- `GET /api/client/content`
- `GET /api/client/invoices`
- `GET /api/client/monthly-reports`
- `GET /api/growth-plans/latest`
- `GET /api/onboarding/status`

### Current client navigation tabs

- `hub` → Growth Hub
- `cockpit` → Dashboard
- `services` → My Services / projects
- `content` → Content Hub
- `billing` → Billing
- `support` → Support

### Billing flow

From the client dashboard:

- unpaid invoices call `POST /api/payments/invoice-checkout`
- successful Stripe redirect is verified by `POST /api/payments/verify-payment`
- Stripe webhook also updates invoices to `paid`

### Services / projects flow

Client projects are loaded from:

- `GET /api/projects/my`

Projects are auto-created today from:

- admin lead conversion with assigned services
- converted proposal invoice linkage

### Content Hub flow

Content Hub currently supports:

- feed / list / grid / calendar views
- per-post approval
- revision requests / feedback
- bulk approval for pending content

### Real-time behavior

The dashboard subscribes to websocket updates through `useWebSocket(token)` and reacts to:

- `new_content`
- `approval_update`
- `invoice_created`
- `notification`

### Upgrade requests

Client upgrade CTA submits:

- `POST /api/payments/upgrade`

This creates an `upgrade_requests` record and notifies admin.

---

## 13. Current limitations and exact implementation notes

These are not recommendations; they are current-system facts and constraints.

1. **Social listening data is currently mocked** in the client-facing experience.
2. **AI strategies are currently mocked** rather than generated from live business data.
3. The results page `isHighIntent()` still checks older enum values (`500_1000`, `this_month`, `ready_to_invest`, etc.), while the current assessment uses newer values such as `500_1500`, `month`, and `results`/`premium`. The CTA still works, but the “Recommended” emphasis logic is not fully aligned with current inputs.
4. The email-plan service mapping is narrower than the results-page mapping. Email recommendations may therefore show fewer services than the on-page recommendation engine.
5. Self-registration from **Start Now** updates the linked lead with `converted: true`, but the 6-stage pipeline status is not explicitly moved to `converted` in `auth.register`; explicit pipeline conversion is handled more fully in the admin leads conversion flow.
6. The strategy-call approved flow auto-creates an invoice and payment link, but it does not by itself create a full user account; client account creation still depends on the existing auth/admin conversion paths.
7. The assessment schedule-call route is only a wrapper; the canonical behavior is in `/api/strategy-calls/schedule`.
8. Proposal requests are intake-only. There is no automatic quote-generation engine in the current implementation.
9. Proposal conversion still depends on manual admin invoice linkage through `/api/proposals/{proposal_id}/link-invoice`.
10. Admin invoice creation auto-moves a related lead to `proposal_sent`, but only for the latest matching open lead by email.
11. Multiple backend email flows still include environment fallbacks for sender/frontend URLs; the behavior works, but the exact link destination depends on environment configuration.
12. Twilio messaging failure shown in admin was previously traced to user-side Twilio account configuration, not application logic.
13. Large client components such as `SettingsSection.jsx` and `ClientProfileSection.jsx` still need structural refactoring in a future phase, but they are outside this specific Questionnaire → Lead → Client flow.
