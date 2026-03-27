import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import { toast } from 'sonner';
import {
  Loader2, AlertCircle, Phone, Mail, ArrowRight, CheckCircle2,
  Sparkles, Target, TrendingUp, BarChart3, DollarSign, Clock,
  Globe, Smartphone, Share2, Zap, Play, Users, Star, ChevronRight,
  ShieldAlert, Crosshair, ListChecks, Briefcase, Lightbulb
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

// Map service_tags to rate card service IDs for lookup
const TAG_TO_RATE_CARD = {
  social_management: ['social_starter', 'social_growth', 'social_premium'],
  content_creation: ['content_creation', 'video_reels'],
  website_build: ['website_rapid', 'website_growth', 'website_premium', 'landing_page'],
  conversion_optimization: ['website_growth', 'website_premium', 'landing_page'],
  app_development: ['app_lite', 'app_growth'],
  automation_setup: ['ops_automation', 'ops_process_cleanup'],
  paid_advertising: ['paid_ads_setup', 'paid_ads_management'],
  brand_strategy: ['brand_logo', 'brand_full']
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

// Map additional_interests to human-readable labels and descriptions
const INTEREST_LABELS = {
  social_media_growth: { label: 'Social Media Growth', desc: 'Build a consistent presence and engaged audience across platforms.' },
  website_online_presence: { label: 'Website & Online Presence', desc: 'Create or improve your digital storefront so customers can find and trust you.' },
  automations_systems: { label: 'Automations & Systems', desc: 'Save time by automating bookings, follow-ups, invoicing, and other repetitive tasks.' },
  branding_content: { label: 'Branding & Content Creation', desc: 'Develop a strong visual identity and professional content that builds recognition.' },
  lead_gen_ads: { label: 'Lead Generation & Ads', desc: 'Reach new audiences and turn traffic into paying customers through targeted campaigns.' },
  not_sure: { label: 'Exploring Options', desc: "No worries — we'll help you figure out the right priorities during your strategy call." }
};

// Map additional_interests to service_tags for enhanced service recommendations
const INTEREST_TO_TAGS = {
  social_media_growth: ['social_management', 'content_creation'],
  website_online_presence: ['website_build', 'conversion_optimization'],
  automations_systems: ['automation_setup'],
  branding_content: ['brand_strategy', 'content_creation'],
  lead_gen_ads: ['paid_advertising', 'conversion_optimization']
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

function matchRateCardServices(serviceTags, lane, rateCardServices, additionalInterests) {
  if (!rateCardServices?.length) return [];

  // Merge additional_interests into service tags for enhanced matching
  const allTags = new Set(serviceTags);
  (additionalInterests || []).forEach(interest => {
    (INTEREST_TO_TAGS[interest] || []).forEach(tag => allTags.add(tag));
  });

  // Build a set of relevant rate card IDs from merged tags
  const relevantIds = new Set();
  allTags.forEach(tag => {
    (TAG_TO_RATE_CARD[tag] || []).forEach(id => relevantIds.add(id));
  });

  // Filter rate card services
  const matched = rateCardServices.filter(s => relevantIds.has(s.id) && s.active !== false);

  // Deduplicate by category — keep the most relevant tier per category
  const byCat = {};
  matched.forEach(s => {
    const cat = s.category || s.id;
    if (!byCat[cat]) {
      byCat[cat] = s;
    } else {
      // Keep the cheaper one unless the more expensive one is clearly better matched
      if (s.monthly_cost > 0 && byCat[cat].monthly_cost === 0) byCat[cat] = s;
    }
  });

  // Sort: lane-relevant services first
  const lanePriority = lane ? (LANE_TAG_PRIORITY[lane] || []) : [];
  return Object.values(byCat).sort((a, b) => {
    const aTag = serviceTags.find(t => (TAG_TO_RATE_CARD[t] || []).includes(a.id));
    const bTag = serviceTags.find(t => (TAG_TO_RATE_CARD[t] || []).includes(b.id));
    const ai = aTag ? lanePriority.indexOf(aTag) : -1;
    const bi = bTag ? lanePriority.indexOf(bTag) : -1;
    if (ai === -1 && bi === -1) return 0;
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  });
}

function isHighIntent(result) {
  const submission = result.submission || {};
  const budgetRange = submission.budget_range || '';
  const timeline = submission.timeline || '';
  const investmentMindset = submission.investment_mindset || '';
  const decisionMaker = submission.decision_maker || '';
  
  let score = 0;
  if (['500_1000', '1000_2500', '2500_plus'].includes(budgetRange)) score++;
  if (['asap', 'this_month', '1_3_months'].includes(timeline)) score++;
  if (['invest_now', 'ready_to_invest'].includes(investmentMindset)) score++;
  if (decisionMaker === 'yes') score++;
  return score >= 2;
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
            requires_strategy_call: true,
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
          requires_strategy_call: true,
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
  const additionalInterests = result.additional_interests || [];
  const highIntent = isHighIntent(result);
  const situationSummary = generateSituationSummary(result);
  const problems = generateProblems(serviceTags, lane);
  const actions = generateActions(serviceTags, lane);
  const outcomes = generateOutcomes(serviceTags, lane);
  const matchedServices = matchRateCardServices(serviceTags, lane, rateCardServices, additionalInterests);
  
  // Filter additional_interests to exclude those already strongly covered by service_tags
  const interestsToShow = additionalInterests.filter(i => i !== 'not_sure' && INTEREST_LABELS[i]);

  const LANE_LABELS = {
    social: { tag: 'Social Growth Focus', color: 'bg-pink-500/20 text-pink-400 border-pink-500/30' },
    build: { tag: 'Digital Build Focus', color: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
    operations: { tag: 'Operations Focus', color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' },
  };
  const laneLabel = lane ? LANE_LABELS[lane] : null;

  const sectionDelay = (i) => ({ delay: 0.1 + i * 0.08 });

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
            onClick={handleBookCall}
            className="btn-cta"
            data-testid="header-book-call-btn"
          >
            <Phone className="w-4 h-4 mr-2" />
            Book Strategy Call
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

        {/* ====== 2. WHAT'S HOLDING YOU BACK ====== */}
        {problems.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={sectionDelay(1)}
            data-testid="holding-back-section"
          >
            <div className="flex items-center gap-2 mb-4">
              <ShieldAlert className="w-5 h-5 text-red-400" />
              <h2 className="font-outfit text-xl font-bold">What&apos;s Holding You Back</h2>
            </div>
            <Card className="bg-swave-surface border-red-500/20">
              <CardContent className="p-6">
                <ul className="space-y-3">
                  {problems.map((item, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-red-500/15 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <AlertCircle className="w-3.5 h-3.5 text-red-400" />
                      </div>
                      <p className="text-sm text-swave-text-body">{item.problem}</p>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </motion.section>
        )}

        {/* ====== 3. WHAT YOU SHOULD DO NEXT ====== */}
        {actions.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={sectionDelay(2)}
            data-testid="action-plan-section"
          >
            <div className="flex items-center gap-2 mb-4">
              <ListChecks className="w-5 h-5 text-swave-primary" />
              <h2 className="font-outfit text-xl font-bold">What You Should Do Next</h2>
            </div>
            <Card className="bg-swave-surface border-swave-primary/20">
              <CardContent className="p-6">
                <ol className="space-y-3">
                  {actions.map((action, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-swave-primary/15 flex items-center justify-center flex-shrink-0 mt-0.5 text-xs font-bold text-swave-primary">
                        {i + 1}
                      </span>
                      <p className="text-sm text-swave-text-body">{action}</p>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          </motion.section>
        )}

        {/* ====== 4. RECOMMENDED SERVICES ====== */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={sectionDelay(3)}
          data-testid="recommended-services-section"
        >
          <div className="flex items-center gap-2 mb-4">
            <Zap className="w-5 h-5 text-swave-primary" />
            <h2 className="font-outfit text-xl font-bold">Recommended Services</h2>
          </div>
          <div className="space-y-3">
            {matchedServices.length > 0 ? matchedServices.map((service, i) => {
              const Icon = SERVICE_ICONS[service.id] || SERVICE_ICONS[service.category] || Sparkles;
              const hasMonthly = service.monthly_cost > 0;
              const hasSetup = service.setup_cost > 0;
              return (
                <Card key={i} className="bg-swave-surface border-swave-border hover:border-swave-primary/30 transition-all">
                  <CardContent className="p-5">
                    <div className="flex items-start gap-4">
                      <div className="w-11 h-11 rounded-xl bg-swave-primary/15 flex items-center justify-center flex-shrink-0">
                        <Icon className="w-5 h-5 text-swave-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="font-medium text-sm">{service.name}</h3>
                            <p className="text-xs text-swave-text-muted mt-0.5">{service.description}</p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            {hasSetup && (
                              <p className="text-xs text-swave-text-muted">
                                Setup: <span className="font-semibold text-white">EC${service.setup_cost}</span>
                              </p>
                            )}
                            {hasMonthly && (
                              <p className="text-xs text-swave-text-muted">
                                Monthly: <span className="font-semibold text-white">EC${service.monthly_cost}/mo</span>
                              </p>
                            )}
                            {!hasSetup && !hasMonthly && (
                              <Badge variant="outline" className="text-xs border-green-500/30 text-green-400">Included</Badge>
                            )}
                          </div>
                        </div>
                        {service.features?.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {service.features.slice(0, 4).map((f, j) => (
                              <span key={j} className="text-[10px] px-2 py-0.5 rounded-full bg-swave-bg border border-swave-border/50 text-swave-text-muted">
                                {f}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            }) : (
              <Card className="bg-swave-surface border-swave-border">
                <CardContent className="p-6 text-center">
                  <p className="text-swave-text-muted text-sm">
                    We&apos;ll recommend specific services during your strategy call based on your goals.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </motion.section>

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

        {/* ====== 5.5 WHAT YOU MAY ALSO WANT TO IMPROVE ====== */}
        {interestsToShow.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={sectionDelay(4.5)}
            data-testid="additional-interests-section"
          >
            <div className="flex items-center gap-2 mb-4">
              <Lightbulb className="w-5 h-5 text-amber-400" />
              <h2 className="font-outfit text-xl font-bold">What You May Also Want to Improve</h2>
            </div>
            <Card className="bg-swave-surface border-swave-border">
              <CardContent className="p-6">
                <p className="text-xs text-swave-text-muted mb-4">
                  Based on what you told us, here are some additional areas we can help with:
                </p>
                <div className="space-y-3">
                  {interestsToShow.map((interest, i) => {
                    const info = INTEREST_LABELS[interest];
                    if (!info) return null;
                    return (
                      <div key={i} className="flex items-start gap-3">
                        <div className="w-6 h-6 rounded-full bg-amber-500/15 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Sparkles className="w-3 h-3 text-amber-400" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{info.label}</p>
                          <p className="text-xs text-swave-text-muted mt-0.5">{info.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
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
                  Pick the option that works best for you.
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

                {/* Book Strategy Call — visually emphasized if high intent */}
                <button
                  onClick={handleBookCall}
                  className={`p-6 rounded-xl text-left group relative overflow-hidden transition-all ${
                    highIntent
                      ? 'border-2 border-swave-cta bg-swave-cta/10 hover:bg-swave-cta/20 ring-1 ring-swave-cta/20'
                      : 'border-2 border-swave-primary bg-swave-primary/10 hover:bg-swave-primary/20'
                  }`}
                  data-testid="book-call-btn"
                >
                  <div className="absolute top-2 right-2">
                    <Badge className="bg-swave-cta text-white text-xs">Recommended</Badge>
                  </div>
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform ${
                    highIntent ? 'bg-swave-cta/30' : 'bg-swave-primary/30'
                  }`}>
                    <Phone className={`w-6 h-6 ${highIntent ? 'text-swave-cta' : 'text-swave-primary'}`} />
                  </div>
                  <h4 className="font-semibold mb-1 text-sm">Book Your Strategy Call</h4>
                  <p className="text-xs text-swave-text-muted">
                    Let&apos;s discuss your plan and next moves
                  </p>
                </button>

                {/* Start Now */}
                <button
                  onClick={handleStartNow}
                  disabled={startingNow}
                  className="p-6 rounded-xl border border-swave-border bg-swave-surface hover:border-green-500/50 transition-all text-left group disabled:opacity-60"
                  data-testid="start-now-btn"
                >
                  <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    {startingNow ? (
                      <Loader2 className="w-6 h-6 text-green-400 animate-spin" />
                    ) : (
                      <ArrowRight className="w-6 h-6 text-green-400" />
                    )}
                  </div>
                  <h4 className="font-semibold mb-1 text-sm">Start Now</h4>
                  <p className="text-xs text-swave-text-muted">
                    Create your account and begin onboarding
                  </p>
                </button>
              </div>

              <div className="mt-6 p-4 rounded-lg bg-swave-bg border border-swave-border/50 flex items-start gap-3">
                <Clock className="w-5 h-5 text-swave-text-muted flex-shrink-0 mt-0.5" />
                <p className="text-sm text-swave-text-muted">
                  <strong className="text-white">Note:</strong> Service activation requires a strategy call with our team to ensure we&apos;re aligned on your goals.
                </p>
              </div>

              {/* Custom Proposal Option */}
              <div className="mt-6 pt-6 border-t border-swave-border/30 text-center">
                <p className="text-sm text-swave-text-muted mb-3">
                  Need something custom?
                </p>
                <RequestProposalButton 
                  assessmentId={resultId}
                  variant="outline"
                  className="border-swave-border hover:border-swave-primary/50"
                />
              </div>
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
