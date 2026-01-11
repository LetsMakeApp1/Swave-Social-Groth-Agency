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
- SWAVE Growth App dashboard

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

## What's Been Implemented (January 2025)

### Backend (FastAPI)
- ✅ User authentication (register, login, JWT tokens)
- ✅ Smart Estimate Quiz submission and scoring
- ✅ Lead management (create, list)
- ✅ Booking management (strategy calls)
- ✅ Stripe payment checkout integration
- ✅ Dashboard stats API
- ✅ Pricing tiers endpoint

### Frontend (React)
- ✅ Homepage with hero, features, industries, stats sections
- ✅ Smart Estimate Quiz (5 questions, animations)
- ✅ Results Page with tier recommendation
- ✅ Book Strategy Call page with calendar
- ✅ Onboarding/Payment page with Stripe redirect
- ✅ Login & Registration pages
- ✅ Dashboard with stats and quick actions

### Design
- ✅ SWAVE branding with logo
- ✅ Dark theme (#0A0A0F background)
- ✅ Purple/Orange accent colors
- ✅ Outfit + Manrope fonts
- ✅ Glow effects and animations
- ✅ Responsive design

## Prioritized Backlog

### P0 - Critical (Next)
- [ ] Resend email integration (user to provide API key)
- [ ] Email notifications after quiz completion

### P1 - High Priority
- [ ] Password reset flow
- [ ] User profile editing
- [ ] Full booking management in dashboard
- [ ] Lead details view

### P2 - Medium Priority
- [ ] Social media content scheduling
- [ ] Analytics with charts (Recharts)
- [ ] PayPal integration (as alternative payment)
- [ ] Webhook handling for payment confirmations

### P3 - Future Enhancements
- [ ] Custom app for each client
- [ ] Multi-user team support
- [ ] Automated follow-up sequences
- [ ] A/B testing dashboard

## Tech Stack
- **Frontend**: React 19, Tailwind CSS, Framer Motion, Shadcn UI
- **Backend**: FastAPI, Pydantic, Motor (async MongoDB)
- **Database**: MongoDB
- **Payments**: Stripe (via emergentintegrations)
- **Auth**: JWT with bcrypt password hashing

## Next Tasks
1. Configure Resend email integration when user provides API key
2. Add email notifications for lead capture
3. Implement dashboard analytics charts
4. Add PayPal as payment alternative
