# SWAVE — Full System Flow (Questionnaire → Lead → Client)

_This document is an extraction of the current implementation only. It does not propose changes._

## Source of truth used for this document

- Frontend assessment: `/app/frontend/src/pages/GrowthAssessmentPage.jsx`
- Frontend results page: `/app/frontend/src/pages/AssessmentResultsPage.jsx`
- Assessment backend: `/app/backend/routes/assessment.py`
- Leads backend: `/app/backend/routes/leads.py`
- Rate card backend: `/app/backend/routes/rate_card.py`
- Strategy calls backend: `/app/backend/routes/strategy_calls.py`
- Auth backend: `/app/backend/routes/auth.py`
- Proposals backend: `/app/backend/routes/proposals.py`
- Admin shell: `/app/frontend/src/pages/AdminDashboard.jsx`
- Admin nav config: `/app/frontend/src/config/adminConfig.js`

---

## 1) FULL QUESTIONNAIRE SYSTEM

### 1.1 Global phase order

All current lanes use the same 5-phase order.

| Step | Phase ID | Phase title shown in UI |
|---|---|---|
| 1 | `welcome` | `Welcome` |
| 2 | `business` | `Your Business` |
| 3 | `lane_focus` | `Deep Dive` |
| 4 | `growth` | `Growth Intent` |
| 5 | `contact` | `Get Results` |

Current lane IDs:

- `social`
- `build`
- `operations`

Lane-specific intro copy:

| Lane | Welcome title | Welcome description |
|---|---|---|
| `social` | `Let's Build Your Social Growth Plan` | `We'll assess your social media presence and create a plan to grow your audience and engagement.` |
| `build` | `Let's Plan Your Digital Build` | `We'll assess your website and app needs to design the right digital experience for your business.` |
| `operations` | `Let's Optimize Your Operations` | `We'll assess your systems and processes to find automation and efficiency opportunities.` |

### 1.2 Phase: `welcome`

Header/body copy:

- H1: lane title above, or fallback `Let's Build Your Growth Plan`
- Subtitle: `What are you trying to fix or improve right now?`
- Footer helper: `Takes about 3 minutes — no commitment required`

| Order | Exact question wording | Field | Input type | Required | Options |
|---|---|---|---|---|---|
| 1 | `What are you trying to fix or improve right now?` (implemented as the primary goal card grid) | `primary_goal` | Single-select card grid | Yes | `expand_online` = `Grow my social presence`; `get_customers` = `Get more leads/customers`; `increase_revenue` = `Improve conversions/sales`; `build_brand` = `Build or improve my website/app`; `automate_ops` = `Streamline my operations`; `not_sure` = `Not sure — I need guidance` |

### 1.3 Phase: `business`

This phase changes its heading/subheading by lane, but the questions stay structurally the same.

#### Phase header copy by lane

| Lane | Header | Subtext |
|---|---|---|
| `social` | `About You & Your Social Presence` | `Help us understand your business and where your social media stands today` |
| `build` | `About You & Your Digital Setup` | `Help us understand your business and your current digital foundation` |
| `operations` | `About You & Your Current Systems` | `Help us understand your business and how your operations run today` |
| no lane | `Tell Us About Your Business` | `Help us understand what you do so we can tailor our recommendations` |

#### Questions

| Order | Exact question wording | Field | Input type | Required | Options |
|---|---|---|---|---|---|
| 1 | `Business Name *` | `business_name` | Text input | Yes | Free text |
| 2 | `What type of business are you? * (Select all that apply)` | `business_type` | Multi-select card grid | Yes | `service` = `Service Business`; `ecommerce` = `E-commerce`; `local` = `Local Business`; `creator` = `Creator/Influencer`; `startup` = `Startup`; `agency` = `Agency`; `other` = `Other` |
| 3 | `What stage is your business? *` | `business_stage` | Single-select card grid | Yes | `idea` = `Just an idea`; `launching` = `Launching soon`; `new` = `New business`; `established` = `Established`; `scaling` = `Ready to scale` |
| 4 | `Which best describes your current situation? *` | `current_state` | Single-select stacked cards | Yes | Lane-specific; see below |
| 5 | `Location (City/Parish)` | `location` | Text input | No | Free text |

#### `current_state` options by lane

| Lane | Options |
|---|---|
| `social` | `posting_low_engagement` = `I post consistently but see low engagement`; `posting_no_plan` = `I post occasionally with no real plan`; `rarely_post` = `I rarely post on social media`; `no_presence` = `I don't have any social presence yet` |
| `build` | `site_no_convert` = `I have a website but it doesn't convert visitors`; `site_outdated` = `I have something basic but outdated`; `no_site` = `I don't have a proper website or app yet`; `need_rebuild` = `I need a full digital rebuild` |
| `operations` | `disorganized_manual` = `Things are disorganized and mostly manual`; `systems_disconnected` = `I have some systems but they don't connect`; `no_systems` = `I don't have structured systems yet`; `scaling_bottleneck` = `My current setup can't handle more growth` |
| no lane fallback | `early_stage` = `I'm just getting started — need direction`; `some_pieces` = `I have some pieces in place but gaps remain`; `needs_improvement` = `Things are running, but underperforming`; `ready_to_scale` = `I'm ready to level up and invest in growth` |

### 1.4 Phase: `lane_focus`

Phase heading/subheading depends entirely on lane.

| Lane | Phase heading | Phase subheading |
|---|---|---|
| `social` | `Your Social Media Presence` | `Tell us how your social media is working right now.` |
| `build` | `Your Website / App` | `Tell us what you need your website or app to do for the business.` |
| `operations` | `Your Systems & Workflow` | `Tell us where your workflow is slowing the business down.` |

#### A. Social lane questions

| Order | Exact question wording | Field | Input type | Required | Options |
|---|---|---|---|---|---|
| 1 | `What platforms are you currently active on? * (Select all)` | `social_platforms` | Multi-select card grid | Yes | `instagram`, `facebook`, `tiktok`, `linkedin`, `whatsapp`, `none` |
| 2 | `How often are you posting right now? *` | `posting_frequency` | Single-select stacked cards | Yes | `daily` = `Daily`; `multiple_weekly` = `A few times a week`; `weekly` = `About once a week`; `monthly` = `Rarely`; `never` = `Not at all` |
| 3 | `What’s your biggest struggle with social media? *` | `social_struggle` | Single-select stacked cards | Yes | `no_strategy` = `Creating content`; `no_time` = `Staying consistent`; `low_engagement` = `Getting engagement`; `no_growth` = `Growing followers`; `wrong_audience` = `Turning followers into customers` |
| 4 | `Do you currently have a content strategy?` | `content_strategy_status` | Single-select stacked cards | No | `structured` = `Yes — working well`; `basic` = `Yes — but it is not working`; `some_planning` = `Some planning, but inconsistent`; `none` = `No` |
| 5 | `What type of content do you mostly create? (Select all that apply)` | `content_types` | Multi-select card grid | No | `photos` = `Photos`; `reels` = `Reels`; `stories` = `Promotional`; `carousels` = `Educational`; `not_sure` = `None` |

#### B. Build lane questions

| Order | Exact question wording | Field | Input type | Required | Options |
|---|---|---|---|---|---|
| 1 | `What best describes your current situation? *` | `build_situation` | Single-select stacked cards | Yes | `no_site` = `I don't have a website yet`; `improve` = `I have a site but it needs improvement`; `rebuild` = `I need a full rebuild from scratch`; `app` = `I want to build an app (mobile or web)` |
| 2 | `What is the main goal of your website/app? *` | `build_goal` | Single-select stacked cards | Yes | `sell_online` = `Sell online`; `generate_leads` = `Generate leads / bookings`; `get_found` = `Showcase my business professionally`; `build_platform` = `Build a platform or custom experience` |
| 3 | `Do you already have branding/assets ready? *` | `branding_readiness` | Single-select stacked cards | Yes | `nothing` = `I have nothing — no logo or branding`; `basic_logo` = `I have a logo but no full brand identity`; `partial` = `I have branding but it needs a refresh`; `strong` = `I have strong, consistent branding` |
| 4 | `What features do you need? (Select all that apply)` | `build_features` | Multi-select card grid | No | `booking`, `ecommerce`, `portfolio`, `blog`, `crm`, `payments`, `membership` |
| 5 | `How soon do you want this completed?` | `timeline` | Single-select card grid | Conditionally surfaced earlier in build UX | `asap` = `ASAP - Need this yesterday`; `month` = `Within 1 month`; `quarter` = `Within 3 months`; `exploring` = `Just exploring options` |

#### C. Operations lane questions

| Order | Exact question wording | Field | Input type | Required | Options |
|---|---|---|---|---|---|
| 1 | `What are you currently managing manually? * (Select all)` | `ops_manual_tasks` | Multi-select card grid | Yes | `invoicing`, `scheduling`, `follow_ups`, `social_posting`, `reporting`, `inventory` |
| 2 | `What tools are you currently using? (Select all)` | `ops_tools` | Multi-select card grid | No | `spreadsheets`, `whatsapp`, `paper`, `basic_software`, `crm`, `nothing` |
| 3 | `Where are you losing the most time? *` | `ops_time_drain` | Single-select stacked cards | Yes | `manual_data`, `chasing_payments`, `client_comms`, `scheduling_chaos`, `reporting` |
| 4 | `Do you currently have any automation set up?` | `ops_automation_status` | Single-select stacked cards | No | `none` = `No automation set up yet`; `minimal` = `A few small pieces are automated`; `some` = `Some automation exists, but it is disconnected`; `good` = `Yes — most of the basics are automated` |
| 5 | `What would success look like for you?` | `ops_desired_outcome` | Single-select stacked cards | No | `save_time`, `reduce_errors`, `scale_capacity`, `better_visibility`, `professional` |

### 1.5 Phase: `growth`

Phase title/subtitle:

- `Your Growth Investment`
- `Help us understand your budget and how you think about investment.`

| Order | Exact question wording | Field | Input type | Required | Options |
|---|---|---|---|---|---|
| 1 | `What's your monthly budget for growth services? *` | `budget_range` | Single-select stacked cards | Yes | `under_500` = `Under EC$500/month`; `500_1500` = `EC$500 - EC$1,500/month`; `1500_3000` = `EC$1,500 - EC$3,000/month`; `over_3000` = `EC$3,000+/month`; `flexible` = `Flexible for right solution` |
| 2 | `What's your investment mindset? *` | `investment_mindset` | Single-select stacked cards | Yes | `cheapest` = `Need the most affordable option`; `value` = `Want good value for money`; `results` = `Focused on results, willing to invest`; `premium` = `Want the best, price is secondary` |
| 3 | `When do you want to get started? *` | `timeline` | Single-select card grid | Yes, but only shown in `growth` when lane is not `build` or the build lane did not already capture it | `asap` = `ASAP - Need this yesterday`; `month` = `Within 1 month`; `quarter` = `Within 3 months`; `exploring` = `Just exploring options` |
| 4 | `Are you the decision maker for this investment?` | `decision_maker` | Single-select card grid | No | `yes` = `Yes, I decide`; `partner` = `Need to discuss with partner`; `team` = `Team decision` |
| 5 | `Beyond this, what else would you like help improving? (Select all that apply)` | `additional_interests` | Multi-select card grid | No | `social_media_growth`; `website_online_presence`; `automations_systems`; `branding_content`; `lead_gen_ads`; `not_sure` |

### 1.6 Phase: `contact`

Phase title/subtitle:

- `Almost Done!`
- `Enter your details to get your personalized growth plan`

| Order | Exact question wording | Field | Input type | Required | Options |
|---|---|---|---|---|---|
| 1 | `Your Name *` | `contact_name` | Text input | Yes | Free text |
| 2 | `Email Address *` | `email` | Email input | Yes | Free text |
| 3 | `Phone Number` | `phone` | Tel input | No | Free text |
| 4 | `Preferred contact method` | `preferred_contact` | Single-select card row | No | `email`, `phone`, `whatsapp` |
| 5 | `Anything else we should know?` | `notes` | Textarea | No | Free text |

### 1.7 Required vs optional logic

Current phase-gating logic (`canProceed()`):

- `welcome`: requires `primary_goal`
- `business`: requires `business_name`, at least one `business_type`, `business_stage`, `current_state`
- `lane_focus`:
  - `social`: requires `social_platforms`, `posting_frequency`, `social_struggle`
  - `build`: requires `build_situation`, `build_goal`, `branding_readiness`
  - `operations`: requires `ops_manual_tasks`, `ops_time_drain`
- `growth`: requires `budget_range`, `investment_mindset`, `timeline`
- `contact`: requires `contact_name`, `email`

### 1.8 Conditional logic and hidden/computed fields

#### Conditional logic actually in use

- Lane is **not chosen inside the form**; it comes from `location.state?.lane`.
- `lane_focus` content branches completely by lane.
- `business.current_state` options branch by lane.
- Business and lane intro copy branch by lane.
- In the `build` lane, the same `timeline` field is asked earlier inside `lane_focus`; the `growth` phase only re-renders it if it has not already been answered.
- If no lane exists, the `lane_focus` phase shows only: `Please go back and select a lane to continue.`

#### Hidden/computed fields actually in use

These are not directly asked in the current UI, but they exist in state/schema and/or are computed on submit:

| Field | Current behavior |
|---|---|
| `lane` | Computed from navigation state and attached before submit |
| `service_tags` | Computed by `computeServiceTags(data)` before submit |
| `challenges` | Legacy scoring field; populated indirectly from lane-specific mappings |
| `website_status` | Derived from `build_situation` in build lane submit mapping |
| `website_needs` | Derived from `build_features` in build lane submit mapping |
| `app_interest` | Forced to `ready` when `build_situation === 'app'` |
| `wants_automation` | Derived from `ops_manual_tasks` in operations lane submit mapping |
| `additional_interests` | Explicit UI field, but also reused later to add extra service tags on results page |
| `team_size`, `secondary_goals`, `content_help_needed`, `app_features`, `relies_on_bookings`, `current_booking_method`, `build_timeline` | Present in state/schema. `build_timeline` is no longer rendered in the live UI; the build lane now writes directly into `timeline` earlier in the flow. |

---

## 2) QUESTION → DATA → SYSTEM MAPPING

### 2.1 Global storage rule

Every submitted answer is stored inside:

- `assessment_results.submission.<field>`

Some values are also mirrored to top-level `assessment_results` fields, and some are copied into `leads` only when the user triggers lead creation.

### 2.2 Per-question mapping table

| Question / field | Stored in `assessment_results` | Stored in `leads` | Transformations / downstream use |
|---|---|---|---|
| `primary_goal` | `submission.primary_goal` | Not directly copied by `create_lead`; available through linked assessment and lead enrichment | Used by `determine_tier()`, `computeServiceTags()`, `generateSituationSummary()`. Refreshed UI labels are business-facing, but values stay legacy-compatible (`expand_online`, `get_customers`, `increase_revenue`, `build_brand`, `automate_ops`, `not_sure`). |
| `business_name` | Top-level `business_name` + `submission.business_name` | `leads.business_name` | Used in results hero, emails, lead records, user creation |
| `business_type` | `submission.business_type` | `leads.business_type` gets first entry only (`primary_business_type`) | Used in auth onboarding seed and personalization |
| `business_stage` | `submission.business_stage` | Not directly copied on create-lead; available via linked assessment and lead enrichment | Used by readiness scoring and tier determination |
| `current_state` | Top-level `current_state` + `submission.current_state` | `leads.current_state` | Used by `computeServiceTags()` and `generateSituationSummary()` |
| `location` | `submission.location` | Not copied to lead | Stored only in assessment submission currently |
| `social_platforms` | `submission.social_platforms`; also top-level `social_media.platforms` | Not copied to lead | Used for social display and onboarding seed social account placeholders |
| `posting_frequency` | `submission.posting_frequency` | Not copied to lead | Used by `computeServiceTags()`. Refreshed labels map to the same stored values (`daily`, `multiple_weekly`, `weekly`, `monthly`, `never`). |
| `social_struggle` | `submission.social_struggle` | Not copied to lead | Mapped to legacy `challenges`; also used by `computeServiceTags()`. Refreshed labels still write the same values (`no_strategy`, `no_time`, `low_engagement`, `no_growth`, `wrong_audience`). |
| `content_strategy_status` | `submission.content_strategy_status` | Not copied to lead | Used by `computeServiceTags()`. Refreshed copy still writes `structured`, `basic`, `some_planning`, `none`. |
| `content_types` | `submission.content_types` | Not copied to lead | Used by `computeServiceTags()`. Refreshed labels map to existing values (`photos`, `reels`, `stories`, `carousels`, `not_sure`). |
| `build_situation` | `submission.build_situation` | Not copied to lead | Mapped to `website_status`; may force `app_interest = ready`; used by `computeServiceTags()` |
| `build_goal` | `submission.build_goal` | Not copied to lead | Mapped to legacy `challenges`; used by `computeServiceTags()`. Refreshed wording still writes legacy-compatible values (`sell_online`, `generate_leads`, `get_found`, `build_platform`). |
| `branding_readiness` | `submission.branding_readiness` | Not copied to lead | Used by `computeServiceTags()` |
| `build_features` | `submission.build_features` | Not copied to lead | Mapped to `website_needs`; influences `computeServiceTags()` |
| `ops_manual_tasks` | `submission.ops_manual_tasks` | Not copied to lead | Mapped to `wants_automation`; used by `computeServiceTags()` |
| `ops_tools` | `submission.ops_tools` | Not copied to lead | Stored only in assessment submission currently |
| `ops_time_drain` | `submission.ops_time_drain` | Not copied to lead | Mapped to legacy `challenges`; used by `computeServiceTags()` |
| `ops_automation_status` | `submission.ops_automation_status` | Not copied to lead | Used by `computeServiceTags()` |
| `ops_desired_outcome` | `submission.ops_desired_outcome` | Not copied to lead | Stored only in assessment submission currently |
| `budget_range` | `submission.budget_range` | `leads` enriched from assessment submission; not explicitly copied in create-lead | Used by `determine_tier()`, lead scoring, `isHighIntent()` |
| `investment_mindset` | `submission.investment_mindset` | `leads` enriched from assessment submission; not explicitly copied in create-lead | Used by readiness scoring, tiering, lead scoring, `isHighIntent()` |
| `timeline` | `submission.timeline` | `leads` enriched from assessment submission; not explicitly copied in create-lead | Used by readiness scoring and lead scoring. In the refreshed UI it is captured in build `lane_focus` first, or in `growth` for other lanes / fallback cases. |
| `decision_maker` | `submission.decision_maker` | Not copied to lead | Used by readiness scoring and `isHighIntent()` |
| `additional_interests` | Top-level `additional_interests` + `submission.additional_interests` | `leads.additional_interests` | Used by results-page extra services and additional improvements section |
| `contact_name` | Top-level `contact_name` + `submission.contact_name` | `leads.contact_name` | Used in results hero, emails, lead record, user creation |
| `email` | Top-level `email` + `submission.email` | `leads.email` | Key linkage across assessment, leads, auth, proposals, strategy calls |
| `phone` | Top-level `phone` + `submission.phone` | `leads.phone` | Used in calls, users, lead detail |
| `preferred_contact` | Top-level `preferred_contact` + `submission.preferred_contact` | Not copied to lead | Stored in assessment only currently |
| `notes` | `submission.notes` | Not copied to lead on create-lead | Stored in assessment only currently |

### 2.3 Computed/derived data mapping

| Derived field | Stored in `assessment_results` | Stored in `leads` | How created / used |
|---|---|---|---|
| `lane` | Top-level `lane` + `submission.lane` | `leads.lane` | Injected from router state before submit |
| `service_tags` | Top-level `service_tags` + `submission.service_tags` | `leads.service_tags` | Computed on frontend before submit; drives results + rate card matching |
| `challenges` | `submission.challenges` | Not copied directly | Populated from lane-specific mapping for legacy scoring/insights |
| `website_status` | `submission.website_status` | Not copied directly | Derived from build lane to support package logic |
| `website_needs` | `submission.website_needs` | Not copied directly | Derived from build features |
| `app_interest` | `submission.app_interest` | Not copied directly | May be forced to `ready` in build lane |
| `wants_automation` | `submission.wants_automation` | Not copied directly | Derived from ops tasks; used in tier determination |
| `recommended_tier` | Top-level `recommended_tier` | `leads.recommended_tier` | Calculated in backend `determine_tier()` |
| `readiness_score` | Top-level `readiness_score` | `leads.readiness_score` | Calculated in backend `calculate_readiness_score()` |

---

## 3) SCORING + INTELLIGENCE LAYER

### 3.1 Assessment readiness score (`assessment_results.readiness_score`)

Backend function: `calculate_readiness_score()` in `assessment.py`

Base score starts at `50`.

| Input | Mapping |
|---|---|
| `business_stage` | `idea -10`, `launching +5`, `new +10`, `established +20`, `scaling +30` |
| `investment_mindset` | `cheapest -5`, `value +10`, `results +20`, `premium +25` |
| `timeline` | `asap +15`, `month +10`, `quarter +5`, `exploring -5` |
| `decision_maker` | `yes +10`, `partner +5`, `team +0` |
| `challenges` | `min(len(challenges), 5) * 3` |

Final score is clamped to `0-100`.

### 3.2 Tier determination (`assessment_results.recommended_tier`)

Backend function: `determine_tier()`

| Input | Mapping |
|---|---|
| `budget_range` | `under_500 0`, `500_1500 2`, `1500_3000 4`, `over_3000 5`, `flexible 3` |
| `business_stage` | `idea 0`, `launching 1`, `new 2`, `established 3`, `scaling 4` |
| `primary_goal` | `get_customers 2`, `build_brand 2`, `automate_ops 3`, `increase_revenue 3`, `expand_online 2`, `launch_properly 1`, fallback `1` |
| `investment_mindset` | `cheapest 0`, `value 1`, `results 2`, `premium 3` |
| `wants_automation` length | `>=4 => +2`, `>=2 => +1` |

Tier thresholds:

- score `<= 5` → `starter`
- score `<= 10` → `growth`
- score `> 10` → `scale`

### 3.3 Lead score (`leads.lead_score` in enrichment)

Lead score formula exposed to admin:

`Budget (0-3) + Timeline (0-3) + Mindset (0-2) + Service Fit (0-2)`

Bands:

- `high`: `7-10`
- `medium`: `4-6`
- `low`: `0-3`

### 3.4 Service tag generation (`service_tags`)

Frontend function: `computeServiceTags(data)`

#### Direct mapping rules

| Condition | Tag(s) added |
|---|---|
| `posting_frequency in ['never', 'monthly']` | `social_management` |
| `content_help_needed === true` | `content_creation` |
| `website_status in ['none', 'outdated']` | `website_build` |
| `website_status === 'basic'` | `conversion_optimization` |
| `app_interest in ['considering', 'ready']` | `app_development` |
| `challenges` contains `no_social` | `social_management` |
| `challenges` contains `no_website` or `poor_brand` | `website_build` |
| `challenges` contains `no_leads` | `conversion_optimization` |
| `challenges` contains `manual_bookings`, `time_wasted`, `no_followup`, or `cant_scale` | `automation_setup` |
| `wants_automation.length >= 2` | `automation_setup` |
| `primary_goal in ['expand_online', 'build_brand']` | `social_management` |
| `primary_goal === 'increase_revenue'` | `conversion_optimization` |
| `primary_goal === 'automate_ops'` | `automation_setup` |
| `current_state` is social underperformance state | `social_management` |
| `current_state === 'site_no_convert'` | `conversion_optimization` |
| `current_state in ['site_outdated', 'no_site', 'need_rebuild']` | `website_build` |
| `current_state` is operations inefficiency state | `automation_setup` |

#### Lane-specific tag rules

| Lane answer | Tag(s) added |
|---|---|
| `social_struggle in ['low_engagement', 'no_strategy', 'no_time', 'no_growth']` | `social_management` |
| `content_strategy_status in ['none', 'basic']` | `content_creation` |
| `content_types` contains `reels` or `long_video` | `content_creation` |
| `build_situation in ['no_site', 'rebuild']` | `website_build` |
| `build_situation === 'improve'` | `conversion_optimization` |
| `build_situation === 'app'` | `app_development` |
| `branding_readiness in ['nothing', 'basic_logo']` | `brand_strategy` |
| `build_features` contains `ecommerce` | `conversion_optimization` |
| `build_features` contains `booking` | `automation_setup` |
| `build_goal in ['generate_leads', 'sell_online']` | `conversion_optimization` |
| `ops_manual_tasks.length >= 2` | `automation_setup` |
| `ops_automation_status in ['none', 'minimal']` | `automation_setup` |
| `ops_time_drain in ['manual_data', 'chasing_payments', 'scheduling_chaos']` | `automation_setup` |

Final tag set is deduplicated by `Set` and returned as an array.

### 3.5 Lane-specific legacy answer → `challenges` mappings

These mappings happen in `handleSubmit()` before the payload is sent.

#### Social lane

| Source | Mapped `challenges` value |
|---|---|
| `low_engagement` | `no_social` |
| `no_strategy` | `no_social` |
| `no_time` | `time_wasted` |
| `wrong_audience` | `no_leads` |
| `no_growth` | `no_social` |

#### Build lane

| Source | Derived field |
|---|---|
| `build_situation: no_site` | `website_status = none` |
| `build_situation: improve` | `website_status = basic` |
| `build_situation: rebuild` | `website_status = outdated` |
| `build_situation: app` | `website_status = modern` |
| `build_features` except `booking`, `membership` | copied into `website_needs` |
| `build_situation: app` | `app_interest = ready` |
| `build_goal: get_found` | append challenge `no_website` |
| `build_goal: generate_leads` | append challenge `no_leads` |
| `build_goal: sell_online` | append challenge `no_leads` |
| `timeline` | captured directly in build `lane_focus`; legacy `build_timeline` fallback still exists in submit mapping, but the live UI no longer writes to it |

#### Operations lane

| Source | Derived field |
|---|---|
| `ops_manual_tasks` | copied into `wants_automation` |
| `ops_time_drain: manual_data` | append challenge `time_wasted` |
| `ops_time_drain: chasing_payments` | append challenge `manual_bookings` |
| `ops_time_drain: client_comms` | append challenge `no_followup` |
| `ops_time_drain: scheduling_chaos` | append challenge `manual_bookings` |
| `ops_time_drain: reporting` | append challenge `time_wasted` |

### 3.6 Additional interests → extra service matching

Results page mapping `INTEREST_TO_TAGS`:

| `additional_interests` value | Extra tags added for recommendation matching |
|---|---|
| `social_media_growth` | `social_management`, `content_creation` |
| `website_online_presence` | `website_build`, `conversion_optimization` |
| `automations_systems` | `automation_setup` |
| `branding_content` | `brand_strategy`, `content_creation` |
| `lead_gen_ads` | `paid_advertising`, `conversion_optimization` |
| `not_sure` | none |

This mapping affects:

- the assessment-side priority engine when computing `secondary_service_tags`
- which follow-on services appear in `Also Worth Improving Next`

---

## 4) RESULTS PAGE ENGINE (CRITICAL)

### 4.1 Data load

The results page loads two things:

- `GET /api/assessment/result/{resultId}`
- `GET /api/rate-card/`

It then derives its display state from:

- `result`
- `result.submission`
- `result.service_tags`
- `result.additional_interests`
- public rate-card `services`

### 4.2 Section-by-section build logic

| Section | Data source | Exact build logic | Template / map used | Lane-specific behavior |
|---|---|---|---|---|
| `Your Current Situation` | `result.current_state`, `result.submission.primary_goal`, `result.business_name`, `result.submission.business_type` | `generateSituationSummary(result)` builds one sentence | `STATE_LABELS`, `GOAL_LABELS` | No different sentence template by lane; lane only affects the labels available from earlier answers |
| `Main Solution` | `result.primary_service_tag`, `result.requires_strategy_call`, `/api/rate-card/`, `result.current_state`, `result.submission.primary_goal` | builds the primary recommendation from `primary_service_tag`, filters rate-card services by `service.service_tag`, shows up to 3 options, and renders a short reason using the current-state/goal summary + `TAG_PROBLEMS` | `TAG_LABELS`, `TAG_PROBLEMS`, `STATE_LABELS`, `GOAL_LABELS`, `getServicesForTag()`, `buildPrimaryReason()` | Yes — lane still influences the underlying tag priority that produced `primary_service_tag` |
| `Also Worth Improving Next` | `result.secondary_service_tags`, `/api/rate-card/` | maps up to 2 secondary tags, picks the first matching classified rate-card service under each tag, and shows them as follow-on improvements | `TAG_LABELS`, `TAG_PROBLEMS.action`, `getServicesForTag()` | Indirectly yes, because lane priority influences which secondary tags were computed |
| `Expected Outcomes` | `result.primary_service_tag`, `result.secondary_service_tags` | `generateOutcomes([primary, ...secondary], lane)` sorts tags by lane priority and maps to outcome text, first 4 only | `TAG_OUTCOMES`, `LANE_TAG_PRIORITY` | Yes — lane changes order |
| `Next Steps` | `result`, `/api/rate-card/` | renders CTA cards and binds handlers. CTA presentation is now driven by `result.requires_strategy_call` (or, if missing, the primary services' metadata) instead of a separate high-intent scoring helper | `handleEmailPlan`, `handleBookCall`, `handleStartNow`, `RequestProposalButton`, `primaryNeedsStrategyCall()` | Yes — strategic/call-required results emphasize `Book Strategy Call`; quick-win/project results emphasize `Start Now / Request Proposal` |

### 4.3 Main Solution / Secondary Suggestion card rendering logic

For each rendered service option card:

- icon comes from `SERVICE_ICONS[service.id]`, then `SERVICE_ICONS[service.service_tag]`, then `SERVICE_ICONS[service.category]`
- the primary section shows:
  - a `primary_service_tag` badge
  - a `Strategy call required` or `Can start without a call` badge
  - up to 3 rate-card options under the primary tag
- option cards show:
  - `service_type` badge (`strategic`, `project`, `quick_win`)
  - `Setup: EC$...` if `setup_cost > 0`
  - `Monthly: EC$.../mo` if `monthly_cost > 0`
  - `Included` badge if both are `0`
  - up to 4 `features` chips
- the secondary section shows one compact summary card per secondary tag, using the first matching rate-card service as the visible example

### 4.4 CTA logic on the live results page

Current implementation:

1. determine `requiresCall` from `result.requires_strategy_call`
2. if that field is missing, fall back to `primaryNeedsStrategyCall(result, primaryServices)`
3. `primaryNeedsStrategyCall()` returns `true` only if all primary services still require a strategy call

Displayed CTA behavior:

- if `requiresCall === true`
  - primary CTA is `Book Strategy Call`
  - `Request Proposal` is also shown
  - `Start Now` is not the primary path on the results page
- if `requiresCall === false`
  - primary CTA is `Start Now`
  - `Request Proposal` is also shown
  - `Book Strategy Call` becomes an optional lower-emphasis action

---

## 5) RATE CARD INTEGRATION

### 5.1 Current public rate-card endpoint used by the results page

- `GET /api/rate-card/`

This returns the master rate-card document with:

- `services`
- `tiers`
- `upgrade_pricing`
- `currency`

### 5.2 How services are selected from recommendations

The results page **does not** use bundles directly for display.

It uses this flow:

1. take `result.primary_service_tag` for the `Main Solution` section
2. take `result.secondary_service_tags` for the `Also Worth Improving Next` section
3. load classified services from `/api/rate-card/`
4. filter by `service.service_tag === <tag>` with `active !== false`
5. sort services by `service_type` and price for display (`quick_win` → `project` → `strategic`)
6. render up to 3 options for the primary tag and 1 representative option per secondary tag

### 5.3 Rate-card classification used by the results page

| Field on each rate-card service | Purpose |
|---|---|
| `service_tag` | Groups a service under the recommendation tag used by the results page (`social_management`, `website_build`, `brand_strategy`, etc.) |
| `service_type` | Controls the presentation order and positioning (`strategic`, `project`, `quick_win`) |
| `requires_strategy_call` | Drives whether the live results page emphasizes `Book Strategy Call` or allows `Start Now / Request Proposal` without forcing a call |

Representative classified services currently used by the results page include:

| service_tag | Example services |
|---|---|
| `social_management` | `social_starter`, `social_growth`, `social_premium`, `social_management` |
| `content_creation` | `content_creation`, `video_reels` |
| `website_build` | `website_rapid`, `website_growth`, `website_premium` |
| `conversion_optimization` | `landing_page`, `website_growth`, `website_premium`, `analytics_advanced` |
| `app_development` | `app_lite`, `app_growth` |
| `automation_setup` | `ops_automation`, `ops_admin_support`, `ops_process_cleanup` |
| `paid_advertising` | `paid_ads_setup`, `paid_ads_management` |
| `brand_strategy` | `brand_logo`, `brand_full` |

### 5.4 Bundles vs individual services

Current behavior:

- **Assessment backend** still uses a separate pricing config (`get_pricing_config()`) for tier/package recommendations and investment totals.
- **Results page UI** now displays **classified rate-card service items** grouped under the computed primary and secondary recommendation tags.
- **Rate-card bundles / tiers** from `/api/rate-card/tiers` are **not currently rendered in the results page**.
- The live UI no longer uses the old generic `Recommended Services` / `What You May Also Want to Improve` layout; it uses `Main Solution` and `Also Worth Improving Next` built from the classified service catalog.

### 5.5 Email-plan rate-card mapping is different

`POST /api/assessment/result/{id}/email-estimate` uses a narrower backend mapping:

| Tag | Email mapping IDs |
|---|---|
| `social_management` | `social_starter`, `social_growth` |
| `content_creation` | `content_creation` |
| `website_build` | `website_rapid`, `website_growth` |
| `conversion_optimization` | `website_growth` |
| `app_development` | `app_lite` |
| `automation_setup` | `ops_automation` |
| `paid_advertising` | `paid_ads_setup`, `paid_ads_management` |
| `brand_strategy` | `brand_logo`, `brand_full` |

---

## 6) EMAIL SYSTEM (FULL FLOW)

### 6.1 Email types currently in the Questionnaire → Lead → Client path

| Email type | Trigger | Endpoint / code path | Data source | Template summary |
|---|---|---|---|---|
| Assessment plan email | User clicks `Get This Plan by Email` | `POST /api/assessment/result/{result_id}/email-estimate` | `assessment_results`, `db.rate_card` | Lane label, recommended services, pricing, link back to results page |
| Strategy call confirmation | Strategy call scheduled | `POST /api/strategy-calls/schedule` | `assessment_results`, schedule request | Date/time card + “What to expect” list |
| Strategy call 24h reminder | Reminder scheduler or manual send | `call_reminders` + `send_call_reminder(call_id, '24h')` | `strategy_calls` | Reminder email saying call is in 24 hours |
| Strategy call 1h reminder | Reminder scheduler or manual send | `call_reminders` + `send_call_reminder(call_id, '1h')` | `strategy_calls` | Reminder email saying call is in 1 hour |
| Strategy approved onboarding/payment email | Admin sets outcome `approved` | `POST /api/strategy-calls/{call_id}/outcome` | `strategy_calls`, linked `assessment_results`, generated invoice | Payment link + onboarding instructions |
| Strategy follow-up email | Admin sets outcome `follow_up` | `POST /api/strategy-calls/{call_id}/outcome` | `strategy_calls` | Reschedule/follow-up link |
| Strategy not-interested email | Admin sets outcome `not_interested` | `POST /api/strategy-calls/{call_id}/outcome` | `strategy_calls` | Thank-you + alternative options |
| Self-registration welcome email | Register from Start Now | `POST /api/auth/register` background task | auth registration payload | Welcome + login details using the password the user chose |
| Admin-created client welcome email | Admin creates client manually | `POST /api/admin/clients/create` | admin client payload | Welcome + temporary password + login button |
| Lead conversion welcome email | Admin converts lead | `POST /api/admin/leads/{lead_id}/convert` | lead + temp password | Welcome + temporary password |
| Proposal request confirmation | User submits proposal request | `POST /api/proposals/request` | proposal form data | Acknowledgement + request summary |
| Proposal admin alert email | Proposal submitted | `POST /api/proposals/request` | proposal form data | Business/contact/description + admin link |

### 6.2 Assessment plan email flow

Trigger chain:

1. user clicks CTA on results page
2. frontend calls `POST /api/assessment/result/{result_id}/email-estimate`
3. backend loads `assessment_results`
4. backend requires `result.email`
5. backend loads `db.rate_card` master document
6. backend maps `service_tags` to rate-card service IDs via `tag_to_rc`
7. backend renders HTML and sends via Resend
8. backend writes `email_logs`

`email_logs` document written:

- `id`
- `type = "assessment_estimate_email"`
- `result_id`
- `email`
- `tier`
- `sent_at`

### 6.3 Booking confirmation + reminder scheduling

When `POST /api/strategy-calls/schedule` succeeds:

- `strategy_calls` row is inserted
- `assessment_results` is updated with:
  - `strategy_call_scheduled = true`
  - `strategy_call_id = <call_id>`
- confirmation email is sent immediately
- reminder records are inserted into `call_reminders` for:
  - `24h`
  - `1h`

Reminder insert conditions:

- reminder time is calculated by parsing `date + time_slot`
- only inserted if reminder time is in the future

### 6.4 Lead/client emails and what data they include

| Flow | Key data included |
|---|---|
| Self-registration welcome | business name, chosen password, tier |
| Admin-created client welcome | business name, email, temp password, tier, login link |
| Lead conversion welcome | contact name, email, temp password |
| Approved strategy call email | business name, payment link, onboarding next steps |
| Follow-up strategy email | business name, reschedule link |
| Not-interested email | business name, services link, callback link |

---

## 7) STRATEGY CALL SYSTEM

### 7.1 How booking works from the results page

Current results-page behavior:

- CTA handler: `handleBookCall()`
- It **does not call the backend directly**.
- It navigates to `/book-call` with router state:
  - `assessmentId`
  - full `result`
  - `flowType = 'strategy_call'`

Canonical backend booking endpoint:

- `POST /api/strategy-calls/schedule`

Assessment wrapper endpoint also exists:

- `POST /api/assessment/result/{result_id}/schedule-call`

That wrapper just converts the payload and delegates to `schedule_strategy_call()`.

### 7.2 What is stored in `strategy_calls`

On schedule, the backend stores:

- `id`
- `assessment_id`
- `email`
- `name`
- `phone`
- `business_name`
- `date`
- `time_slot`
- `notes`
- `status = 'scheduled'`
- `outcome = None`
- `outcome_notes = None`
- `recommended_tier`
- `recommended_services` (pulled from assessment, if present)
- `readiness_score`
- `created_at`
- `updated_at`
- `confirmation_sent`
- `reminder_24h_sent`
- `reminder_1h_sent`

### 7.3 What is stored in `call_reminders`

Each reminder record stores:

- `id`
- `call_id`
- `reminder_type` (`24h` or `1h`)
- `scheduled_for`
- `sent`
- `created_at`

### 7.4 `bookings` collection status

Current state:

- Admin dashboard still fetches `GET /api/admin/bookings`
- That endpoint reads from legacy `db.bookings`
- The current strategy-call flow writes to `db.strategy_calls`, **not** `db.bookings`

### 7.5 How admin sees calls

Backend endpoints that expose strategy calls:

- `GET /api/strategy-calls/`
- `GET /api/strategy-calls/{call_id}`
- `POST /api/strategy-calls/{call_id}/outcome`
- `POST /api/strategy-calls/{call_id}/send-reminder`

Current admin dashboard wiring:

- loads `/api/admin/bookings` (legacy bookings)
- there is **no dedicated current admin section wired to `strategy_calls` in `AdminDashboard.jsx`**
- lead detail view **does** surface `strategy_calls` for a specific lead via `/api/admin/leads/{lead_id}`

### 7.6 Outcome flows

#### Outcome: `approved`

`POST /api/strategy-calls/{call_id}/outcome`

What happens:

1. call marked `status = completed`
2. `outcome = approved`
3. `approved_services` stored from request
4. linked assessment is loaded
5. invoice is auto-created in `db.invoices`
6. payment link is built as `{FRONTEND_URL}/pay/{invoice_id}`
7. onboarding/payment email is sent
8. admin notification is created

#### Outcome: `follow_up`

What happens:

1. call marked completed
2. `follow_up_link` saved as `{FRONTEND_URL}/book-call?assessment=...&followup=true`
3. optional `follow_up_date` stored
4. follow-up email sent
5. admin reminder notification created

#### Outcome: `not_interested`

What happens:

1. call marked completed
2. thank-you/alternative-options email sent
3. no invoice/user creation happens here

---

## 8) LEAD CREATION SYSTEM

### 8.1 When a lead is created

A lead is **not** created on assessment submit.

Lead creation from this funnel currently happens when:

- user clicks `Start Now` on a no-call / quick-win style result and frontend calls `POST /api/assessment/result/{result_id}/create-lead`
- user schedules a strategy call through `POST /api/assessment/result/{result_id}/schedule-call` for a call-required result; the assessment wrapper creates/refreshes the lead before delegating to the strategy-call scheduler

Other non-assessment lead sources that also exist:

- admin manual lead creation: `POST /api/admin/leads`

### 8.2 Step-by-step: assessment result → lead

Flow:

1. assessment result already exists in `assessment_results`
2. user clicks `Start Now`
3. frontend calls `POST /api/assessment/result/{result_id}/create-lead`
4. backend loads the assessment result
5. backend checks `db.users` by email
6. if user exists, returns `status = exists`
7. otherwise checks `db.leads` by email
8. if lead exists, refreshes key assessment-linked fields including:
   - `assessment_result_id`
   - `service_tags`
   - `additional_interests`
   - `primary_intent`
   - `primary_service_tag`
   - `secondary_service_tags`
   - `requires_strategy_call`
   - `recommended_tier`
   - `readiness_score`
   - `updated_at`
9. if no lead exists, creates a new lead document
10. creates admin notification about the new lead

### 8.3 Exact data stored in the lead on assessment-driven creation

Lead document fields set by `create_lead_from_assessment()`:

- `id`
- `email`
- `contact_name`
- `business_name`
- `phone`
- `business_type` (first business type only)
- `lane`
- `current_state`
- `service_tags`
- `additional_interests`
- `primary_intent`
- `primary_service_tag`
- `secondary_service_tags`
- `requires_strategy_call`
- `recommended_tier`
- `readiness_score`
- `role = 'lead'`
- `is_admin = false`
- `created_at`
- `updated_at`
- `status = 'new'`
- `status_history = [{ from: null, to: 'new', mode: 'auto_assessment', ... }]`
- `onboarding_status = 'assessment_completed'`
- `onboarding_complete = false`
- `subscription_status = 'pending'`
- `organization_status = 'lead'`
- `assessment_result_id`
- `source = 'assessment'`

### 8.4 What CTA clicks do and do not create leads

| CTA | Creates lead? | Notes |
|---|---|---|
| `Get This Plan by Email` | No | Sends email only |
| `Book Strategy Call` | Conditional yes | For call-required results, the schedule-call wrapper creates/refreshes a lead before scheduling |
| `Start Now` | Yes | Used as the primary direct path on no-call / quick-win results and calls `create-lead` first |
| `Request Custom Proposal` | No lead; creates `proposals` row | Proposal is separate intake flow |

### 8.5 Duplications / gaps in lead creation

Current duplicate protection:

- blocks if a user already exists by email
- updates an existing lead by email instead of creating a second lead

Current gap:

- existing lead update path refreshes more recommendation fields now, but it still does **not** fully overwrite the entire lead profile from the latest assessment

---

## 9) LEAD → CLIENT CONVERSION FLOW

### 9.1 Actual system paths

There are now two distinct live paths depending on whether the primary recommendation requires a strategy call.

#### Path A — strategic / call-required path

`Assessment` → `Lead` → `Strategy Call` → `Approval / Invoice` → `Client`

#### Path B — quick-win / no-call direct path

`Assessment` → `Lead` → `Start Now or Proposal` → `Client / Invoice`

### 9.2 Path A: strategic / call-required flow

1. results page emphasizes `Book Strategy Call`
2. booking UI posts to `POST /api/assessment/result/{result_id}/schedule-call`
3. the assessment wrapper creates/refreshes the lead first when `requires_strategy_call = true`
4. wrapper delegates to `POST /api/strategy-calls/schedule`
5. `strategy_calls` row is created
6. linked assessment is updated with `strategy_call_scheduled = true`
7. admin later sets outcome via `/api/strategy-calls/{call_id}/outcome`
8. approved outcomes create invoice/payment flow and can continue into client delivery

### 9.3 Path B: `Start Now` self-registration flow for no-call results

1. results page calls `POST /api/assessment/result/{result_id}/create-lead`
2. if no existing user, frontend navigates to `/register`
3. frontend passes state:
   - `email`
   - `business_name`
   - `contact_name`
   - `phone`
   - `tier`
   - `assessment_id`
   - `from_assessment = true`
   - `requires_strategy_call = <value from assessment result>`
   - `lane`
4. frontend registration submits `POST /api/auth/register`
5. backend creates `users` row
6. if `requires_strategy_call = true`, user tier is forced to `pending`; otherwise the normal recommended tier can continue
7. backend seeds onboarding data from the assessment when available
8. backend updates matching lead by email with:
   - `converted = true`
   - `user_id`
   - `converted_at`
9. backend creates welcome client notification
10. backend sends welcome email in background
11. backend returns JWT + user object

#### Flags/statuses created in Path C user record

- `role = client`
- `tier = pending` only when strategy call is still required
- `assessment_id = <assessment id>`
- `recommended_tier = <assessment recommended tier>`
- `requires_strategy_call = <assessment value>`
- `strategy_call_completed = false` when the direct path is used
- `service_activation_approved = false` when strategy call is still required
- `onboarding_status = 'converted'`
- `onboarding_complete = false`
- `subscription_status = 'pending'`
- `organization_status = 'onboarding'`

### 9.4 Path C: admin converts lead from Leads section

Endpoint:

- `POST /api/admin/leads/{lead_id}/convert`

Flow:

1. backend loads lead
2. if user already exists for that email, lead is marked `converted` and linked to existing user
3. otherwise linked `assessment_results` is loaded
4. assigned services totals are calculated from rate card when services are selected
5. new `users` row is created with temp password
6. optional projects are auto-created for assigned services
7. lead status is updated to `converted`
8. welcome email with temp password is sent if Resend is configured

#### Flags/statuses created in Path B user record

- `role = client`
- `tier = <selected tier>`
- `converted_from_lead = <lead_id>`
- `lead_source = <lead.source>`
- `assessment_id = <assessment_id>`
- `recommended_tier = lead.recommended_tier or assessment.recommended_tier`
- `assigned_services = [...]`
- `subscription_status = 'pending'`
- `organization_status = 'active'` if `skip_onboarding`, else `onboarding`
- `onboarding_complete = skip_onboarding`
- `onboarding_skipped = skip_onboarding`
- `onboarding_status = 'skipped'` or `pending`
- `requires_strategy_call = false`
- `strategy_call_completed = true`
- `service_activation_approved = true`

### 9.5 Manual vs automatic in lead → client conversion

| Step | Manual or automatic |
|---|---|
| Assessment submission | automatic |
| Lead creation on Start Now | automatic after CTA click |
| Registering a user from Start Now | user-driven/manual |
| Admin converting a lead | manual admin action |
| Strategy call outcome emails | manual admin outcome trigger → automatic side effects |
| Project creation during admin conversion | automatic if assigned services provided |

---

## 10) CTA BEHAVIOR (VERY IMPORTANT)

### 10.1 Results-page CTA matrix

| CTA | Frontend action | Backend endpoint | Data used | Side effects |
|---|---|---|---|---|
| `Get This Plan by Email` | `handleEmailPlan()` | `POST /api/assessment/result/{result_id}/email-estimate` | current `resultId`, result email, service tags, rate card | Sends Resend email, writes `email_logs`, sets `emailSent=true` in UI |
| `Book Strategy Call` | `handleBookCall()` | none directly from the results page; booking UI later calls `POST /api/assessment/result/{result_id}/schedule-call` | `assessmentId`, full `result`, `flowType='strategy_call'` passed in router state | Primary CTA for call-required results; assessment wrapper auto-creates/refreshes a lead before scheduling |
| `Start Now` | `handleStartNow()` | `POST /api/assessment/result/{result_id}/create-lead` then later `/api/auth/register` on register page | result email, name, phone, business name, recommended tier, lane, assessment id, `requires_strategy_call` | Primary CTA for no-call / quick-win results; may create lead, may redirect to login if user exists, otherwise redirects to register with the assessment's `requires_strategy_call` value |
| `Request Custom Proposal` | `RequestProposalButton` opens modal | `POST /api/proposals/request` | modal form data + optional attachments + optional assessment id | Creates `proposals` row, uploads files, sends client + admin emails, creates admin notification |

### 10.2 Start Now — full step-by-step

1. user clicks `Start Now` on a no-call / quick-win result
2. frontend sets `startingNow = true`
3. frontend calls `POST /api/assessment/result/{resultId}/create-lead`
4. backend returns one of:
   - `exists` → account already exists
   - `updated` → lead already existed and was refreshed
   - `created` → new lead created
5. if response is `exists`, frontend redirects to `/login` with `state.email`
6. otherwise frontend redirects to `/register` with:
   - `email`
   - `business_name`
   - `contact_name`
   - `phone`
   - `tier = result.recommended_tier`
   - `assessment_id = resultId`
   - `from_assessment = true`
   - `requires_strategy_call = result.requires_strategy_call`
   - `lane = result.lane`
7. register page posts `/api/auth/register`
8. backend creates user; `tier` is only forced to `pending` if `requires_strategy_call = true`

---

## 11) ADMIN VISIBILITY

### 11.1 Admin areas and what is currently wired

Admin navigation includes:

- `Leads`
- `Clients`
- `Proposals`
- `Billing`
- plus other non-funnel sections

### 11.2 Leads

| Item | Current implementation |
|---|---|
| Admin page | `AdminDashboard` → `activeTab === 'leads'` → `LeadsSection` |
| Main endpoints | `GET /api/admin/leads`, `GET /api/admin/leads/stats`, `GET /api/admin/leads/{lead_id}`, `PUT /api/admin/leads/{lead_id}`, `POST /api/admin/leads`, `POST /api/admin/leads/{lead_id}/convert` |
| What admin can see | lead list, lead score, score band, stage, source, readiness score, service tags, status history, lost reason, linked assessment, related proposals, related strategy calls, existing user if already client |
| Hidden / excluded | Mongo `_id`; user `password_hash` is excluded from `existing_user` |

### 11.3 Assessment results

| Item | Current implementation |
|---|---|
| Public endpoint | `GET /api/assessment/result/{result_id}` |
| Admin dashboard wiring | `AdminDashboard.jsx` currently loads `GET /api/admin/quiz-results` |
| Backend source for that admin endpoint | `db.quiz_results` via `GET /api/admin/quiz-results` |
| Current assessment submit destination | `db.assessment_results` via `POST /api/assessment/submit` |
| Meaning | Current admin dashboard is wired to a legacy quiz-results feed, not the current `assessment_results` collection |

### 11.4 Strategy calls

| Item | Current implementation |
|---|---|
| API exists | `GET /api/strategy-calls/`, `GET /api/strategy-calls/{id}`, `POST /api/strategy-calls/{id}/outcome`, `POST /api/strategy-calls/{id}/send-reminder` |
| Dedicated admin page wiring | None in current `AdminDashboard.jsx` |
| Where admin can still see call data | Lead detail payload from `GET /api/admin/leads/{lead_id}` includes `strategy_calls` array |
| Legacy admin dashboard call list | `GET /api/admin/bookings` reads `db.bookings`, not `db.strategy_calls` |

### 11.5 Proposals

| Item | Current implementation |
|---|---|
| Admin page | `AdminDashboard` → `activeTab === 'proposals'` → `ProposalsSection` |
| Endpoints | `GET /api/proposals/`, `GET /api/proposals/{proposal_id}`, `PUT /api/proposals/{proposal_id}/status`, `PUT /api/proposals/{proposal_id}/link-invoice` |
| What admin can see | business name, requester name/email, description, attachments, linked assessment ID, converted invoice ID, admin notes, status counts |
| Hidden / excluded | proposal list view excludes `attachments.data`; attachment downloads happen separately |

### 11.6 Clients

| Item | Current implementation |
|---|---|
| Admin page | `AdminDashboard` → `activeTab === 'clients'` |
| Endpoints | `GET /api/admin/clients`, `POST /api/admin/clients/create`, `GET /api/admin/clients/{client_id}`, `PUT /api/admin/clients/{client_id}/status`, `GET /api/admin/clients/{client_id}/assets` |
| What admin can see | full client profile, onboarding progress, lead info, payments, support messages, content posts, assigned services, account flags |
| Hidden / excluded | `password_hash` excluded; encrypted social passwords / two-factor secrets removed from admin client onboarding payload |

---

## 12) FULL END-TO-END FLOW (MANDATORY)

```text
Homepage / start lane selection
→ user selects lane (`social` / `build` / `operations`)
→ frontend routes into GrowthAssessmentPage with `location.state.lane`
→ user completes 5 phases:
   1. Welcome / primary goal
   2. Business profile + current state
   3. Lane-specific deep-dive
   4. Growth intent + additional interests
   5. Contact details
→ frontend computes `service_tags`
→ frontend maps lane answers into legacy fields (`challenges`, `website_status`, `wants_automation`, etc.)
→ frontend POSTs `/api/assessment/submit`
→ backend writes `assessment_results`
→ frontend redirects to `/assessment/results/{id}`
→ results page GETs:
   - `/api/assessment/result/{id}`
   - `/api/rate-card/`
→ results page builds:
   - Current Situation
   - Main Solution
   - Also Worth Improving Next
   - Expected Outcomes
   - Next Steps
→ pricing shown in Main Solution / Secondary Suggestions comes from classified `/api/rate-card/` service items

Then one of four CTA paths happens:

A) Email Plan
→ POST `/api/assessment/result/{id}/email-estimate`
→ Resend email sent
→ `email_logs` row created

B) Book Strategy Call
→ navigate to `/book-call` with assessment/result state
→ booking UI later POSTs `/api/assessment/result/{id}/schedule-call`
→ for call-required results, the wrapper creates/refreshes a lead first
→ `strategy_calls` row created
→ `assessment_results.strategy_call_scheduled = true`
→ confirmation email sent
→ 24h / 1h reminders scheduled in `call_reminders`
→ admin can set outcome via `/api/strategy-calls/{call_id}/outcome`
   → approved: invoice + payment link + onboarding email
   → follow_up: reschedule link + follow-up email
   → not_interested: thank-you email + alternatives

C) Start Now
→ POST `/api/assessment/result/{id}/create-lead`
→ `leads` row created or updated unless user already exists
→ frontend redirects to `/register`
→ POST `/api/auth/register`
→ `users` row created
→ lead updated with converted flag + user id
→ onboarding seeded from assessment
→ welcome email + client notification sent
→ user enters client dashboard with `requires_strategy_call` carried through from the assessment result

D) Request Custom Proposal
→ POST `/api/proposals/request`
→ `proposals` row created
→ attachments uploaded to object storage
→ client confirmation email sent
→ admin email + admin notification sent
→ admin can later create invoice and link it to proposal
→ linked proposal may auto-create a project if client exists

Parallel admin-side visibility:
→ Leads page reads `/api/admin/leads`
→ Lead detail shows linked assessment + proposals + strategy calls + existing user
→ Clients page reads `/api/admin/clients`
→ Proposals page reads `/api/proposals/`
→ legacy AdminDashboard still reads `/api/admin/bookings` and `/api/admin/quiz-results`

Client activation / delivery:
→ user login via `/api/auth/login`
→ client dashboard loads profile, content, invoices, usage, onboarding, reports
→ projects may be auto-created during admin lead conversion or proposal→invoice linking
→ billing uses created invoices and payment flows
```

---

## 13) KNOWN LIMITATIONS (NO FIXES)

Only current mismatches / duplicated logic / missing links / inconsistencies are listed below.

1. **Admin dashboard assessment feed mismatch:** current assessment submit writes to `assessment_results`, but `AdminDashboard.jsx` still loads `/api/admin/quiz-results`, which reads `db.quiz_results`.
2. **Admin dashboard bookings mismatch:** current strategy-call flow writes to `db.strategy_calls`, but `AdminDashboard.jsx` still loads `/api/admin/bookings`, which reads legacy `db.bookings`.
3. **Questionnaire copy now maps some new business-facing language onto legacy stored values:** for example, the welcome option labeled `Build or improve my website/app` still stores `primary_goal = build_brand`, and some refreshed build-goal wording still maps onto older `build_goal` values like `get_found` / `generate_leads`.
4. **Email-plan service matching is narrower than results-page service matching:** the email flow uses a smaller `tag_to_rc` map than the results page.
5. **Bundle/tier display split:** assessment backend computes tier/package recommendations from `get_pricing_config()`, while the results page displays individual service cards from `/api/rate-card/`; these are related but not rendered as one unified bundle model.
6. **Questionnaire schema contains legacy/unused fields:** `team_size`, `secondary_goals`, `content_help_needed`, `app_features`, `relies_on_bookings`, `current_booking_method`, and `build_timeline` still exist in state/schema even though the refreshed UI does not ask them directly.
7. **`content_help_needed` tag path is effectively dormant:** `computeServiceTags()` checks it, but the refreshed questionnaire still never sets it in the live UI.
8. **Existing-lead refresh is still partial:** when `/create-lead` finds an existing lead, it now refreshes more assessment-linked fields (`service_tags`, `additional_interests`, priority fields, tier, readiness), but it still does not fully overwrite the entire lead profile from the latest assessment.
9. **Self-registration does not fully move lead pipeline status:** `auth.register` sets `converted = true`, `user_id`, `converted_at` on the lead, but does not set the 6-stage lead `status = converted`; that status change is handled more fully in the admin lead conversion flow.
10. **Results-page “Current Situation” still uses generic summary templates:** it is driven by state/goal labels and does not fully mirror all of the refreshed consultative wording from the questionnaire itself.
11. **No current dedicated admin strategy-call screen is wired in the main admin dashboard:** strategy-call data is accessible by API and in lead detail, but not as a first-class tab in `AdminDashboard.jsx`.
12. **Proposal flow is intake + manual ops only:** proposal submission does not generate pricing or a quote automatically; conversion still depends on manual admin invoice creation/linking.
13. **Environment fallbacks are still present in email/call links:** several flows still fall back to default `FRONTEND_URL`, `SENDER_EMAIL`, or `ADMIN_EMAIL` values if env values are not set.
