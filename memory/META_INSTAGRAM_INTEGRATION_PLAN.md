# SWAVE Meta / Instagram Integration Plan

**Status:** Planning & Architecture Only — No Implementation Yet  
**Date:** 2026-03-30  
**Author:** SWAVE Engineering

---

## 1. OBJECTIVE

Connect SWAVE to Meta's Instagram Graph API and Facebook Pages API so the platform can progressively support:

| Capability | Description |
|---|---|
| Account connection | Clients connect their IG Business/Creator + FB Page via OAuth |
| Publishing readiness | SWAVE validates the account can receive published content |
| Direct publishing | Admin publishes approved content directly to IG/FB from the content workflow |
| Insights/reporting | Pull follower counts, reach, impressions, engagement into client dashboards |
| Webhook updates | Real-time notifications for mentions, comments, DM events |
| Messaging workflows | Eventually respond to DMs/comments from within SWAVE |

All integration uses the **Instagram Graph API** (not the deprecated Basic Display API). Only **Instagram Professional accounts** (Business or Creator) linked to a **Facebook Page** are supported by Meta.

---

## 2. CURRENT SWAVE SYSTEM FIT

### Where Meta/Instagram connects into the existing architecture:

| SWAVE Area | What Changes | Data Needed | Actions Enabled |
|---|---|---|---|
| **Client Onboarding** | New "Connect Instagram" step after account creation | `connected_accounts` record with tokens, IG user ID, FB page ID | Client self-connects via OAuth; SWAVE validates publish-readiness |
| **Client Settings** | New "Connected Accounts" section in client dashboard settings | Account connection status, token health, permissions list | Client can reconnect, disconnect, see permission status |
| **Admin > Client Profile** | New "Platform Status" card in client detail view | Connection state, account type, publish-ready flag, last sync | Admin sees at-a-glance whether client is ready for publishing |
| **Content Workflow** | `platform` field gains real publishing capability; new `platform_post_id` after publish | Platform connection ref, publish result, error details | "Publish" button on approved/scheduled content actually pushes to IG/FB |
| **Approvals** | No structural change — approval still gates publishing | Same approval flow | Approved content becomes eligible for platform publishing |
| **Scheduling** | Scheduled posts can auto-publish at the scheduled time | Scheduler checks `connected_accounts` + post status | Background job publishes on schedule if account is connected + content approved |
| **Client Dashboard > Analytics** | New "Platform Insights" card showing real IG/FB metrics | Periodic snapshots from `GET /{ig-user-id}/insights` | Client sees follower growth, reach, engagement from their connected account |
| **Notifications** | Publish success/failure surfaces in notification center | Publish event records | Admin + client get notified on publish success or failure with error details |

### Key principle:
The existing content workflow (`draft → pending_review → approved → scheduled → published`) stays the same. Meta integration **extends** the `published` status to mean "actually published to Instagram/Facebook" rather than just "marked as published internally."

---

## 3. RECOMMENDED PHASED ROLLOUT

### Phase 1: Account Connection (MVP)

| Attribute | Detail |
|---|---|
| **What** | OAuth flow to connect a client's Instagram Business/Creator account + linked Facebook Page to SWAVE |
| **Business Value** | HIGH — Unlocks every subsequent phase. Lets admin see which clients are platform-ready. Replaces manual credential collection. |
| **Engineering Complexity** | Medium — OAuth 2.0 with Facebook Login, token exchange, storage, refresh logic |
| **User Impact** | Client connects in 2 clicks during onboarding or from settings. Admin sees connection status per client. |
| **Launch Priority** | **Launch-critical** — Nothing else works without this |

**Deliverables:**
- Meta Developer App created with Facebook Login product
- OAuth redirect flow (`/api/auth/meta/connect`, `/api/auth/meta/callback`)
- `connected_accounts` collection storing tokens, IG user ID, FB page ID, permissions, expiry
- Connection status UI in client onboarding + client settings + admin client profile
- Token refresh background job (tokens expire in 60 days)

---

### Phase 2: Direct Publishing

| Attribute | Detail |
|---|---|
| **What** | Publish approved content (photos, videos, carousels, Reels) to Instagram and Facebook from SWAVE |
| **Business Value** | VERY HIGH — This is the core value prop. Admins publish client content without leaving SWAVE. |
| **Engineering Complexity** | Medium-High — Two-step container creation + publish API, media URL requirements, error handling, rate limits |
| **User Impact** | "Publish to Instagram" button appears on approved content. Scheduled posts auto-publish. |
| **Launch Priority** | **Launch-critical** — Primary reason clients connect accounts |

**Deliverables:**
- Publish service: creates media container → publishes → records `platform_post_id`
- Support for: single image, single video, carousel (up to 10 items), Reels
- Media must be publicly accessible URLs (use Emergent object storage signed URLs)
- New content post fields: `platform_post_id`, `platform_publish_status`, `platform_error`, `published_at_platform`
- Publish action in content workflow UI (manual + scheduled auto-publish)
- Failure handling: retry logic, error surfacing in notifications
- Rate limit awareness: 50 containers/24h per user, 200 API calls/hour

---

### Phase 3: Insights & Reporting

| Attribute | Detail |
|---|---|
| **What** | Pull account-level and post-level metrics from Instagram into SWAVE dashboards |
| **Business Value** | HIGH — Replaces the current mocked Social Listening data with real metrics. Clients see actual performance. |
| **Engineering Complexity** | Medium — Scheduled background job to fetch and snapshot metrics |
| **User Impact** | Client dashboard shows real follower count, reach, impressions, engagement rate. Admin sees cross-client performance. |
| **Launch Priority** | **Post-launch (Phase 1 priority)** — Important but not gating |

**Deliverables:**
- Background job: daily fetch of account insights (`impressions`, `reach`, `follower_count`, `profile_views`)
- Post-level metrics for published content (`likes`, `comments`, `shares`, `saves`, `impressions`)
- `platform_insights` collection storing snapshots with timestamps
- Client dashboard "Instagram Performance" card with real data
- Admin Social Listening section populated with real data instead of mocks
- Trend/delta calculations (e.g., "+12% reach this week")

---

### Phase 4: Webhooks / Live Updates

| Attribute | Detail |
|---|---|
| **What** | Receive real-time notifications from Meta when someone mentions, comments, or engages with client content |
| **Business Value** | Medium — Enables faster response to engagement; powers future automation triggers |
| **Engineering Complexity** | Medium — Webhook endpoint, subscription management, verification handshake, event parsing |
| **User Impact** | Admin gets notified in real-time when client posts get comments/mentions. Could trigger automation rules. |
| **Launch Priority** | **Post-launch** — Nice-to-have for v1.1 |

**Deliverables:**
- `POST /api/webhooks/meta` endpoint with challenge verification
- Subscription for: `mentions`, `comments`, `story_insights`
- Parse incoming events → create SWAVE notifications
- Link webhook events to existing Automations engine
- Secure with Meta's `x-hub-signature-256` verification

---

### Phase 5: Messaging / DMs

| Attribute | Detail |
|---|---|
| **What** | Read and respond to Instagram DMs from within SWAVE |
| **Business Value** | Medium-Low initially — Most agencies handle DMs natively in the IG app |
| **Engineering Complexity** | High — 24-hour messaging window, strict rate limits (200 DMs/hr), conversation threading |
| **User Impact** | Admin can see and reply to client DMs without switching apps |
| **Launch Priority** | **Later (v2.0+)** — Only if client demand justifies the complexity |

**Deliverables (if pursued):**
- `instagram_manage_messages` permission (requires separate App Review)
- Conversation inbox integrated into Communications section
- 24-hour reply window enforcement
- Rate limit handling (200 automated DMs/hour, 50-70/day for new accounts)
- Human Agent tag support for extending the window

---

## 4. ACCOUNT & PERMISSION REQUIREMENTS

### Client Account Prerequisites (non-negotiable, set by Meta)

| Requirement | Detail |
|---|---|
| Instagram account type | **Business** or **Creator** (not Personal) |
| Facebook Page | Must exist and be linked to the Instagram account |
| Page admin role | The connecting user must be an admin of the Facebook Page |
| Meta Business Manager | Recommended for production; required for some advanced permissions |

### Meta Developer App Setup

| Item | Detail |
|---|---|
| App Type | Business |
| Products to add | Facebook Login, Instagram Graph API |
| App domain | `swave-app-domain.com` (production) |
| Privacy Policy URL | Required for App Review |
| Valid OAuth Redirect URIs | `https://{domain}/api/auth/meta/callback` |

### Permissions / Scopes Required Per Phase

| Permission | Phase | Requires App Review? | Description |
|---|---|---|---|
| `instagram_basic` | 1 | Yes (Advanced Access) | Read profile info and media |
| `pages_show_list` | 1 | Yes | Access linked Facebook Pages |
| `pages_read_engagement` | 1 | Yes | Read Page engagement data |
| `instagram_content_publish` | 2 | **Yes** (strict review) | Publish photos/videos/Reels/carousels |
| `pages_manage_posts` | 2 | Yes | Publish to Facebook Pages |
| `instagram_manage_insights` | 3 | Yes | Read account + post metrics |
| `instagram_manage_comments` | 4 | Yes | Read/respond to comments |
| `instagram_manage_messages` | 5 | **Yes** (separate review) | Read/send DMs |
| `business_management` | All | Yes | Manage business assets |

### App Review Details

| Aspect | Detail |
|---|---|
| What can be tested without review | Dev mode with up to 5 test users (app roles) |
| What blocks production rollout | Advanced Access approval for each permission |
| Review timeline | 2-8 weeks per submission |
| Common rejection reasons | Unclear use case, missing screencast, poor UX demo |
| Business Verification | Required — submit business license, tax ID, or utility bill in Meta Business Manager Security Center |

---

## 5. SWAVE DATA MODEL IMPACT

### New Collection: `connected_accounts`

```
{
  "id": "uuid",
  "client_id": "user-uuid",             // FK to users collection
  "platform": "instagram",              // "instagram" | "facebook"
  "platform_user_id": "17841400...",    // IG user ID from Graph API
  "platform_username": "clientbiz",
  "platform_name": "Client Business",
  "account_type": "BUSINESS",           // "BUSINESS" | "CREATOR"
  "fb_page_id": "123456789",
  "fb_page_name": "Client Biz Page",
  "access_token": "encrypted-long-lived-token",
  "token_expires_at": "2026-05-30T...",
  "token_refreshed_at": "2026-03-30T...",
  "permissions_granted": ["instagram_basic", "instagram_content_publish", ...],
  "publish_ready": true,                 // computed: has token + publish permission + valid account type
  "status": "connected",                 // "connected" | "token_expired" | "disconnected" | "error"
  "error_message": null,
  "connected_at": "2026-03-30T...",
  "last_sync_at": "2026-03-30T...",
  "created_at": "...",
  "updated_at": "..."
}
```

### New Collection: `platform_insights` (Phase 3)

```
{
  "id": "uuid",
  "client_id": "user-uuid",
  "connected_account_id": "uuid",
  "platform": "instagram",
  "snapshot_date": "2026-03-30",
  "account_metrics": {
    "followers_count": 1240,
    "follows_count": 320,
    "media_count": 87,
    "impressions": 4500,          // period: last 28 days
    "reach": 2800,
    "profile_views": 150,
    "website_clicks": 45
  },
  "created_at": "..."
}
```

### Existing Collection Changes

**`content_posts` — new fields:**

| Field | Type | Purpose |
|---|---|---|
| `platform_post_id` | string | IG media ID after successful publish |
| `platform_publish_status` | string | `"pending"` / `"published"` / `"failed"` / `"not_connected"` |
| `platform_error` | string | Error message if publish failed |
| `platform_published_at` | datetime | When the post went live on IG/FB |
| `platform_container_id` | string | Temporary container ID during two-step publish |
| `platform_metrics` | object | `{likes, comments, shares, saves, impressions}` (Phase 3) |

**`users` — new fields:**

| Field | Type | Purpose |
|---|---|---|
| `platforms_connected` | array | `["instagram", "facebook"]` quick-lookup |
| `publish_ready` | boolean | At least one connected account can publish |

---

## 6. CONTENT WORKFLOW IMPACT

### Current Workflow
```
draft → pending_review → approved → scheduled → published
                                                    ↑ (manual toggle)
```

### Future Workflow with Meta Integration
```
draft → pending_review → approved → scheduled ─┬─→ publishing → published
                                                │                    │
                                          (auto-publish job)    (platform_post_id set)
                                                │
                                                └─→ publish_failed
                                                        │
                                                   (retry / manual fix)
```

### Where Platform Connection Matters

| Stage | Platform Role |
|---|---|
| **draft** | None — content is being created |
| **pending_review** | None — awaiting approval |
| **approved** | System checks: is client's account connected + publish-ready? Shows warning if not. |
| **scheduled** | Scheduler picks up posts with `scheduled_date` in the past + `status = scheduled` + connected account → attempts publish |
| **publishing** | New transient status: API call in progress (container created, awaiting publish confirmation) |
| **published** | `platform_post_id` is set, `platform_published_at` recorded |
| **publish_failed** | Error stored in `platform_error`, notification sent, admin can retry |

### What Admins See
- Per-post: platform publish status badge (draft / scheduled / published-to-IG / failed)
- Failed posts: error reason + "Retry Publish" button
- Bulk view: filter by `publish_failed` to see all stuck posts
- Client profile: "X posts published to Instagram this month"

### What Clients See
- Content list: green checkmark badge on posts live on Instagram
- Failed indicator with "Contact your team" message (clients don't retry directly)
- Overall metric: "12 posts published to Instagram this month"

---

## 7. ONBOARDING / CLIENT EXPERIENCE

### Where Account Connection Belongs

**Primary:** During client onboarding (after account setup, before first content delivery)
**Secondary:** Client Settings > Connected Accounts (for later connections or reconnects)

### Onboarding Flow

```
1. Client signs up / gets activated
2. Welcome checklist includes: "Connect your Instagram account"
3. Client clicks "Connect Instagram" → Facebook Login OAuth popup
4. OAuth returns → SWAVE stores token, validates account type
5. SWAVE checks: Business/Creator? Page linked? Publish permission?
6. Shows: ✓ Connected | ⚠ Setup incomplete (e.g., personal account) | ✕ Not connected
```

### Connection Status Display

| State | What Client Sees |
|---|---|
| **Not connected** | "Connect your Instagram to enable publishing" with CTA button |
| **Connected + publish-ready** | Green badge: "@username connected" with account avatar |
| **Connected but incomplete** | Amber warning: "Your account is connected but publishing isn't available yet — switch to a Business account" |
| **Token expired** | Red alert: "Reconnection required — click to re-authorize" |
| **Disconnected** | Grey: "No account connected" with reconnect button |

### Handling Reconnect / Expired Permissions
- Background job checks token health daily
- If token expires in < 7 days → in-app banner: "Your Instagram connection needs renewal"
- If expired → email notification + dashboard alert
- Reconnect = same OAuth flow, updates existing `connected_accounts` record

---

## 8. ADMIN EXPERIENCE

### Per-Client View (Client Profile Section)

Admin should see a **"Platform Connections"** card showing:

| Field | Display |
|---|---|
| Account connected | ✓ @username (Business) or ✕ Not connected |
| Account type | Business / Creator |
| Publish-ready | ✓ Ready / ⚠ Missing permissions / ✕ Not connected |
| Token health | ✓ Valid (expires May 30) / ⚠ Expiring soon / ✕ Expired |
| Last sync | "2 hours ago" |
| Permissions | Tags: `basic` `publish` `insights` |
| Actions | Disconnect / Request Reconnect (sends email to client) |

### Admin Dashboard KPI Addition
- New KPI or sub-metric: "X / Y clients publish-ready" in the dashboard
- Alert if any client's token expires within 7 days

### Bulk View
- Clients list: add "IG" badge column showing connected/not/expired
- Filter: "Show clients without connected accounts"

---

## 9. CLIENT DASHBOARD IMPACT

Keep it simple — clients don't manage API complexity.

| Element | What It Shows |
|---|---|
| **Connected Account Badge** | "@username" with platform icon, green dot if healthy |
| **Publish-Ready Status** | "Your Instagram is ready for publishing" or "Action needed: reconnect required" |
| **Latest Metrics** (Phase 3) | Followers, reach (last 28d), engagement rate — 3 compact stat cards |
| **Posts Published** | "8 posts published to Instagram this month" |
| **Action Needed Alert** | If token expired or permissions revoked: prominent banner with "Reconnect" CTA |

---

## 10. RISKS & CONSTRAINTS

### Technical Risks

| Risk | Severity | Mitigation |
|---|---|---|
| **Token expiration** (60 days) | High | Background refresh job; 7-day pre-expiry warnings; email + in-app alerts |
| **App Review rejection** | High | Prepare clear screencast, detailed use-case docs, and clean UX before submission |
| **Rate limits** (200 calls/hr, 50 containers/day) | Medium | Queue-based publishing with rate-limit-aware backoff; don't batch-publish 50 posts at once |
| **Media URL requirements** | Medium | Published media must be publicly accessible; use signed object storage URLs with long TTL |
| **Two-step publish failures** | Medium | Container creation succeeds but publish fails → need retry logic and clear error states |
| **Personal account connections** | Low | Validate account type immediately after OAuth; show clear "switch to Business account" guidance |
| **Meta API deprecations** | Low | Pin to a stable API version (v21.0+); monitor Meta changelog quarterly |

### Operational Risks

| Risk | Detail |
|---|---|
| **Client doesn't have a Business account** | Common — many small businesses use Personal. Must guide them through the switch process. |
| **Client's FB Page isn't linked to IG** | Requires client action in Instagram app settings. SWAVE can detect + guide but can't fix it. |
| **Business Verification delays** | Meta verification can take 1-14 days; plan for this in launch timeline |
| **Publishing limitations** | No support for: Stories (API limitation), DMs (separate permission), hashtag-first posts (auto-comment workaround needed) |
| **Carousel complexity** | Each item needs its own container → items must finish uploading before carousel container can be created |

### What Instagram API Does NOT Support
- Publishing Stories (only reading insights for existing stories)
- Publishing to Personal accounts
- Reading other users' follower lists
- Competitor analytics / public hashtag volume
- Editing or deleting published posts via API

---

## 11. FINAL RECOMMENDATION

### Best First Integration Target
**Instagram Business account publishing** — this is SWAVE's primary value: managing content for clients. The ability to publish directly from the content workflow is the single highest-impact feature.

### What to Build First (Pre-Launch)
1. **Phase 1: OAuth account connection** — Without this, nothing works. Build it clean with token refresh.
2. **Phase 2: Direct publishing** — The core business case. Admin approves content, clicks publish, it goes live.

### What Should Explicitly Wait
- **Phase 3 (Insights):** Post-launch priority. Currently mocked in Social Listening — replace with real data once accounts are connected.
- **Phase 4 (Webhooks):** v1.1. Useful but not gating for launch.
- **Phase 5 (Messaging):** v2.0 at earliest. High complexity, low initial demand.

### Cleanest Architecture Approach

1. **Single `connected_accounts` collection** — one record per platform per client. Don't embed in the user document.
2. **Token management as a background service** — daily check + refresh job in `server.py` alongside existing schedulers.
3. **Publishing as a queue** — don't publish inline during the API request. Create a `publish_queue` that a background worker processes. This handles rate limits, retries, and failures gracefully.
4. **Content post gets 3 new fields** — `platform_publish_status`, `platform_post_id`, `platform_error`. That's it. Don't overengineer the content model.
5. **OAuth state in the existing auth system** — the Meta OAuth callback stores tokens in `connected_accounts`, not in the user document.
6. **Fail-safe:** If an account isn't connected, publishing is simply unavailable. The content workflow works identically — it just doesn't push to a platform.

### Meta Developer App Preparation (Start Now)
1. Create Meta Developer App (type: Business)
2. Add Facebook Login + Instagram Graph API products
3. Configure OAuth redirect URIs
4. Start Business Verification process (can take 1-14 days)
5. Request `instagram_basic` + `pages_show_list` in dev mode for testing
6. Prepare App Review submission materials (screencasts, privacy policy, use-case docs)

---

## APPENDIX: API Reference Quick Links

| Resource | URL |
|---|---|
| Instagram Graph API Overview | https://developers.facebook.com/docs/instagram-api/ |
| Content Publishing Guide | https://developers.facebook.com/docs/instagram-platform/content-publishing/ |
| Permissions Reference | https://developers.facebook.com/docs/permissions/ |
| App Review Guide | https://developers.facebook.com/docs/instagram-platform/app-review/ |
| Webhooks Reference | https://developers.facebook.com/docs/instagram-platform/webhooks/ |
| Rate Limits | https://developers.facebook.com/docs/graph-api/overview/rate-limiting/ |
