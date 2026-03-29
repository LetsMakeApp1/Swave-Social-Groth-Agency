import { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link, useLocation, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ChevronRight, ChevronLeft, Loader2, Check, Building2, Target, Globe, 
  Smartphone, TrendingUp, DollarSign, Users, Zap, BarChart3, Palette,
  Calendar, MessageSquare, ShoppingCart, Mail, Phone, MapPin, Star,
  ArrowRight, Sparkles, CheckCircle2, AlertCircle
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Progress } from '../components/ui/progress';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import axios from 'axios';
import { toast } from 'sonner';
import AppLogo from '../components/AppLogo';
import { DEFAULT_START_PAGE_CONTENT, normalizeStartPageContent, setPageMeta } from '../lib/publicSiteDefaults';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';
const ASSESSMENT_BACKGROUND_URL = 'https://customer-assets.emergentagent.com/job_abf6cd61-56f9-4dd5-a919-48efb083b76e/artifacts/eijv6t2o_Swave%20WEBSITE%20BG.png';

// Assessment phases — streamlined 5-step flow
const PHASES = [
  { id: 'welcome', title: 'Welcome', icon: Sparkles },
  { id: 'business', title: 'Your Business', icon: Building2 },
  { id: 'lane_focus', title: 'Deep Dive', icon: Target },
  { id: 'growth', title: 'Growth Intent', icon: TrendingUp },
  { id: 'contact', title: 'Get Results', icon: Star }
];

// Business type options - Simplified categories per v1 spec
const BUSINESS_TYPES = [
  { value: 'service', label: 'Service Business', icon: '✂️', desc: 'Appointments, experts, in-person services' },
  { value: 'ecommerce', label: 'E-commerce', icon: '🛒', desc: 'Online store, retail, products' },
  { value: 'local', label: 'Local Business', icon: '📍', desc: 'Restaurants, shops, trades, local brands' },
  { value: 'creator', label: 'Creator / Influencer', icon: '🎬', desc: 'Personal brand, media, creator-led offers' },
  { value: 'startup', label: 'Startup', icon: '🚀', desc: 'Tech, SaaS, new ventures' },
  { value: 'agency', label: 'Agency', icon: '🏢', desc: 'Marketing, design, or consulting team' },
  { value: 'other', label: 'Other', icon: '✨', desc: 'A different business model' }
];

// Business type specific copy adaptations
const BUSINESS_TYPE_COPY = {
  service: {
    goalHeader: "What's your biggest priority right now?",
    challengeHeader: "What's holding your service business back?",
    bookingQuestion: "How important are appointments/bookings?",
    socialHint: "Visual platforms like Instagram work great for service businesses"
  },
  ecommerce: {
    goalHeader: "What's your main e-commerce goal?",
    challengeHeader: "What's limiting your online sales?",
    bookingQuestion: "Do you offer any services alongside products?",
    socialHint: "Instagram Shopping and TikTok Shop can drive direct sales"
  },
  local: {
    goalHeader: "What does your local business need most?",
    challengeHeader: "What's your biggest local challenge?",
    bookingQuestion: "Do customers need to book or reserve?",
    socialHint: "Google Business and Facebook are key for local visibility"
  },
  creator: {
    goalHeader: "What's your content creation goal?",
    challengeHeader: "What's blocking your growth?",
    bookingQuestion: "Do you offer services or collaborations?",
    socialHint: "Multi-platform presence helps creators reach wider audiences"
  },
  startup: {
    goalHeader: "What's your startup's priority?",
    challengeHeader: "What's your biggest growth blocker?",
    bookingQuestion: "Do you need demo scheduling or onboarding?",
    socialHint: "LinkedIn and Twitter/X are great for B2B startups"
  },
  agency: {
    goalHeader: "What does your agency need?",
    challengeHeader: "What's limiting agency growth?",
    bookingQuestion: "Do clients book consultations or services?",
    socialHint: "Portfolio and case studies drive agency leads"
  },
  other: {
    goalHeader: "What's your main goal?",
    challengeHeader: "What challenges are you facing?",
    bookingQuestion: "Does your business rely on bookings?",
    socialHint: "Choose platforms where your audience spends time"
  }
};

// Get adaptive copy based on selected business type
const getAdaptiveCopy = (businessTypes) => {
  const primaryType = businessTypes[0] || 'other';
  return BUSINESS_TYPE_COPY[primaryType] || BUSINESS_TYPE_COPY.other;
};

// Lane-specific question adaptations
const LANE_ADAPTATIONS = {
  social: {
    goalHeader: "What's your main social media goal?",
    challengeHeader: "What's holding your social presence back?",
    digitalHint: "We'll focus on your content strategy and platform presence",
    welcomeTitle: "Let's Build Your Social Growth Plan",
    welcomeDesc: "We'll assess your social media presence and create a plan to grow your audience and engagement.",
    phaseOrder: ['welcome', 'business', 'lane_focus', 'growth', 'contact'],
  },
  build: {
    goalHeader: "What's your primary digital build goal?",
    challengeHeader: "What's limiting your digital experience?",
    digitalHint: "We'll focus on your website, app, and digital funnel needs",
    welcomeTitle: "Let's Plan Your Digital Build",
    welcomeDesc: "We'll assess your website and app needs to design the right digital experience for your business.",
    phaseOrder: ['welcome', 'business', 'lane_focus', 'growth', 'contact'],
  },
  operations: {
    goalHeader: "What operational improvement matters most?",
    challengeHeader: "What inefficiencies are slowing you down?",
    digitalHint: "We'll focus on automation, CRM, and workflow needs",
    welcomeTitle: "Let's Optimize Your Operations",
    welcomeDesc: "We'll assess your systems and processes to find automation and efficiency opportunities.",
    phaseOrder: ['welcome', 'business', 'lane_focus', 'growth', 'contact'],
  },
};

const getLaneAdaptation = (lane) => LANE_ADAPTATIONS[lane] || null;

const LANE_PRESENTATION = {
  social: {
    label: 'Social Growth Lane',
    accent: 'border-fuchsia-400/30 bg-fuchsia-500/10 text-fuchsia-200',
    note: 'Questions tuned for visibility, content, and audience growth.'
  },
  build: {
    label: 'Digital Build Lane',
    accent: 'border-sky-400/30 bg-sky-500/10 text-sky-100',
    note: 'Questions tuned for your website, app, and conversion flow.'
  },
  operations: {
    label: 'Operations Lane',
    accent: 'border-amber-400/30 bg-amber-500/10 text-amber-100',
    note: 'Questions tuned for systems, automation, and internal efficiency.'
  }
};

// Business stage options
const BUSINESS_STAGES = [
  { value: 'idea', label: 'Just an idea', desc: 'Planning to launch', icon: '💡' },
  { value: 'launching', label: 'Launching soon', desc: 'Getting ready to open', icon: '🚀' },
  { value: 'new', label: 'New business', desc: 'Under 1 year old', icon: '🌱' },
  { value: 'established', label: 'Established', desc: '1-3 years, growing steadily', icon: '📈' },
  { value: 'scaling', label: 'Ready to scale', desc: '3+ years, want to expand', icon: '⚡' }
];

// Primary goal options — consultative "What are you trying to fix?" framing
// Values kept compatible with backend scoring
const PRIMARY_GOALS = [
  { value: 'expand_online', label: 'Grow my social presence', icon: Globe, color: 'text-cyan-400' },
  { value: 'get_customers', label: 'Get more leads/customers', icon: Users, color: 'text-blue-400' },
  { value: 'increase_revenue', label: 'Improve conversions/sales', icon: DollarSign, color: 'text-green-400' },
  { value: 'build_brand', label: 'Build or improve my website/app', icon: Palette, color: 'text-purple-400' },
  { value: 'automate_ops', label: 'Streamline my operations', icon: Zap, color: 'text-yellow-400' },
  { value: 'not_sure', label: 'Not sure — I need guidance', icon: Sparkles, color: 'text-swave-text-muted' },
];

// Current state options — lane-aware diagnostic
const CURRENT_STATE_OPTIONS = {
  social: [
    { value: 'posting_low_engagement', label: 'I post regularly, but engagement stays low' },
    { value: 'posting_no_plan', label: 'I post now and then without a clear plan' },
    { value: 'rarely_post', label: 'I barely post right now' },
    { value: 'no_presence', label: "I'm starting from zero on social" },
  ],
  build: [
    { value: 'site_no_convert', label: "I have a website, but it isn't converting" },
    { value: 'site_outdated', label: 'I have something basic, but it feels outdated' },
    { value: 'no_site', label: "I need a proper website or app from scratch" },
    { value: 'need_rebuild', label: 'I need a full digital rebuild' },
  ],
  operations: [
    { value: 'disorganized_manual', label: 'Most things still run manually' },
    { value: 'systems_disconnected', label: "I have tools, but they don't work together" },
    { value: 'no_systems', label: "I don't have structured systems yet" },
    { value: 'scaling_bottleneck', label: 'My current setup is limiting growth' },
  ],
  default: [
    { value: 'early_stage', label: "I'm just getting started — need direction" },
    { value: 'some_pieces', label: 'I have some pieces in place but gaps remain' },
    { value: 'needs_improvement', label: 'Things are running, but underperforming' },
    { value: 'ready_to_scale', label: "I'm ready to level up and invest in growth" },
  ],
};

// Service tag mapping — computed from answers before submission
const computeServiceTags = (data) => {
  const tags = new Set();
  
  // From posting frequency
  if (['never', 'monthly'].includes(data.posting_frequency)) tags.add('social_management');
  if (data.content_help_needed) tags.add('content_creation');
  
  // From website status
  if (['none', 'outdated'].includes(data.website_status)) tags.add('website_build');
  if (data.website_status === 'basic') tags.add('conversion_optimization');
  
  // From app interest
  if (['considering', 'ready'].includes(data.app_interest)) tags.add('app_development');
  
  // From challenges
  const c = data.challenges || [];
  if (c.includes('no_social')) tags.add('social_management');
  if (c.includes('no_website') || c.includes('poor_brand')) tags.add('website_build');
  if (c.includes('no_leads')) tags.add('conversion_optimization');
  if (c.includes('manual_bookings') || c.includes('time_wasted')) tags.add('automation_setup');
  if (c.includes('no_followup')) tags.add('automation_setup');
  if (c.includes('cant_scale')) tags.add('automation_setup');
  
  // From automation wants
  if ((data.wants_automation || []).length >= 2) tags.add('automation_setup');
  
  // From primary goal
  if (data.primary_goal === 'expand_online' || data.primary_goal === 'build_brand') tags.add('social_management');
  if (data.primary_goal === 'increase_revenue') tags.add('conversion_optimization');
  if (data.primary_goal === 'automate_ops') tags.add('automation_setup');
  
  // From current state
  if (['posting_low_engagement', 'posting_no_plan', 'rarely_post', 'no_presence'].includes(data.current_state)) tags.add('social_management');
  if (['site_no_convert'].includes(data.current_state)) tags.add('conversion_optimization');
  if (['site_outdated', 'no_site', 'need_rebuild'].includes(data.current_state)) tags.add('website_build');
  if (['disorganized_manual', 'systems_disconnected', 'no_systems', 'scaling_bottleneck'].includes(data.current_state)) tags.add('automation_setup');
  
  // ===== From SOCIAL lane-specific answers =====
  if (['low_engagement', 'no_strategy', 'no_time', 'no_growth'].includes(data.social_struggle)) tags.add('social_management');
  if (['none', 'basic'].includes(data.content_strategy_status)) tags.add('content_creation');
  if ((data.content_types || []).some(t => ['reels', 'long_video'].includes(t))) tags.add('content_creation');
  
  // ===== From BUILD lane-specific answers =====
  if (['no_site', 'rebuild'].includes(data.build_situation)) tags.add('website_build');
  if (data.build_situation === 'improve') tags.add('conversion_optimization');
  if (data.build_situation === 'app') tags.add('app_development');
  if (['nothing', 'basic_logo'].includes(data.branding_readiness)) tags.add('brand_strategy');
  if ((data.build_features || []).includes('ecommerce')) tags.add('conversion_optimization');
  if ((data.build_features || []).includes('booking')) tags.add('automation_setup');
  if (data.build_goal === 'generate_leads') tags.add('conversion_optimization');
  if (data.build_goal === 'sell_online') tags.add('conversion_optimization');
  
  // ===== From OPERATIONS lane-specific answers =====
  if ((data.ops_manual_tasks || []).length >= 2) tags.add('automation_setup');
  if (['none', 'minimal'].includes(data.ops_automation_status)) tags.add('automation_setup');
  if (['manual_data', 'chasing_payments', 'scheduling_chaos'].includes(data.ops_time_drain)) tags.add('automation_setup');
  
  return Array.from(tags);
};

// Challenges
const CHALLENGES = [
  { value: 'no_website', label: 'No website or outdated website' },
  { value: 'no_leads', label: 'Website doesn\'t generate leads' },
  { value: 'poor_brand', label: 'Brand looks unprofessional' },
  { value: 'manual_bookings', label: 'Handling bookings manually' },
  { value: 'no_social', label: 'Inconsistent social media' },
  { value: 'no_followup', label: 'Losing leads - no follow-up system' },
  { value: 'pricing_confusion', label: 'Customers confused about pricing/services' },
  { value: 'time_wasted', label: 'Wasting time on admin tasks' },
  { value: 'cant_scale', label: 'Can\'t handle more customers' },
  { value: 'no_reviews', label: 'Not getting reviews or referrals' }
];

// Website status
const WEBSITE_STATUS = [
  { value: 'none', label: 'No website', desc: 'I don\'t have one yet', urgency: 'high' },
  { value: 'outdated', label: 'Outdated', desc: 'Looks old, needs refresh', urgency: 'high' },
  { value: 'basic', label: 'Basic but works', desc: 'Has info but no leads', urgency: 'medium' },
  { value: 'good', label: 'Good website', desc: 'Modern and gets some leads', urgency: 'low' },
  { value: 'excellent', label: 'Excellent', desc: 'Optimized and converting well', urgency: 'none' },
  { value: 'not_needed', label: 'Don\'t need one', desc: 'I prefer social media only', urgency: 'none' }
];

// Social media platforms
const SOCIAL_PLATFORMS = [
  { value: 'instagram', label: 'Instagram', icon: '📸' },
  { value: 'facebook', label: 'Facebook', icon: '👥' },
  { value: 'tiktok', label: 'TikTok', icon: '🎵' },
  { value: 'linkedin', label: 'LinkedIn', icon: '💼' },
  { value: 'whatsapp', label: 'WhatsApp Business', icon: '💬' },
  { value: 'none', label: 'None currently', icon: '❌' }
];

// Social posting frequency
const POSTING_FREQUENCY = [
  { value: 'never', label: 'Not at all', score: 0 },
  { value: 'monthly', label: 'Rarely', score: 1 },
  { value: 'weekly', label: 'About once a week', score: 2 },
  { value: 'multiple_weekly', label: 'A few times a week', score: 3 },
  { value: 'daily', label: 'Daily', score: 4 }
];

// App interest levels
const APP_INTEREST = [
  { value: 'not_interested', label: 'Not interested right now', score: 0 },
  { value: 'curious', label: 'Curious, tell me more', score: 1 },
  { value: 'considering', label: 'Actively considering', score: 2 },
  { value: 'ready', label: 'Ready to build one', score: 3 }
];

// App features wanted
const APP_FEATURES = [
  { value: 'booking', label: 'Booking & Scheduling', icon: Calendar },
  { value: 'payments', label: 'Online Payments', icon: DollarSign },
  { value: 'catalog', label: 'Product/Service Catalog', icon: ShoppingCart },
  { value: 'loyalty', label: 'Loyalty & Rewards', icon: Star },
  { value: 'notifications', label: 'Push Notifications', icon: MessageSquare },
  { value: 'chat', label: 'In-App Chat/Support', icon: MessageSquare }
];

// Budget ranges
const BUDGET_RANGES = [
  { value: 'under_500', label: 'Under EC$500/month', tier: 'starter', monthly: [100, 500] },
  { value: '500_1500', label: 'EC$500 - EC$1,500/month', tier: 'growth', monthly: [500, 1500] },
  { value: '1500_3000', label: 'EC$1,500 - EC$3,000/month', tier: 'growth', monthly: [1500, 3000] },
  { value: 'over_3000', label: 'EC$3,000+/month', tier: 'scale', monthly: [3000, 10000] },
  { value: 'flexible', label: 'Flexible for right solution', tier: 'flexible', monthly: [500, 5000] }
];

// Investment mindset
const INVESTMENT_MINDSET = [
  { value: 'cheapest', label: 'Need the most affordable option', score: 0 },
  { value: 'value', label: 'Want good value for money', score: 1 },
  { value: 'results', label: 'Focused on results, willing to invest', score: 2 },
  { value: 'premium', label: 'Want the best, price is secondary', score: 3 }
];

// Timeline urgency
const TIMELINE = [
  { value: 'asap', label: 'ASAP - Need this yesterday', urgency: 3 },
  { value: 'month', label: 'Within 1 month', urgency: 2 },
  { value: 'quarter', label: 'Within 3 months', urgency: 1 },
  { value: 'exploring', label: 'Just exploring options', urgency: 0 }
];

// ========== LANE-SPECIFIC QUESTION OPTIONS ==========

// SOCIAL LANE
const SOCIAL_STRUGGLES = [
  { value: 'no_strategy', label: 'Planning content' },
  { value: 'no_time', label: 'Staying consistent' },
  { value: 'low_engagement', label: 'Getting engagement' },
  { value: 'no_growth', label: 'Growing the right audience' },
  { value: 'wrong_audience', label: 'Turning attention into customers' }
];

const CONTENT_STRATEGY_STATUS = [
  { value: 'structured', label: 'Yes — and it\'s working' },
  { value: 'basic', label: 'Yes — but it\'s underperforming' },
  { value: 'some_planning', label: 'Some planning, but inconsistent' },
  { value: 'none', label: 'No real strategy yet' }
];

const CONTENT_TYPES = [
  { value: 'photos', label: 'Photos' },
  { value: 'reels', label: 'Reels / short video' },
  { value: 'stories', label: 'Promotional posts' },
  { value: 'carousels', label: 'Educational posts' },
  { value: 'not_sure', label: 'Not sure yet' }
];

// BUILD LANE
const BUILD_SITUATIONS = [
  { value: 'no_site', label: "I don't have a website yet" },
  { value: 'improve', label: 'I have a site, but it needs work' },
  { value: 'rebuild', label: 'I need a full rebuild' },
  { value: 'app', label: 'I want to build an app' }
];

const BUILD_GOALS = [
  { value: 'sell_online', label: 'Sell online' },
  { value: 'generate_leads', label: 'Get more leads / bookings' },
  { value: 'get_found', label: 'Present the business professionally' },
  { value: 'build_platform', label: 'Create a platform or custom experience' }
];

const BRANDING_READINESS = [
  { value: 'nothing', label: 'I\'m starting without branding' },
  { value: 'basic_logo', label: 'I have a logo, but not a full brand system' },
  { value: 'partial', label: 'I have branding, but it needs a refresh' },
  { value: 'strong', label: 'My branding is strong and consistent' }
];

const BUILD_FEATURES = [
  { value: 'booking', label: 'Booking & Scheduling' },
  { value: 'ecommerce', label: 'Online Store / E-commerce' },
  { value: 'portfolio', label: 'Portfolio / Gallery' },
  { value: 'blog', label: 'Blog / Content Hub' },
  { value: 'crm', label: 'Lead Capture / CRM' },
  { value: 'payments', label: 'Online Payments' },
  { value: 'membership', label: 'Membership / Login Area' }
];

// OPERATIONS LANE
const OPS_MANUAL_TASKS = [
  { value: 'invoicing', label: 'Invoices & payment follow-up' },
  { value: 'scheduling', label: 'Scheduling & bookings' },
  { value: 'follow_ups', label: 'Client reminders & follow-up' },
  { value: 'social_posting', label: 'Social media posting' },
  { value: 'reporting', label: 'Reporting & dashboards' },
  { value: 'inventory', label: 'Inventory / order tracking' }
];

const OPS_TOOLS = [
  { value: 'spreadsheets', label: 'Sheets / spreadsheets' },
  { value: 'whatsapp', label: 'WhatsApp / Phone' },
  { value: 'paper', label: 'Paper / notebooks' },
  { value: 'basic_software', label: 'Basic business software' },
  { value: 'crm', label: 'CRM or project tool' },
  { value: 'nothing', label: 'No real system yet' }
];

const OPS_TIME_DRAINS = [
  { value: 'manual_data', label: 'Entering the same data in multiple places' },
  { value: 'chasing_payments', label: 'Chasing invoices and payments' },
  { value: 'client_comms', label: 'Too much back-and-forth with clients' },
  { value: 'scheduling_chaos', label: 'Scheduling and rescheduling' },
  { value: 'reporting', label: 'Pulling reports and tracking numbers' }
];

const OPS_AUTOMATION_STATUS = [
  { value: 'none', label: 'None yet' },
  { value: 'minimal', label: 'A few basics are automated' },
  { value: 'some', label: 'Some automation exists, but it is disconnected' },
  { value: 'good', label: 'Yes — the basics are covered' }
];

const OPS_DESIRED_OUTCOMES = [
  { value: 'save_time', label: 'Save time every week' },
  { value: 'reduce_errors', label: 'Reduce errors and missed follow-up' },
  { value: 'scale_capacity', label: 'Handle more clients without hiring first' },
  { value: 'better_visibility', label: 'See performance more clearly' },
  { value: 'professional', label: 'Make operations feel more professional' }
];

// ADDITIONAL INTERESTS — insight expansion
const ADDITIONAL_INTERESTS = [
  { value: 'social_media_growth', label: 'Social growth' },
  { value: 'website_online_presence', label: 'Website / online presence' },
  { value: 'automations_systems', label: 'Automation & systems' },
  { value: 'branding_content', label: 'Branding & content creation' },
  { value: 'lead_gen_ads', label: 'Lead generation / ads' },
  { value: 'not_sure', label: 'Not sure yet' }
];

export default function GrowthAssessmentPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const lane = location.state?.lane || searchParams.get('lane') || null; // "social" | "build" | "operations" | null
  const preselectedPrimaryGoal = location.state?.primaryGoal || searchParams.get('goal') || '';
  const shouldSkipWelcome = Boolean(lane && preselectedPrimaryGoal);
  
  // Reorder phases based on lane
  const [assessmentContent, setAssessmentContent] = useState(DEFAULT_START_PAGE_CONTENT);
  const managedAssessmentContent = useMemo(() => normalizeStartPageContent(assessmentContent), [assessmentContent]);
  const laneSectionContent = lane ? managedAssessmentContent.assessment_intro.lane_sections?.[lane] || {} : {};
  const laneAdapt = lane ? {
    ...(getLaneAdaptation(lane) || {}),
    welcomeTitle: laneSectionContent.welcome_title || getLaneAdaptation(lane)?.welcomeTitle,
    welcomeDesc: laneSectionContent.welcome_description || getLaneAdaptation(lane)?.welcomeDesc,
  } : getLaneAdaptation(lane);
  const lanePresentation = lane ? {
    ...(LANE_PRESENTATION[lane] || {}),
    label: laneSectionContent.lane_label || LANE_PRESENTATION[lane]?.label,
    note: laneSectionContent.lane_note || LANE_PRESENTATION[lane]?.note,
  } : null;
  const orderedPhases = laneAdapt ? laneAdapt.phaseOrder.map(id => PHASES.find(p => p.id === id)) : PHASES;
  
  const [currentPhase, setCurrentPhase] = useState(shouldSkipWelcome ? 1 : 0);
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  
  // Form data
  const [data, setData] = useState({
    // Business Profile
    business_name: '',
    business_type: [],
    business_stage: '',
    team_size: '',
    location: '',
    
    // Goals & Challenges
    primary_goal: preselectedPrimaryGoal,
    secondary_goals: [],
    challenges: [],
    current_state: '',
    
    // Digital Presence
    website_status: '',
    website_needs: [],
    social_platforms: [],
    posting_frequency: '',
    content_help_needed: false,
    
    // App Interest
    app_interest: '',
    app_features: [],
    
    // Operations
    relies_on_bookings: '',
    current_booking_method: '',
    wants_automation: [],
    
    // Growth Intent
    budget_range: '',
    investment_mindset: '',
    timeline: '',
    decision_maker: '',
    additional_interests: [],
    
    // Lane-specific fields (Social)
    social_struggle: '',
    content_strategy_status: '',
    content_types: [],
    
    // Lane-specific fields (Build)
    build_situation: '',
    build_goal: '',
    branding_readiness: '',
    build_features: [],
    build_timeline: '',
    
    // Lane-specific fields (Operations)
    ops_manual_tasks: [],
    ops_tools: [],
    ops_time_drain: '',
    ops_automation_status: '',
    ops_desired_outcome: '',
    
    // Contact
    contact_name: '',
    email: '',
    phone: '',
    preferred_contact: 'email',
    notes: ''
  });

  const updateData = (field, value) => {
    setData(prev => ({ ...prev, [field]: value }));
  };

  useEffect(() => {
    const loadManagedContent = async () => {
      const previewMode = searchParams.get('preview') === 'draft';
      const token = localStorage.getItem('swave_token');
      try {
        const res = previewMode && token
          ? await axios.get(`${API_URL}/admin/public-site/start`, { headers: { Authorization: `Bearer ${token}` } })
          : await axios.get(`${API_URL}/public-site/start`);
        const normalized = normalizeStartPageContent(previewMode && token ? res.data.draft : res.data.content);
        setAssessmentContent(normalized);
        setPageMeta(normalized.seo);
      } catch (error) {
        console.error('Failed to load managed assessment content:', error);
        try {
          const fallbackRes = await axios.get(`${API_URL}/public-site/start`);
          const normalized = normalizeStartPageContent(fallbackRes.data.content);
          setAssessmentContent(normalized);
          setPageMeta(normalized.seo);
        } catch (fallbackError) {
          console.error('Failed to load fallback assessment content:', fallbackError);
          setAssessmentContent(DEFAULT_START_PAGE_CONTENT);
          setPageMeta(DEFAULT_START_PAGE_CONTENT.seo);
        }
      }
    };

    loadManagedContent();
  }, [searchParams]);

  const toggleArrayValue = (field, value) => {
    setData(prev => {
      const current = prev[field] || [];
      const updated = current.includes(value)
        ? current.filter(v => v !== value)
        : [...current, value];
      return { ...prev, [field]: updated };
    });
  };

  const progress = ((currentPhase + 1) / orderedPhases.length) * 100;
  const currentPhaseMeta = orderedPhases[currentPhase];

  const handleNext = () => {
    setIsTransitioning(true);
    setTimeout(() => {
      if (currentPhase < orderedPhases.length - 1) {
        setCurrentPhase(prev => prev + 1);
        setCurrentStep(0);
      }
      setIsTransitioning(false);
    }, 200);
  };

  const handleBack = () => {
    if (currentPhase === 0 || (shouldSkipWelcome && currentPhase === 1)) {
      navigate('/start');
      return;
    }
    setIsTransitioning(true);
    setTimeout(() => {
      setCurrentPhase(prev => prev - 1);
      setCurrentStep(0);
      setIsTransitioning(false);
    }, 200);
  };

  const handleSubmit = async () => {
    // Validate required fields
    if (!data.email || !data.contact_name) {
      toast.error('Please provide your name and email');
      return;
    }
    
    setIsSubmitting(true);
    try {
      const submitData = { ...data };
      if (lane) submitData.lane = lane;
      submitData.service_tags = computeServiceTags(data);
      
      // Map lane-specific answers to legacy scoring fields for backward compatibility
      if (lane === 'social') {
        // Map social struggle to challenges for scoring
        if (data.social_struggle && !submitData.challenges.includes(data.social_struggle)) {
          const struggleToChallenge = { low_engagement: 'no_social', no_strategy: 'no_social', no_time: 'time_wasted', wrong_audience: 'no_leads', no_growth: 'no_social' };
          const mapped = struggleToChallenge[data.social_struggle];
          if (mapped) submitData.challenges = [...(submitData.challenges || []), mapped];
        }
        // posting_frequency and social_platforms already exist in form
      } else if (lane === 'build') {
        // Map build situation to website_status for scoring
        const sitMap = { no_site: 'none', improve: 'basic', rebuild: 'outdated', app: 'modern' };
        submitData.website_status = sitMap[data.build_situation] || submitData.website_status;
        // Map build_features to website_needs and app_features
        submitData.website_needs = (data.build_features || []).filter(f => !['booking', 'membership'].includes(f));
        if (data.build_situation === 'app') submitData.app_interest = 'ready';
        // Map build goal to challenges
        const goalToChallenges = { get_found: 'no_website', generate_leads: 'no_leads', sell_online: 'no_leads' };
        const mapped = goalToChallenges[data.build_goal];
        if (mapped) submitData.challenges = [...(submitData.challenges || []), mapped];
        // Use build_timeline for timeline if not already set
        if (data.build_timeline && !submitData.timeline) submitData.timeline = data.build_timeline;
      } else if (lane === 'operations') {
        // Map ops_manual_tasks to wants_automation for scoring
        submitData.wants_automation = data.ops_manual_tasks || [];
        // Map time drain to challenges
        const drainToChallenges = { manual_data: 'time_wasted', chasing_payments: 'manual_bookings', client_comms: 'no_followup', scheduling_chaos: 'manual_bookings', reporting: 'time_wasted' };
        const mapped = drainToChallenges[data.ops_time_drain];
        if (mapped) submitData.challenges = [...(submitData.challenges || []), mapped];
      }

      // Include additional_interests
      submitData.additional_interests = data.additional_interests || [];
      
      const response = await axios.post(`${API_URL}/assessment/submit`, submitData);
      navigate(`/assessment/results/${response.data.id}`);
    } catch (error) {
      console.error('Assessment submission error:', error);
      const errorMessage = error.response?.data?.detail || 'Something went wrong. Please try again.';
      toast.error(errorMessage);
      setIsSubmitting(false);
    }
  };

  const canProceed = () => {
    const phase = orderedPhases[currentPhase].id;
    
    switch (phase) {
      case 'welcome':
        return !!data.primary_goal;
      case 'business':
        return data.business_name && data.business_type.length > 0 && data.business_stage && data.current_state;
      case 'lane_focus':
        if (lane === 'social') return data.social_platforms.length > 0 && data.posting_frequency && data.social_struggle;
        if (lane === 'build') return data.build_situation && data.build_goal && data.branding_readiness;
        if (lane === 'operations') return data.ops_manual_tasks.length > 0 && data.ops_time_drain;
        return true;
      case 'growth':
        return data.budget_range && data.investment_mindset && data.timeline;
      case 'contact':
        return data.contact_name && data.email;
      default:
        return true;
    }
  };

  // Get missing fields message for current phase
  const getMissingFieldsMessage = () => {
    const phase = orderedPhases[currentPhase].id;
    const missing = [];
    
    switch (phase) {
      case 'welcome':
        if (!data.primary_goal) missing.push('Primary Goal');
        break;
      case 'business':
        if (!data.business_name) missing.push('Business Name');
        if (data.business_type.length === 0) missing.push('Business Type');
        if (!data.business_stage) missing.push('Business Stage');
        if (!data.current_state) missing.push('Current Situation');
        break;
      case 'lane_focus':
        if (lane === 'social') {
          if (data.social_platforms.length === 0) missing.push('Platforms');
          if (!data.posting_frequency) missing.push('Posting Frequency');
          if (!data.social_struggle) missing.push('Biggest Struggle');
        } else if (lane === 'build') {
          if (!data.build_situation) missing.push('Current Situation');
          if (!data.build_goal) missing.push('Main Goal');
          if (!data.branding_readiness) missing.push('Branding Readiness');
        } else if (lane === 'operations') {
          if (data.ops_manual_tasks.length === 0) missing.push('Manual Tasks');
          if (!data.ops_time_drain) missing.push('Biggest Time Drain');
        }
        break;
      case 'growth':
        if (!data.budget_range) missing.push('Budget');
        if (!data.investment_mindset) missing.push('Investment Mindset');
        if (!data.timeline) missing.push('Timeline');
        break;
      case 'contact':
        if (!data.contact_name) missing.push('Your Name');
        if (!data.email) missing.push('Email');
        break;
    }
    
    return missing.length > 0 ? `Please fill: ${missing.join(', ')}` : '';
  };

  // Render phase content
  const renderPhaseContent = () => {
    const phase = orderedPhases[currentPhase].id;
    
    switch (phase) {
      case 'welcome':
        return (
          <div className="max-w-2xl mx-auto space-y-8">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-center"
            >
              <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-gradient-to-br from-swave-secondary to-swave-primary flex items-center justify-center">
                <Sparkles className="w-8 h-8 text-white" />
              </div>
              <h1 className="font-outfit text-2xl md:text-3xl font-bold mb-2" data-testid="assessment-welcome-title">
                {laneAdapt?.welcomeTitle || managedAssessmentContent.assessment_intro.welcome_title_default}
              </h1>
              <p className="text-swave-text-muted mb-8" data-testid="assessment-welcome-description">
                {laneAdapt?.welcomeDesc || managedAssessmentContent.assessment_intro.welcome_description_default}
              </p>
            </motion.div>
            
            <div className="grid sm:grid-cols-2 gap-3">
              {PRIMARY_GOALS.map((goal, i) => {
                const isSelected = data.primary_goal === goal.value;
                const Icon = goal.icon;
                return (
                  <motion.button
                    key={goal.value}
                    initial={{ y: 15, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.3 + i * 0.05 }}
                    onClick={() => updateData('primary_goal', goal.value)}
                    className={`text-left p-4 rounded-xl border-2 transition-all ${
                      isSelected
                        ? 'border-swave-secondary bg-swave-secondary/10'
                        : 'border-swave-border bg-swave-surface hover:border-swave-border/80'
                    }`}
                    data-testid={`assessment-goal-${goal.value}`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-6 h-6 flex-shrink-0 ${isSelected ? 'text-swave-secondary' : goal.color}`} />
                      <span className="font-medium text-sm">{goal.label}</span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
            
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="text-sm text-swave-text-muted flex items-center justify-center gap-2"
              data-testid="assessment-welcome-helper-note"
            >
              <CheckCircle2 className="w-4 h-4 text-green-500" />
              {managedAssessmentContent.assessment_intro.welcome_helper_note}
            </motion.p>
          </div>
        );
        
      case 'business':
        const currentStateOpts = lane ? (CURRENT_STATE_OPTIONS[lane] || CURRENT_STATE_OPTIONS.default) : CURRENT_STATE_OPTIONS.default;
        const businessHeader = lane === 'social' ? (laneSectionContent.business_title || 'A Quick Picture of Your Brand & Audience')
          : lane === 'build' ? (laneSectionContent.business_title || 'About You & Your Digital Setup')
          : lane === 'operations' ? (laneSectionContent.business_title || 'About You & Your Current Systems')
          : 'Tell Us About Your Business';
        const businessSubtext = lane === 'social' ? (laneSectionContent.business_description || 'A little context helps us understand how visible your business is today and where the gaps are.')
          : lane === 'build' ? (laneSectionContent.business_description || 'A few quick answers help us understand the digital foundation you’re working with right now.')
          : lane === 'operations' ? (laneSectionContent.business_description || 'A few quick answers help us see where your workflow is creating friction or slowing growth.')
          : 'Give us a clear snapshot of the business so the recommendations fit your reality.';
        return (
          <div className="max-w-3xl mx-auto space-y-8">
            <div className="text-center mb-8">
              <h2 className="font-outfit text-2xl md:text-3xl font-bold mb-2" data-testid="assessment-business-title">
                {businessHeader}
              </h2>
              <p className="text-swave-text-muted" data-testid="assessment-business-description">
                {businessSubtext}
              </p>
            </div>
            
            {/* Business Name */}
            <div>
              <Label className="text-sm font-medium mb-2 block">What should we call your business? *</Label>
              <Input
                value={data.business_name}
                onChange={(e) => updateData('business_name', e.target.value)}
                placeholder="Your business name"
                className="input-swave text-lg"
                data-testid="assessment-business-name"
              />
            </div>
            
            {/* Business Type */}
            <div>
              <Label className="text-sm font-medium mb-3 block">
                Which best describes your business? * <span className="text-swave-text-muted font-normal">(Select all that apply)</span>
              </Label>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {BUSINESS_TYPES.map((type) => {
                  const isSelected = data.business_type.includes(type.value);
                  return (
                    <motion.button
                      key={type.value}
                      onClick={() => toggleArrayValue('business_type', type.value)}
                      whileTap={{ scale: 0.98 }}
                      className={`text-left p-4 rounded-xl border-2 transition-all ${
                        isSelected
                          ? 'border-swave-secondary bg-swave-secondary/10'
                          : 'border-swave-border bg-swave-surface hover:border-swave-border/80'
                      }`}
                      data-testid={`assessment-type-${type.value}`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="text-2xl">{type.icon}</span>
                        <div>
                          <p className="font-medium">{type.label}</p>
                          <p className="text-xs text-swave-text-muted">{type.desc}</p>
                        </div>
                        {isSelected && <Check className="w-5 h-5 text-swave-secondary ml-auto" />}
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
            
            {/* Business Stage */}
            <div>
              <Label className="text-sm font-medium mb-3 block">What stage are you in right now? *</Label>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {BUSINESS_STAGES.map((stage) => {
                  const isSelected = data.business_stage === stage.value;
                  return (
                    <motion.button
                      key={stage.value}
                      onClick={() => updateData('business_stage', stage.value)}
                      whileTap={{ scale: 0.98 }}
                      className={`text-left p-4 rounded-xl border-2 transition-all ${
                        isSelected
                          ? 'border-swave-secondary bg-swave-secondary/10'
                          : 'border-swave-border bg-swave-surface hover:border-swave-border/80'
                      }`}
                      data-testid={`assessment-stage-${stage.value}`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{stage.icon}</span>
                        <div>
                          <p className="font-medium">{stage.label}</p>
                          <p className="text-xs text-swave-text-muted">{stage.desc}</p>
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
            
            {/* Current State — diagnostic */}
            <div>
              <Label className="text-sm font-medium mb-3 block">Which of these feels most true right now? *</Label>
              <div className="space-y-2">
                {currentStateOpts.map((opt) => {
                  const isSelected = data.current_state === opt.value;
                  return (
                    <motion.button
                      key={opt.value}
                      onClick={() => updateData('current_state', opt.value)}
                      whileTap={{ scale: 0.98 }}
                      className={`w-full text-left p-3 rounded-xl border-2 transition-all ${
                        isSelected
                          ? 'border-swave-secondary bg-swave-secondary/10'
                          : 'border-swave-border bg-swave-surface hover:border-swave-border/80'
                      }`}
                      data-testid={`assessment-state-${opt.value}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          isSelected ? 'border-swave-secondary' : 'border-swave-border'
                        }`}>
                          {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-swave-secondary" />}
                        </div>
                        <span className="font-medium text-sm">{opt.label}</span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
            
            {/* Location */}
            <div>
              <Label className="text-sm font-medium mb-2 block">Location (city / parish)</Label>
              <Input
                value={data.location}
                onChange={(e) => updateData('location', e.target.value)}
                placeholder="e.g., Castries, St. Lucia"
                className="input-swave"
              />
            </div>
          </div>
        );
        
      case 'lane_focus':
        return (
          <div className="max-w-3xl mx-auto space-y-8">
            <div className="text-center mb-8">
              <h2 className="font-outfit text-2xl md:text-3xl font-bold mb-2" data-testid="assessment-focus-title">
                {lane === 'social' ? (laneSectionContent.focus_title || 'Your Social Media Presence')
                  : lane === 'build' ? (laneSectionContent.focus_title || 'Your Website / App')
                  : lane === 'operations' ? (laneSectionContent.focus_title || 'Your Systems & Workflow')
                  : 'Your Focus Area'}
              </h2>
              <p className="text-swave-text-muted" data-testid="assessment-focus-description">
                {lane === 'social' ? (laneSectionContent.focus_description || 'These answers help us understand where content, consistency, or traction is breaking down.')
                  : lane === 'build' ? (laneSectionContent.focus_description || 'These answers help us understand what your website or app needs to achieve first.')
                  : lane === 'operations' ? (laneSectionContent.focus_description || 'These answers help us pinpoint the manual work that is draining time and slowing delivery.')
                  : "Tell us about your current situation"}
              </p>
            </div>
            
            {/* ===== SOCIAL LANE QUESTIONS ===== */}
            {lane === 'social' && (
              <>
                {/* Q1: Platforms */}
                <div>
                  <Label className="text-sm font-medium mb-2 block">
                    Which platforms are active right now? * <span className="text-swave-text-muted font-normal">(Select all)</span>
                  </Label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {SOCIAL_PLATFORMS.map((p) => {
                      const isSel = data.social_platforms.includes(p.value);
                      return (
                        <motion.button key={p.value} onClick={() => toggleArrayValue('social_platforms', p.value)} whileTap={{ scale: 0.98 }}
                          className={`text-left p-3 rounded-xl border-2 transition-all ${isSel ? 'border-swave-secondary bg-swave-secondary/10' : 'border-swave-border bg-swave-surface hover:border-swave-border/80'}`}
                          data-testid={`assessment-social-${p.value}`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-xl">{p.icon}</span>
                            <span className="font-medium text-sm">{p.label}</span>
                            {isSel && <Check className="w-4 h-4 text-swave-secondary ml-auto" />}
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Q2: Posting frequency */}
                <div>
                  <Label className="text-sm font-medium mb-3 block">How often are you posting today? *</Label>
                  <div className="space-y-2">
                    {POSTING_FREQUENCY.map((f) => {
                      const isSel = data.posting_frequency === f.value;
                      return (
                        <motion.button key={f.value} onClick={() => updateData('posting_frequency', f.value)} whileTap={{ scale: 0.98 }}
                          className={`w-full text-left p-3 rounded-xl border-2 transition-all ${isSel ? 'border-swave-secondary bg-swave-secondary/10' : 'border-swave-border bg-swave-surface hover:border-swave-border/80'}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${isSel ? 'border-swave-secondary' : 'border-swave-border'}`}>
                              {isSel && <div className="w-2.5 h-2.5 rounded-full bg-swave-secondary" />}
                            </div>
                            <span className="font-medium">{f.label}</span>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Q3: Biggest struggle */}
                <div>
                  <Label className="text-sm font-medium mb-3 block">What feels hardest right now? *</Label>
                  <div className="space-y-2">
                    {SOCIAL_STRUGGLES.map((s) => {
                      const isSel = data.social_struggle === s.value;
                      return (
                        <motion.button key={s.value} onClick={() => updateData('social_struggle', s.value)} whileTap={{ scale: 0.98 }}
                          className={`w-full text-left p-4 rounded-xl border-2 transition-all ${isSel ? 'border-swave-secondary bg-swave-secondary/10' : 'border-swave-border bg-swave-surface hover:border-swave-border/80'}`}
                          data-testid={`assessment-struggle-${s.value}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${isSel ? 'border-swave-secondary' : 'border-swave-border'}`}>
                              {isSel && <div className="w-2.5 h-2.5 rounded-full bg-swave-secondary" />}
                            </div>
                            <span className="font-medium text-sm">{s.label}</span>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Q4: Content strategy status */}
                <div>
                  <Label className="text-sm font-medium mb-3 block">Do you have a content plan right now?</Label>
                  <div className="space-y-2">
                    {CONTENT_STRATEGY_STATUS.map((c) => {
                      const isSel = data.content_strategy_status === c.value;
                      return (
                        <motion.button key={c.value} onClick={() => updateData('content_strategy_status', c.value)} whileTap={{ scale: 0.98 }}
                          className={`w-full text-left p-3 rounded-xl border-2 transition-all ${isSel ? 'border-swave-secondary bg-swave-secondary/10' : 'border-swave-border bg-swave-surface hover:border-swave-border/80'}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${isSel ? 'border-swave-secondary' : 'border-swave-border'}`}>
                              {isSel && <div className="w-2.5 h-2.5 rounded-full bg-swave-secondary" />}
                            </div>
                            <span className="font-medium text-sm">{c.label}</span>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Q5: Content types */}
                <div>
                  <Label className="text-sm font-medium mb-2 block">
                    What content do you mostly publish? <span className="text-swave-text-muted font-normal">(Select all that apply)</span>
                  </Label>
                  <div className="grid grid-cols-2 gap-3">
                    {CONTENT_TYPES.map((t) => {
                      const isSel = data.content_types.includes(t.value);
                      return (
                        <motion.button key={t.value} onClick={() => toggleArrayValue('content_types', t.value)} whileTap={{ scale: 0.98 }}
                          className={`text-left p-3 rounded-xl border-2 transition-all ${isSel ? 'border-swave-secondary bg-swave-secondary/10' : 'border-swave-border bg-swave-surface hover:border-swave-border/80'}`}
                        >
                          <div className="flex items-center gap-2">
                            <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${isSel ? 'border-swave-secondary bg-swave-secondary' : 'border-swave-border'}`}>
                              {isSel && <Check className="w-3 h-3 text-white" />}
                            </div>
                            <span className="font-medium text-sm">{t.label}</span>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* ===== BUILD LANE QUESTIONS ===== */}
            {lane === 'build' && (
              <>
                {/* Q1: Current situation */}
                <div>
                  <Label className="text-sm font-medium mb-3 block">Which starting point sounds most like you? *</Label>
                  <div className="space-y-2">
                    {BUILD_SITUATIONS.map((s) => {
                      const isSel = data.build_situation === s.value;
                      return (
                        <motion.button key={s.value} onClick={() => updateData('build_situation', s.value)} whileTap={{ scale: 0.98 }}
                          className={`w-full text-left p-4 rounded-xl border-2 transition-all ${isSel ? 'border-swave-secondary bg-swave-secondary/10' : 'border-swave-border bg-swave-surface hover:border-swave-border/80'}`}
                          data-testid={`assessment-build-${s.value}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${isSel ? 'border-swave-secondary' : 'border-swave-border'}`}>
                              {isSel && <div className="w-2.5 h-2.5 rounded-full bg-swave-secondary" />}
                            </div>
                            <span className="font-medium text-sm">{s.label}</span>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Q2: Main goal */}
                <div>
                  <Label className="text-sm font-medium mb-3 block">What should this website or app help you do first? *</Label>
                  <div className="space-y-2">
                    {BUILD_GOALS.map((g) => {
                      const isSel = data.build_goal === g.value;
                      return (
                        <motion.button key={g.value} onClick={() => updateData('build_goal', g.value)} whileTap={{ scale: 0.98 }}
                          className={`w-full text-left p-4 rounded-xl border-2 transition-all ${isSel ? 'border-swave-secondary bg-swave-secondary/10' : 'border-swave-border bg-swave-surface hover:border-swave-border/80'}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${isSel ? 'border-swave-secondary' : 'border-swave-border'}`}>
                              {isSel && <div className="w-2.5 h-2.5 rounded-full bg-swave-secondary" />}
                            </div>
                            <span className="font-medium text-sm">{g.label}</span>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Q3: Branding readiness */}
                <div>
                  <Label className="text-sm font-medium mb-3 block">How ready are your brand assets? *</Label>
                  <div className="space-y-2">
                    {BRANDING_READINESS.map((b) => {
                      const isSel = data.branding_readiness === b.value;
                      return (
                        <motion.button key={b.value} onClick={() => updateData('branding_readiness', b.value)} whileTap={{ scale: 0.98 }}
                          className={`w-full text-left p-3 rounded-xl border-2 transition-all ${isSel ? 'border-swave-secondary bg-swave-secondary/10' : 'border-swave-border bg-swave-surface hover:border-swave-border/80'}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${isSel ? 'border-swave-secondary' : 'border-swave-border'}`}>
                              {isSel && <div className="w-2.5 h-2.5 rounded-full bg-swave-secondary" />}
                            </div>
                            <span className="font-medium text-sm">{b.label}</span>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Q4: Features needed */}
                <div>
                  <Label className="text-sm font-medium mb-2 block">
                    What should it include? <span className="text-swave-text-muted font-normal">(Select all that apply)</span>
                  </Label>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {BUILD_FEATURES.map((f) => {
                      const isSel = data.build_features.includes(f.value);
                      return (
                        <motion.button key={f.value} onClick={() => toggleArrayValue('build_features', f.value)} whileTap={{ scale: 0.98 }}
                          className={`text-left p-3 rounded-xl border-2 transition-all ${isSel ? 'border-swave-secondary bg-swave-secondary/10' : 'border-swave-border bg-swave-surface hover:border-swave-border/80'}`}
                        >
                          <div className="flex items-center gap-2">
                            <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${isSel ? 'border-swave-secondary bg-swave-secondary' : 'border-swave-border'}`}>
                              {isSel && <Check className="w-3 h-3 text-white" />}
                            </div>
                            <span className="font-medium text-sm">{f.label}</span>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Q5: Timeline */}
                <div>
                  <Label className="text-sm font-medium mb-3 block">How soon do you want this live?</Label>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {TIMELINE.map((time) => {
                      const isSelected = data.timeline === time.value;
                      return (
                        <motion.button
                          key={`build-${time.value}`}
                          onClick={() => updateData('timeline', time.value)}
                          whileTap={{ scale: 0.98 }}
                          className={`text-left p-4 rounded-xl border-2 transition-all ${
                            isSelected
                              ? 'border-swave-secondary bg-swave-secondary/10'
                              : 'border-swave-border bg-swave-surface hover:border-swave-border/80'
                          }`}
                          data-testid={`assessment-build-timeline-${time.value}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                              isSelected ? 'border-swave-secondary' : 'border-swave-border'
                            }`}>
                              {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-swave-secondary" />}
                            </div>
                            <span className="font-medium text-sm">{time.label}</span>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* ===== OPERATIONS LANE QUESTIONS ===== */}
            {lane === 'operations' && (
              <>
                {/* Q1: Manual tasks */}
                <div>
                  <Label className="text-sm font-medium mb-2 block">
                    What are you still handling manually? * <span className="text-swave-text-muted font-normal">(Select all)</span>
                  </Label>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {OPS_MANUAL_TASKS.map((t) => {
                      const isSel = data.ops_manual_tasks.includes(t.value);
                      return (
                        <motion.button key={t.value} onClick={() => toggleArrayValue('ops_manual_tasks', t.value)} whileTap={{ scale: 0.98 }}
                          className={`text-left p-3 rounded-xl border-2 transition-all ${isSel ? 'border-swave-secondary bg-swave-secondary/10' : 'border-swave-border bg-swave-surface hover:border-swave-border/80'}`}
                          data-testid={`assessment-ops-${t.value}`}
                        >
                          <div className="flex items-center gap-2">
                            <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${isSel ? 'border-swave-secondary bg-swave-secondary' : 'border-swave-border'}`}>
                              {isSel && <Check className="w-3 h-3 text-white" />}
                            </div>
                            <span className="font-medium text-sm">{t.label}</span>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Q2: Tools used */}
                <div>
                  <Label className="text-sm font-medium mb-2 block">
                    What tools are you using today? <span className="text-swave-text-muted font-normal">(Select all)</span>
                  </Label>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {OPS_TOOLS.map((t) => {
                      const isSel = data.ops_tools.includes(t.value);
                      return (
                        <motion.button key={t.value} onClick={() => toggleArrayValue('ops_tools', t.value)} whileTap={{ scale: 0.98 }}
                          className={`text-left p-3 rounded-xl border-2 transition-all ${isSel ? 'border-swave-secondary bg-swave-secondary/10' : 'border-swave-border bg-swave-surface hover:border-swave-border/80'}`}
                        >
                          <div className="flex items-center gap-2">
                            <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${isSel ? 'border-swave-secondary bg-swave-secondary' : 'border-swave-border'}`}>
                              {isSel && <Check className="w-3 h-3 text-white" />}
                            </div>
                            <span className="font-medium text-sm">{t.label}</span>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Q3: Biggest time drain */}
                <div>
                  <Label className="text-sm font-medium mb-3 block">Where do you lose the most time? *</Label>
                  <div className="space-y-2">
                    {OPS_TIME_DRAINS.map((d) => {
                      const isSel = data.ops_time_drain === d.value;
                      return (
                        <motion.button key={d.value} onClick={() => updateData('ops_time_drain', d.value)} whileTap={{ scale: 0.98 }}
                          className={`w-full text-left p-4 rounded-xl border-2 transition-all ${isSel ? 'border-swave-secondary bg-swave-secondary/10' : 'border-swave-border bg-swave-surface hover:border-swave-border/80'}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${isSel ? 'border-swave-secondary' : 'border-swave-border'}`}>
                              {isSel && <div className="w-2.5 h-2.5 rounded-full bg-swave-secondary" />}
                            </div>
                            <span className="font-medium text-sm">{d.label}</span>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Q4: Automation status */}
                <div>
                  <Label className="text-sm font-medium mb-3 block">How much automation do you have today?</Label>
                  <div className="space-y-2">
                    {OPS_AUTOMATION_STATUS.map((a) => {
                      const isSel = data.ops_automation_status === a.value;
                      return (
                        <motion.button key={a.value} onClick={() => updateData('ops_automation_status', a.value)} whileTap={{ scale: 0.98 }}
                          className={`w-full text-left p-3 rounded-xl border-2 transition-all ${isSel ? 'border-swave-secondary bg-swave-secondary/10' : 'border-swave-border bg-swave-surface hover:border-swave-border/80'}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${isSel ? 'border-swave-secondary' : 'border-swave-border'}`}>
                              {isSel && <div className="w-2.5 h-2.5 rounded-full bg-swave-secondary" />}
                            </div>
                            <span className="font-medium text-sm">{a.label}</span>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Q5: Desired outcome */}
                <div>
                  <Label className="text-sm font-medium mb-3 block">What outcome matters most?</Label>
                  <div className="space-y-2">
                    {OPS_DESIRED_OUTCOMES.map((o) => {
                      const isSel = data.ops_desired_outcome === o.value;
                      return (
                        <motion.button key={o.value} onClick={() => updateData('ops_desired_outcome', o.value)} whileTap={{ scale: 0.98 }}
                          className={`w-full text-left p-3 rounded-xl border-2 transition-all ${isSel ? 'border-swave-secondary bg-swave-secondary/10' : 'border-swave-border bg-swave-surface hover:border-swave-border/80'}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${isSel ? 'border-swave-secondary' : 'border-swave-border'}`}>
                              {isSel && <div className="w-2.5 h-2.5 rounded-full bg-swave-secondary" />}
                            </div>
                            <span className="font-medium text-sm">{o.label}</span>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* FALLBACK if no lane (shouldn't happen) */}
            {!lane && (
              <div className="text-center p-8">
                <p className="text-swave-text-muted">Please go back and select a lane to continue.</p>
              </div>
            )}
          </div>
        );
        
      case 'growth':
        return (
          <div className="max-w-3xl mx-auto space-y-8">
            <div className="text-center mb-8">
              <h2 className="font-outfit text-2xl md:text-3xl font-bold mb-2" data-testid="assessment-growth-title">
                {managedAssessmentContent.assessment_intro.growth_section.title}
              </h2>
              <p className="text-swave-text-muted" data-testid="assessment-growth-description">
                {managedAssessmentContent.assessment_intro.growth_section.description}
              </p>
            </div>
            
            {/* Budget Range */}
            <div>
              <Label className="text-sm font-medium mb-3 block">
                What budget range feels realistic right now? *
              </Label>
              <div className="space-y-2">
                {BUDGET_RANGES.map((budget) => {
                  const isSelected = data.budget_range === budget.value;
                  return (
                    <motion.button
                      key={budget.value}
                      onClick={() => updateData('budget_range', budget.value)}
                      whileTap={{ scale: 0.98 }}
                      className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                        isSelected
                          ? 'border-swave-secondary bg-swave-secondary/10'
                          : 'border-swave-border bg-swave-surface hover:border-swave-border/80'
                      }`}
                      data-testid={`assessment-budget-${budget.value}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          isSelected ? 'border-swave-secondary' : 'border-swave-border'
                        }`}>
                          {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-swave-secondary" />}
                        </div>
                        <span className="font-medium">{budget.label}</span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
            
            {/* Investment Mindset */}
            <div>
              <Label className="text-sm font-medium mb-3 block">
                How do you think about this investment? *
              </Label>
              <div className="space-y-2">
                {INVESTMENT_MINDSET.map((mindset) => {
                  const isSelected = data.investment_mindset === mindset.value;
                  return (
                    <motion.button
                      key={mindset.value}
                      onClick={() => updateData('investment_mindset', mindset.value)}
                      whileTap={{ scale: 0.98 }}
                      className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                        isSelected
                          ? 'border-swave-secondary bg-swave-secondary/10'
                          : 'border-swave-border bg-swave-surface hover:border-swave-border/80'
                      }`}
                      data-testid={`assessment-mindset-${mindset.value}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          isSelected ? 'border-swave-secondary' : 'border-swave-border'
                        }`}>
                          {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-swave-secondary" />}
                        </div>
                        <span className="font-medium">{mindset.label}</span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
            
            {(lane !== 'build' || !data.timeline) && (
              <div>
                <Label className="text-sm font-medium mb-3 block">
                  When would you like to start? *
                </Label>
                <div className="grid sm:grid-cols-2 gap-3">
                  {TIMELINE.map((time) => {
                    const isSelected = data.timeline === time.value;
                    return (
                      <motion.button
                        key={time.value}
                        onClick={() => updateData('timeline', time.value)}
                        whileTap={{ scale: 0.98 }}
                        className={`text-left p-4 rounded-xl border-2 transition-all ${
                          isSelected
                            ? 'border-swave-secondary bg-swave-secondary/10'
                            : 'border-swave-border bg-swave-surface hover:border-swave-border/80'
                        }`}
                        data-testid={`assessment-timeline-${time.value}`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                            isSelected ? 'border-swave-secondary' : 'border-swave-border'
                          }`}>
                            {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-swave-secondary" />}
                          </div>
                          <span className="font-medium">{time.label}</span>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            )}
            
            {/* Decision Maker */}
            <div>
              <Label className="text-sm font-medium mb-3 block">
                Who decides on this investment?
              </Label>
              <div className="grid sm:grid-cols-3 gap-3">
                {[
                  { value: 'yes', label: 'Yes, I decide' },
                  { value: 'partner', label: 'Need to discuss with partner' },
                  { value: 'team', label: 'Team decision' }
                ].map((option) => {
                  const isSelected = data.decision_maker === option.value;
                  return (
                    <motion.button
                      key={option.value}
                      onClick={() => updateData('decision_maker', option.value)}
                      whileTap={{ scale: 0.98 }}
                      className={`text-left p-3 rounded-xl border-2 transition-all ${
                        isSelected
                          ? 'border-swave-secondary bg-swave-secondary/10'
                          : 'border-swave-border bg-swave-surface hover:border-swave-border/80'
                      }`}
                    >
                      <span className="font-medium text-sm">{option.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Insight Expansion — Additional Interests */}
            <div className="pt-4 border-t border-swave-border">
              <Label className="text-sm font-medium mb-2 block">
                What else would you like help improving? <span className="text-swave-text-muted font-normal">(Select all that apply)</span>
              </Label>
              <p className="text-xs text-swave-text-muted mb-3">This helps us give you a more complete plan — no pressure.</p>
              <div className="grid sm:grid-cols-2 gap-3">
                {ADDITIONAL_INTERESTS.map((interest) => {
                  const isSel = data.additional_interests.includes(interest.value);
                  return (
                    <motion.button
                      key={interest.value}
                      onClick={() => toggleArrayValue('additional_interests', interest.value)}
                      whileTap={{ scale: 0.98 }}
                      className={`text-left p-3 rounded-xl border-2 transition-all ${
                        isSel
                          ? 'border-swave-primary bg-swave-primary/10'
                          : 'border-swave-border bg-swave-surface hover:border-swave-border/80'
                      }`}
                      data-testid={`assessment-interest-${interest.value}`}
                    >
                      <div className="flex items-center gap-2">
                        <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                          isSel ? 'border-swave-primary bg-swave-primary' : 'border-swave-border'
                        }`}>
                          {isSel && <Check className="w-3 h-3 text-white" />}
                        </div>
                        <span className="font-medium text-sm">{interest.label}</span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </div>
        );
        
      case 'contact':
        return (
          <div className="max-w-2xl mx-auto space-y-8">
            <div className="text-center mb-8">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-white" />
              </div>
              <h2 className="font-outfit text-2xl md:text-3xl font-bold mb-2" data-testid="assessment-contact-title">
                {managedAssessmentContent.assessment_intro.contact_section.title}
              </h2>
              <p className="text-swave-text-muted" data-testid="assessment-contact-description">
                {managedAssessmentContent.assessment_intro.contact_section.description}
              </p>
            </div>
            
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium mb-2 block">What’s your name? *</Label>
                <Input
                  value={data.contact_name}
                  onChange={(e) => updateData('contact_name', e.target.value)}
                  placeholder="Your full name"
                  className="input-swave"
                  data-testid="assessment-contact-name"
                />
              </div>
              
              <div>
                <Label className="text-sm font-medium mb-2 block">Where should we send your plan? *</Label>
                <Input
                  type="email"
                  value={data.email}
                  onChange={(e) => updateData('email', e.target.value)}
                  placeholder="you@business.com"
                  className="input-swave"
                  data-testid="assessment-email"
                />
              </div>
              
              <div>
                <Label className="text-sm font-medium mb-2 block">Best phone number</Label>
                <Input
                  type="tel"
                  value={data.phone}
                  onChange={(e) => updateData('phone', e.target.value)}
                  placeholder="+1 758 XXX XXXX"
                  className="input-swave"
                />
              </div>
              
              <div>
                <Label className="text-sm font-medium mb-3 block">How should we follow up?</Label>
                <div className="flex gap-3">
                  {[
                    { value: 'email', label: 'Email', icon: Mail },
                    { value: 'phone', label: 'Phone', icon: Phone },
                    { value: 'whatsapp', label: 'WhatsApp', icon: MessageSquare }
                  ].map((method) => {
                    const isSelected = data.preferred_contact === method.value;
                    const Icon = method.icon;
                    return (
                      <motion.button
                        key={method.value}
                        onClick={() => updateData('preferred_contact', method.value)}
                        whileTap={{ scale: 0.98 }}
                        className={`flex-1 text-left p-3 rounded-xl border-2 transition-all ${
                          isSelected
                            ? 'border-swave-secondary bg-swave-secondary/10'
                            : 'border-swave-border bg-swave-surface hover:border-swave-border/80'
                        }`}
                      >
                        <div className="flex items-center justify-center gap-2">
                          <Icon className={`w-4 h-4 ${isSelected ? 'text-swave-secondary' : 'text-swave-text-muted'}`} />
                          <span className="font-medium text-sm">{method.label}</span>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
              
              <div>
                <Label className="text-sm font-medium mb-2 block">Anything helpful we should know?</Label>
                <Textarea
                  value={data.notes}
                  onChange={(e) => updateData('notes', e.target.value)}
                  placeholder="Any extra context, goals, or timing to keep in mind..."
                  className="input-swave min-h-[100px]"
                />
              </div>
            </div>
            
            <div className="bg-swave-surface rounded-xl p-4 border border-swave-border">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5" />
                <div>
                  <p className="font-medium text-sm" data-testid="assessment-contact-next-steps-title">{managedAssessmentContent.assessment_intro.contact_section.next_steps_title}</p>
                  <p className="text-sm text-swave-text-muted">
                    {managedAssessmentContent.assessment_intro.contact_section.next_steps_description}
                  </p>
                </div>
              </div>
            </div>
          </div>
        );
        
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-swave-bg flex flex-col text-white">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.12]" style={{ backgroundImage: `url(${ASSESSMENT_BACKGROUND_URL})`, backgroundSize: 'cover', backgroundPosition: 'center top' }} />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(123,97,255,0.16),transparent_28%),radial-gradient(circle_at_top_right,rgba(255,122,24,0.1),transparent_24%),linear-gradient(180deg,rgba(6,4,13,0.14),rgba(6,4,13,0.96))]" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-black/45 backdrop-blur-2xl">
        <div className="max-w-6xl mx-auto px-4 py-3 sm:px-6">
          <div className="flex items-center justify-between gap-4">
            <Link to="/" className="flex items-center gap-3" data-testid="assessment-logo">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
                <AppLogo className="h-6 w-6 object-contain" />
              </div>
              <div className="leading-none">
                <span className="font-outfit font-semibold tracking-[0.2em] text-white hidden sm:block">SWAVE</span>
                <span className="hidden sm:block text-[10px] uppercase tracking-[0.28em] text-swave-text-muted" data-testid="assessment-header-eyebrow">{managedAssessmentContent.assessment_shell.header_eyebrow}</span>
              </div>
            </Link>

            <div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-right">
              <p className="text-[10px] uppercase tracking-[0.24em] text-swave-text-muted">{managedAssessmentContent.assessment_shell.step_label}</p>
              <p className="text-sm font-medium text-white">{currentPhase + 1} / {orderedPhases.length}</p>
            </div>
          </div>

          <div className="mt-3 flex gap-2 overflow-x-auto pb-1 md:hidden" data-testid="assessment-mobile-phase-row">
            {orderedPhases.map((phase, index) => {
              const Icon = phase.icon;
              const isActive = index === currentPhase;
              const isComplete = index < currentPhase;
              return (
                <div
                  key={phase.id}
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs whitespace-nowrap ${
                    isActive
                      ? 'border-swave-secondary/30 bg-swave-secondary/15 text-swave-secondary'
                      : isComplete
                        ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300'
                        : 'border-white/10 bg-white/5 text-swave-text-muted'
                  }`}
                >
                  {isComplete ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Icon className="w-3.5 h-3.5" />}
                  <span>{phase.title}</span>
                </div>
              );
            })}
          </div>

          <div className="hidden md:flex items-center gap-2 mt-3">
            {orderedPhases.map((phase, index) => {
              const Icon = phase.icon;
              const isActive = index === currentPhase;
              const isComplete = index < currentPhase;
              return (
                <div
                  key={phase.id}
                  className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs transition-all ${
                    isActive
                      ? 'bg-swave-secondary/20 text-swave-secondary'
                      : isComplete
                        ? 'text-emerald-300'
                        : 'text-swave-text-muted'
                  }`}
                >
                  {isComplete ? <CheckCircle2 className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                  <span>{phase.title}</span>
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between gap-3 rounded-[20px] border border-white/10 bg-white/[0.045] px-4 py-3" data-testid="assessment-phase-summary">
            <div>
              <p className="text-[10px] uppercase tracking-[0.24em] text-swave-text-muted">{managedAssessmentContent.assessment_shell.current_phase_label}</p>
              <p className="font-outfit text-lg font-medium text-white">{currentPhaseMeta?.title}</p>
            </div>
            {lanePresentation && (
              <div className={`rounded-full border px-3 py-1.5 text-xs ${lanePresentation.accent}`} data-testid="assessment-lane-context">
                {lanePresentation.label}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Progress Bar */}
      <div className="w-full bg-swave-surface">
        <Progress value={progress} className="h-1 rounded-none" />
      </div>

      {/* Main Content */}
      <main className="relative flex-1 overflow-y-auto px-4 pb-36 pt-5 sm:px-6 md:pt-6">
        <div className="mx-auto max-w-6xl">
          {lanePresentation && (
            <div className="mb-5 rounded-[24px] border border-white/10 bg-white/[0.045] px-5 py-4 shadow-[0_20px_50px_rgba(0,0,0,0.25)]" data-testid="assessment-lane-note">
              <p className="text-[11px] uppercase tracking-[0.24em] text-swave-text-muted">{managedAssessmentContent.assessment_shell.lane_note_label}</p>
              <p className="mt-2 text-sm leading-6 text-swave-text-body">{lanePresentation.note}</p>
            </div>
          )}

          <div className="rounded-[34px] border border-white/10 bg-[linear-gradient(180deg,rgba(18,15,29,0.9),rgba(9,8,16,0.95))] p-5 shadow-[0_30px_90px_rgba(0,0,0,0.34)] backdrop-blur-2xl md:p-8 lg:p-10">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentPhase}
                initial={{ opacity: 0, x: isTransitioning ? 20 : 0 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                {renderPhaseContent()}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </main>

      {/* Navigation Footer */}
      <footer className="sticky bottom-0 z-50 border-t border-white/10 bg-black/55 backdrop-blur-2xl">
        <div className="max-w-6xl mx-auto px-4 py-4 sm:px-6" style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))' }}>
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              onClick={handleBack}
              className="rounded-full border border-white/10 bg-white/5 px-4 text-swave-text-muted hover:bg-white/10 hover:text-white"
              data-testid="assessment-back-btn"
            >
              <ChevronLeft className="mr-1 h-5 w-5" />
              Back
            </Button>

            {currentPhase === orderedPhases.length - 1 ? (
              <Button
                onClick={handleSubmit}
                disabled={!canProceed() || isSubmitting}
                  className="btn-cta px-8 text-base shadow-glow-orange"
                data-testid="assessment-submit-btn"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {managedAssessmentContent.assessment_intro.navigation.submitting_label}
                  </>
                ) : (
                  <>
                    {managedAssessmentContent.assessment_intro.navigation.submit_label}
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </>
                )}
              </Button>
            ) : (
              <div className="flex flex-col items-end gap-2">
                <Button
                  onClick={handleNext}
                  disabled={!canProceed()}
                  className="rounded-full bg-gradient-to-r from-swave-secondary to-sky-500 px-6 text-white shadow-glow-orange disabled:opacity-50"
                  data-testid="assessment-next-btn"
                >
                  {currentPhase === 0 ? managedAssessmentContent.assessment_intro.navigation.start_label : managedAssessmentContent.assessment_intro.navigation.continue_label}
                  <ChevronRight className="ml-1 h-5 w-5" />
                </Button>
                {!canProceed() && currentPhase > 0 && (
                  <p className="text-xs text-orange-400" data-testid="missing-fields-msg">
                    {getMissingFieldsMessage()}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
