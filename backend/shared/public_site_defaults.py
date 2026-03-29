from copy import deepcopy


def get_default_homepage_content():
    return {
        "header": {
            "nav_items": [
                {"id": "results", "label": "Results", "target": "#proof", "visible": True},
                {"id": "how_it_works", "label": "How It Works", "target": "#how-it-works", "visible": True},
                {"id": "services", "label": "Services", "target": "#services", "visible": True},
                {"id": "testimonials", "label": "Testimonials", "target": "#testimonials", "visible": True},
            ],
            "login_cta": {"label": "Login", "destination": "/login", "variant": "outline"},
            "primary_cta": {"label": "Build My Growth Plan", "destination": "/start", "variant": "primary"},
        },
        "hero": {
            "badge_text": "Diagnostic-first growth system",
            "headline": "Stop guessing. Start growing.",
            "headline_highlight": "Start growing.",
            "subheadline": "We handle your social media, content, and digital presence so you can focus on what you do best — running your business.",
            "helper_text": "Answer a few questions and we’ll show you exactly what to improve — and how to do it.",
            "primary_cta": {"label": "Build My Growth Plan", "destination": "/start", "variant": "primary"},
            "secondary_cta": {"label": "View Services", "destination": "#services", "variant": "outline"},
            "helper_pills": ["Takes 2 minutes", "No credit card required"],
            "background_image": {
                "url": "https://customer-assets.emergentagent.com/job_abf6cd61-56f9-4dd5-a919-48efb083b76e/artifacts/eijv6t2o_Swave%20WEBSITE%20BG.png",
                "alt": "Abstract SWAVE homepage background",
                "label": "Homepage Hero Background",
                "media_id": None,
            },
            "brand_image": {
                "url": "https://customer-assets.emergentagent.com/job_abf6cd61-56f9-4dd5-a919-48efb083b76e/artifacts/z2fugykt_SWAVE%20ONLINE%20GROWTH%20AGENCY%20LOGO%20WHITE%20FONT%20TRANS%20BG%20HOR.png",
                "alt": "SWAVE Online Growth Agency lockup",
                "label": "Homepage Brand Lockup",
                "media_id": None,
            },
        },
        "hero_panel": {
            "eyebrow": "Inside the plan",
            "title": "A clearer next move",
            "outcome_label": "Outcome",
            "outcome_value": "Prioritized action",
            "signals": [
                {"title": "Find the bottleneck", "description": "Spot what is actually slowing growth instead of guessing at symptoms."},
                {"title": "Prioritize the fix", "description": "See what needs attention first, and what can wait until later."},
                {"title": "Implement with clarity", "description": "Move from recommendation to execution without jumping between disconnected vendors."},
            ],
            "metrics": [
                {"label": "Primary focus", "value": "What to fix first"},
                {"label": "Secondary wins", "value": "What supports it next"},
                {"label": "Implementation", "value": "How SWAVE helps deliver"},
            ],
        },
        "proof": {
            "badge_text": "Proof before promises",
            "heading": "A diagnostic-first system that finds the right growth lever before execution begins.",
            "subheading": "We do not lead with packages. We lead with clarity \u2014 showing business owners the specific bottleneck holding them back and the realistic lift they can expect when strategy and execution finally align.",
            "chart_eyebrow": "Average client growth trajectory",
            "chart_title": "What better prioritization can unlock",
            "chart_badge": "Typical results over time",
            "chart_caption": "After SWAVE",
            "stats": [
                {"label": "Average Reach Growth", "before": "500", "value": "2.2K", "change": "+340%", "icon": "eye"},
                {"label": "Monthly Engagement", "before": "50", "value": "240", "change": "+380%", "icon": "users"},
                {"label": "Revenue Impact", "before": "Baseline", "value": "+12%", "change": "Typical lift", "icon": "dollar_sign"},
                {"label": "Content Published", "before": "2/month", "value": "8/month", "change": "4x more", "icon": "share2"},
            ],
        },
        "testimonials": {
            "badge_text": "Founder experiences",
            "heading": "Founders who stopped guessing and started seeing results.",
            "subheading": "Real outcomes from real business owners \u2014 not agencies quoting vanity metrics. Here is what happens when the right move gets made at the right time.",
            "fallback_items": [
                {"content": "Before SWAVE, we were posting randomly and hoping something stuck. Now we have a clear system \u2014 consistent content, real engagement, and bookings coming in without me chasing them.", "reviewer_name": "Maria Santos", "business_type": "Founder, Hair & Beauty Salon", "result": "3x increase in bookings", "rating": 5},
                {"content": "I knew I needed better marketing but had no idea where to start. SWAVE diagnosed the real problem in minutes and built a plan that actually made sense for my stage of growth.", "reviewer_name": "Andre Williams", "business_type": "Founder, Fitness Studio", "result": "250% more engagement", "rating": 5},
                {"content": "They did not just hand me a proposal \u2014 they showed me what was broken, why it mattered, and exactly what to fix first. That clarity changed everything for my business.", "reviewer_name": "Keisha Thompson", "business_type": "Founder, Restaurant & Bar", "result": "40% revenue increase", "rating": 5},
            ],
        },
        "how_it_works": {
            "badge_text": "The process",
            "heading": "From diagnosis to delivery in four focused steps.",
            "subheading": "SWAVE is designed to help you understand the problem, prioritize the solution, and move into execution with far less friction.",
            "steps": [
                {"step": 1, "title": "Build Your Growth Plan", "description": "Answer a few focused questions so we can understand where the business is getting stuck.", "detail": "Takes just 2 minutes", "icon": "target"},
                {"step": 2, "title": "Receive Your Strategy", "description": "See the highest-priority area to fix first, plus the supporting opportunities around it.", "detail": "Prioritized recommendations", "icon": "sparkles"},
                {"step": 3, "title": "Review & Align", "description": "If needed, we walk through the plan with you and align on the right next move.", "detail": "Clear next-step guidance", "icon": "message_square"},
                {"step": 4, "title": "Launch & Scale", "description": "We implement the solution so your marketing and digital presence start working together.", "detail": "Execution with support", "icon": "rocket"},
            ],
            "cta": {"label": "Start Step 1: Build My Growth Plan", "destination": "/start", "variant": "primary"},
        },
        "services_overview": {
            "badge_text": "Service areas",
            "heading": "The solutions we implement after the diagnosis is clear.",
            "subheading": "Every service starts the same way: first we understand what the business truly needs, then we decide what deserves attention first.",
            "cards": [
                {"id": "social_management", "title": "Social Media Management", "description": "Consistent content, engagement, and brand visibility across key platforms.", "icon": "share2", "image": None, "destination": "/start", "service_id": "social_management"},
                {"id": "content_creation", "title": "Content Creation", "description": "Creative assets that make your brand look sharper and sell more clearly.", "icon": "camera", "image": None, "destination": "/start", "service_id": "content_creation"},
                {"id": "website_development", "title": "Website Development", "description": "High-converting websites built to communicate value and move people to action.", "icon": "globe", "image": None, "destination": "/start", "service_id": "website_development"},
                {"id": "app_development", "title": "App Development", "description": "Digital products that improve convenience, retention, and customer experience.", "icon": "smartphone", "image": None, "destination": "/start", "service_id": "app_development"},
                {"id": "paid_advertising", "title": "Paid Advertising", "description": "Campaigns built around the right offer, audience, and conversion path.", "icon": "megaphone", "image": None, "destination": "/start", "service_id": "paid_advertising"},
                {"id": "brand_strategy", "title": "Brand Strategy", "description": "Clarify your positioning so the market understands why you matter.", "icon": "pen_tool", "image": None, "destination": "/start", "service_id": "brand_strategy"},
                {"id": "video_production", "title": "Video Production", "description": "Short-form and campaign video built for attention, trust, and recall.", "icon": "video", "image": None, "destination": "/start", "service_id": "video_production"},
                {"id": "analytics_reporting", "title": "Analytics & Reporting", "description": "See what is working, what is stalling, and what should happen next.", "icon": "bar_chart_3", "image": None, "destination": "/start", "service_id": "analytics_reporting"},
            ],
        },
        "final_cta": {
            "badge_text": "Strategy-first CTA",
            "headline": "Not sure what you need? That’s exactly why this works.",
            "subheadline": "We’ll help you figure out what to fix before you commit to anything.",
            "background_image": {
                "url": "https://customer-assets.emergentagent.com/job_abf6cd61-56f9-4dd5-a919-48efb083b76e/artifacts/eijv6t2o_Swave%20WEBSITE%20BG.png",
                "alt": "SWAVE CTA background texture",
                "label": "Homepage Final CTA Background",
                "media_id": None,
            },
            "primary_cta": {"label": "Start My Growth Plan", "destination": "/start", "variant": "primary"},
            "secondary_cta": {"label": "Book a Call", "destination": "/book-call", "variant": "outline"},
        },
        "footer": {
            "description": "Caribbean's growth operating system for businesses that need clearer priorities, better execution, and a stronger digital presence.",
            "contact": {"email": "hello@swaveservices.com", "phone": "+1 (767) 123-4567", "location": "Caribbean"},
            "social_links": [
                {"id": "instagram", "label": "Instagram", "url": "https://instagram.com"},
                {"id": "facebook", "label": "Facebook", "url": "https://facebook.com"},
                {"id": "twitter", "label": "Twitter", "url": "https://twitter.com"},
                {"id": "linkedin", "label": "LinkedIn", "url": "https://linkedin.com"},
            ],
            "footer_nav": [
                {"id": "results", "label": "Results", "target": "#proof"},
                {"id": "how_it_works", "label": "How It Works", "target": "#how-it-works"},
                {"id": "services", "label": "Services", "target": "#services"},
                {"id": "testimonials", "label": "Testimonials", "target": "#testimonials"},
            ],
            "footer_services": [
                {"label": "Social Media Management", "target": "/start"},
                {"label": "Content Creation", "target": "/start"},
                {"label": "Website Development", "target": "/start"},
                {"label": "Paid Advertising", "target": "/start"},
            ],
            "legal_links": [
                {"label": "Privacy Policy", "target": "/privacy"},
                {"label": "Terms of Service", "target": "/terms"},
            ],
            "copyright": "© 2026 SWAVE. All rights reserved.",
        },
        "seo": {
            "page_title": "SWAVE — Growth Operating System",
            "meta_description": "SWAVE helps businesses diagnose growth bottlenecks, prioritize the right next move, and execute across social, content, and digital presence.",
            "og_title": "SWAVE — Growth Operating System",
            "og_description": "Build your growth plan, understand what to fix first, and move into execution with SWAVE.",
            "og_image": {
                "url": "https://customer-assets.emergentagent.com/job_abf6cd61-56f9-4dd5-a919-48efb083b76e/artifacts/eijv6t2o_Swave%20WEBSITE%20BG.png",
                "alt": "SWAVE open graph image",
                "label": "Homepage OG Image",
                "media_id": None,
            },
        },
    }


def get_default_public_page_content(page: str):
    if page == "homepage":
        return deepcopy(get_default_homepage_content())

    if page == "services":
        return {
            "header": {
                "nav_items": [
                    {"id": "results", "label": "Results", "target": "/#proof", "visible": True},
                    {"id": "how_it_works", "label": "How It Works", "target": "/#how-it-works", "visible": True},
                    {"id": "services", "label": "Services", "target": "/services", "visible": True},
                    {"id": "testimonials", "label": "Testimonials", "target": "/#testimonials", "visible": True},
                ],
                "login_cta": {"label": "Login", "destination": "/login", "variant": "outline"},
                "primary_cta": {"label": "Build My Growth Plan", "destination": "/assessment", "variant": "primary"},
            },
            "list_page": {
                "badge_text": "Service capabilities",
                "heading": "See the service areas SWAVE can activate once the right priority is clear.",
                "subheading": "Browse what we build, manage, and optimize — then move into a tailored growth plan built around your business.",
                "primary_cta": {"label": "Build My Growth Plan", "destination": "/assessment", "variant": "primary"},
                "secondary_cta": {"label": "Talk to Us", "destination": "/book-call", "variant": "outline"},
                "explore_heading": "Explore Other Services",
                "pricing_note": "* Prices in EC$. Custom packages available.",
            },
            "detail_defaults": {
                "breadcrumb_home_label": "Home",
                "breadcrumb_services_label": "Services",
                "features_heading": "What's Included",
                "platforms_label": "Platforms",
                "pricing_heading": "Pricing",
                "final_cta_headline": "Ready to get started with {service_name}?",
                "final_cta_subheadline": "Build your personalized growth plan and see exactly how we can help your business.",
                "primary_cta": {"label": "Build My Growth Plan", "destination": "/assessment", "variant": "primary"},
                "secondary_cta": {"label": "Request Custom Proposal", "destination": "proposal_modal", "variant": "outline"},
            },
            "service_overrides": [
                {"id": "social_management", "title": "Social Media Management", "tagline": "Consistent content & engagement across platforms", "description": "We handle your entire social media presence — from content planning to posting to engagement. You focus on your business while we grow your audience.", "cta_label": "Get My Social Media Strategy", "hero_image": {"url": "", "alt": "", "label": "", "media_id": None}},
                {"id": "content_creation", "title": "Content Creation", "tagline": "Professional photos, videos & graphics", "description": "From stunning photos to scroll-stopping videos, we create content that captures attention and drives engagement.", "cta_label": "Start Creating Content", "hero_image": {"url": "", "alt": "", "label": "", "media_id": None}},
                {"id": "website_development", "title": "Website Development", "tagline": "Professional & conversion-ready websites", "description": "Get a stunning, mobile-first website that converts visitors into customers. Built for speed, SEO, and results.", "cta_label": "Build My Website", "hero_image": {"url": "", "alt": "", "label": "", "media_id": None}},
                {"id": "app_development", "title": "App Development", "tagline": "Bookings, loyalty & customer engagement", "description": "A custom mobile app for your business. Bookings, loyalty programs, push notifications, and more — all in your customers' pockets.", "cta_label": "Build My App", "hero_image": {"url": "", "alt": "", "label": "", "media_id": None}},
                {"id": "paid_advertising", "title": "Paid Advertising", "tagline": "Strategic ad campaigns that convert", "description": "Targeted ad campaigns on Facebook, Instagram, and Google that reach your ideal customers and drive real results.", "cta_label": "Launch My Ad Campaign", "hero_image": {"url": "", "alt": "", "label": "", "media_id": None}},
                {"id": "brand_strategy", "title": "Brand Strategy", "tagline": "Logo, identity & brand refresh", "description": "Build a brand that stands out. From logo design to complete brand identity systems, we help you look professional and memorable.", "cta_label": "Build My Brand", "hero_image": {"url": "", "alt": "", "label": "", "media_id": None}},
                {"id": "video_production", "title": "Video Production", "tagline": "Reels, stories & professional video content", "description": "Video content that captures attention. From quick Reels to professional brand videos, we make your business shine.", "cta_label": "Create My Videos", "hero_image": {"url": "", "alt": "", "label": "", "media_id": None}},
                {"id": "analytics_reporting", "title": "Analytics & Reporting", "tagline": "Track growth and optimize performance", "description": "Know exactly what is working. Get detailed reports on your social media performance, website traffic, and business growth.", "cta_label": "Get My Analytics", "hero_image": {"url": "", "alt": "", "label": "", "media_id": None}},
            ],
            "seo": {
                "page_title": "Services | SWAVE",
                "meta_description": "Explore SWAVE services across social, content, web, apps, ads, brand, video, and analytics.",
                "og_title": "Services | SWAVE",
                "og_description": "Browse SWAVE services and move into a tailored growth plan.",
                "og_image": {"url": "", "alt": "", "label": "", "media_id": None},
                "detail_title_template": "{service_name} | SWAVE",
                "detail_description_template": "Explore how SWAVE delivers {service_name} for growth-focused businesses.",
            },
            "footer": {
                "copyright": "© 2026 SWAVE. Caribbean Growth Operating System."
            }
        }

    if page == "book-call":
        return {
            "header": {
                "brand_eyebrow": "Strategy Call",
                "back_label": "Back",
            },
            "hero": {
                "badge_text": "Strategy-first next step",
                "headline": "Book your strategy call and let’s turn the plan into action.",
                "subheadline": "We’ll review your priorities, confirm scope, and help you move into the right delivery path with confidence.",
                "background_image": {
                    "url": "https://customer-assets.emergentagent.com/job_abf6cd61-56f9-4dd5-a919-48efb083b76e/artifacts/eijv6t2o_Swave%20WEBSITE%20BG.png",
                    "alt": "SWAVE booking background",
                    "label": "Book Call Background",
                    "media_id": None,
                },
            },
            "expectations": {
                "eyebrow": "What to expect",
                "items": [
                    {"title": "1. Review the assessment", "description": "We align on what the diagnostic surfaced and what should happen first."},
                    {"title": "2. Confirm the right scope", "description": "We clarify whether you need strategy, execution, or both."},
                    {"title": "3. Leave with a next step", "description": "No pressure — just a clearer path forward for the business."},
                ],
            },
            "scheduler": {
                "calendar_title": "Choose a date",
                "time_title": "Pick a time",
                "details_title": "Confirm your details",
                "submit_label": "Confirm Booking",
                "submitting_label": "Scheduling...",
            },
            "form": {
                "name_label": "Your name *",
                "name_placeholder": "Your name",
                "email_label": "Email *",
                "email_placeholder": "you@example.com",
                "business_name_label": "Business name",
                "business_name_placeholder": "Your business",
                "phone_label": "Phone",
                "phone_placeholder": "+1 (555) 000-0000",
                "notes_label": "Anything we should know before the call?",
                "notes_placeholder": "Any context, goals, or questions to bring into the call...",
            },
            "success": {
                "title": "You're All Set!",
                "description_prefix": "Your strategy call is scheduled for",
                "description_suffix": ". We'll send you a confirmation email with all the details.",
                "primary_cta": {"label": "Back to Home", "destination": "/", "variant": "primary"},
            },
            "seo": {
                "page_title": "Book a Strategy Call | SWAVE",
                "meta_description": "Schedule a SWAVE strategy call to review your priorities and align on the right next move.",
                "og_title": "Book a Strategy Call | SWAVE",
                "og_description": "Book a SWAVE strategy call and turn your plan into action.",
                "og_image": {
                    "url": "https://customer-assets.emergentagent.com/job_abf6cd61-56f9-4dd5-a919-48efb083b76e/artifacts/eijv6t2o_Swave%20WEBSITE%20BG.png",
                    "alt": "SWAVE strategy call background",
                    "label": "Book Call OG Image",
                    "media_id": None,
                },
            },
        }

    if page == "start":
        return {
            "start_page": {
                "headline": "What brings you to SWAVE?",
                "subheadline": "Select the area that best matches your priority. We'll tailor your assessment and recommendations to fit.",
                "continue_label": "Continue",
                "auto_route_message": "Taking you to the right assessment lane…",
                "lane_options": [
                    {"id": "social", "title": "Grow My Social Presence", "description": "Content strategy, posting, engagement, and audience growth across social platforms."},
                    {"id": "build", "title": "Build My Website or App", "description": "Modern website, web app, or mobile app to establish your digital storefront."},
                    {"id": "operations", "title": "Streamline My Operations", "description": "Automate bookings, CRM, invoicing, and internal workflows to save time."},
                ],
            },
            "assessment_shell": {
                "header_eyebrow": "Assessment Flow",
                "step_label": "Step",
                "current_phase_label": "Current phase",
                "lane_note_label": "Tailored flow",
            },
            "assessment_intro": {
                "welcome_title_default": "Let's Build Your Growth Plan",
                "welcome_description_default": "Choose the area that feels most urgent right now and we’ll turn it into a focused plan.",
                "welcome_helper_note": "Takes about 3 minutes — no commitment required",
                "lane_sections": {
                    "social": {
                        "lane_label": "Social Growth Lane",
                        "lane_note": "Questions tuned for visibility, content, and audience growth.",
                        "welcome_title": "Let's Build Your Social Growth Plan",
                        "welcome_description": "We'll assess your social media presence and create a plan to grow your audience and engagement.",
                        "business_title": "A Quick Picture of Your Brand & Audience",
                        "business_description": "A little context helps us understand how visible your business is today and where the gaps are.",
                        "focus_title": "Your Social Media Presence",
                        "focus_description": "These answers help us understand where content, consistency, or traction is breaking down.",
                    },
                    "build": {
                        "lane_label": "Digital Build Lane",
                        "lane_note": "Questions tuned for your website, app, and conversion flow.",
                        "welcome_title": "Let's Plan Your Digital Build",
                        "welcome_description": "We'll assess your website and app needs to design the right digital experience for your business.",
                        "business_title": "About You & Your Digital Setup",
                        "business_description": "A few quick answers help us understand the digital foundation you’re working with right now.",
                        "focus_title": "Your Website / App",
                        "focus_description": "These answers help us understand what your website or app needs to achieve first.",
                    },
                    "operations": {
                        "lane_label": "Operations Lane",
                        "lane_note": "Questions tuned for systems, automation, and internal efficiency.",
                        "welcome_title": "Let's Optimize Your Operations",
                        "welcome_description": "We'll assess your systems and processes to find automation and efficiency opportunities.",
                        "business_title": "About You & Your Current Systems",
                        "business_description": "A few quick answers help us see where your workflow is creating friction or slowing growth.",
                        "focus_title": "Your Systems & Workflow",
                        "focus_description": "These answers help us pinpoint the manual work that is draining time and slowing delivery.",
                    },
                },
                "growth_section": {
                    "title": "Budget, Timing & Readiness",
                    "description": "These answers help us shape the most realistic next step and level of support.",
                },
                "contact_section": {
                    "title": "Where should we send your plan?",
                    "description": "Add your details so we can deliver your tailored recommendation and follow up the right way.",
                    "next_steps_title": "What happens next?",
                    "next_steps_description": "You'll get your personalized growth plan instantly. A SWAVE growth consultant will reach out within 24 hours to discuss your options.",
                },
                "navigation": {
                    "start_label": "Let's Start",
                    "continue_label": "Continue",
                    "submit_label": "Get My Growth Plan",
                    "submitting_label": "Generating Your Plan...",
                },
            },
            "seo": {
                "page_title": "Build My Growth Plan | SWAVE",
                "meta_description": "Start the SWAVE assessment funnel and get a growth plan tailored to your business priority.",
                "og_title": "Build My Growth Plan | SWAVE",
                "og_description": "Choose your lane, answer a few focused questions, and get a tailored SWAVE growth plan.",
                "og_image": {
                    "url": "https://customer-assets.emergentagent.com/job_abf6cd61-56f9-4dd5-a919-48efb083b76e/artifacts/eijv6t2o_Swave%20WEBSITE%20BG.png",
                    "alt": "SWAVE assessment background",
                    "label": "Assessment Funnel OG Image",
                    "media_id": None,
                },
            },
        }

    return {
        "sections": {},
        "seo": {
            "page_title": "",
            "meta_description": "",
            "og_title": "",
            "og_description": "",
            "og_image": {"url": "", "alt": "", "label": "", "media_id": None},
        },
    }
