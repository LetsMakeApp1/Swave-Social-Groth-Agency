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
- **Payments**: Stripe (via emergentintegrations) - EC$ converted to USD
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
- ✅ Payments & Plans - Current plan, upcoming charges, payment history, **Auto-pay toggle**
- ✅ Reports - Monthly growth report with insights
- ✅ Support - Message submission and history
- ✅ **Client Notifications** - Bell icon with dropdown for real-time alerts
- ✅ **Upgrade Plan** - Request upgrade to Growth/Scale tier

### Phase 3 - Admin Panel (Complete)
Built comprehensive admin panel with all 10 navigation sections:

1. **Dashboard** (Complete)
   - Top metrics: Active Clients, Posts This Week, Pending Approvals, Outstanding Invoices, Revenue
   - Alerts section for urgent items
   - Quick Actions: Create Post, Schedule Content, Send Invoice, View Client
   - Client Pipeline (Onboarding/Building/Live counts)
   - Recent Leads and Content Overview

2. **Clients** (Complete)
   - Client list with search and status filter
   - Each client shows: Business name, Status, Tier, Email, Source, Progress
   - Status update dropdown (New → Onboarding → Building → Live)
   - Client detail view with tabs: Overview, Content, Analytics, Invoices, Notes

3. **Content** (Complete)
   - Post creation form with all fields
   - List/Calendar view toggle
   - Media upload support

4. **Approvals** (Complete)
   - Posts pending client approval with badge counter

5. **Social Accounts** (UI Ready)
   - "Coming Soon" for API integration (Meta, TikTok)

6. **Analytics** (Complete)
   - Key metrics and Quiz Results Distribution

7. **Invoices & Payments** (Complete)
   - Create Invoice, Payment Methods (Stripe connected)

8. **Automations** (UI Ready)
   - Automation toggles

9. **Team** (Complete)
   - Invite team members via email
   - Role-based invitations

10. **Settings** (Complete - NEW)
    - **6 Configurable Sections:**
      - **Posting Limits**: Min/max posts per tier, content types, approval modes
      - **System Rules**: Auto-approve toggle, revision rounds, approval window, inactive alerts, media retention
      - **Business Info**: Company name, tagline, contact details, timezone
      - **Notifications**: Email toggles for leads, quiz, bookings, payments; Slack integration
      - **Payments**: Default currency (EC$/USD), exchange rate, payment method toggles
      - **Branding**: Primary/Secondary/Accent colors with preview, logo/favicon URLs
    - **Reset to Defaults**: Danger zone to restore all settings

### Backend APIs Added (Latest)
- ✅ `/api/admin/settings` - GET all settings, PUT update all
- ✅ `/api/admin/settings/{section}` - PUT update specific section
- ✅ `/api/admin/settings/reset` - POST reset to defaults
- ✅ `/api/client/notifications` - GET client notifications
- ✅ `/api/client/notifications/{id}` - DELETE dismiss notification
- ✅ `/api/client/settings/auto-pay` - PUT toggle auto-pay
- ✅ `/api/payments/upgrade` - POST request plan upgrade

### Rate Card Implementation
All pricing in EC$ (Eastern Caribbean Dollar):
- **Starter (Rapid Launch)**: EC$1,000-1,500 setup, EC$150/month
- **Growth (Most Popular)**: EC$1,500-3,000 setup, EC$250/month  
- **Scale (Premium Brand)**: EC$3,000-5,000 setup, EC$350/month

## Prioritized Backlog

### P0 - Critical
- [x] Fix payment currency (Stripe uses USD, display EC$ with conversion)
- [x] Admin Panel complete with Settings
- [x] Client Dashboard fixes (auto-pay, upgrade, notifications)
- [ ] Verify domain in Resend for production emails

### P1 - High Priority
- [ ] PayPal payment integration
- [ ] Social media API integration (Meta, TikTok) - User requested as last item before deployment
- [ ] Advanced email automation (Call Prep, Welcome emails)

### P2 - Medium Priority
- [ ] Mobile optimization for Quiz, Results, Dashboard pages
- [ ] Multi-user team support with role enforcement
- [ ] Complete client dashboard screens ("My System" detail, "Reports")

### P3 - Future Enhancements
- [ ] Custom app builder for clients
- [ ] Referral tracking system
- [ ] WhatsApp Business integration
- [ ] Deployment to swaveservices.com

## Key Files Reference
- `/app/backend/server.py` - Main backend (2500+ lines)
- `/app/frontend/src/pages/AdminDashboard.jsx` - Complete admin panel with settings
- `/app/frontend/src/pages/DashboardPage.jsx` - Client dashboard with all features
- `/app/frontend/src/pages/QuizPage.jsx` - 14-question quiz
- `/app/frontend/src/pages/ResultsPage.jsx` - Results with EC$ pricing

## Database Schema
- `users`: {id, email, business_name, password_hash, tier, role, auto_pay, created_at}
- `quiz_results`: {id, tier, score, recommended_addons, submission, email, created_at}
- `leads`: {id, email, business_name, phone, source, tier, status, created_at}
- `bookings`: {id, lead_id, user_id, date, time_slot, status, created_at}
- `payment_transactions`: {id, session_id, amount, currency, tier, type, status, created_at}
- `content_posts`: {id, client_id, title, content, platform, status, scheduled_date, media_urls, created_at}
- `onboarding_progress`: {user_id, status, checklist, progress, created_at}
- `support_messages`: {id, user_id, subject, message, category, status, admin_reply, created_at}
- `admin_settings`: {type: "global", posting_limits, system_rules, business_info, notifications, payment_settings, branding}
- `client_notifications`: {id, user_id, type, message, read, created_at}
- `upgrade_requests`: {id, user_id, current_tier, requested_tier, status, created_at}
- `reviews`: {id, author_name, business_name, rating, review_text, author_image_url, tier, featured, display_order, created_at}

## Admin Credentials
- Email: admin@swave.com
- Password: admin123

## Last Updated
January 14, 2026 - Reviews & Testimonials System Complete

### Latest Updates (Jan 14, 2026):
- ✅ **Homepage Reviews Carousel**:
  - Beautiful carousel displaying up to 5 featured client testimonials
  - Quote icon, star ratings, review text, author info with tier badges
  - Navigation arrows and dot indicators
  - Auto-rotation every 6 seconds
- ✅ **Admin Reviews Management**:
  - New "Reviews" tab in admin sidebar
  - Stats cards: Total Reviews, Featured (max 5), Avg Rating, Slots Available
  - Add Review form with all fields (author, business, rating, tier, image URL, text)
  - Review list with "Showing on Homepage" and "Hidden" sections
  - Toggle visibility with eye icon, delete with trash icon
  - Featured limit enforced (max 5)
- ✅ **Backend APIs**:
  - `GET /api/reviews` - Public endpoint for homepage (max 5 featured)
  - `GET /api/admin/reviews` - Admin list all reviews
  - `POST /api/admin/reviews` - Create review
  - `PUT /api/admin/reviews/{id}` - Update/toggle featured
  - `DELETE /api/admin/reviews/{id}` - Delete review
- ✅ **All Tests Passed**: 19/19 backend tests (iteration 5)
