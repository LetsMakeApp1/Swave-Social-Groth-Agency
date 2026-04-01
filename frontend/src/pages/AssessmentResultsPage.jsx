import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import { toast } from 'sonner';
import {
  Loader2, AlertCircle, Phone, Mail, ArrowRight, CheckCircle2,
  Sparkles, Target, TrendingUp, BarChart3, Clock,
  Globe, Smartphone, Share2, Zap, Play, Users,
  Crosshair, Briefcase, Layers3, FileText
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { RequestProposalButton } from '../components/CustomProposalModal';
import AppLogo from '../components/AppLogo';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';
const RESULTS_BACKGROUND_URL = 'https://customer-assets.emergentagent.com/job_abf6cd61-56f9-4dd5-a919-48efb083b76e/artifacts/eijv6t2o_Swave%20WEBSITE%20BG.png';

// ========================================================
// DATA MAPS — drive all content generation from assessment data
// ========================================================

const SERVICE_ICONS = {
  social_management: Share2,
  content_creation: Sparkles,
  website_development: Globe,
  website_build: Globe,
  website_rapid: Globe,
  website_growth: Globe,
  website_premium: Globe,
  app_development: Smartphone,
  app_lite: Smartphone,
  app_growth: Smartphone,
  paid_advertising: TrendingUp,
  paid_ads_setup: TrendingUp,
  paid_ads_management: TrendingUp,
  brand_strategy: Target,
  brand_logo: Target,
  brand_full: Target,
  video_production: Play,
  video_reels: Play,
  analytics_reporting: BarChart3,
  analytics_advanced: BarChart3,
  conversion_optimization: Crosshair,
  automation_setup: Zap,
  strategy_session: Briefcase
};

const TAG_LABELS = {
  social_management: 'Social Media Management',
  content_creation: 'Content Creation',
  website_build: 'Website Build',
  conversion_optimization: 'Conversion Optimization',
  app_development: 'App Development',
  automation_setup: 'Automation & Systems',
  paid_advertising: 'Paid Advertising',
  brand_strategy: 'Brand Strategy'
};

const SERVICE_TYPE_LABELS = {
  strategic: 'Strategic',
  project: 'Project',
  quick_win: 'Quick Win'
};

// Map primary_goal values to human-readable intent
const GOAL_LABELS = {
  expand_online: 'increase visibility and reach',
  get_customers: 'generate more leads and customers',
  increase_revenue: 'improve conversion and revenue',
  build_brand: 'build a stronger online presence',
  automate_ops: 'streamline and automate operations',
  not_sure: 'find the right growth direction'
};

// Map current_state values to human-readable descriptions
const STATE_LABELS = {
  posting_low_engagement: "posting consistently but seeing low engagement",
  posting_no_plan: "posting occasionally without a clear plan",
  rarely_post: "rarely posting on social media",
  no_presence: "not active on social media yet",
  site_no_convert: "have a website that isn't converting visitors",
  site_outdated: "working with an outdated digital presence",
  no_site: "operating without a website or app",
  need_rebuild: "in need of a full digital rebuild",
  disorganized_manual: "managing operations manually and it's disorganized",
  systems_disconnected: "using disconnected systems that don't talk to each other",
  no_systems: "running without structured systems in place",
  scaling_bottleneck: "hitting a bottleneck — your setup can't handle more growth",
  early_stage: "just getting started and need direction",
  some_pieces: "have some pieces in place but gaps remain",
  needs_improvement: "running but underperforming in key areas",
  ready_to_scale: "ready to level up and invest in growth"
};

// Map service_tags to real problems (diagnostic)
const TAG_PROBLEMS = {
  social_management: {
    problem: "Inconsistent social presence — no reliable content schedule or audience engagement strategy.",
    action: "Establish a consistent content strategy with scheduled posts and community engagement."
  },
  content_creation: {
    problem: "Content quality gap — posts lack the professional quality that builds trust and stops the scroll.",
    action: "Invest in professional content creation (photos, videos, graphics) tailored to your platforms."
  },
  website_build: {
    problem: "Missing or outdated website — potential customers can't find you or get a poor first impression.",
    action: "Launch a modern, mobile-first website that represents your brand and captures leads."
  },
  conversion_optimization: {
    problem: "Weak conversion funnel — you're getting traffic but visitors aren't becoming customers.",
    action: "Optimize your digital funnel with clear CTAs, lead capture, and conversion tracking."
  },
  app_development: {
    problem: "No mobile app presence — you're missing direct access to customers on the device they use most.",
    action: "Build a mobile app for bookings, loyalty, or direct engagement with your audience."
  },
  automation_setup: {
    problem: "Manual inefficiencies — time is wasted on repetitive tasks that should be automated.",
    action: "Implement automation for bookings, follow-ups, invoicing, and client communication."
  },
  paid_advertising: {
    problem: "No paid reach — organic alone won't scale. You're leaving money on the table.",
    action: "Launch targeted paid campaigns to reach new audiences and accelerate growth."
  },
  brand_strategy: {
    problem: "Weak brand identity — your visual identity and messaging don't stand out in the market.",
    action: "Develop a cohesive brand identity with professional design and clear positioning."
  }
};

// Lane relevance — which tags are most relevant per lane
const LANE_TAG_PRIORITY = {
  social: ['social_management', 'content_creation', 'paid_advertising', 'brand_strategy'],
  build: ['website_build', 'conversion_optimization', 'app_development', 'brand_strategy'],
  operations: ['automation_setup', 'conversion_optimization', 'social_management']
};

// Map service_tags to realistic expected outcomes
const TAG_OUTCOMES = {
  social_management: "Increased visibility and consistent audience growth across your platforms.",
  content_creation: "Higher-quality content that builds trust and drives engagement.",
  website_build: "A professional digital storefront that works for you 24/7.",
  conversion_optimization: "More visitors turning into paying customers through an optimized funnel.",
  app_development: "Direct mobile access to your customers with bookings and engagement.",
  automation_setup: "Hours saved weekly by automating repetitive tasks and workflows.",
  paid_advertising: "Targeted reach to new audiences beyond your organic following.",
  brand_strategy: "A cohesive brand identity that builds recognition and trust."
};

// ========================================================
// CONTENT GENERATION FUNCTIONS
// ========================================================

function generateSituationSummary(result) {
  const submission = result.submission || {};
  const businessType = (submission.business_type || [])[0] || '';
  const currentState = result.current_state || submission.current_state || '';
  const primaryGoal = submission.primary_goal || '';
  const businessName = result.business_name || 'your business';

  const stateText = STATE_LABELS[currentState] || 'at a stage where growth is the priority';
  const goalText = GOAL_LABELS[primaryGoal] || 'grow your business';

  return `You're currently ${stateText}, and your main goal is to ${goalText}. Here's what we recommend for ${businessName}.`;
}

function generateProblems(serviceTags, lane) {
  const lanePriority = lane ? (LANE_TAG_PRIORITY[lane] || []) : [];
  
  // Sort tags: lane-relevant first
  const sorted = [...serviceTags].sort((a, b) => {
    const ai = lanePriority.indexOf(a);
    const bi = lanePriority.indexOf(b);
    if (ai === -1 && bi === -1) return 0;
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  });

  return sorted
    .map(tag => TAG_PROBLEMS[tag])
    .filter(Boolean)
    .slice(0, 4);
}

function generateActions(serviceTags, lane) {
  const problems = generateProblems(serviceTags, lane);
  return problems.map(p => p.action);
}

function generateOutcomes(serviceTags, lane) {
  const lanePriority = lane ? (LANE_TAG_PRIORITY[lane] || []) : [];
  const sorted = [...serviceTags].sort((a, b) => {
    const ai = lanePriority.indexOf(a);
    const bi = lanePriority.indexOf(b);
    if (ai === -1 && bi === -1) return 0;
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  });
  return sorted.map(tag => TAG_OUTCOMES[tag]).filter(Boolean).slice(0, 4);
}

function getServicesForTag(serviceTag, rateCardServices) {
  if (!serviceTag || !rateCardServices?.length) return [];
  const typeOrder = { quick_win: 0, project: 1, strategic: 2 };
  return rateCardServices
    .filter(service => service.active !== false && service.service_tag === serviceTag)
    .sort((a, b) => {
      const typeDiff = (typeOrder[a.service_type] ?? 99) - (typeOrder[b.service_type] ?? 99);
      if (typeDiff !== 0) return typeDiff;
      const aCost = Number(a.setup_cost || 0) + Number(a.monthly_cost || 0);
      const bCost = Number(b.setup_cost || 0) + Number(b.monthly_cost || 0);
      return aCost - bCost;
    });
}

function buildPrimaryReason(result, primaryTag) {
  const submission = result.submission || {};
  const stateText = STATE_LABELS[result.current_state || submission.current_state] || 'working through a growth bottleneck';
  const goalText = GOAL_LABELS[submission.primary_goal] || 'move your business forward';
  const problemText = TAG_PROBLEMS[primaryTag]?.problem || `${TAG_LABELS[primaryTag] || 'this service'} is the clearest first priority right now.`;
  return `Because you're currently ${stateText} and want to ${goalText}, ${problemText.toLowerCase()}`;
}

function buildSecondaryReason(tag) {
  return TAG_PROBLEMS[tag]?.action || `This supports your main solution once the first priority is underway.`;
}

function primaryNeedsStrategyCall(result, primaryServices) {
  if (typeof result?.requires_strategy_call === 'boolean') return result.requires_strategy_call;
  if (['website_build', 'app_development'].includes(result?.primary_service_tag)) return true;
  if (result?.lane === 'build' && result?.primary_service_tag === 'brand_strategy') return true;
  if (!primaryServices?.length) return true;
  return primaryServices.every(service => service.requires_strategy_call !== false);
}

// ========================================================
// COMPONENT
// ========================================================

export default function AssessmentResultsPage() {
  const { resultId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState(null);
  const [rateCardServices, setRateCardServices] = useState([]);
  const [error, setError] = useState(null);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [startingNow, setStartingNow] = useState(false);

  useEffect(() => {
    loadResult();
    loadRateCard();
  }, [resultId]);

  const loadResult = async () => {
    try {
      const res = await axios.get(`${API_URL}/assessment/result/${resultId}`);
      setResult(res.data);
    } catch (err) {
      console.error('Failed to load assessment result:', err);
      setError('Assessment result not found');
    } finally {
      setLoading(false);
    }
  };

  const loadRateCard = async () => {
    try {
      const res = await axios.get(`${API_URL}/rate-card/`);
      setRateCardServices(res.data?.services || []);
    } catch (err) {
      console.error('Failed to load rate card:', err);
    }
  };

  // ============== ACTION HANDLERS ==============

  const handleEmailPlan = async () => {
    if (!result?.email) {
      toast.error('No email associated with this assessment');
      return;
    }
    setSendingEmail(true);
    try {
      await axios.post(`${API_URL}/assessment/result/${resultId}/email-estimate`);
      setEmailSent(true);
      toast.success('Growth Plan Sent!', {
        description: `Check your inbox at ${result.email}`
      });
    } catch (error) {
      console.error('Failed to send email:', error);
      toast.error('Failed to send plan', {
        description: error.response?.data?.detail || 'Please try again'
      });
    } finally {
      setSendingEmail(false);
    }
  };

  const handleBookCall = () => {
    navigate('/book-call', { 
      state: { 
        assessmentId: resultId, 
        ...result,
        flowType: 'strategy_call'
      } 
    });
  };

  const handleStartNow = async () => {
    setStartingNow(true);
    try {
      const leadRes = await axios.post(`${API_URL}/assessment/result/${resultId}/create-lead`);
      if (leadRes.data.status === 'exists') {
        toast.info('Account exists', { description: 'Redirecting to login...' });
        navigate('/login', { state: { email: result.email } });
      } else {
        toast.success('Plan saved', { description: 'Let’s move to the next step together.' });
        navigate('/book-call', { 
          state: { 
            assessmentId: resultId,
            email: result.email, 
            business_name: result.business_name,
            contact_name: result.contact_name,
            phone: result.phone,
            tier: result.recommended_tier,
            assessment_id: resultId,
            requires_strategy_call: result.requires_strategy_call !== false,
            lane: result.lane,
            flowType: 'strategy_call',
            ...result,
          }
        });
      }
    } catch (error) {
      console.error('Failed to prepare next step:', error);
      toast.info('Let’s continue on a call', { description: 'We’ll use your plan during the conversation.' });
      navigate('/book-call', { 
        state: { 
          assessmentId: resultId,
          email: result.email, 
          business_name: result.business_name,
          contact_name: result.contact_name,
          phone: result.phone,
          tier: result.recommended_tier,
          assessment_id: resultId,
          requires_strategy_call: result.requires_strategy_call !== false,
          lane: result.lane,
          flowType: 'strategy_call',
          ...result,
        }
      });
    } finally {
      setStartingNow(false);
    }
  };

  // ============== LOADING & ERROR STATES ==============

  if (loading) {
    return (
      <div className="min-h-screen bg-[#06040d] flex items-center justify-center text-white">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-swave-primary mx-auto mb-4" />
          <p className="text-swave-text-muted">Generating your growth plan...</p>
        </div>
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="min-h-screen bg-[#06040d] flex items-center justify-center p-4 text-white">
        <div className="max-w-md w-full rounded-[30px] border border-white/10 bg-[linear-gradient(180deg,rgba(18,15,29,0.9),rgba(8,7,14,0.96))] p-8 text-center shadow-[0_30px_80px_rgba(0,0,0,0.36)]">
          <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h2 className="text-2xl font-outfit font-semibold mb-2">Assessment Not Found</h2>
          <p className="text-swave-text-muted mb-6">
            We couldn&apos;t find your growth plan. Please try again.
          </p>
          <Button onClick={() => navigate('/assessment')} className="btn-cta">
            Start New Assessment
          </Button>
        </div>
      </div>
    );
  }

  // ============== DERIVED DATA ==============

  const firstName = result.contact_name?.split(' ')[0] || 'there';
  const lane = result.lane;
  const serviceTags = result.service_tags || [];
  const primaryServiceTag = result.primary_service_tag || serviceTags[0] || '';
  const secondaryServiceTags = result.secondary_service_tags || [];
  const situationSummary = generateSituationSummary(result);
  const outcomes = generateOutcomes([primaryServiceTag, ...secondaryServiceTags].filter(Boolean), lane);
  const primaryServices = getServicesForTag(primaryServiceTag, rateCardServices);
  const primaryReason = buildPrimaryReason(result, primaryServiceTag);
  const requiresCall = primaryNeedsStrategyCall(result, primaryServices);
  const secondarySuggestions = secondaryServiceTags
    .map(tag => ({ tag, services: getServicesForTag(tag, rateCardServices) }))
    .filter(item => item.tag);

  const LANE_LABELS = {
    social: { tag: 'Social Growth Focus', color: 'bg-pink-500/20 text-pink-400 border-pink-500/30' },
    build: { tag: 'Digital Build Focus', color: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
    operations: { tag: 'Operations Focus', color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' },
  };
  const laneLabel = lane ? LANE_LABELS[lane] : null;

  const sectionDelay = (i) => ({ delay: 0.1 + i * 0.08 });
  const headerAction = requiresCall ? handleBookCall : handleStartNow;
  const headerActionLabel = requiresCall ? 'Book Strategy Call' : 'Start Now';
  const premiumPanelClass = 'rounded-[32px] border border-white/10 bg-[linear-gradient(180deg,rgba(18,15,29,0.9),rgba(8,7,14,0.96))] shadow-[0_30px_80px_rgba(0,0,0,0.36)] backdrop-blur-2xl overflow-hidden';
  const secondaryPanelClass = 'rounded-[28px] border border-white/10 bg-white/[0.045] shadow-[0_20px_50px_rgba(0,0,0,0.24)] backdrop-blur-xl overflow-hidden';

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#06040d] text-white">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.12]" style={{ backgroundImage: `url(${RESULTS_BACKGROUND_URL})`, backgroundSize: 'cover', backgroundPosition: 'center top' }} />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(123,97,255,0.2),transparent_30%),radial-gradient(circle_at_top_right,rgba(255,122,24,0.14),transparent_24%),linear-gradient(180deg,rgba(6,4,13,0.1),rgba(6,4,13,0.96))]" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-black/45 backdrop-blur-2xl">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between gap-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3" data-testid="results-logo-link">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
              <AppLogo className="h-6 w-6 object-contain" />
            </div>
            <div className="leading-none">
              <span className="font-outfit font-semibold tracking-[0.2em] text-white">SWAVE</span>
              <span className="block text-[10px] uppercase tracking-[0.28em] text-swave-text-muted">Growth Plan</span>
            </div>
          </Link>
          <Button 
            onClick={headerAction}
            className="btn-cta px-5"
            data-testid="header-primary-cta-btn"
          >
            {requiresCall ? <Phone className="w-4 h-4 mr-2" /> : <ArrowRight className="w-4 h-4 mr-2" />}
            {headerActionLabel}
          </Button>
        </div>
      </header>

      <main className="relative px-4 pb-16 pt-8 sm:px-6 lg:px-8 lg:pt-10">
        <section className="max-w-6xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className={`${premiumPanelClass} overflow-hidden p-6 md:p-8 lg:p-10`}>
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1.08fr)_320px] lg:items-end">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-5" data-testid="results-hero-badges">
                  <Badge className="border-swave-primary/30 bg-swave-primary/15 text-swave-primary">
                    <Sparkles className="w-3 h-3 mr-1" />
                    Personalized for {result.business_name || 'Your Business'}
                  </Badge>
                  {laneLabel && <Badge className={laneLabel.color}>{laneLabel.tag}</Badge>}
                </div>

                <h1 className="font-outfit text-4xl font-semibold tracking-[-0.04em] text-white sm:text-5xl lg:text-6xl" data-testid="results-hero-heading">
                  {firstName}, here&apos;s <span className="bg-gradient-to-r from-white via-fuchsia-200 to-orange-200 bg-clip-text text-transparent">your next best move.</span>
                </h1>
                <p className="mt-5 max-w-2xl text-base leading-7 text-swave-text-body sm:text-lg" data-testid="results-hero-subtext">
                  We reviewed the strongest signals from your assessment, prioritized the most important fix first, and mapped the supporting improvements that can follow once momentum builds.
                </p>
              </div>

              <div className="rounded-[28px] border border-white/10 bg-white/[0.05] p-5" data-testid="results-hero-summary-card">
                <p className="text-[11px] uppercase tracking-[0.26em] text-swave-text-muted">Main solution</p>
                <h2 className="mt-3 font-outfit text-2xl font-medium text-white">{TAG_LABELS[primaryServiceTag] || 'Recommended service'}</h2>
                <p className="mt-3 text-sm leading-6 text-swave-text-body">{requiresCall ? 'This path starts with a strategy call so we can scope it properly.' : 'You can move forward directly, or request a proposal before committing.'}</p>
                <Button onClick={headerAction} className="btn-cta mt-5 w-full justify-center" data-testid="results-summary-primary-btn">
                  {requiresCall ? <Phone className="w-4 h-4 mr-2" /> : <ArrowRight className="w-4 h-4 mr-2" />}
                  {headerActionLabel}
                </Button>
              </div>
            </div>
          </motion.div>
        </section>

        <div className="max-w-6xl mx-auto mt-8 grid gap-8 xl:grid-cols-[minmax(0,1.08fr)_360px]">
          <div className="space-y-6 min-w-0">
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={sectionDelay(0)}
              data-testid="current-situation-section"
              className={`${secondaryPanelClass} p-6 md:p-7`}
            >
              <div className="flex items-center gap-2 mb-4">
                <Users className="w-5 h-5 text-swave-primary" />
                <h2 className="font-outfit text-xl font-semibold">Your current situation</h2>
              </div>
              <p className="text-swave-text-body leading-7" data-testid="situation-summary">{situationSummary}</p>
            </motion.section>

            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={sectionDelay(1)}
              data-testid="main-solution-section"
              className={`${premiumPanelClass} p-6 md:p-7`}
            >
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <div className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-swave-primary" />
                  <h2 className="font-outfit text-xl font-semibold">Main Solution</h2>
                </div>
                <Badge className="bg-swave-primary/15 text-swave-primary border-swave-primary/25" data-testid="primary-service-tag-badge">
                  {TAG_LABELS[primaryServiceTag] || primaryServiceTag.replace(/_/g, ' ')}
                </Badge>
                <Badge variant="outline" className={requiresCall ? 'border-amber-500/30 text-amber-300' : 'border-emerald-500/30 text-emerald-300'} data-testid="primary-service-call-badge">
                  {requiresCall ? 'Strategy call required' : 'Can start without a call'}
                </Badge>
              </div>

              <div className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_260px] lg:items-start">
                <div>
                  <h3 className="font-outfit text-3xl font-semibold text-white">{TAG_LABELS[primaryServiceTag] || 'Recommended service'}</h3>
                  <p className="mt-4 text-base leading-7 text-swave-text-body" data-testid="primary-service-reason">{primaryReason}</p>
                </div>
                <div className="rounded-[24px] border border-white/10 bg-white/[0.045] p-5">
                  <p className="text-[11px] uppercase tracking-[0.22em] text-swave-text-muted">Why this first</p>
                  <p className="mt-3 text-sm leading-6 text-swave-text-body">It is the most direct route to removing the current bottleneck before layering on secondary improvements.</p>
                </div>
              </div>

              <div className="mt-6 space-y-3">
                {primaryServices.length > 0 ? (
                  primaryServices.slice(0, 3).map((service) => {
                    const Icon = SERVICE_ICONS[service.id] || SERVICE_ICONS[service.service_tag] || SERVICE_ICONS[service.category] || Sparkles;
                    const hasSetup = Number(service.setup_cost || 0) > 0;
                    const hasMonthly = Number(service.monthly_cost || 0) > 0;
                    return (
                      <div key={service.id} className="rounded-[26px] border border-white/10 bg-white/[0.05] p-5" data-testid={`primary-service-option-${service.id}`}>
                        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                          <div className="flex items-start gap-4 min-w-0">
                            <div className="w-12 h-12 rounded-2xl bg-swave-primary/15 flex items-center justify-center flex-shrink-0">
                              <Icon className="w-5 h-5 text-swave-primary" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="font-semibold text-white">{service.name}</h4>
                                <Badge variant="outline" className="border-white/10 text-swave-text-muted text-[10px]">
                                  {SERVICE_TYPE_LABELS[service.service_type] || service.service_type}
                                </Badge>
                              </div>
                              <p className="mt-2 text-sm leading-6 text-swave-text-body">{service.description}</p>
                              {service.features?.length > 0 && (
                                <div className="flex flex-wrap gap-2 mt-3">
                                  {service.features.slice(0, 4).map((feature) => (
                                    <span key={feature} className="rounded-full border border-white/10 bg-black/20 px-2.5 py-1 text-[11px] text-swave-text-muted">
                                      {feature}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-left md:text-right shrink-0">
                            {hasSetup && <p className="text-xs text-swave-text-muted">Setup <span className="font-semibold text-white">EC${service.setup_cost}</span></p>}
                            {hasMonthly && <p className="mt-1 text-xs text-swave-text-muted">Monthly <span className="font-semibold text-white">EC${service.monthly_cost}/mo</span></p>}
                            {!hasSetup && !hasMonthly && <Badge variant="outline" className="border-green-500/30 text-green-400">Included</Badge>}
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="rounded-[24px] border border-white/10 bg-white/[0.05] p-5 text-sm text-swave-text-body" data-testid="primary-service-empty-state">
                    We&apos;ll confirm the exact service package during the next step, but this is the clearest first priority from your assessment.
                  </div>
                )}
              </div>
            </motion.section>

            {secondarySuggestions.length > 0 && (
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={sectionDelay(2)}
                data-testid="secondary-suggestions-section"
                className={`${secondaryPanelClass} p-6 md:p-7`}
              >
                <div className="flex items-center gap-2 mb-4">
                  <Layers3 className="w-5 h-5 text-amber-300" />
                  <h2 className="font-outfit text-xl font-semibold">Also Worth Improving Next</h2>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  {secondarySuggestions.map(({ tag, services }) => {
                    const featured = services[0];
                    const Icon = SERVICE_ICONS[tag] || SERVICE_ICONS[featured?.id] || Sparkles;
                    return (
                      <div key={tag} className="rounded-[24px] border border-white/10 bg-black/20 p-5" data-testid={`secondary-service-${tag}`}>
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center flex-shrink-0">
                            <Icon className="w-4 h-4 text-amber-300" />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-semibold text-white">{TAG_LABELS[tag] || tag.replace(/_/g, ' ')}</h3>
                              {featured && (
                                <Badge variant="outline" className="border-white/10 text-swave-text-muted text-[10px]">
                                  {SERVICE_TYPE_LABELS[featured.service_type] || featured.service_type}
                                </Badge>
                              )}
                            </div>
                            <p className="mt-2 text-sm leading-6 text-swave-text-body">{buildSecondaryReason(tag)}</p>
                          </div>
                        </div>
                        {featured && (
                          <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm text-swave-text-body">
                            <p className="font-medium text-white">{featured.name}</p>
                            <p className="mt-2 text-sm leading-6">{featured.description}</p>
                            <p className="mt-3 text-xs text-swave-text-muted">
                              {Number(featured.setup_cost || 0) > 0 && <span className="mr-3">Setup <span className="text-white font-semibold">EC${featured.setup_cost}</span></span>}
                              {Number(featured.monthly_cost || 0) > 0 && <span>Monthly <span className="text-white font-semibold">EC${featured.monthly_cost}/mo</span></span>}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </motion.section>
            )}

            {outcomes.length > 0 && (
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={sectionDelay(4)}
                data-testid="expected-outcomes-section"
                className={`${secondaryPanelClass} p-6 md:p-7`}
              >
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="w-5 h-5 text-emerald-400" />
                  <h2 className="font-outfit text-xl font-semibold">Expected Outcomes</h2>
                </div>
                <p className="text-sm leading-6 text-swave-text-body mb-5">
                  Results vary by business, but here&apos;s what you can realistically expect when the right fix is implemented first.
                </p>
                <ul className="grid gap-3 md:grid-cols-2">
                  {outcomes.map((outcome, i) => (
                    <li key={i} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-black/20 p-4">
                      <div className="w-8 h-8 rounded-full bg-emerald-500/15 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      </div>
                      <p className="text-sm leading-6 text-swave-text-body">{outcome}</p>
                    </li>
                  ))}
                </ul>
              </motion.section>
            )}
          </div>

          <motion.aside
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={sectionDelay(5)}
            className="space-y-4 min-w-0 xl:sticky xl:top-28 xl:self-start"
            data-testid="next-steps-section"
          >
            <div className={`${premiumPanelClass} p-6`}>
              <div className="flex items-center gap-2 mb-3">
                <ArrowRight className="w-5 h-5 text-swave-cta" />
                <h2 className="font-outfit text-xl font-semibold">Next Steps</h2>
              </div>
              <p className="text-sm leading-6 text-swave-text-body">
                {requiresCall
                  ? 'This main solution starts with a strategy call so we can scope it properly.'
                  : 'You can move ahead directly, or request a proposal first if you want a custom quote.'}
              </p>

              <div className="mt-5 space-y-3">
                <button
                  onClick={handleEmailPlan}
                  disabled={sendingEmail || emailSent}
                  className="w-full rounded-[22px] border border-white/10 bg-white/[0.05] p-5 text-left transition hover:border-swave-primary/40 disabled:opacity-60"
                  data-testid="email-plan-btn"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-11 h-11 rounded-2xl bg-blue-500/15 flex items-center justify-center flex-shrink-0">
                      {sendingEmail ? (
                        <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />
                      ) : emailSent ? (
                        <CheckCircle2 className="w-5 h-5 text-green-400" />
                      ) : (
                        <Mail className="w-5 h-5 text-blue-400" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-semibold text-white">{emailSent ? 'Plan Sent!' : 'Get This Plan by Email'}</h3>
                      <p className="mt-1 text-sm leading-6 text-swave-text-body">{emailSent ? 'Check your inbox to keep a copy for later.' : 'Save it to review on your own time.'}</p>
                    </div>
                  </div>
                </button>

                {requiresCall ? (
                  <>
                    <button
                      onClick={handleBookCall}
                      className="w-full rounded-[24px] border border-swave-cta/40 bg-swave-cta/10 p-5 text-left transition hover:bg-swave-cta/15"
                      data-testid="book-call-btn"
                    >
                      <div className="flex items-start gap-4">
                        <div className="w-11 h-11 rounded-2xl bg-swave-cta/20 flex items-center justify-center flex-shrink-0">
                          <Phone className="w-5 h-5 text-swave-cta" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-white">Book Strategy Call</h3>
                            <Badge className="bg-swave-cta text-white text-[10px]">Primary</Badge>
                          </div>
                          <p className="mt-1 text-sm leading-6 text-swave-text-body">Scope the right package before activation or invoicing.</p>
                        </div>
                      </div>
                    </button>

                    <RequestProposalButton
                      assessmentId={resultId}
                      variant="outline"
                      className="h-auto w-full justify-start rounded-[24px] border-indigo-500/40 bg-indigo-500/10 p-5 text-left hover:bg-indigo-500/15 overflow-hidden whitespace-normal"
                    >
                      <div className="flex items-start gap-4 w-full min-w-0">
                        <div className="w-11 h-11 rounded-2xl bg-indigo-500/20 flex items-center justify-center flex-shrink-0">
                          <FileText className="w-5 h-5 text-indigo-400" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold text-white">Request Proposal</h3>
                          <p className="mt-1 text-sm leading-6 text-swave-text-body">Prefer a custom scope before the call? Send the brief.</p>
                        </div>
                      </div>
                    </RequestProposalButton>
                  </>
                ) : (
                  <>
                    <button
                      onClick={handleStartNow}
                      disabled={startingNow}
                      className="w-full rounded-[24px] border border-emerald-500/30 bg-emerald-500/10 p-5 text-left transition hover:bg-emerald-500/15 disabled:opacity-60"
                      data-testid="start-now-btn"
                    >
                      <div className="flex items-start gap-4">
                        <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                          {startingNow ? <Loader2 className="w-5 h-5 text-emerald-400 animate-spin" /> : <ArrowRight className="w-5 h-5 text-emerald-400" />}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-white">Start Now</h3>
                            <Badge className="bg-emerald-500 text-white text-[10px]">Primary</Badge>
                          </div>
                          <p className="mt-1 text-sm leading-6 text-swave-text-body">Create your account and move straight into the next step.</p>
                        </div>
                      </div>
                    </button>

                    <RequestProposalButton
                      assessmentId={resultId}
                      variant="outline"
                      className="h-auto w-full justify-start rounded-[24px] border-indigo-500/40 bg-indigo-500/10 p-5 text-left hover:bg-indigo-500/15 overflow-hidden whitespace-normal"
                    >
                      <div className="flex items-start gap-4 w-full min-w-0">
                        <div className="w-11 h-11 rounded-2xl bg-indigo-500/20 flex items-center justify-center flex-shrink-0">
                          <FileText className="w-5 h-5 text-indigo-400" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold text-white">Request Proposal</h3>
                          <p className="mt-1 text-sm leading-6 text-swave-text-body">Want a custom quote before you commit? Send the brief here.</p>
                        </div>
                      </div>
                    </RequestProposalButton>
                  </>
                )}
              </div>
            </div>

            <div className={`${secondaryPanelClass} p-5`}>
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-swave-text-muted flex-shrink-0 mt-0.5" />
                <p className="text-sm leading-6 text-swave-text-body">
                  <strong className="text-white">Flow note:</strong>{' '}
                  {requiresCall
                    ? 'This primary service is classified as strategic or larger scope, so the journey stays assessment → lead → strategy call → approval.'
                    : 'This primary service can move forward without forcing a strategy call, though you can still book one if you want guidance.'}
                </p>
              </div>

              {!requiresCall && (
                <button
                  onClick={handleBookCall}
                  className="mt-4 inline-flex items-center justify-center rounded-full border border-white/10 px-4 py-2 text-sm text-swave-text-muted hover:border-swave-primary/40 hover:text-white transition"
                  data-testid="optional-book-call-btn"
                >
                  <Phone className="w-4 h-4 mr-2" />
                  Prefer to talk first? Book a strategy call
                </button>
              )}
            </div>
          </motion.aside>
        </div>
      </main>

      <footer className="border-t border-white/10 py-8 relative">
        <div className="max-w-6xl mx-auto px-4 text-center text-sm text-swave-text-muted sm:px-6 lg:px-8">
          <p>&copy; 2026 SWAVE Services. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
