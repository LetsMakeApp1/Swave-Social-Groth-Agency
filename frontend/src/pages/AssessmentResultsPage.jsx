import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import { toast } from 'sonner';
import {
  Loader2, AlertCircle, Phone, Mail, ArrowRight, CheckCircle2,
  Sparkles, Target, TrendingUp, BarChart3, Clock,
  Globe, Smartphone, Share2, Zap, Play, Users,
  Crosshair, Briefcase, Layers3
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { RequestProposalButton } from '../components/CustomProposalModal';
import AppLogo from '../components/AppLogo';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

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
        toast.success('Account created!', { description: 'Complete registration to continue...' });
        navigate('/register', { 
          state: { 
            email: result.email, 
            business_name: result.business_name,
            contact_name: result.contact_name,
            phone: result.phone,
            tier: result.recommended_tier,
            assessment_id: resultId,
            from_assessment: true,
            requires_strategy_call: result.requires_strategy_call !== false,
            lane: result.lane
          }
        });
      }
    } catch (error) {
      console.error('Failed to create account:', error);
      navigate('/register', { 
        state: { 
          email: result.email, 
          business_name: result.business_name,
          contact_name: result.contact_name,
          phone: result.phone,
          tier: result.recommended_tier,
          assessment_id: resultId,
          from_assessment: true,
          requires_strategy_call: result.requires_strategy_call !== false,
          lane: result.lane
        }
      });
    } finally {
      setStartingNow(false);
    }
  };

  // ============== LOADING & ERROR STATES ==============

  if (loading) {
    return (
      <div className="min-h-screen bg-swave-bg flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-swave-primary mx-auto mb-4" />
          <p className="text-swave-text-muted">Generating your growth plan...</p>
        </div>
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="min-h-screen bg-swave-bg flex items-center justify-center p-4">
        <Card className="max-w-md w-full bg-swave-surface border-swave-border">
          <CardContent className="p-8 text-center">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Assessment Not Found</h2>
            <p className="text-swave-text-muted mb-6">
              We couldn&apos;t find your growth plan. Please try again.
            </p>
            <Button onClick={() => navigate('/assessment')} className="btn-cta">
              Start New Assessment
            </Button>
          </CardContent>
        </Card>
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

  return (
    <div className="min-h-screen bg-gradient-to-b from-swave-bg to-swave-bg-deep">
      {/* Header */}
      <header className="border-b border-swave-border/30 bg-swave-bg/80 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <AppLogo className="h-8 w-8 object-contain" />
            <span className="font-outfit font-bold text-lg text-white">SWAVE</span>
          </Link>
          <Button 
            onClick={headerAction}
            className="btn-cta"
            data-testid="header-primary-cta-btn"
          >
            {requiresCall ? <Phone className="w-4 h-4 mr-2" /> : <ArrowRight className="w-4 h-4 mr-2" />}
            {headerActionLabel}
          </Button>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden py-12 md:py-16 px-4">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-swave-primary/10 rounded-full blur-3xl" />
        </div>
        <div className="max-w-4xl mx-auto text-center relative z-10">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex items-center justify-center gap-2 mb-4 flex-wrap">
              <Badge className="bg-swave-primary/20 text-swave-primary border-swave-primary/30">
                <Sparkles className="w-3 h-3 mr-1" />
                Personalized for {result.business_name || 'Your Business'}
              </Badge>
              {laneLabel && (
                <Badge className={laneLabel.color}>{laneLabel.tag}</Badge>
              )}
            </div>
            <h1 className="font-outfit text-4xl md:text-5xl font-bold mb-3">
              {firstName}, here&apos;s{' '}
              <span className="gradient-text-primary">Your Growth Plan</span>
            </h1>
          </motion.div>
        </div>
      </section>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 pb-16 space-y-10">

        {/* ====== 1. YOUR CURRENT SITUATION ====== */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={sectionDelay(0)}
          data-testid="current-situation-section"
        >
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-5 h-5 text-swave-primary" />
            <h2 className="font-outfit text-xl font-bold">Your Current Situation</h2>
          </div>
          <Card className="bg-swave-surface border-swave-border">
            <CardContent className="p-6">
              <p className="text-swave-text-body leading-relaxed" data-testid="situation-summary">
                {situationSummary}
              </p>
            </CardContent>
          </Card>
        </motion.section>

        {/* ====== 2. MAIN SOLUTION ====== */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={sectionDelay(1)}
          data-testid="main-solution-section"
        >
          <div className="flex items-center gap-2 mb-4">
            <Zap className="w-5 h-5 text-swave-primary" />
            <h2 className="font-outfit text-xl font-bold">Main Solution</h2>
          </div>
          <Card className="bg-swave-surface border-swave-primary/25 overflow-hidden">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="bg-swave-primary/15 text-swave-primary border-swave-primary/25" data-testid="primary-service-tag-badge">
                  {TAG_LABELS[primaryServiceTag] || primaryServiceTag.replace(/_/g, ' ')}
                </Badge>
                <Badge variant="outline" className={requiresCall ? 'border-amber-500/30 text-amber-300' : 'border-emerald-500/30 text-emerald-300'} data-testid="primary-service-call-badge">
                  {requiresCall ? 'Strategy call required' : 'Can start without a call'}
                </Badge>
              </div>
              <CardTitle className="font-outfit text-2xl">{TAG_LABELS[primaryServiceTag] || 'Recommended service'}</CardTitle>
              <CardDescription className="text-swave-text-muted leading-relaxed" data-testid="primary-service-reason">
                {primaryReason}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {primaryServices.length > 0 ? (
                <div className="grid gap-3">
                  {primaryServices.slice(0, 3).map((service) => {
                    const Icon = SERVICE_ICONS[service.id] || SERVICE_ICONS[service.service_tag] || SERVICE_ICONS[service.category] || Sparkles;
                    const hasSetup = Number(service.setup_cost || 0) > 0;
                    const hasMonthly = Number(service.monthly_cost || 0) > 0;
                    return (
                      <div key={service.id} className="rounded-2xl border border-swave-border bg-swave-bg/70 p-4" data-testid={`primary-service-option-${service.id}`}>
                        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="w-11 h-11 rounded-xl bg-swave-primary/15 flex items-center justify-center flex-shrink-0">
                              <Icon className="w-5 h-5 text-swave-primary" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-semibold text-sm">{service.name}</h3>
                                <Badge variant="outline" className="border-swave-border/60 text-swave-text-muted text-[10px]">
                                  {SERVICE_TYPE_LABELS[service.service_type] || service.service_type}
                                </Badge>
                              </div>
                              <p className="text-xs text-swave-text-muted mt-1">{service.description}</p>
                              {service.features?.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 mt-2">
                                  {service.features.slice(0, 4).map((feature) => (
                                    <span key={feature} className="text-[10px] px-2 py-0.5 rounded-full bg-swave-surface border border-swave-border/60 text-swave-text-muted">
                                      {feature}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="text-left md:text-right shrink-0">
                            {hasSetup && <p className="text-xs text-swave-text-muted">Setup <span className="font-semibold text-white">EC${service.setup_cost}</span></p>}
                            {hasMonthly && <p className="text-xs text-swave-text-muted">Monthly <span className="font-semibold text-white">EC${service.monthly_cost}/mo</span></p>}
                            {!hasSetup && !hasMonthly && <Badge variant="outline" className="border-green-500/30 text-green-400">Included</Badge>}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-2xl border border-swave-border bg-swave-bg/60 p-5 text-sm text-swave-text-muted" data-testid="primary-service-empty-state">
                  We&apos;ll confirm the exact service package during the next step, but this is the clearest first priority from your assessment.
                </div>
              )}
            </CardContent>
          </Card>
        </motion.section>

        {/* ====== 3. STRONG SECONDARY SUGGESTIONS ====== */}
        {secondarySuggestions.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={sectionDelay(2)}
            data-testid="secondary-suggestions-section"
          >
            <div className="flex items-center gap-2 mb-4">
              <Layers3 className="w-5 h-5 text-amber-400" />
              <h2 className="font-outfit text-xl font-bold">Also Worth Improving Next</h2>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {secondarySuggestions.map(({ tag, services }) => {
                const featured = services[0];
                const Icon = SERVICE_ICONS[tag] || SERVICE_ICONS[featured?.id] || Sparkles;
                return (
                  <Card key={tag} className="bg-swave-surface border-swave-border" data-testid={`secondary-service-${tag}`}>
                    <CardContent className="p-5 space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center flex-shrink-0">
                          <Icon className="w-4 h-4 text-amber-300" />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-semibold text-sm">{TAG_LABELS[tag] || tag.replace(/_/g, ' ')}</h3>
                            {featured && (
                              <Badge variant="outline" className="border-swave-border/60 text-swave-text-muted text-[10px]">
                                {SERVICE_TYPE_LABELS[featured.service_type] || featured.service_type}
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-swave-text-muted mt-1">{buildSecondaryReason(tag)}</p>
                        </div>
                      </div>
                      {featured && (
                        <div className="rounded-xl border border-swave-border/60 bg-swave-bg/60 p-3 text-xs text-swave-text-muted">
                          <p className="font-medium text-white">{featured.name}</p>
                          <p className="mt-1">{featured.description}</p>
                          <p className="mt-2">
                            {Number(featured.setup_cost || 0) > 0 && <span className="mr-3">Setup <span className="text-white font-semibold">EC${featured.setup_cost}</span></span>}
                            {Number(featured.monthly_cost || 0) > 0 && <span>Monthly <span className="text-white font-semibold">EC${featured.monthly_cost}/mo</span></span>}
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </motion.section>
        )}

        {/* ====== 5. EXPECTED OUTCOMES ====== */}
        {outcomes.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={sectionDelay(4)}
            data-testid="expected-outcomes-section"
          >
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-green-500" />
              <h2 className="font-outfit text-xl font-bold">Expected Outcomes</h2>
            </div>
            <Card className="bg-swave-surface border-swave-border">
              <CardContent className="p-6">
                <p className="text-xs text-swave-text-muted mb-4">
                  Results vary by business, but here&apos;s what you can realistically expect:
                </p>
                <ul className="space-y-3">
                  {outcomes.map((outcome, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <div className="w-5 h-5 rounded-full bg-green-500/15 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <CheckCircle2 className="w-3 h-3 text-green-500" />
                      </div>
                      <p className="text-sm text-swave-text-body">{outcome}</p>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-swave-text-muted mt-4 italic">
                  * We&apos;ll discuss specific expectations during your strategy call.
                </p>
              </CardContent>
            </Card>
          </motion.section>
        )}

        {/* ====== 6. NEXT STEPS (CTAs) ====== */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={sectionDelay(5)}
          data-testid="next-steps-section"
        >
          <div className="flex items-center gap-2 mb-4">
            <ArrowRight className="w-5 h-5 text-swave-cta" />
            <h2 className="font-outfit text-xl font-bold">Next Steps</h2>
          </div>
          <Card className="card-gradient-border overflow-hidden">
            <CardContent className="p-8">
              <div className="text-center mb-8">
                <h3 className="font-outfit text-2xl font-bold mb-2">
                  Ready to move forward?
                </h3>
                <p className="text-sm text-swave-text-muted">
                  {requiresCall
                    ? 'This main solution starts with a strategy call so we can scope it properly.'
                    : 'You can move ahead directly, or request a proposal if you want a custom quote first.'}
                </p>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                {/* Get This Plan by Email */}
                <button
                  onClick={handleEmailPlan}
                  disabled={sendingEmail || emailSent}
                  className="p-6 rounded-xl border border-swave-border bg-swave-surface hover:border-swave-primary/50 transition-all text-left group disabled:opacity-60"
                  data-testid="email-plan-btn"
                >
                  <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    {sendingEmail ? (
                      <Loader2 className="w-6 h-6 text-blue-400 animate-spin" />
                    ) : emailSent ? (
                      <CheckCircle2 className="w-6 h-6 text-green-400" />
                    ) : (
                      <Mail className="w-6 h-6 text-blue-400" />
                    )}
                  </div>
                  <h4 className="font-semibold mb-1 text-sm">{emailSent ? 'Plan Sent!' : 'Get This Plan by Email'}</h4>
                  <p className="text-xs text-swave-text-muted">
                    {emailSent ? 'Check your inbox' : 'Save it to review on your own time'}
                  </p>
                </button>

                {requiresCall ? (
                  <>
                    <button
                      onClick={handleBookCall}
                      className="p-6 rounded-xl text-left group relative overflow-hidden transition-all border-2 border-swave-cta bg-swave-cta/10 hover:bg-swave-cta/20 ring-1 ring-swave-cta/20"
                      data-testid="book-call-btn"
                    >
                      <div className="absolute top-2 right-2">
                        <Badge className="bg-swave-cta text-white text-xs">Primary</Badge>
                      </div>
                      <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform bg-swave-cta/30">
                        <Phone className="w-6 h-6 text-swave-cta" />
                      </div>
                      <h4 className="font-semibold mb-1 text-sm">Book Strategy Call</h4>
                      <p className="text-xs text-swave-text-muted">
                        Scope the right package before activation or invoicing.
                      </p>
                    </button>

                    <RequestProposalButton 
                      assessmentId={resultId}
                      variant="outline"
                      className="h-auto w-full justify-start rounded-xl border-swave-border bg-swave-surface p-6 text-left hover:border-swave-primary/50"
                    >
                      <div>
                        <h4 className="font-semibold mb-1 text-sm">Request Proposal</h4>
                        <p className="text-xs text-swave-text-muted">Prefer a custom scope before the call? Send the brief.</p>
                      </div>
                    </RequestProposalButton>
                  </>
                ) : (
                  <>
                    <button
                      onClick={handleStartNow}
                      disabled={startingNow}
                      className="p-6 rounded-xl text-left group relative overflow-hidden transition-all border-2 border-green-500/40 bg-green-500/10 hover:bg-green-500/15 disabled:opacity-60"
                      data-testid="start-now-btn"
                    >
                      <div className="absolute top-2 right-2">
                        <Badge className="bg-green-500 text-white text-xs">Primary</Badge>
                      </div>
                      <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                        {startingNow ? (
                          <Loader2 className="w-6 h-6 text-green-400 animate-spin" />
                        ) : (
                          <ArrowRight className="w-6 h-6 text-green-400" />
                        )}
                      </div>
                      <h4 className="font-semibold mb-1 text-sm">Start Now</h4>
                      <p className="text-xs text-swave-text-muted">
                        Create your account and move straight into the next step.
                      </p>
                    </button>

                    <RequestProposalButton 
                      assessmentId={resultId}
                      variant="outline"
                      className="h-auto w-full justify-start rounded-xl border-swave-border bg-swave-surface p-6 text-left hover:border-swave-primary/50"
                    >
                      <div>
                        <h4 className="font-semibold mb-1 text-sm">Request Proposal</h4>
                        <p className="text-xs text-swave-text-muted">Want a custom quote before you commit? Send the brief here.</p>
                      </div>
                    </RequestProposalButton>
                  </>
                )}
              </div>

              <div className="mt-6 p-4 rounded-lg bg-swave-bg border border-swave-border/50 flex items-start gap-3">
                <Clock className="w-5 h-5 text-swave-text-muted flex-shrink-0 mt-0.5" />
                <p className="text-sm text-swave-text-muted">
                  <strong className="text-white">Note:</strong>{' '}
                  {requiresCall
                    ? 'This primary service is classified as strategic or larger scope, so the flow stays assessment → lead → strategy call → approval.'
                    : 'This primary service can move forward without forcing a strategy call, though you can still book one if you want guidance.'}
                </p>
              </div>

              {!requiresCall && (
                <div className="mt-6 pt-6 border-t border-swave-border/30 text-center">
                  <button
                    onClick={handleBookCall}
                    className="inline-flex items-center justify-center rounded-full border border-swave-border px-4 py-2 text-sm text-swave-text-muted hover:border-swave-primary/40 hover:text-white transition"
                    data-testid="optional-book-call-btn"
                  >
                    <Phone className="w-4 h-4 mr-2" />
                    Prefer to talk first? Book a strategy call
                  </button>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.section>

      </main>

      {/* Footer */}
      <footer className="border-t border-swave-border/30 py-8">
        <div className="max-w-6xl mx-auto px-4 text-center text-sm text-swave-text-muted">
          <p>&copy; 2026 SWAVE Services. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
