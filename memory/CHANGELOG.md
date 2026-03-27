# SWAVE Changelog

## 2026-03-27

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
