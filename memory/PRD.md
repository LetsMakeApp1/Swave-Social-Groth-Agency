# SWAVE Growth Operating System - PRD

## Tech Stack
React 19 + FastAPI + MongoDB + GPT-5.2 (Emergent LLM Key)

---

## ✅ Latest Implementation (January 2026)

### Client Dashboard "Growth Cockpit" (COMPLETE ✅)
Complete overhaul of the client-facing dashboard:
- **Growth Cockpit Tab**: Welcome message, quick stats (Posts Published, Pending Approval, Approved, This Month), Plan Usage with tier info, Recent Content, AI Reports
- **Content Hub Tab**: Content approval workflow with stats (Pending Review, Approved, Published, Total), All Content list
- **Performance Tab**: AI Monthly Summaries section with performance reports
- **Billing Tab**: Current Plan display (tier + monthly cost), Upgrade Plan button, Payment History
- **Support Tab**: Contact Support form (Subject/Message), Quick Help topics (How approvals work, Billing questions, Understanding your plan, Getting started)
- **Mobile Responsive**: Hamburger menu, sidebar adapts to mobile
- **Navigation**: Smooth tab transitions with data-testid attributes

### Smart Upsell Engine (COMPLETE ✅)
AI-driven client upgrade recommendations:
- Analyzes 5 signals: limit usage, feature requests, engagement growth, payment history, health score
- Upsell score (0-100) determines readiness
- Endpoints: `GET /api/intelligence/upsell/{client_id}`, `GET /api/intelligence/upsell-opportunities`

### Revenue Intelligence Panel (COMPLETE ✅)
Comprehensive revenue dashboard for admins:
- **Metrics**: MRR, ARR, ARPC, Outstanding payments
- **Revenue by Tier**: Visual breakdown with progress bars
- **6-Month Trend**: Bar chart of monthly revenue
- **Risk Analysis**: At-risk MRR from low health score clients
- **Growth Opportunities**: Upsell-ready clients and potential MRR increase
- **Forecasts**: Next month/quarter projections
- Endpoints: `GET /api/intelligence/revenue/summary`, `GET /api/intelligence/revenue/by-client`

### Previous Features (COMPLETE ✅)
- **AI Monthly Report Writer**: GPT-5.2 generated performance reports
- **Client Health Score**: 5-component scoring (Activity, Payment, Engagement, Communication, Growth)
- **Admin-Editable Pricing**: Tier/website/app pricing in Settings
- **Growth Assessment**: 7-phase onboarding with recommendation engine

---

## Pricing (Admin-Editable)

| Tier | Monthly | Setup | Posts/Mo |
|------|---------|-------|----------|
| Starter | EC$150 | $500-1000 | 12 |
| Growth | EC$250 | $800-1500 | 20 |
| Scale | EC$550 | $1200-2500 | ∞ |

---

## Code Architecture
```
/app/backend/routes/
├── client_intelligence.py  # Health Score, Upsell Engine, Revenue Intelligence
├── ai_content.py           # AI Content + Monthly Reports
├── assessment.py           # Growth Assessment
├── admin.py                # Pricing settings
├── client.py               # Client profile, content, invoices, reports

/app/frontend/src/pages/
├── ClientDashboard.jsx     # NEW - "Growth Cockpit" client dashboard
├── AdminDashboard.jsx      # Admin panel with all features
├── GrowthAssessmentPage.jsx # Multi-step onboarding
├── AssessmentResultsPage.jsx # Recommendation display
```

---

## Remaining Tasks

### P1 (Next Priority)
- **Enhance Client Approval System**: Polished, feed-like content approval UI with social media style previews
- **Revenue Intelligence Part 2**: Auto-invoicing, reconciliation, flagging under-billed services

### P2 (Future)
- **Auto-Recycle Winning Content** (deferred - needs social API integration)
- **AI Growth Strategist**: Monthly "Growth Plan" generation for each client

---

## Test Credentials
- Admin: admin@swave.com / admin123
- Client: testclient@swave.com / client123

## Last Updated
January 20, 2026 - Client Dashboard "Growth Cockpit" overhaul completed
