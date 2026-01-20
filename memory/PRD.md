# SWAVE Growth Operating System - PRD

## Tech Stack
React 19 + FastAPI + MongoDB + GPT-5.2 (Emergent LLM Key)

---

## ✅ Latest Implementation (January 2026)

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
| Growth | EC$350 | $800-1500 | 20 |
| Scale | EC$550 | $1200-2500 | ∞ |

---

## Code Architecture
```
/app/backend/routes/
├── client_intelligence.py  # Health Score, Upsell Engine, Revenue Intelligence
├── ai_content.py           # AI Content + Monthly Reports
├── assessment.py           # Growth Assessment
├── admin.py                # Pricing settings
```

---

## Remaining Tasks

### Future (Deferred)
- **Auto-Recycle Winning Content** (needs social API integration)
- Full Client App Overhaul ("Growth Cockpit")

---

## Test Credentials
- Admin: admin@swave.com / admin123

## Last Updated
January 2026 - Smart Upsell Engine & Revenue Intelligence Panel implemented
