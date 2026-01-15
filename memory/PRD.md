# SWAVE Growth Operating System - PRD

## Overview
SWAVE is a comprehensive business growth operating system for service-based businesses in St. Lucia. It turns visitors into qualified leads and converts them into recurring clients through a connected funnel: Website → Quiz → Results → Onboarding → Dashboard.

## Original Problem Statement
Build SWAVE as a complete customer journey system featuring:
- Homepage with clear messaging and CTAs
- Smart Estimate Quiz (14 questions) for lead qualification  
- Results Page with tier recommendations (EC$ pricing)
- Strategy Call booking system
- Onboarding with Stripe payment processing
- SWAVE Growth App dashboard (Client-facing)
- Admin Panel for managing clients, content, and operations

## User Personas
1. **Small Business Owner** - Hair & Beauty, Fitness, Rentals in St. Lucia
2. **Growing Brand** - E-commerce, retail looking to scale
3. **SWAVE Admin** - Managing leads, bookings, clients, content, and operations

## Tech Stack
- **Frontend**: React 19, Tailwind CSS, Framer Motion, Shadcn UI
- **Backend**: FastAPI, Pydantic, Motor (async MongoDB)
- **Database**: MongoDB
- **Payments**: Stripe + PayPal (via emergentintegrations) - EC$ converted to USD
- **Email**: Resend
- **Auth**: JWT with bcrypt password hashing

## What's Been Implemented

### Phase 1 - Core Funnel (Complete)
- ✅ Homepage with hero, features, industries, stats sections
- ✅ Smart Estimate Quiz (14 questions with complex scoring)
- ✅ Results Page with tier recommendation and add-ons
- ✅ Book Strategy Call page with calendar
- ✅ Onboarding/Payment page with Stripe redirect
- ✅ Login & Registration pages
- ✅ Basic Dashboard

### Phase 2 - SWAVE Client App MVP (Complete)
- ✅ Dashboard Home - Welcome banner, system status cards, stats, weekly charts
- ✅ My System - Website/App/Social/Analytics cards with status & features
- ✅ Content Tab - View pending approvals and all content from SWAVE team
- ✅ Content Approval - Approve posts or request changes with feedback
- ✅ Onboarding Checklist - 5-step checklist with progress bar
- ✅ Analytics - Monthly summary, tier distribution, lead sources
- ✅ Payments & Plans - Current plan, upcoming charges, payment history, Auto-pay toggle
- ✅ Reports - Monthly growth report with insights
- ✅ Support - Message submission and history
- ✅ Client Notifications - Bell icon with dropdown for real-time alerts
- ✅ Upgrade Plan - Request upgrade to Growth/Scale tier

### Phase 3 - Admin Panel (Complete)
1. **Dashboard** - Top metrics, alerts, quick actions, client pipeline
2. **Clients** - Client list with search, status filter, detail view
3. **Content** - Post creation, list/calendar view, media upload
4. **Approvals** - Posts pending client approval
5. **Social Accounts** - Coming Soon placeholder
6. **Analytics** - Key metrics and Quiz Results Distribution
7. **Invoices & Payments** - Stripe + PayPal integration
8. **Automations** - UI Ready
9. **Team** - Invite team members with roles
10. **Settings** - 6 configurable sections (Posting Limits, System Rules, Business Info, Notifications, Payments, Branding)

### Phase 4 - Backend Refactoring (In Progress - Jan 2026)
**Goal**: Break down monolithic server.py (3268 lines) into modular architecture

**Completed Batches:**
- ✅ **Batch 1**: Quiz & Reviews routes moved to `/backend/routes/quiz.py` and `/backend/routes/reviews.py`
- ✅ **Batch 2**: Auth routes moved to `/backend/routes/auth.py`

**Current State:**
- `server.py`: 2745 lines (down from 3268)
- Routes migrated: 3 (auth, quiz, reviews)
- Remaining endpoints: ~80
- All tests passing (19/19 - see `/app/test_reports/iteration_8.json`)

**Pending Batches:**
- Batch 3: Payments routes (Stripe, PayPal)
- Batch 4: Client routes
- Batch 5: Admin routes
- Batch 6: Content routes & cleanup

### Additional Features Implemented
- ✅ Quiz Insights System with score breakdown
- ✅ PayPal Integration
- ✅ Invoice editing capability
- ✅ Multi-platform social media selection (9 platforms)
- ✅ Mobile-responsive UI
- ✅ Review management system with homepage carousel

## Prioritized Backlog

### P0 - Critical (In Progress)
- [ ] Complete backend refactoring (server.py → modular routes)
- [ ] Enforce RBAC team permissions across all admin endpoints

### P1 - High Priority
- [ ] Complete "Reports" tab backend functionality (date filtering, PDF export)
- [ ] Verify dynamic currency (USD/XCD) in payment endpoints

### P2 - Medium Priority
- [ ] Social media API integration (Meta, TikTok) - User deferred to final task
- [ ] Domain verification in Resend for production emails

### P3 - Future Enhancements
- [ ] Custom app builder for clients
- [ ] Referral tracking system
- [ ] WhatsApp Business integration
- [ ] Deployment to swaveservices.com

## Code Architecture

```
/app
├── backend/
│   ├── server.py          # Main FastAPI app (2745 lines, being refactored)
│   ├── routes/            # Modular API routers
│   │   ├── auth.py        # ✅ Authentication endpoints (187 lines)
│   │   ├── quiz.py        # ✅ Quiz endpoints (484 lines)
│   │   ├── reviews.py     # ✅ Reviews endpoints (172 lines)
│   │   ├── payments.py    # Stub - pending migration
│   │   ├── client.py      # Stub - pending migration
│   │   ├── admin.py       # Stub - pending migration
│   │   └── content.py     # Stub - pending migration
│   ├── utils/             # Shared utilities
│   │   ├── config.py      # Configuration and constants
│   │   └── auth.py        # Auth helpers (unused - each route has own)
│   └── tests/
│       └── test_refactored_routes.py  # 19 tests for refactored routes
├── frontend/
│   └── src/
│       ├── pages/
│       │   ├── AdminDashboard.jsx
│       │   ├── DashboardPage.jsx
│       │   ├── HomePage.jsx
│       │   └── ...
│       └── components/ui/  # Shadcn UI components
└── memory/
    └── PRD.md
```

## Database Schema
- `users`: {id, email, business_name, password_hash, tier, role, auto_pay, is_admin, created_at}
- `quiz_results`: {id, tier, score, insights, score_breakdown, submission, email, created_at}
- `leads`: {id, email, business_name, phone, source, tier, status, created_at}
- `bookings`: {id, lead_id, user_id, date, time_slot, status, created_at}
- `payment_transactions`: {id, session_id, amount, currency, tier, type, status, created_at}
- `content_posts`: {id, client_id, title, content, platform, status, scheduled_date, media_urls, created_at}
- `reviews`: {id, author_name, business_name, rating, review_text, featured, display_order, created_at}
- `invoices`: {id, client_id, amount, currency, status, due_date, items, created_at}
- `admin_settings`: {type: "global", posting_limits, system_rules, business_info, notifications, payment_settings, branding}

## Test Credentials
- Admin: admin@swave.com / admin123
- Test Card: 4242 4242 4242 4242

## Last Updated
January 15, 2026 - Backend Refactoring Batch 1 & 2 Complete
