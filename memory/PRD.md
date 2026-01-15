# SWAVE Growth Operating System - PRD

## Overview
SWAVE is a comprehensive business growth operating system for service-based businesses in St. Lucia. It provides a connected platform for client acquisition, onboarding, and management.

## Tech Stack
- **Frontend**: React 19, Tailwind CSS, Framer Motion, Shadcn UI
- **Backend**: FastAPI, Pydantic, Motor (async MongoDB)
- **Database**: MongoDB
- **Payments**: Stripe + PayPal (EC$ converted to USD)
- **Email**: Resend
- **Auth**: JWT with bcrypt + Role-Based Access Control (RBAC)

---

## ✅ Completed Work (January 2026)

### Backend Refactoring (COMPLETE)
- **Original**: `server.py` - 3268 lines (monolithic)
- **New**: `server.py` - 325 lines (minimal coordinator)
- **Reduction**: 90% code reduction

**Modular Route Files:**
| File | Lines | Purpose |
|------|-------|---------|
| `routes/auth.py` | 187 | Authentication & JWT |
| `routes/quiz.py` | 484 | Quiz submission & scoring |
| `routes/reviews.py` | 172 | Public & admin reviews |
| `routes/payments.py` | 312 | Stripe & PayPal |
| `routes/client.py` | 540 | Client dashboard & reports |
| `routes/admin.py` | 765 | Admin panel & team mgmt |
| `shared/database.py` | 180 | Shared DB connection & RBAC |

### Role-Based Access Control (RBAC) - COMPLETE
**Team Roles Implemented:**
- `admin`: Full access to all features
- `content_manager`: Content CRUD, client viewing, approvals
- `account_manager`: Client & invoice management, support
- `viewer`: Read-only access to dashboard, clients, content, analytics

**Permission System:**
- `require_permission("permission.action")` decorator
- Applied to content management endpoints
- Applied to invoice management endpoints
- Graceful fallback to admin for full access

### Reports Tab Backend - COMPLETE
**New Endpoints:**
- `GET /api/reports/monthly` - Current month summary
- `GET /api/reports/historical?start_date=&end_date=` - Date range filtering
- `GET /api/reports/export?format=json` - Export data with download headers

**Features:**
- Date range filtering (defaults to last 90 days)
- Monthly breakdown with leads, bookings, content posts
- Chart-ready data format
- Conversion rate calculations
- JSON export with business summary

---

## Code Architecture

```
/app/backend/
├── server.py              # 325 lines - App setup, routing, background tasks
├── routes/
│   ├── __init__.py
│   ├── auth.py            # Authentication & JWT
│   ├── quiz.py            # Quiz & tier calculation
│   ├── reviews.py         # Reviews management
│   ├── payments.py        # Stripe & PayPal
│   ├── client.py          # Client dashboard & reports
│   └── admin.py           # Admin panel (RBAC enforced)
├── shared/
│   ├── __init__.py
│   └── database.py        # Shared DB, config, RBAC helpers
└── uploads/               # Media storage
```

---

## API Endpoints Summary

### Authentication (`/api/auth/`)
- `POST /register` - User registration
- `POST /login` - Login with JWT
- `GET /me` - Current user profile

### Quiz (`/api/quiz/`)
- `POST /submit` - Submit quiz, get tier recommendation
- `GET /result/{id}` - Retrieve result

### Reviews (`/api/`)
- `GET /reviews` - Public featured reviews
- `GET /admin/reviews` - All reviews (admin)
- `POST /admin/reviews` - Create review (admin)
- `PUT /admin/reviews/{id}` - Update (admin)
- `DELETE /admin/reviews/{id}` - Delete (admin)

### Payments (`/api/payments/`)
- `POST /checkout` - Stripe checkout
- `GET /status/{session_id}` - Payment status
- `POST /paypal/create` - PayPal order
- `POST /paypal/execute` - Execute PayPal
- `GET /pricing/tiers` - Pricing info
- `POST /upgrade` - Request tier upgrade

### Client (`/api/`)
- `GET /dashboard/stats` - Dashboard metrics
- `GET /dashboard/analytics` - Analytics overview
- `GET /client/profile` - Profile & system status
- `GET /client/invoices` - Payment history
- `GET /reports/monthly` - Monthly report
- `GET /reports/historical` - Date-filtered reports
- `GET /reports/export` - Export data

### Admin (`/api/admin/`)
- `GET /clients` - Client list
- `GET /clients/{id}` - Client details
- `GET /stats` - Admin dashboard stats
- `GET /content` - All content (permission: `content.read`)
- `POST /content` - Create content (permission: `content.write`)
- `GET /invoices` - All invoices (permission: `invoices.read`)
- `POST /invoices` - Create invoice (permission: `invoices.write`)
- `GET /team` - Team members
- `POST /team/invite` - Invite member
- `GET /settings` - System settings
- `PUT /settings` - Update settings
- `GET /permissions` - Check user permissions

---

## Database Collections
- `users` - User accounts with roles
- `quiz_results` - Quiz submissions with insights
- `leads` - Lead records
- `bookings` - Booking appointments
- `content_posts` - Social media content
- `reviews` - Client reviews
- `invoices` - Invoice records
- `payment_transactions` - Payment history
- `admin_settings` - System configuration
- `team_invites` - Pending team invitations

---

## Test Credentials
- **Admin**: admin@swave.com / admin123
- **Stripe Test Card**: 4242 4242 4242 4242

---

## Test Reports
- `/app/test_reports/iteration_8.json` - 19/19 tests passed (post-refactor batch 1-2)
- `/app/test_reports/iteration_9.json` - 41/41 tests passed (full refactor complete)

---

## Remaining Work

### P2 - Medium Priority
- Social media API integration (Meta, TikTok) - User deferred
- PDF report export (requires reportlab)
- Domain verification for production emails

### P3 - Future
- Custom app builder for clients
- Referral tracking
- WhatsApp Business integration
- Production deployment

---

## Last Updated
January 15, 2026 - Backend refactoring complete, RBAC enforced, Reports backend complete
