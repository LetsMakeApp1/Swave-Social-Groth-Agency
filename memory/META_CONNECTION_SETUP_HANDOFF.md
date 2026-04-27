# SWAVE — Meta / Instagram Connection Setup Handoff

**Date:** 2026-04-27 (updated)  
**Purpose:** Everything needed to configure the Meta Developer App and connect SWAVE to Instagram/Facebook.

---

## 1. SWAVE App URLs

### Production URLs (replace `{DOMAIN}` with your final production domain)

| Purpose | URL Pattern |
|---------|-------------|
| **Frontend** | `https://{DOMAIN}` |
| **Backend / API** | `https://{DOMAIN}/api` |
| **OAuth Redirect URI** | `https://{DOMAIN}/api/integrations/meta/callback` |
| **Deauthorization Callback** | `https://{DOMAIN}/api/integrations/meta/deauthorize` |
| **Data Deletion Callback** | `https://{DOMAIN}/api/integrations/meta/data-deletion` |
| **Privacy Policy** | `https://{DOMAIN}/privacy` OR external URL you provide |
| **Terms of Service** | `https://{DOMAIN}/terms` OR external URL you provide |
| **Webhook (Phase 4)** | `https://{DOMAIN}/api/webhooks/meta` |

### Current Dev/Testing URLs

These work NOW for testing in Dev Mode with test users:

| Purpose | Dev URL |
|---------|---------|
| OAuth Redirect URI | `https://team-invite-hub.preview.emergentagent.com/api/integrations/meta/callback` |
| Deauthorize | `https://team-invite-hub.preview.emergentagent.com/api/integrations/meta/deauthorize` |
| Data Deletion | `https://team-invite-hub.preview.emergentagent.com/api/integrations/meta/data-deletion` |

> **Important:** Meta allows multiple Valid OAuth Redirect URIs. You can add BOTH the dev URL and production URL during setup, then remove the dev one before going live.

### Dev vs Production Clarification

| URL | Dev Testing | Production / App Review |
|-----|-------------|------------------------|
| `team-invite-hub.preview.emergentagent.com` | Yes — use this now for initial testing | No — remove before App Review submission |
| `{your-production-domain}` | Add alongside dev URL | Yes — this is what App Review sees |

---

## 2. Meta App Dashboard Setup

### Step-by-Step at [developers.facebook.com](https://developers.facebook.com)

#### A. Create the App
1. **My Apps** → **Create App**
2. **App Type:** `Business`
3. **App Name:** `SWAVE` (or `SWAVE Growth OS`)
4. **App Contact Email:** Your business email
5. **Business Portfolio:** Select or create your Meta Business account

#### B. Add Products
In App Dashboard → **Add Products**:
1. **Facebook Login for Business**
2. *(Instagram Graph API appears automatically)*

#### C. Facebook Login → Settings

| Setting | Value |
|---------|-------|
| Client OAuth Login | Yes |
| Web OAuth Login | Yes |
| Force Web OAuth Reauthentication | No |
| Valid OAuth Redirect URIs | `https://{DOMAIN}/api/integrations/meta/callback` |
| Deauthorize Callback URL | `https://{DOMAIN}/api/integrations/meta/deauthorize` |
| Data Deletion Request URL | `https://{DOMAIN}/api/integrations/meta/data-deletion` |

> For dev testing, also add: `https://team-invite-hub.preview.emergentagent.com/api/integrations/meta/callback`

#### D. Settings → Basic

| Setting | Value |
|---------|-------|
| App Domains | `{DOMAIN}` (and optionally `team-invite-hub.preview.emergentagent.com` for dev) |
| Privacy Policy URL | Your hosted privacy policy page |
| Terms of Service URL | Your hosted terms page |
| App Icon | Upload SWAVE logo (1024x1024 recommended) |
| Category | Business and Pages |

#### E. Settings → Advanced

| Setting | Value |
|---------|-------|
| Require App Secret | Yes |

#### F. Business Verification
1. Meta Business Settings → Security Center → Start Verification
2. Documents: business license, tax ID, or utility bill
3. Timeline: 1–14 business days
4. Required before Advanced Access approval

---

## 3. Required Environment Variables

### Production `/app/backend/.env`

```env
META_APP_ID=<your-meta-app-id>
META_APP_SECRET=<your-meta-app-secret>
FRONTEND_URL=https://{DOMAIN}
REACT_APP_BACKEND_URL=https://{DOMAIN}
```

### Variable Reference

| Variable | Purpose | Where to Get |
|----------|---------|--------------|
| `META_APP_ID` | Identifies your Meta app in OAuth + API calls | Meta Developer Console → Settings → Basic → App ID |
| `META_APP_SECRET` | Server-side authentication with Meta | Meta Developer Console → Settings → Basic → App Secret (click Show) |
| `FRONTEND_URL` | User redirect destination after OAuth | Your production frontend domain |
| `REACT_APP_BACKEND_URL` | Constructs the OAuth callback URI | Your production backend domain (same domain, /api routes) |

### Already Configured (no changes needed)

| Variable | Purpose |
|----------|---------|
| `EMERGENT_LLM_KEY` | AI strategy generation |
| `MONGO_URL` / `DB_NAME` | Database |
| `JWT_SECRET` | Auth token signing |
| `ENCRYPTION_KEY` | Token encryption (auto-derived if not set) |
| `RESEND_API_KEY` | Email delivery |

### Not Needed Yet (future phases)

| Variable | Phase | Purpose |
|----------|-------|---------|
| `META_WEBHOOK_VERIFY_TOKEN` | 4 | Webhook subscription verification |
| `META_WEBHOOK_APP_SECRET` | 4 | Webhook payload signature validation |

---

## 4. Permissions / Scopes

### Phase 1+2: Account Connection + Publishing (needed now)

| Permission | Purpose | App Review Required? | Notes |
|------------|---------|---------------------|-------|
| `instagram_basic` | Read profile, media | Yes (Advanced Access) | Grants access to username, bio, media list |
| `pages_show_list` | List user's FB Pages | Yes (Advanced Access) | Needed to find linked Instagram account |
| `pages_read_engagement` | Read Page insights | Yes (Advanced Access) | Basic page metrics |
| `business_management` | Manage business assets | Yes (Advanced Access) | Required for professional account validation |
| `instagram_content_publish` | Publish to Instagram | Yes (strict review) | Photos, videos, Reels, carousels |
| `pages_manage_posts` | Publish to FB Pages | Yes (Advanced Access) | Enables Facebook publishing |

### Phase 3: Insights (future)

| Permission | Purpose | App Review Required? |
|------------|---------|---------------------|
| `instagram_manage_insights` | Account + post metrics | Yes |

### Phase 4: Webhooks (future)

| Permission | Purpose | App Review Required? |
|------------|---------|---------------------|
| `instagram_manage_comments` | Comment notifications | Yes |

### Dev Mode Testing
- Up to 5 test users can be added as App Roles (no App Review needed for them)
- Add test users in: App Dashboard → App Roles → Add People
- Test users get Standard Access to all requested permissions

---

## 5. Instagram / Facebook Account Requirements

### Client Prerequisites (non-negotiable, set by Meta)

| Requirement | How to Check / Fix |
|-------------|-------------------|
| Instagram account type: **Business** or **Creator** | IG → Settings → Account → Switch to Professional |
| Facebook Page exists | Create one at facebook.com/pages/create |
| FB Page **linked** to Instagram | IG → Settings → Account → Sharing to Other Apps → Facebook |
| User is **Page Admin** | FB → Page Settings → Page Access → check role is Admin |

### Common Blockers

| Problem | Solution |
|---------|----------|
| Personal Instagram account | Switch to Professional (Business or Creator) in IG settings |
| No Facebook Page | Create one — even a minimal page works |
| IG not linked to FB Page | Link in IG settings (Account → Sharing → Facebook) |
| User is Page editor, not admin | Promote to admin in FB Page Settings |
| User has IG but no Facebook account | Must create a Facebook account and link it |

---

## 6. Graph API Version

**Configured:** `v21.0` across all SWAVE Meta API calls.

Files using v21.0:
- `/app/backend/routes/meta_integration.py` (OAuth, token exchange, publishing, permissions)
- `/app/backend/routes/platform_insights.py` (profile fetch, insights, media)

This version is stable through at least mid-2026. Meta announces deprecations quarterly.

---

## 7. SWAVE Integration Points

Once `META_APP_ID` + `META_APP_SECRET` are set and backend restarted:

| Feature | Auto-Activates | Location |
|---------|---------------|----------|
| "Connect Instagram" button in client onboarding | Yes | Step 3 of onboarding checklist |
| Connected Accounts card in client Profile Settings | Yes | `ConnectedAccounts.jsx` |
| Platform Status card in admin client profile | Yes | `PlatformStatusCard.jsx` |
| "Publish to IG" button on approved content | Yes | Content preview panel |
| Scheduled auto-publish (every 2min) | Yes | `meta_publish_scheduler_task` |
| Token health check + auto-refresh (daily) | Yes | `meta_token_health_task` |
| Platform Insights sync (every 6hr) | Yes | `social_listening_scraper_task` |
| AI Strategy uses connected account data | Yes | `compose_strategy_context()` |
| Deauthorize callback | Yes | `POST /api/integrations/meta/deauthorize` |
| Data deletion callback | Yes | `POST /api/integrations/meta/data-deletion` |

---

## 8. Activation Checklist

### Phase A: Dev Testing (do this first)

- [ ] Create Meta Developer App at developers.facebook.com
- [ ] Note your **App ID** and **App Secret**
- [ ] Add `team-invite-hub.preview.emergentagent.com` as valid redirect URI and app domain
- [ ] Add your test Instagram account as an App Role (tester/developer)
- [ ] Set env vars in `/app/backend/.env`:
  ```
  META_APP_ID=your_app_id
  META_APP_SECRET=your_app_secret
  ```
- [ ] Restart backend: `sudo supervisorctl restart backend`
- [ ] Test: login as client → Profile Settings → Connect Instagram → complete OAuth
- [ ] Verify: account shows as connected, publish button appears on approved content
- [ ] Test: publish a post → verify it appears on Instagram

### Phase B: Production / App Review

- [ ] Decide production domain
- [ ] Update `FRONTEND_URL` and `REACT_APP_BACKEND_URL` in `.env` to production domain
- [ ] Add production domain as Valid OAuth Redirect URI in Meta Console
- [ ] Remove dev preview URL from Valid OAuth Redirect URIs
- [ ] Update App Domains to production domain only
- [ ] Host privacy policy and terms pages at your production domain
- [ ] Set Privacy Policy URL and Terms URL in Meta App Settings → Basic
- [ ] Complete Business Verification in Meta Business Manager
- [ ] Record a 2–3 minute screencast showing:
  - Client connects Instagram account
  - Admin sees connection status
  - Admin publishes content to Instagram
  - Published post appears on Instagram
- [ ] Submit App Review requesting all 6 Phase 1+2 permissions
- [ ] Wait for approval (2–8 weeks)
- [ ] Once approved: all real users can connect with zero code changes

---

## 9. Blockers / What's Needed From You

| Item | Required For | Status |
|------|-------------|--------|
| **Meta App ID** | Everything | Create app to get this |
| **Meta App Secret** | Everything | Available after app creation |
| **Privacy Policy URL** | App Review submission | Must be publicly accessible |
| **Terms of Service URL** | App Review submission | Must be publicly accessible |
| **Business Verification** | Advanced Access approval | Submit in Meta Business Manager |
| **Production domain** | App Review + final config | Decide: keep preview URL or use custom domain? |
| **Test Instagram Business account** | Dev testing | Any account you can add as app tester |

### Already Implemented (no further work needed)

- OAuth connect flow
- Token exchange + long-lived token handling
- Account validation (Business/Creator check, Page check)
- Encrypted token storage
- Publishing (single image, video/Reel, carousel)
- Scheduled publishing background job
- Token refresh background job
- Deauthorize callback endpoint
- Data deletion callback endpoint
- Admin/client UI for connection management
- Content workflow publish states
- Platform insights sync
- AI strategy integration

---

## Summary

**To start testing today:** Provide `META_APP_ID` + `META_APP_SECRET` from a new Meta Developer App.  
**For production:** Also provide production domain, privacy policy URL, terms URL, and complete Business Verification.  
**Graph API version:** v21.0 (confirmed, stable).  
**Endpoints ready:** OAuth, publishing, deauthorize, data-deletion — all implemented and tested.
