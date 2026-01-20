# SWAVE Growth Operating System - PRD

## Tech Stack
React 19 + FastAPI + MongoDB + GPT-5.2 (Emergent LLM Key)

---

## ✅ Latest Implementation (January 2026)

### Scheduled Auto-Invoicing (COMPLETE ✅)
Background task that automatically generates monthly invoices:

**Features:**
- Configurable invoice day (1st-28th of month)
- Enable/disable toggle from admin UI
- Background task runs hourly to check if it's invoice day
- Skips clients already invoiced for the month
- Calculates tier price + extra posts
- Sends WebSocket notification to clients
- Logs all runs to `scheduled_tasks` collection

**Endpoints:**
- `GET /api/intelligence/billing/schedule/status` - Get schedule status & history
- `POST /api/intelligence/billing/schedule/configure` - Enable/disable, set invoice day
- `POST /api/intelligence/billing/schedule/run-now` - Manual trigger for testing

**Admin UI:**
- "Scheduled Auto-Invoicing" card in Revenue tab
- Active/Disabled status with animated indicator
- Invoice Day dropdown selector
- Next scheduled run date display
- Recent runs history

---

### Revenue Intelligence Part 2 - Billing Intelligence (COMPLETE ✅)
- Auto-invoicing (one-click generate all)
- Reconciliation report (expected vs actual)
- Under-billed detection with one-click fix

### Enhanced Content Approval System (COMPLETE ✅)
- Social media style feed with Feed/Grid toggle
- Instagram-like post cards

### Real-time WebSocket Notifications (COMPLETE ✅)  
- Live/Offline indicator
- Toast notifications for content & invoices

---

## Pricing (Admin-Editable)

| Tier | Monthly | Posts/Mo | Extra Post |
|------|---------|----------|------------|
| Starter | EC$150 | 12 | EC$15 |
| Growth | EC$250 | 20 | EC$15 |
| Scale | EC$550 | ∞ | - |

---

## Code Architecture
```
/app/backend/
├── server.py                 # auto_invoice_scheduler_task() background task
├── routes/
│   └── client_intelligence.py  # Schedule management endpoints

/app/frontend/src/pages/
├── AdminDashboard.jsx        # Scheduled Auto-Invoicing UI in Revenue tab
```

---

## Remaining Tasks

### P2 (Future)
- **Auto-Recycle Winning Content** (deferred - needs social API)
- **AI Growth Strategist**: Monthly "Growth Plan" generation

---

## Test Credentials
- Admin: admin@swave.com / admin123
- Client: testclient@swave.com / client123

## Last Updated
January 20, 2026 - Scheduled Auto-Invoicing completed
