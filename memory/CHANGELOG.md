# SWAVE Changelog

## 2026-03-27

### Client Dashboard Login Crash Fix
- Fixed a frontend runtime crash in `/app/frontend/src/pages/ClientDashboard.jsx` by restoring the missing `onboardingStatus` state initialization.
- Reproduced the client login flow, confirmed `/app/dashboard` renders correctly, and verified backend auth was not the source of the issue.

### Leads Pipeline Refinement
- Upgraded the Leads experience into a clearer SWAVE pipeline: **New → Contacted → Qualified → Proposal Sent → Converted**, with **Lost** tracked separately for insight retention.
- Added lightweight automation rules: notes can auto-qualify new/contacted leads, invoice creation can auto-move a related open lead to `proposal_sent`, and converted leads stay visible but visually de-emphasized.
- Added lost reason enforcement (`no_budget`, `not_ready`, `ghosted`) plus stage history tracking in the lead detail panel.

### Verification
- Self-tested auto-qualification, lost reason validation, and invoice-driven proposal stage automation with cleanup.
- `/app/test_reports/iteration_62.json`: 100% backend + frontend pass for the upgraded Leads pipeline.
- Specialist frontend/backend verification also passed for the new pipeline UI and automation rules.

### Leads Tab Complete
- Finished `/app/backend/routes/leads.py` with admin auth, lead enrichment, stats, transparent score calculation, detail endpoint, manual lead creation, status updates, conversion flow, and cleanup-safe responses.
- Finished `/app/frontend/src/components/admin/LeadsSection.jsx` with summary cards, score formula card, quick filters, searchable lead list, detail drawer, notes editing, and convert-to-client modal.
- Wired Leads tab into `/app/frontend/src/pages/AdminDashboard.jsx` and exported it from `/app/frontend/src/components/admin/index.js`.

### Verification
- Self-tested backend with real admin auth and create/detail/update/convert/delete flow.
- Screenshot smoke test confirmed admin dashboard loads correctly.
- `/app/test_reports/iteration_61.json`: 100% backend + frontend Leads feature pass.
- Specialist checks also passed via frontend and backend testing agents.

### Existing Earlier Wins
- Dead route and legacy onboarding cleanup complete.
- Twilio WhatsApp + SMS fallback fix complete.
- Lane-adaptive assessment funnel and additional interests complete.
