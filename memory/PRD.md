# SWAVE Growth Operating System - PRD

## Overview
SWAVE is a business growth operating system that turns visitors into qualified leads and converts them into recurring clients through a connected funnel: Website → Quiz → Results → Onboarding → Dashboard.

## Original Problem Statement
Build SWAVE as a complete customer journey system featuring:
- Homepage with clear messaging and CTAs
- Smart Estimate Quiz for lead qualification
- Results Page with tier recommendations
- Strategy Call booking system
- Onboarding with payment processing
- SWAVE Growth App dashboard (Full MVP)

## User Personas
1. **Small Business Owner** - Hair & Beauty, Fitness, Rentals
2. **Growing Brand** - E-commerce, retail looking to scale
3. **SWAVE Admin** - Managing leads, bookings, clients

## Core Requirements (Static)
- Dark theme with purple (#9B59B6) and orange (#E67E22) branding
- 3 pricing tiers: Starter ($99/mo), Growth ($249/mo), Scale ($499/mo)
- Lead qualification via 5-question quiz
- Stripe payment processing for onboarding deposits
- JWT-based secure authentication
- MongoDB for data persistence
- Resend for email notifications

## What's Been Implemented (January 2025)

### Phase 1 - Core Funnel
- ✅ Homepage with hero, features, industries, stats sections
- ✅ Smart Estimate Quiz (5 questions, animations)
- ✅ Results Page with tier recommendation
- ✅ Book Strategy Call page with calendar
- ✅ Onboarding/Payment page with Stripe redirect
- ✅ Login & Registration pages
- ✅ Basic Dashboard

### Phase 2 - SWAVE App MVP (Complete)
- ✅ **Dashboard Home** - Welcome banner, system status cards, stats, weekly charts
- ✅ **My System** - Website/App/Social/Analytics cards with status & features
- ✅ **Onboarding Checklist** - 5-step checklist with progress bar
- ✅ **Analytics** - Monthly summary, tier distribution, lead sources, insights
- ✅ **Payments & Plans** - Current plan, upcoming charges, payment history
- ✅ **Reports** - Monthly growth report with insights and recommendations
- ✅ **Support** - Message submission and history

### Backend APIs Added
- ✅ `/api/dashboard/stats` - Basic stats
- ✅ `/api/dashboard/analytics` - Comprehensive analytics
- ✅ `/api/client/profile` - Client profile with onboarding status
- ✅ `/api/client/onboarding/{item_id}` - Update checklist items
- ✅ `/api/client/invoices` - Payment history and plan info
- ✅ `/api/reports/monthly` - Monthly growth report
- ✅ `/api/support/message` - Send support messages
- ✅ `/api/support/messages` - Get message history

### Email Integration
- ✅ Resend configured with API key
- ✅ Email notification triggers when leads proceed after quiz
- ⚠️ Requires domain verification in Resend to send to all recipients (test mode limitation)

## Tech Stack
- **Frontend**: React 19, Tailwind CSS, Framer Motion, Shadcn UI
- **Backend**: FastAPI, Pydantic, Motor (async MongoDB)
- **Database**: MongoDB
- **Payments**: Stripe (via emergentintegrations)
- **Email**: Resend
- **Auth**: JWT with bcrypt password hashing

## Prioritized Backlog

### P0 - Critical (For Full Production)
- [ ] Verify domain in Resend for production emails
- [ ] Add email templates for: Call booking confirmation, Onboarding welcome

### P1 - High Priority
- [ ] Password reset flow
- [ ] File upload in onboarding checklist
- [ ] Admin panel for managing clients

### P2 - Medium Priority
- [ ] PayPal as payment alternative
- [ ] Social media content calendar integration
- [ ] Automated follow-up email sequences

### P3 - Future Enhancements
- [ ] Custom app builder for clients
- [ ] Multi-user team support
- [ ] A/B testing dashboard
- [ ] Referral tracking system

## Next Tasks
1. Verify domain in Resend dashboard (resend.com/domains)
2. Add more email templates for automation flow
3. Build admin panel for client management
4. Implement client acquisition tracking
