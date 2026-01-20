# SWAVE Growth Operating System - PRD

## Tech Stack
React 19 + FastAPI + MongoDB + GPT-5.2 (Emergent LLM Key)

---

## ✅ Latest Implementation (January 2026)

### Invoice Email Notifications (COMPLETE ✅)
- Beautiful HTML email templates for invoices
- Sent alongside WebSocket notifications
- Includes: Invoice number, due date, line items, total amount
- "View Invoice & Pay" button links to client dashboard

### Auto-Recycle Winning Content (COMPLETE ✅)
Identifies top-performing content for recycling:

**Endpoints:**
- `GET /api/intelligence/content/top-performers/{client_id}` - Client's best performing posts
- `POST /api/intelligence/content/recycle/{post_id}` - Create recycled version
- `GET /api/intelligence/content/recycle-opportunities` - Cross-client opportunities

**Features:**
- Calculates engagement rate (likes, comments × 2, shares × 3)
- Recycle score considers age + engagement (older high-performers = better candidates)
- Filters posts > 30 days old with engagement rate > 2%
- One-click recycle to create draft copies

### AI Growth Strategist (COMPLETE ✅)
GPT-5.2 powered monthly growth plans:

**Endpoints:**
- `POST /api/intelligence/growth-plan/generate/{client_id}` - Generate new plan
- `GET /api/intelligence/growth-plan/{client_id}` - Get client's plans
- `GET /api/intelligence/growth-plans/all` - All recent plans

**Plan Sections:**
1. Executive Summary
2. Key Metrics to Track (3 KPIs with targets)
3. Content Strategy (platforms, content types, frequency)
4. Growth Tactics (3 actionable tactics)
5. Risk Mitigation
6. Monthly Goals (3 SMART goals)

**Data Inputs:**
- Client tier, health score, content history
- Platform distribution, engagement averages
- Activity scores, communication scores

---

### Previous Features (COMPLETE ✅)
- **Scheduled Auto-Invoicing**: Background task on configurable day
- **Billing Intelligence**: Reconciliation, under-billed detection
- **Enhanced Content Approval**: Social media style feed
- **Real-time WebSocket Notifications**: Live updates
- **Client Dashboard "Growth Cockpit"**: Premium client interface

---

## API Summary

| Category | Endpoint | Description |
|----------|----------|-------------|
| **Content Recycle** | GET /intelligence/content/top-performers/{id} | Client's best posts |
| | POST /intelligence/content/recycle/{post_id} | Create recycled version |
| | GET /intelligence/content/recycle-opportunities | Cross-client opportunities |
| **Growth Plan** | POST /intelligence/growth-plan/generate/{id} | Generate AI plan |
| | GET /intelligence/growth-plan/{id} | Get client plans |
| **Billing** | POST /intelligence/billing/auto-invoice | Generate all invoices |
| | GET /intelligence/billing/reconciliation | Expected vs actual |
| | GET /intelligence/billing/under-billed | Missing invoices |
| **Schedule** | GET /intelligence/billing/schedule/status | Schedule status |
| | POST /intelligence/billing/schedule/configure | Enable/disable |

---

## Test Credentials
- Admin: admin@swave.com / admin123
- Client: testclient@swave.com / client123

## Last Updated
January 20, 2026 - Invoice emails, Auto-Recycle Content, AI Growth Strategist completed
