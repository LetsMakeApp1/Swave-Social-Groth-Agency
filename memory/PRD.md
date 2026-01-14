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
- ✅ Payments & Plans - Current plan, upcoming charges, payment history
- ✅ Reports - Monthly growth report with insights
- ✅ Support - Message submission and history

### Phase 3 - Admin Panel (Complete - Phase 1)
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
   - Post creation form with all fields:
     - Client, Platform (Instagram/Facebook/TikTok), Post Type, Schedule Date
     - Title, Caption, Hashtags, CTA
   - Create Post and Add Media buttons
   - All Content list with status management
   - List/Calendar view toggle

4. **Approvals** (Complete)
   - Posts pending client approval
   - Preview and Approve buttons
   - Shows post content and scheduled date
   - Badge counter in sidebar

5. **Social Accounts** (UI Ready)
   - Connected accounts display per client
   - Token status and permissions (UI placeholder)
   - "Coming Soon" notice for API integration

6. **Analytics** (Complete)
   - Key metrics: Total Leads, Conversion Rate, Response Time, Satisfaction
   - Quiz Results Distribution by Tier chart

7. **Invoices & Payments** (Complete)
   - Create Invoice form (Client, Type, Amount EC$, Due Date, Description)
   - Payment Methods: Stripe (Connected), PayPal (Coming soon), Bank Transfer (Coming soon)
   - Recent Invoices history

8. **Automations** (UI Ready)
   - Active automations list with enable/disable
   - Quiz completion email, Invoice auto-send, Approval reminders
   - 30-day upsell, Inactive client alerts

9. **Team** (Future-Proof UI)
   - Current admin display
   - Placeholder for Content Manager, Designer, Analyst roles

10. **Settings** (Complete)
    - Posting Limits by Tier:
      - Starter: 8-12/month, Static images only, Manual approval
      - Growth: 15-30/month, Reels + static, Auto-approve fallback
      - Scale: 30+/month, All content types, Priority scheduling
    - System Rules: Auto-approve deadline, Max revision rounds (2), Approval window (24h)

### Backend APIs Added
- ✅ `/api/admin/stats` - Admin dashboard statistics
- ✅ `/api/admin/clients` - Get all clients with enriched data
- ✅ `/api/admin/clients/{id}` - Get detailed client info
- ✅ `/api/admin/clients/{id}/status` - Update client status
- ✅ `/api/admin/leads` - Get all leads
- ✅ `/api/admin/bookings` - Get all bookings
- ✅ `/api/admin/quiz-results` - Get all quiz submissions
- ✅ `/api/admin/messages` - Get all support messages
- ✅ `/api/admin/messages/{id}/reply` - Reply to message
- ✅ `/api/admin/content` - CRUD for content posts
- ✅ `/api/admin/content/{id}` - Update/delete posts
- ✅ `/api/client/content` - Get client's content posts
- ✅ `/api/client/content/{id}/approve` - Client approves post
- ✅ `/api/client/content/{id}/feedback` - Client requests changes

### Rate Card Implementation
All pricing in EC$ (Eastern Caribbean Dollar):
- **Starter (Rapid Launch)**: EC$1,000-1,500 setup, EC$150/month
- **Growth (Most Popular)**: EC$1,500-3,000 setup, EC$250/month  
- **Scale (Premium Brand)**: EC$3,000-5,000 setup, EC$350/month

## Prioritized Backlog

### P0 - Critical
- [x] Fix payment currency (Stripe uses USD, display EC$ with conversion)
- [x] Admin Panel Phase 1 complete
- [ ] Verify domain in Resend for production emails

### P1 - High Priority (Admin Panel Phase 2)
- [ ] Content Calendar view (weekly/monthly)
- [ ] Social media API integration (Meta, TikTok)
- [ ] Invoice creation with Stripe integration
- [ ] PayPal payment option
- [ ] Advanced email automation (Call Prep, Welcome emails)

### P2 - Medium Priority
- [ ] Client-side asset upload in onboarding
- [ ] Internal SOP checklists for SWAVE team
- [ ] Multi-user team support with roles
- [ ] A/B testing dashboard

### P3 - Future Enhancements
- [ ] Custom app builder for clients
- [ ] Referral tracking system
- [ ] Heatmap analytics integration
- [ ] WhatsApp Business integration

## Key Files Reference
- `/app/backend/server.py` - Main backend (1400+ lines)
- `/app/frontend/src/pages/AdminDashboard.jsx` - Complete admin panel
- `/app/frontend/src/pages/DashboardPage.jsx` - Client dashboard with Content tab
- `/app/frontend/src/pages/QuizPage.jsx` - 14-question quiz
- `/app/frontend/src/pages/ResultsPage.jsx` - Results with EC$ pricing

## Database Schema
- `users`: {id, email, business_name, password_hash, tier, role, created_at}
- `quiz_results`: {id, tier, score, recommended_addons, submission, email, created_at}
- `leads`: {id, email, business_name, phone, source, tier, status, created_at}
- `bookings`: {id, lead_id, user_id, date, time_slot, status, created_at}
- `payment_transactions`: {id, session_id, amount, currency, tier, type, status, created_at}
- `content_posts`: {id, client_id, title, content, platform, status, scheduled_date, media_urls, created_at}
- `onboarding_progress`: {user_id, status, checklist, progress, created_at}
- `support_messages`: {id, user_id, subject, message, category, status, admin_reply, created_at}

## Admin Credentials
- Email: admin@swave.com
- Password: admin123

## Last Updated
January 14, 2026 - Admin Panel Complete with All Features

### Latest Updates (Jan 14):
- ✅ **Media Upload Expanded**: Images up to 50MB, Videos up to 500MB (MP4, MOV, MPEG, WebM, AVI)
- ✅ **Background Cleanup Tasks**: Auto-delete expired media (3 months), check overdue invoices, send approval reminders
- ✅ **Content Calendar**: Monthly calendar view with posts displayed on scheduled dates, navigation, status legend
- ✅ **Team Management**: Invite team members with email/role, copy invite link, manage pending invites
- ✅ **Invoice System**: Create, track, update status (pending/sent/paid/overdue), delete invoices
- ✅ **Notifications Dropdown**: Real-time alerts for pending approvals, unanswered messages, failed posts, new leads
- ✅ **Storage Management**: View storage stats, manual cleanup trigger, track permanent vs expiring files
- ✅ **All 38 Tests Passed**: 100% backend test success rate
