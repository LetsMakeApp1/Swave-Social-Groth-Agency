import { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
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

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';
const SWAVE_LOGO = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg";

// Assessment phases
const PHASES = [
  { id: 'welcome', title: 'Welcome', icon: Sparkles },
  { id: 'business', title: 'Your Business', icon: Building2 },
  { id: 'goals', title: 'Your Goals', icon: Target },
  { id: 'digital', title: 'Digital Presence', icon: Globe },
  { id: 'operations', title: 'Operations', icon: Calendar },
  { id: 'growth', title: 'Growth Intent', icon: TrendingUp },
  { id: 'contact', title: 'Get Results', icon: Star }
];

// Business type options - Simplified categories per v1 spec
const BUSINESS_TYPES = [
  { value: 'service', label: 'Service Business', icon: '✂️', desc: 'Salons, fitness, healthcare, consulting' },
  { value: 'ecommerce', label: 'E-commerce', icon: '🛒', desc: 'Online store, retail, products' },
  { value: 'local', label: 'Local Business', icon: '📍', desc: 'Restaurant, retail, trades' },
  { value: 'creator', label: 'Creator/Influencer', icon: '🎬', desc: 'Content creator, personal brand' },
  { value: 'startup', label: 'Startup', icon: '🚀', desc: 'Tech, SaaS, innovation' },
  { value: 'agency', label: 'Agency', icon: '🏢', desc: 'Marketing, design, consulting firm' },
  { value: 'other', label: 'Other', icon: '✨', desc: 'Something unique' }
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
    // Re-order phases: digital (social) comes earlier
    phaseOrder: ['welcome', 'business', 'digital', 'goals', 'operations', 'growth', 'contact'],
  },
  build: {
    goalHeader: "What's your primary digital build goal?",
    challengeHeader: "What's limiting your digital experience?",
    digitalHint: "We'll focus on your website, app, and digital funnel needs",
    welcomeTitle: "Let's Plan Your Digital Build",
    welcomeDesc: "We'll assess your website and app needs to design the right digital experience for your business.",
    // Re-order: digital (website/app) earlier
    phaseOrder: ['welcome', 'business', 'digital', 'goals', 'operations', 'growth', 'contact'],
  },
  operations: {
    goalHeader: "What operational improvement matters most?",
    challengeHeader: "What inefficiencies are slowing you down?",
    digitalHint: "We'll focus on automation, CRM, and workflow needs",
    welcomeTitle: "Let's Optimize Your Operations",
    welcomeDesc: "We'll assess your systems and processes to find automation and efficiency opportunities.",
    // Re-order: operations comes earlier
    phaseOrder: ['welcome', 'business', 'operations', 'goals', 'digital', 'growth', 'contact'],
  },
};

const getLaneAdaptation = (lane) => LANE_ADAPTATIONS[lane] || null;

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
  { value: 'expand_online', label: 'Get more visibility / reach', icon: Globe, color: 'text-cyan-400' },
  { value: 'get_customers', label: 'Generate more leads or customers', icon: Users, color: 'text-blue-400' },
  { value: 'increase_revenue', label: 'Improve conversion (turn views into sales)', icon: DollarSign, color: 'text-green-400' },
  { value: 'build_brand', label: 'Build a strong online presence', icon: Palette, color: 'text-purple-400' },
  { value: 'automate_ops', label: 'Organize and streamline operations', icon: Zap, color: 'text-yellow-400' },
  { value: 'not_sure', label: 'Not sure yet — help me figure it out', icon: Sparkles, color: 'text-swave-text-muted' },
];

// Current state options — lane-aware diagnostic
const CURRENT_STATE_OPTIONS = {
  social: [
    { value: 'posting_low_engagement', label: 'I post consistently but see low engagement' },
    { value: 'posting_no_plan', label: 'I post occasionally with no real plan' },
    { value: 'rarely_post', label: 'I rarely post on social media' },
    { value: 'no_presence', label: "I don't have any social presence yet" },
  ],
  build: [
    { value: 'site_no_convert', label: "I have a website but it doesn't convert visitors" },
    { value: 'site_outdated', label: 'I have something basic but outdated' },
    { value: 'no_site', label: "I don't have a proper website or app yet" },
    { value: 'need_rebuild', label: 'I need a full digital rebuild' },
  ],
  operations: [
    { value: 'disorganized_manual', label: 'Things are disorganized and mostly manual' },
    { value: 'systems_disconnected', label: "I have some systems but they don't connect" },
    { value: 'no_systems', label: "I don't have structured systems yet" },
    { value: 'scaling_bottleneck', label: 'My current setup can\'t handle more growth' },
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
  { value: 'never', label: 'Never or rarely', score: 0 },
  { value: 'monthly', label: 'A few times a month', score: 1 },
  { value: 'weekly', label: 'Weekly', score: 2 },
  { value: 'multiple_weekly', label: 'Multiple times per week', score: 3 },
  { value: 'daily', label: 'Daily or more', score: 4 }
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

export default function GrowthAssessmentPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const lane = location.state?.lane || null; // "social" | "build" | "operations" | null
  const laneAdapt = getLaneAdaptation(lane);
  
  // Reorder phases based on lane
  const orderedPhases = laneAdapt
    ? laneAdapt.phaseOrder.map(id => PHASES.find(p => p.id === id))
    : PHASES;
  
  const [currentPhase, setCurrentPhase] = useState(0);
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
    primary_goal: '',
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
    setIsTransitioning(true);
    setTimeout(() => {
      if (currentPhase > 0) {
        setCurrentPhase(prev => prev - 1);
        setCurrentStep(0);
      }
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
      console.log('Submitting assessment data:', submitData);
      const response = await axios.post(`${API_URL}/assessment/submit`, submitData);
      console.log('Assessment response:', response.data);
      navigate(`/assessment/results/${response.data.id}`);
    } catch (error) {
      console.error('Assessment submission error:', error);
      console.error('Error response:', error.response?.data);
      console.error('Error status:', error.response?.status);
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
      case 'goals':
        return data.challenges.length > 0;
      case 'digital':
        return data.website_status && data.social_platforms.length > 0;
      case 'operations':
        return data.relies_on_bookings;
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
      case 'goals':
        if (data.challenges.length === 0) missing.push('Challenges');
        break;
      case 'digital':
        if (!data.website_status) missing.push('Website Status');
        if (data.social_platforms.length === 0) missing.push('Social Platforms');
        break;
      case 'operations':
        if (!data.relies_on_bookings) missing.push('Booking Info');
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
              <h1 className="font-outfit text-2xl md:text-3xl font-bold mb-2">
                {laneAdapt?.welcomeTitle || "Let's Build Your Growth Plan"}
              </h1>
              <p className="text-swave-text-muted mb-8">
                What are you trying to fix or improve right now?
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
            >
              <CheckCircle2 className="w-4 h-4 text-green-500" />
              Takes about 3 minutes — no commitment required
            </motion.p>
          </div>
        );
        
      case 'business':
        const currentStateOpts = lane ? (CURRENT_STATE_OPTIONS[lane] || CURRENT_STATE_OPTIONS.default) : CURRENT_STATE_OPTIONS.default;
        const businessHeader = lane === 'social' ? 'About You & Your Social Presence'
          : lane === 'build' ? 'About You & Your Digital Setup'
          : lane === 'operations' ? 'About You & Your Current Systems'
          : 'Tell Us About Your Business';
        const businessSubtext = lane === 'social' ? 'Help us understand your business and where your social media stands today'
          : lane === 'build' ? 'Help us understand your business and your current digital foundation'
          : lane === 'operations' ? 'Help us understand your business and how your operations run today'
          : 'Help us understand what you do so we can tailor our recommendations';
        return (
          <div className="max-w-3xl mx-auto space-y-8">
            <div className="text-center mb-8">
              <h2 className="font-outfit text-2xl md:text-3xl font-bold mb-2">
                {businessHeader}
              </h2>
              <p className="text-swave-text-muted">
                {businessSubtext}
              </p>
            </div>
            
            {/* Business Name */}
            <div>
              <Label className="text-sm font-medium mb-2 block">Business Name *</Label>
              <Input
                value={data.business_name}
                onChange={(e) => updateData('business_name', e.target.value)}
                placeholder="Enter your business name"
                className="input-swave text-lg"
                data-testid="assessment-business-name"
              />
            </div>
            
            {/* Business Type */}
            <div>
              <Label className="text-sm font-medium mb-3 block">
                What type of business are you? * <span className="text-swave-text-muted font-normal">(Select all that apply)</span>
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
              <Label className="text-sm font-medium mb-3 block">What stage is your business? *</Label>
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
              <Label className="text-sm font-medium mb-3 block">Which best describes your current situation? *</Label>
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
              <Label className="text-sm font-medium mb-2 block">Location (City/Parish)</Label>
              <Input
                value={data.location}
                onChange={(e) => updateData('location', e.target.value)}
                placeholder="e.g., Castries, St. Lucia"
                className="input-swave"
              />
            </div>
          </div>
        );
        
      case 'goals':
        const goalCopy = getAdaptiveCopy(data.business_type);
        const laneChallengeHeader = laneAdapt?.challengeHeader || goalCopy.challengeHeader;
        return (
          <div className="max-w-3xl mx-auto space-y-8">
            <div className="text-center mb-8">
              <h2 className="font-outfit text-2xl md:text-3xl font-bold mb-2">
                {lane === 'social' ? "What's Holding Your Social Presence Back?"
                  : lane === 'build' ? "What's Limiting Your Digital Experience?"
                  : lane === 'operations' ? "What Inefficiencies Are Slowing You Down?"
                  : "What's Standing in Your Way?"}
              </h2>
              <p className="text-swave-text-muted">
                Understanding your challenges helps us recommend the right solution
              </p>
            </div>
            
            {/* Challenges - Adaptive header */}
            <div>
              <Label className="text-sm font-medium mb-3 block">
                {laneChallengeHeader} * <span className="text-swave-text-muted font-normal">(Select all that apply)</span>
              </Label>
              <div className="grid sm:grid-cols-2 gap-3">
                {CHALLENGES.map((challenge) => {
                  const isSelected = data.challenges.includes(challenge.value);
                  return (
                    <motion.button
                      key={challenge.value}
                      onClick={() => toggleArrayValue('challenges', challenge.value)}
                      whileTap={{ scale: 0.98 }}
                      className={`text-left p-3 rounded-xl border-2 transition-all ${
                        isSelected
                          ? 'border-swave-secondary bg-swave-secondary/10'
                          : 'border-swave-border bg-swave-surface hover:border-swave-border/80'
                      }`}
                      data-testid={`assessment-challenge-${challenge.value}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                          isSelected ? 'border-swave-secondary bg-swave-secondary' : 'border-swave-border'
                        }`}>
                          {isSelected && <Check className="w-3 h-3 text-white" />}
                        </div>
                        <span className="font-medium text-sm">{challenge.label}</span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </div>
        );
        
      case 'digital':
        const digitalCopy = getAdaptiveCopy(data.business_type);
        const digitalHeader = lane === 'social' ? 'Your Content & Engagement'
          : lane === 'build' ? 'Your Website & Digital Funnel'
          : lane === 'operations' ? 'Your Digital Tools'
          : 'Your Digital Presence';
        const digitalSubtext = lane === 'social' ? "Let's assess your platforms, content rhythm, and audience engagement"
          : lane === 'build' ? "Let's evaluate your website, app needs, and digital experience"
          : lane === 'operations' ? "Let's check what digital tools and platforms you're using"
          : "Let's see where you are online and where you want to be";
        return (
          <div className="max-w-3xl mx-auto space-y-8">
            <div className="text-center mb-8">
              <h2 className="font-outfit text-2xl md:text-3xl font-bold mb-2">
                {digitalHeader}
              </h2>
              <p className="text-swave-text-muted">
                {digitalSubtext}
              </p>
            </div>
            
            {/* Website Status */}
            <div>
              <Label className="text-sm font-medium mb-3 block">
                {lane === 'build' ? 'How would you rate your current website or digital storefront? *' 
                  : lane === 'social' ? 'Do you have a website people can find you on? *'
                  : 'How would you describe your current website? *'}
              </Label>
              <div className="space-y-2">
                {WEBSITE_STATUS.map((status) => {
                  const isSelected = data.website_status === status.value;
                  return (
                    <motion.button
                      key={status.value}
                      onClick={() => updateData('website_status', status.value)}
                      whileTap={{ scale: 0.98 }}
                      className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                        isSelected
                          ? 'border-swave-secondary bg-swave-secondary/10'
                          : 'border-swave-border bg-swave-surface hover:border-swave-border/80'
                      }`}
                      data-testid={`assessment-website-${status.value}`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                            isSelected ? 'border-swave-secondary' : 'border-swave-border'
                          }`}>
                            {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-swave-secondary" />}
                          </div>
                          <div>
                            <p className="font-medium">{status.label}</p>
                            <p className="text-xs text-swave-text-muted">{status.desc}</p>
                          </div>
                        </div>
                        {status.urgency === 'high' && (
                          <span className="text-xs px-2 py-1 rounded-full bg-red-500/10 text-red-400">High Priority</span>
                        )}
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
            
            {/* Social Platforms - With adaptive hint */}
            <div>
              <Label className="text-sm font-medium mb-2 block">
                Which social platforms do you use? * <span className="text-swave-text-muted font-normal">(Select all)</span>
              </Label>
              <p className="text-xs text-swave-text-muted mb-3">{digitalCopy.socialHint}</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {SOCIAL_PLATFORMS.map((platform) => {
                  const isSelected = data.social_platforms.includes(platform.value);
                  return (
                    <motion.button
                      key={platform.value}
                      onClick={() => toggleArrayValue('social_platforms', platform.value)}
                      whileTap={{ scale: 0.98 }}
                      className={`text-left p-3 rounded-xl border-2 transition-all ${
                        isSelected
                          ? 'border-swave-secondary bg-swave-secondary/10'
                          : 'border-swave-border bg-swave-surface hover:border-swave-border/80'
                      }`}
                      data-testid={`assessment-social-${platform.value}`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{platform.icon}</span>
                        <span className="font-medium text-sm">{platform.label}</span>
                        {isSelected && <Check className="w-4 h-4 text-swave-secondary ml-auto" />}
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
            
            {/* Posting Frequency */}
            <div>
              <Label className="text-sm font-medium mb-3 block">
                {lane === 'social' ? 'How consistent is your content schedule right now?' : 'How often do you currently post on social media?'}
              </Label>
              <div className="space-y-2">
                {POSTING_FREQUENCY.map((freq) => {
                  const isSelected = data.posting_frequency === freq.value;
                  return (
                    <motion.button
                      key={freq.value}
                      onClick={() => updateData('posting_frequency', freq.value)}
                      whileTap={{ scale: 0.98 }}
                      className={`w-full text-left p-3 rounded-xl border-2 transition-all ${
                        isSelected
                          ? 'border-swave-secondary bg-swave-secondary/10'
                          : 'border-swave-border bg-swave-surface hover:border-swave-border/80'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          isSelected ? 'border-swave-secondary' : 'border-swave-border'
                        }`}>
                          {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-swave-secondary" />}
                        </div>
                        <span className="font-medium">{freq.label}</span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
            
            {/* App Interest */}
            <div className="pt-4 border-t border-swave-border">
              <Label className="text-sm font-medium mb-3 block">
                Are you interested in a mobile app for your business?
              </Label>
              <div className="space-y-2">
                {APP_INTEREST.map((interest) => {
                  const isSelected = data.app_interest === interest.value;
                  return (
                    <motion.button
                      key={interest.value}
                      onClick={() => updateData('app_interest', interest.value)}
                      whileTap={{ scale: 0.98 }}
                      className={`w-full text-left p-3 rounded-xl border-2 transition-all ${
                        isSelected
                          ? 'border-swave-primary bg-swave-primary/10'
                          : 'border-swave-border bg-swave-surface hover:border-swave-border/80'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          isSelected ? 'border-swave-primary' : 'border-swave-border'
                        }`}>
                          {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-swave-primary" />}
                        </div>
                        <span className="font-medium">{interest.label}</span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
              
              {/* App Features (conditional) */}
              {data.app_interest && data.app_interest !== 'not_interested' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="mt-4"
                >
                  <Label className="text-sm font-medium mb-3 block">
                    What features would you want in your app?
                  </Label>
                  <div className="grid grid-cols-2 gap-3">
                    {APP_FEATURES.map((feature) => {
                      const isSelected = data.app_features.includes(feature.value);
                      const Icon = feature.icon;
                      return (
                        <motion.button
                          key={feature.value}
                          onClick={() => toggleArrayValue('app_features', feature.value)}
                          whileTap={{ scale: 0.98 }}
                          className={`text-left p-3 rounded-xl border-2 transition-all ${
                            isSelected
                              ? 'border-swave-primary bg-swave-primary/10'
                              : 'border-swave-border bg-swave-surface hover:border-swave-border/80'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Icon className={`w-5 h-5 ${isSelected ? 'text-swave-primary' : 'text-swave-text-muted'}`} />
                            <span className="font-medium text-sm">{feature.label}</span>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        );
        
      case 'operations':
        const opsCopy = getAdaptiveCopy(data.business_type);
        const opsHeader = lane === 'operations' ? 'How Organized Are Your Current Systems?'
          : lane === 'social' ? 'Behind the Scenes'
          : lane === 'build' ? 'Your Business Workflows'
          : 'Your Business Operations';
        const opsSubtext = lane === 'operations' ? "Let's map out your workflows and find where time is being wasted"
          : 'Understanding your workflow helps us recommend the right automation';
        return (
          <div className="max-w-3xl mx-auto space-y-8">
            <div className="text-center mb-8">
              <h2 className="font-outfit text-2xl md:text-3xl font-bold mb-2">
                {opsHeader}
              </h2>
              <p className="text-swave-text-muted">
                {opsSubtext}
              </p>
            </div>
            
            {/* Relies on Bookings - Adaptive question */}
            <div>
              <Label className="text-sm font-medium mb-3 block">
                {opsCopy.bookingQuestion} *
              </Label>
              <div className="grid sm:grid-cols-3 gap-3">
                {[
                  { value: 'yes_heavily', label: 'Yes, heavily', desc: 'Core to my business', icon: '📅' },
                  { value: 'sometimes', label: 'Sometimes', desc: 'Part of what I do', icon: '📋' },
                  { value: 'no', label: 'Not really', desc: 'Walk-ins or inquiries', icon: '🚶' }
                ].map((option) => {
                  const isSelected = data.relies_on_bookings === option.value;
                  return (
                    <motion.button
                      key={option.value}
                      onClick={() => updateData('relies_on_bookings', option.value)}
                      whileTap={{ scale: 0.98 }}
                      className={`text-left p-4 rounded-xl border-2 transition-all ${
                        isSelected
                          ? 'border-swave-secondary bg-swave-secondary/10'
                          : 'border-swave-border bg-swave-surface hover:border-swave-border/80'
                      }`}
                      data-testid={`assessment-booking-${option.value}`}
                    >
                      <span className="text-2xl block mb-2">{option.icon}</span>
                      <p className="font-medium">{option.label}</p>
                      <p className="text-xs text-swave-text-muted">{option.desc}</p>
                    </motion.button>
                  );
                })}
              </div>
            </div>
            
            {/* Current Booking Method (conditional) */}
            {data.relies_on_bookings && data.relies_on_bookings !== 'no' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
              >
                <Label className="text-sm font-medium mb-3 block">
                  How do you currently handle bookings?
                </Label>
                <div className="grid sm:grid-cols-2 gap-3">
                  {[
                    { value: 'phone_whatsapp', label: 'Phone calls & WhatsApp', icon: Phone },
                    { value: 'social_dm', label: 'Social media DMs', icon: MessageSquare },
                    { value: 'email', label: 'Email', icon: Mail },
                    { value: 'software', label: 'Booking software', icon: Calendar },
                    { value: 'walkin', label: 'Walk-ins only', icon: Users },
                    { value: 'mixed', label: 'Mix of everything', icon: Zap }
                  ].map((method) => {
                    const isSelected = data.current_booking_method === method.value;
                    const Icon = method.icon;
                    return (
                      <motion.button
                        key={method.value}
                        onClick={() => updateData('current_booking_method', method.value)}
                        whileTap={{ scale: 0.98 }}
                        className={`text-left p-3 rounded-xl border-2 transition-all ${
                          isSelected
                            ? 'border-swave-secondary bg-swave-secondary/10'
                            : 'border-swave-border bg-swave-surface hover:border-swave-border/80'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Icon className={`w-5 h-5 ${isSelected ? 'text-swave-secondary' : 'text-swave-text-muted'}`} />
                          <span className="font-medium">{method.label}</span>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>
            )}
            
            {/* Automation Needs */}
            <div>
              <Label className="text-sm font-medium mb-3 block">
                What would you like to automate? <span className="text-swave-text-muted font-normal">(Select all)</span>
              </Label>
              <div className="grid sm:grid-cols-2 gap-3">
                {[
                  { value: 'booking_reminders', label: 'Booking reminders', desc: 'Reduce no-shows' },
                  { value: 'lead_followup', label: 'Lead follow-up', desc: 'Never lose a lead' },
                  { value: 'payments', label: 'Payment collection', desc: 'Get paid faster' },
                  { value: 'reviews', label: 'Review requests', desc: 'Build social proof' },
                  { value: 'reporting', label: 'Reports & analytics', desc: 'Track performance' },
                  { value: 'social_posting', label: 'Social media posting', desc: 'Stay consistent' }
                ].map((item) => {
                  const isSelected = data.wants_automation.includes(item.value);
                  return (
                    <motion.button
                      key={item.value}
                      onClick={() => toggleArrayValue('wants_automation', item.value)}
                      whileTap={{ scale: 0.98 }}
                      className={`text-left p-3 rounded-xl border-2 transition-all ${
                        isSelected
                          ? 'border-swave-secondary bg-swave-secondary/10'
                          : 'border-swave-border bg-swave-surface hover:border-swave-border/80'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                          isSelected ? 'border-swave-secondary bg-swave-secondary' : 'border-swave-border'
                        }`}>
                          {isSelected && <Check className="w-3 h-3 text-white" />}
                        </div>
                        <div>
                          <p className="font-medium text-sm">{item.label}</p>
                          <p className="text-xs text-swave-text-muted">{item.desc}</p>
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </div>
        );
        
      case 'growth':
        return (
          <div className="max-w-3xl mx-auto space-y-8">
            <div className="text-center mb-8">
              <h2 className="font-outfit text-2xl md:text-3xl font-bold mb-2">
                Your Growth Investment
              </h2>
              <p className="text-swave-text-muted">
                Help us understand your budget and timeline
              </p>
            </div>
            
            {/* Budget Range */}
            <div>
              <Label className="text-sm font-medium mb-3 block">
                What's your monthly budget for growth services? *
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
                What's your investment mindset? *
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
            
            {/* Timeline */}
            <div>
              <Label className="text-sm font-medium mb-3 block">
                When do you want to get started? *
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
            
            {/* Decision Maker */}
            <div>
              <Label className="text-sm font-medium mb-3 block">
                Are you the decision maker for this investment?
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
          </div>
        );
        
      case 'contact':
        return (
          <div className="max-w-2xl mx-auto space-y-8">
            <div className="text-center mb-8">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-white" />
              </div>
              <h2 className="font-outfit text-2xl md:text-3xl font-bold mb-2">
                Almost Done!
              </h2>
              <p className="text-swave-text-muted">
                Enter your details to get your personalized growth plan
              </p>
            </div>
            
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium mb-2 block">Your Name *</Label>
                <Input
                  value={data.contact_name}
                  onChange={(e) => updateData('contact_name', e.target.value)}
                  placeholder="Enter your full name"
                  className="input-swave"
                  data-testid="assessment-contact-name"
                />
              </div>
              
              <div>
                <Label className="text-sm font-medium mb-2 block">Email Address *</Label>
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
                <Label className="text-sm font-medium mb-2 block">Phone Number</Label>
                <Input
                  type="tel"
                  value={data.phone}
                  onChange={(e) => updateData('phone', e.target.value)}
                  placeholder="+1 758 XXX XXXX"
                  className="input-swave"
                />
              </div>
              
              <div>
                <Label className="text-sm font-medium mb-3 block">Preferred contact method</Label>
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
                <Label className="text-sm font-medium mb-2 block">Anything else we should know?</Label>
                <Textarea
                  value={data.notes}
                  onChange={(e) => updateData('notes', e.target.value)}
                  placeholder="Share any additional context about your business or goals..."
                  className="input-swave min-h-[100px]"
                />
              </div>
            </div>
            
            <div className="bg-swave-surface rounded-xl p-4 border border-swave-border">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5" />
                <div>
                  <p className="font-medium text-sm">What happens next?</p>
                  <p className="text-sm text-swave-text-muted">
                    You'll get your personalized growth plan instantly. A SWAVE growth consultant 
                    will reach out within 24 hours to discuss your options.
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
    <div className="min-h-screen bg-swave-bg flex flex-col">
      {/* Header */}
      <header className="border-b border-swave-border sticky top-0 bg-swave-bg/80 backdrop-blur-xl z-40">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2" data-testid="assessment-logo">
            <img src={SWAVE_LOGO} alt="SWAVE" className="h-8 w-8 object-contain" />
            <span className="font-outfit font-bold text-lg text-white hidden sm:block">SWAVE</span>
          </Link>
          
          {/* Phase indicators */}
          <div className="hidden md:flex items-center gap-1">
            {orderedPhases.map((phase, index) => {
              const Icon = phase.icon;
              const isActive = index === currentPhase;
              const isComplete = index < currentPhase;
              return (
                <div
                  key={phase.id}
                  className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs transition-all ${
                    isActive 
                      ? 'bg-swave-secondary/20 text-swave-secondary' 
                      : isComplete 
                        ? 'text-green-500' 
                        : 'text-swave-text-muted'
                  }`}
                >
                  {isComplete ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <Icon className="w-4 h-4" />
                  )}
                  <span className="hidden lg:inline">{phase.title}</span>
                </div>
              );
            })}
          </div>
          
          <div className="text-right">
            <p className="text-xs text-swave-text-muted">Step {currentPhase + 1} of {orderedPhases.length}</p>
            <p className="text-sm font-medium">{orderedPhases[currentPhase].title}</p>
          </div>
        </div>
      </header>

      {/* Progress Bar */}
      <div className="w-full bg-swave-surface">
        <Progress value={progress} className="h-1 rounded-none" />
      </div>

      {/* Main Content */}
      <main className="flex-1 py-8 px-4 overflow-y-auto">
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
      </main>

      {/* Navigation Footer */}
      <footer className="border-t border-swave-border bg-swave-surface/50 backdrop-blur-xl sticky bottom-0">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              onClick={handleBack}
              disabled={currentPhase === 0}
              className="text-swave-text-muted hover:text-white"
              data-testid="assessment-back-btn"
            >
              <ChevronLeft className="mr-1 h-5 w-5" />
              Back
            </Button>

            {currentPhase === orderedPhases.length - 1 ? (
              <Button
                onClick={handleSubmit}
                disabled={!canProceed() || isSubmitting}
                className="bg-gradient-to-r from-swave-secondary to-orange-500 hover:opacity-90 rounded-full px-8 shadow-glow-orange"
                data-testid="assessment-submit-btn"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating Your Plan...
                  </>
                ) : (
                  <>
                    Get My Growth Plan
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </>
                )}
              </Button>
            ) : (
              <div className="flex flex-col items-end gap-2">
                <Button
                  onClick={handleNext}
                  disabled={!canProceed()}
                  className="bg-swave-secondary hover:bg-swave-secondary-glow rounded-full px-6 shadow-glow-orange disabled:opacity-50"
                  data-testid="assessment-next-btn"
                >
                  {currentPhase === 0 ? "Let's Start" : 'Continue'}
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
