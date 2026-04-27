# SWAVE — Meta / Instagram Connection Setup Handoff

**Date:** 2026-04-27  
**Purpose:** Everything needed to configure the Meta Developer App and connect SWAVE to Instagram/Facebook.

---

## 1. SWAVE App URLs

| Purpose | URL |
|---------|-----|
| **Production Frontend** | `https://team-invite-hub.preview.emergentagent.com` |
| **Backend / API** | `https://team-invite-hub.preview.emergentagent.com/api` |
| **OAuth Redirect URI** | `https://team-invite-hub.preview.emergentagent.com/api/integrations/meta/callback` |
| **Deauthorization Callback** | `https://team-invite-hub.preview.emergentagent.com/api/integrations/meta/deauthorize` *(not yet implemented — Meta requires this URL but will only hit it when users revoke access)* |
| **Data Deletion Callback** | `https://team-invite-hub.preview.emergentagent.com/api/integrations/meta/data-deletion` *(not yet implemented — required for App Review to pass)* |
| **Privacy Policy URL** | You must provide a publicly accessible privacy policy page (e.g., `https://swaveservices.com/privacy` or a simple hosted page) |
| **Terms of Service URL** | You must provide a publicly accessible terms page (e.g., `https://swaveservices.com/terms`) |
| **Webhook Callback** | `https://team-invite-hub.preview.emergentagent.com/api/webhooks/meta` *(Phase 4 — not needed for launch)* |

> **Note on production domain:** If SWAVE will move to a custom domain (e.g., `app.swaveservices.com`), all URLs above must be updated in both the Meta Developer Console AND the backend `.env` file.

---

## 2. Meta App Dashboard Setup

### Step-by-Step in [developers.facebook.com](https://developers.facebook.com)

#### A. Create the App
1. Go to **My Apps** → **Create App**
2. **App Type:** Select **Business**
3. **App Name:** `SWAVE` (or `SWAVE Growth OS`)
4. **App Contact Email:** Your business email
5. **Business Portfolio:** Select or create your Meta Business account

#### B. Add Products
In the App Dashboard → **Add Products**, add:
1. **Facebook Login for Business** (or "Facebook Login")
2. **Instagram Graph API** (appears automatically once Login is configured)

#### C. Facebook Login Settings
Navigate to **Facebook Login** → **Settings**:

| Setting | Value |
|---------|-------|
| Client OAuth Login | **Yes** |
| Web OAuth Login | **Yes** |
| Force Web OAuth Reauthentication | No |
| Valid OAuth Redirect URIs | `https://team-invite-hub.preview.emergentagent.com/api/integrations/meta/callback` |
| Deauthorize Callback URL | `https://team-invite-hub.preview.emergentagent.com/api/integrations/meta/deauthorize` |
| Data Deletion Request URL | `https://team-invite-hub.preview.emergentagent.com/api/integrations/meta/data-deletion` |

#### D. App Settings → Basic
| Setting | Value |
|---------|-------|
| App Domains | `team-invite-hub.preview.emergentagent.com` |
| Privacy Policy URL | *(your hosted privacy policy)* |
| Terms of Service URL | *(your hosted terms page)* |
| App Icon | Upload SWAVE logo |
| Category | **Business and Pages** |

#### E. App Settings → Advanced
| Setting | Value |
|---------|-------|
| App Type | **Business** |
| Require App Secret | **Yes** (for server-side calls) |

#### F. Business Verification
1. Go to **Meta Business Settings** → **Security Center**
2. Complete **Business Verification** (required for Advanced Access to all permissions)
3. Documents needed: Business license, tax ID, or utility bill matching business name/address
4. Timeline: 1–14 business days

---

## 3. Required Environment Variables

Add these to `/app/backend/.env`:

| Variable | Purpose | Example Value |
|----------|---------|---------------|
| `META_APP_ID` | Your Meta App ID (from App Dashboard → Settings → Basic) | `123456789012345` |
| `META_APP_SECRET` | Your Meta App Secret (from App Dashboard → Settings → Basic) | *(never commit to code)* |
| `FRONTEND_URL` | Where to redirect users after OAuth | `https://team-invite-hub.preview.emergentagent.com` |
| `REACT_APP_BACKEND_URL` | Backend base URL for building callback URI | `https://team-invite-hub.preview.emergentagent.com` |

**Already configured (no changes needed):**
- `EMERGENT_LLM_KEY` — used for AI strategies
- `MONGO_URL` / `DB_NAME` — database
- `JWT_SECRET` — auth tokens
- `ENCRYPTION_KEY` — token encryption (auto-derived from JWT_SECRET if not set)

**Not needed for Phase 1+2 (future phases):**
- `META_WEBHOOK_VERIFY_TOKEN` — Phase 4 (webhooks)
- `META_WEBHOOK_APP_SECRET` — Phase 4 (webhook signature validation)

---

## 4. Permissions / Scopes

### Phase 1: Account Connection (needed now)

| Permission | Purpose | Requires App Review? |
|------------|---------|---------------------|
| `instagram_basic` | Read IG profile info, media list | **Yes** (Advanced Access) |
| `pages_show_list` | See user's Facebook Pages | **Yes** (Advanced Access) |
| `pages_read_engagement` | Read Page engagement data | **Yes** (Advanced Access) |
| `business_management` | Manage business assets | **Yes** (Advanced Access) |

### Phase 2: Publishing (needed now)

| Permission | Purpose | Requires App Review? |
|------------|---------|---------------------|
| `instagram_content_publish` | Publish photos/videos/Reels/carousels to IG | **Yes** (strict review) |
| `pages_manage_posts` | Publish to Facebook Pages | **Yes** (Advanced Access) |

### Phase 3: Insights (future)

| Permission | Purpose | Requires App Review? |
|------------|---------|---------------------|
| `instagram_manage_insights` | Read account + post metrics | **Yes** (Advanced Access) |

### Phase 4: Webhooks (future)

| Permission | Purpose | Requires App Review? |
|------------|---------|---------------------|
| `instagram_manage_comments` | Read/respond to comments | **Yes** |

### Phase 5: Messaging (future, v2.0+)

| Permission | Purpose | Requires App Review? |
|------------|---------|---------------------|
| `instagram_manage_messages` | Read/send DMs | **Yes** (separate review) |

### App Review Notes
- **Dev Mode** allows testing with up to 5 users added as App Roles (admins, developers, testers)
- **Advanced Access** approval is needed before any non-test-user can connect
- **Common rejection reasons:** Unclear use case, missing screencast, poor UX demo, missing privacy policy
- **Recommended:** Submit with a 2-3 minute screencast showing the connect flow and how published content appears

---

## 5. Instagram / Facebook Account Requirements

### What each SWAVE client needs before connecting:

| Requirement | Detail | Common Blocker |
|-------------|--------|----------------|
| Instagram account type | **Business** or **Creator** (NOT Personal) | Many small businesses use Personal — they must switch in IG Settings → Account → Switch to Professional |
| Facebook Page | Must exist and be **linked** to the Instagram account | Link in Instagram → Settings → Account → Linked Accounts → Facebook |
| Page Admin role | The connecting user must be an **admin** of the Facebook Page | If they're only an editor/moderator, connection will fail silently |
| Facebook Login | The user must be able to log into Facebook during the OAuth flow | Some users have IG-only accounts without FB — they must create/link a FB account |

### How to guide clients:
1. Open Instagram → Settings → Account → Switch to Professional Account → Choose Business or Creator
2. Instagram → Settings → Account → Sharing to Other Apps → Facebook → Link to a Page
3. Confirm they are a Page Admin in Facebook → Page Settings → Page Roles

---

## 6. SWAVE Integration Points

Once `META_APP_ID` and `META_APP_SECRET` are set, these existing features activate automatically:

| Feature Area | What Happens | Where in SWAVE |
|---|---|---|
| **Client Onboarding** | "Connect Instagram" button in Step 3 (Social Accounts) | `/app/frontend/src/pages/ClientOnboardingChecklist.jsx` |
| **Client Settings** | Full Connected Accounts card with connect/disconnect/status | ProfileSettings → `ConnectedAccounts.jsx` |
| **Admin Client Profile** | Platform Status Card showing connection health | ClientProfileSection → `PlatformStatusCard.jsx` |
| **Admin Analytics** | Platform Insights with real metrics, follower trends | Analytics tab → `SocialListeningSection.jsx` |
| **Content Workflow** | "Publish to IG" button on approved posts | Content → preview panel actions |
| **Content Status** | `platform_publish_status` badges (Publishing, Published, Failed) | Content list + preview |
| **Scheduled Publishing** | Background job publishes due scheduled posts every 2 minutes | `server.py` → `meta_publish_scheduler_task` |
| **Token Health** | Daily check + auto-refresh for tokens expiring within 7 days | `server.py` → `meta_token_health_task` |
| **Notifications** | Publish success/failure notifications to clients + admins | `client_notifications` collection |
| **AI Strategies** | Connected account data feeds into strategy generation | `ai_strategies.py` → `compose_strategy_context()` |
| **Data Storage** | All tokens encrypted, stored in `connected_accounts` collection | `utils/encryption.py` (Fernet) |

---

## 7. Activation Checklist

Once you have the Meta Developer App configured:

- [ ] **1. Get App ID + App Secret** from Meta Developer Console → Settings → Basic
- [ ] **2. Add env vars** to `/app/backend/.env`:
  ```
  META_APP_ID=your_app_id_here
  META_APP_SECRET=your_app_secret_here
  ```
- [ ] **3. Restart backend** (`sudo supervisorctl restart backend`)
- [ ] **4. Add test users** in Meta Developer Console → App Roles → add your Instagram test accounts
- [ ] **5. Test the connect flow:**
  - Login to SWAVE as a client
  - Go to Profile Settings → Connected Accounts
  - Click "Connect Instagram"
  - Complete the Facebook Login OAuth popup
  - Verify you land back at `/dashboard?meta_connect=success`
  - Verify the Connected Accounts card shows your @username
- [ ] **6. Test publishing (if `instagram_content_publish` is granted in dev mode):**
  - Create a content post as admin for the connected client
  - Approve the post
  - Click "Publish to IG"
  - Verify the post appears on Instagram
- [ ] **7. Verify scheduled publishing:**
  - Create a post with a scheduled_date in the past (or wait for one to come due)
  - The background job should auto-publish within 2 minutes
- [ ] **8. Submit App Review** for Advanced Access (once testing confirms everything works)
  - Include screencast
  - Include privacy policy URL
  - Submit all 6 permissions together or in batches
- [ ] **9. Once approved:** All real users can connect — no code changes needed

---

## 8. Blockers / What I Need From You

| Item | Status | What's Needed |
|------|--------|---------------|
| Meta Developer App created | **You must do this** | Create at developers.facebook.com |
| App ID | **Needed** | Provide after creating the app |
| App Secret | **Needed** | Provide after creating the app |
| Privacy Policy URL | **Needed** | A publicly hosted page (can be simple) |
| Terms of Service URL | **Needed** | A publicly hosted page (can be simple) |
| Business Verification | **Needed before App Review** | Submit in Meta Business Manager → Security Center |
| Production domain decision | **Clarify** | Will SWAVE stay on `team-invite-hub.preview.emergentagent.com` or move to a custom domain? OAuth redirect URI must match exactly. |
| Test Instagram Business account | **Recommended** | For testing the connect flow before App Review |

### Not blockers (can be done later):
- Deauthorization callback endpoint (required for App Review but can be a simple 200 OK response)
- Data deletion callback (same — simple confirmation endpoint)
- Webhook setup (Phase 4)

---

## Quick Reference: Graph API Version

SWAVE uses **Graph API v21.0** for all Meta API calls. This version is stable through at least Q2 2026.

---

## Summary

**To activate:** Provide `META_APP_ID` + `META_APP_SECRET` + privacy/terms URLs. That's it.  
**Everything else is built and ready** — OAuth flow, token storage, publishing, scheduling, token refresh, admin/client UI.
