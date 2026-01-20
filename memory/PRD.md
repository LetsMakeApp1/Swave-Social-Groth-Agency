# SWAVE Growth Operating System - PRD

## Tech Stack
React 19 + FastAPI + MongoDB + GPT-5.2 (Emergent LLM Key)

---

## ✅ Latest Implementation (January 2026)

### Revenue Intelligence Part 2 - Billing Intelligence (COMPLETE ✅)
Auto-invoicing, reconciliation, and under-billed service detection:

**Auto-Invoicing:**
- `POST /api/intelligence/billing/auto-invoice` - Generates monthly invoices for all active clients
- Automatically calculates tier price + extra posts + unbilled services
- Sends WebSocket notification to clients when invoice is created
- Skips clients already invoiced this month

**Reconciliation Report:**
- `GET /api/intelligence/billing/reconciliation` - Expected vs actual billing comparison
- Shows total expected, invoiced, paid, outstanding amounts
- Identifies under-billed and over-billed clients
- Calculates collection rate

**Under-billed Detection:**
- `GET /api/intelligence/billing/under-billed` - Finds missing invoices
- Detects: no monthly invoice, partial billing, extra posts unbilled, unbilled services
- Per-client breakdown with specific issues
- One-click invoice generation per client

**Overdue Invoices:**
- `GET /api/intelligence/billing/overdue` - Aging analysis
- Buckets: Current, 1-30 days, 31-60 days, 61-90 days, 90+ days

### Admin UI Updates:
- "Billing Intelligence" section added to Revenue tab
- Three action cards: Auto-Invoice, Reconciliation, Under-billed
- Results displayed inline with detailed breakdowns

---

### Enhanced Content Approval System (COMPLETE ✅)
- Feed/Grid view toggle for pending content
- Instagram-style social media cards
- Engagement icons preview (Heart, Comment, Send, Bookmark)

### Real-time WebSocket Notifications (COMPLETE ✅)  
- "Live/Offline" connection indicator
- Toast notifications for new content, invoices
- Enhanced notification dropdown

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
/app/backend/routes/
├── client_intelligence.py  # NEW: Billing Intelligence endpoints
│   ├── /billing/auto-invoice
│   ├── /billing/reconciliation  
│   ├── /billing/under-billed
│   ├── /billing/overdue
│   └── /billing/invoice-client/{id}
├── websocket.py            # notify_invoice_created added
├── admin.py                # Content creation WebSocket notifications

/app/frontend/src/pages/
├── AdminDashboard.jsx      # Billing Intelligence UI in Revenue tab
├── ClientDashboard.jsx     # Growth Cockpit with WebSocket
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
January 20, 2026 - Revenue Intelligence Part 2 (Billing Intelligence) completed
