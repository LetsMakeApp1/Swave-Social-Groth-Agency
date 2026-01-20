# SWAVE Growth Operating System - PRD

## Overview
SWAVE is a comprehensive business growth operating system for service-based businesses in St. Lucia.

## Tech Stack
- **Frontend**: React 19, Tailwind CSS, Framer Motion, Shadcn UI
- **Backend**: FastAPI, Pydantic, Motor (async MongoDB)
- **Database**: MongoDB
- **Payments**: Stripe + PayPal (EC$ converted to USD)
- **Email**: Resend
- **WhatsApp**: Twilio WhatsApp API
- **Auth**: JWT with bcrypt + RBAC
- **AI**: GPT-5.2 via Emergent LLM Key

---

## ✅ Latest Implementation (January 2026)

### AI Monthly Report Writer (COMPLETE ✅)
AI-generated performance reports for clients using GPT-5.2:

**Backend (`/api/ai/generate-monthly-report`):**
- Gathers client statistics: posts, engagement, reach, clicks, payments, reviews, bookings
- Generates professional plain-English report using GPT-5.2
- Structures report: Greeting, Content Highlights, Engagement Analysis, Wins, Opportunities, Closing
- Saves reports to `monthly_reports` collection

**Endpoints:**
- `POST /api/ai/generate-monthly-report` - Admin generates report for a client
- `GET /api/ai/monthly-reports/{client_id}` - Get all reports for a client
- `GET /api/ai/monthly-report/{report_id}` - Get specific report
- `GET /api/client/monthly-reports` - Client gets their own reports

**Frontend:**
- Added "AI Monthly Summaries" section to client Reports tab
- Expandable report cards with full text and quick stats
- Shows period name, creation date, and statistics

### Client Health Score System (COMPLETE ✅)
Comprehensive client health monitoring to predict churn risk:

**Health Score Components:**
| Component | Weight | Factors |
|-----------|--------|---------|
| Activity | 30% | Approvals, logins, messages |
| Payment | 25% | Completion rate, late payments, failed payments |
| Engagement | 20% | Social media performance, posting frequency |
| Communication | 15% | Response rate to admin messages |
| Growth | 10% | Month-over-month improvements |

**Risk Levels:**
- `healthy` (70-100): Client is in good standing
- `at_risk` (40-69): Needs attention
- `critical` (0-39): High churn risk

**Endpoints:**
- `GET /api/intelligence/health/{client_id}` - Full health breakdown
- `GET /api/intelligence/health-summary` - All clients health overview
- `GET /api/intelligence/at-risk-clients` - Clients needing attention

**Frontend:**
- Added "At-Risk Clients Alert" card to Admin Clients tab
- Shows clients with health score < 70
- Quick actions to view client details

### Admin-Editable Pricing (COMPLETE ✅)
- Pricing tab in Admin Settings
- Edit tier, website, and app package pricing
- Assessment uses database pricing

### Growth Assessment System (COMPLETE ✅)
- 7-phase multi-step onboarding
- Recommendation engine for tier/website/app
- Results page with investment breakdown

---

## Pricing Configuration (Admin-Editable)

### Tiers (EC$/month)
| Tier | Monthly | Setup Range | Posts/Month |
|------|---------|-------------|-------------|
| Starter | 150 | 500-1,000 | 12 |
| Growth | 350 | 800-1,500 | 20 |
| Scale | 550 | 1,200-2,500 | Unlimited |

### Website Packages (EC$)
| Package | Setup Range | Monthly |
|---------|-------------|---------|
| Rapid Launch | 1,000-1,500 | 50 |
| Growth Site | 1,500-3,000 | 100 |
| Premium Platform | 3,000-5,000 | 150 |

### App Packages (EC$)
| Package | Setup Range | Monthly |
|---------|-------------|---------|
| App Lite | 3,000-5,000 | 100 |
| App Growth | 5,000-8,000 | 150 |
| App Premium | 8,000-15,000 | 250 |

---

## Code Architecture
```
/app
├── backend/
│   ├── routes/
│   │   ├── ai_content.py          # AI Content + Monthly Reports
│   │   ├── client_intelligence.py # Health Score System (NEW)
│   │   ├── assessment.py          # Growth Assessment
│   │   ├── admin.py               # Pricing in settings
│   │   └── ...
├── frontend/
│   └── src/pages/
│       ├── AdminDashboard.jsx     # At-risk clients alert
│       ├── DashboardPage.jsx      # AI Monthly Summaries
│       ├── GrowthAssessmentPage.jsx
│       └── AssessmentResultsPage.jsx
└── memory/PRD.md
```

---

## Upcoming Tasks

### P2 - Lower Priority
- [ ] **Auto-Recycle Winning Content**: Suggest reusing top-performing posts
- [ ] **Smart Upsell Engine**: AI-driven upgrade suggestions based on health score
- [ ] **Revenue Intelligence Panel**: Revenue forecasting for admins

### Future
- Full Client App Overhaul ("Growth Cockpit")

---

## Test Credentials
- **Admin**: admin@swave.com / admin123

## Test Reports
- `iteration_14.json` - Growth Assessment

---

## Last Updated
January 2026 - AI Monthly Report Writer & Client Health Score implemented
