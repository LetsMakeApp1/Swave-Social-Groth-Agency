# SWAVE Growth Operating System - PRD

## Overview
SWAVE is a comprehensive business growth operating system for service-based businesses in St. Lucia.

## Tech Stack
- **Frontend**: React 19, Tailwind CSS, Framer Motion, Shadcn UI
- **Backend**: FastAPI, Pydantic, Motor (async MongoDB)
- **Database**: MongoDB
- **Payments**: Stripe + PayPal (EC$ converted to USD)
- **Email**: Resend
- **WhatsApp**: Twilio WhatsApp API (CONFIGURED)
- **Reports**: ReportLab PDF generation
- **Auth**: JWT with bcrypt + Role-Based Access Control (RBAC)

---

## ✅ Latest Fixes (December 2025)

### Admin/Client Routing Fix (VERIFIED ✅)
- Fixed critical bug where admin users were being shown client dashboard
- Admin login now correctly redirects to `/admin`
- Admin manually navigating to `/dashboard` gets redirected back to `/admin`
- Client login correctly redirects to `/dashboard`
- Client attempting to access `/admin` gets blocked with toast notification
- Test report: `/app/test_reports/iteration_13.json`

### Media Upload Fix (RESOLVED ✅)
- Backend restart was required to pick up correct REACT_APP_BACKEND_URL
- Uploads now correctly return `https://swave-growth-2.preview.emergentagent.com/api/uploads/...`
- Images display correctly in content creator

### Automations Moved to Settings (COMPLETED ✅)
- Removed standalone "Automations" from sidebar
- Added as sub-tab within Settings section (alongside Posting Limits, System Rules, etc.)
- Same functionality preserved: Quiz Email, Invoice Auto-Send, Approval Reminders, etc.

### Social Accounts Moved to Client Detail (COMPLETED ✅)
- Removed standalone "Social Accounts" tab from sidebar (per user feedback)
- Social accounts now displayed within each client's detail view as a "Social" tab
- Cleaner information architecture - client data stays with client

### Admin Profile Avatar Added (COMPLETED ✅)
- Added admin avatar/profile section to top right header
- Shows username and "Administrator" role
- Provides visual identity for logged-in admin user

### Media Upload Display Fixed (COMPLETED ✅)
- Fixed broken media preview in content creator
- Now properly handles both images and videos
- Videos show video icon, images show thumbnails

### Dynamic Payment Currency (COMPLETED ✅)
- Backend now uses admin-configured currency settings
- Payment Settings UI in Settings > Payments:
  - Default Currency selector (EC$ or USD)
  - Configurable EC$ to USD exchange rate
  - Payment method toggles (Stripe, PayPal, Bank Transfer)
- New `/api/payments/settings` endpoint for frontend access

### Real-time Updates via WebSockets (COMPLETED ✅)
- WebSocket endpoint at `/api/ws` for live connections
- Connection manager supports per-user and admin broadcasts
- Event types: new_message, approval_request, payment_received, client_activity
- Frontend hook: `useWebSocket` for connection management
- Live connection indicator in admin header (green = connected)
- Auto-reconnection with 3-second delay on disconnect

### AI Content Assistant (COMPLETED ✅) - V1 PHASE 2
- GPT-5.2 powered content generation
- Backend endpoints:
  - `POST /api/ai/generate-content` - Full content generation
  - `POST /api/ai/generate-hashtags` - Hashtag suggestions
  - `POST /api/ai/suggest-best-time` - Posting time optimization
  - `GET /api/ai/content-types/{platform}` - Content type recommendations
- Frontend UI in Create Post panel:
  - Optimize for: Engagement / Leads / Bookings
  - Tone: Professional / Casual / Playful / Urgent
  - Topic input (optional)
  - Generate Caption, Suggest Hashtags, Best Time buttons
- AI generates: Caption, hashtags, CTA, content type, best time, tips

### Phase 1 Foundation (COMPLETED ✅)

#### 1. Client Content Approval UI
- Social media-style post preview (looks like Instagram)
- Client avatar and business name in post header
- Media preview (images and videos)
- Caption preview with hashtags
- Approve / Request Changes buttons
- Feedback form for change requests
- Summary stats (Pending, Approved, Published)
- All Content grid view

#### 2. Tier Enforcement Engine
- Hard limits defined per tier in PRICING_TIERS:
  - Starter: 12 posts/month, no reels/carousels, 48h approval window
  - Growth: 20 posts/month, reels/carousels enabled, 24h auto-approve
  - Scale: Unlimited posts, all features, VIP support
- Backend enforcement on content creation
- Blocks creation when limit reached
- Returns upgrade prompt in error
- New endpoints:
  - `GET /api/admin/client/{id}/usage` - Client usage stats
  - `GET /api/client/usage` - Self usage stats

#### 3. Client Dashboard Tier Usage Card
- Shows current plan name and badge
- Monthly cost display
- Feature badges (Reels, Carousels, Funnels)
- Usage progress bar
- Posts remaining counter
- Low usage warning
- Upgrade Plan button

#### 4. Auto-Workflow Engine
- Backend workflow system at `/app/backend/routes/workflows.py`
- Features:
  - Auto-approve after approval window (24h Growth/Scale, 48h Starter)
  - Approval reminders at 24h
  - Auto-schedule approved posts
  - Inactive client detection (14 days)
  - Workflow logging system
- Endpoints:
  - `POST /api/workflows/run-all` - Trigger all workflows
  - `POST /api/workflows/run-approvals` - Run approval workflows
  - `GET /api/workflows/stats` - Get workflow statistics
  - `GET /api/workflows/logs` - View workflow logs

---

## ✅ Previous Fixes (January 17, 2026)

### Communications Hub Consolidation
- Merged Messages, WhatsApp, and Templates into single "Communications" tab
- Sub-tabs: Support Inbox (incoming client messages), WhatsApp (outbound), Templates (reusable)
- Badge shows unread message count on sidebar

### Media Upload Fix
- Changed uploads path from `/uploads` to `/api/uploads` to route through backend
- Kubernetes ingress now properly routes media requests to backend
- Images and videos now display correctly in both admin and client dashboards

### Social Accounts Error Fix
- Added missing `Music` and `Inbox` icons to imports
- Social Accounts tab now displays without errors

---

## ✅ Completed Work (January 17, 2026)

### P0 Fixes Implemented

#### 1. WhatsApp Integration (COMPLETE - CONFIGURED)
- Twilio credentials added to backend .env
- Account SID: AC867fa7ea877ca406a86ff5e189b9047a
- WhatsApp Number: whatsapp:+17173731442
- Status endpoint returns `configured: true`

#### 2. Password Reset/Forgot Password (COMPLETE)
- `POST /api/auth/forgot-password` - sends reset email via Resend
- `POST /api/auth/reset-password` - validates token and resets password
- `GET /api/auth/verify-reset-token/{token}` - validates token
- Frontend pages: `/forgot-password` and `/reset-password`
- Reset link valid for 1 hour, prevents email enumeration

#### 3. Schedule Call Flow (COMPLETE)
- `POST /api/schedule-call` - public endpoint replacing payment gate
- Sends confirmation email to potential client
- Sends notification email to admin
- Creates booking record in database
- Results page updated with "Schedule Your Free Consultation" button

#### 4. Messages Tab in Admin Dashboard (COMPLETE)
- Added `messages` to sidebar navigation
- Messages tab with stats: Total, Awaiting Reply, Replied
- Reply functionality directly in message card
- Unread count badge in sidebar

#### 5. Client Review System (COMPLETE)
- `POST /api/reviews/submit` - authenticated clients can submit reviews
- `GET /api/reviews/my-review` - get client's own review
- Reviews have status: pending, approved, rejected
- Admin approval required before featuring
- Prevents duplicate reviews per client

### Previous Completions
- Backend Refactoring (server.py: 3268 → 325 lines)
- Role-Based Access Control (RBAC)
- Client Reports Tab with charts and PDF export
- WhatsApp Admin Panel UI

---

## Test Reports
- `iteration_13.json` - Admin/Client Routing Fix (100% frontend pass)
- `iteration_12.json` - P0 Fixes (86% backend, 100% frontend)
- `iteration_11.json` - Previous: Reports + WhatsApp UI

---

## Remaining Work

### P3 - Future
- [ ] Social media API integration (Meta, TikTok)
- [ ] Domain verification for production emails
- [ ] Production deployment to swaveservices.com

---

## API Endpoints

### Auth
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password with token
- `GET /api/auth/verify-reset-token/{token}` - Verify reset token

### Schedule Call
- `POST /api/schedule-call` - Public endpoint for booking consultations

### User Profile
- `GET /api/profile` - get full user profile (auth required)
- `PUT /api/profile` - update profile fields (auth required)
- `POST /api/profile/avatar` - upload avatar image (auth required)

### Client Reviews
- `POST /api/reviews/submit` - Submit review (auth required)
- `GET /api/reviews/my-review` - Get own review (auth required)
- `GET /api/reviews` - Get featured reviews (public)
- `GET /api/admin/reviews` - Get all reviews (admin)
- `PUT /api/admin/reviews/{id}` - Update review (admin)

### WhatsApp
- `GET /api/whatsapp/status` - Check configuration status
- `POST /api/whatsapp/send` - Send message (admin)
- `GET /api/whatsapp/templates` - Get message templates (admin)
- `GET /api/whatsapp/logs` - Get message logs (admin)

---

## Test Credentials
- **Admin**: admin@swave.com / admin123
- **Stripe Test Card**: 4242 4242 4242 4242
- **WhatsApp**: whatsapp:+17173731442

---

## Code Architecture
```
/app
├── backend/
│   ├── .env (Twilio credentials added)
│   ├── requirements.txt
│   ├── server.py (325 lines)
│   ├── routes/
│   │   ├── admin.py
│   │   ├── auth.py (password reset added)
│   │   ├── client.py (schedule-call, reviews added)
│   │   ├── payments.py
│   │   ├── quiz.py
│   │   ├── reviews.py (status field added)
│   │   └── whatsapp.py (configured)
│   └── shared/
│       └── database.py
├── frontend/
│   └── src/
│       ├── App.js (new routes added)
│       └── pages/
│           ├── ForgotPasswordPage.jsx (NEW)
│           ├── ResetPasswordPage.jsx (NEW)
│           ├── ResultsPage.jsx (updated)
│           ├── BookCallPage.jsx (updated)
│           ├── AdminDashboard.jsx (Messages tab)
│           └── LoginPage.jsx (forgot password link)
└── memory/
    └── PRD.md
```

---

## Last Updated
December 2025 - Production Ready: Email domain verified, code cleaned, ready for deployment
