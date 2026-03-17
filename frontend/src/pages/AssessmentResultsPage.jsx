import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import { toast } from 'sonner';
import {
  Loader2,
  AlertCircle,
  Phone,
  Mail,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Target,
  TrendingUp,
  BarChart3,
  Building2,
  DollarSign,
  Calendar,
  Globe,
  Smartphone,
  Share2,
  Zap,
  ChevronRight,
  Download,
  Play,
  Clock,
  Users,
  Star,
  FileText
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { RequestProposalButton } from '../components/CustomProposalModal';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';
const SWAVE_LOGO = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg";

// Service icons mapping
const SERVICE_ICONS = {
  social_management: Share2,
  content_creation: Sparkles,
  website_development: Globe,
  app_development: Smartphone,
  paid_advertising: TrendingUp,
  brand_strategy: Target,
  video_production: Play,
  analytics_reporting: BarChart3
};

// Tier colors for bundle display
const TIER_STYLES = {
  starter: { color: 'from-blue-500 to-cyan-500', border: 'border-blue-500/30', bg: 'bg-blue-500/10', text: 'text-blue-400' },
  growth: { color: 'from-purple-500 to-pink-500', border: 'border-purple-500/30', bg: 'bg-purple-500/10', text: 'text-purple-400' },
  scale: { color: 'from-orange-500 to-red-500', border: 'border-orange-500/30', bg: 'bg-orange-500/10', text: 'text-orange-400' }
};

export default function AssessmentResultsPage() {
  const { resultId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [startingNow, setStartingNow] = useState(false);

  useEffect(() => {
    loadResult();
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

  // ============== DATA EXTRACTION ==============

  const tierStyle = TIER_STYLES[result.recommended_tier] || TIER_STYLES.growth;
  const firstName = result.contact_name?.split(' ')[0] || 'there';
  const lane = result.lane; // "social" | "build" | "operations" | null
  
  // Lane-specific labels for hero section
  const LANE_LABELS = {
    social: { tag: 'Social Growth Focus', color: 'bg-pink-500/20 text-pink-400 border-pink-500/30' },
    build: { tag: 'Digital Build Focus', color: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
    operations: { tag: 'Operations Focus', color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' },
  };
  const laneLabel = lane ? LANE_LABELS[lane] : null;
  
  // Extract business gaps (from insights with priority high)
  const businessGaps = (result.insights || [])
    .filter(i => i.priority === 'high')
    .slice(0, 4);
  
  // Build all recommended services with service tag mapping
  const serviceTags = result.service_tags || [];
  
  const allRecommendedServices = [];
  if (result.tier_details) {
    allRecommendedServices.push({
      id: 'social_management',
      name: 'Social Media Management',
      description: `${result.tier_details.limits?.posts_per_month > 0 ? result.tier_details.limits.posts_per_month : 'Unlimited'} posts/month`,
      included: true,
      relevantLanes: ['social'],
      tags: ['social_management', 'content_creation'],
    });
  }
  if (result.website_recommendation) {
    allRecommendedServices.push({
      id: 'website_development',
      name: result.website_recommendation.package_name || 'Website Development',
      description: result.website_recommendation.description,
      included: true,
      relevantLanes: ['build'],
      tags: ['website_build', 'conversion_optimization'],
    });
  }
  if (result.app_recommendation) {
    allRecommendedServices.push({
      id: 'app_development',
      name: result.app_recommendation.package_name || 'App Development',
      description: result.app_recommendation.description,
      included: true,
      relevantLanes: ['build'],
      tags: ['app_development'],
    });
  }
  
  // Add automation service if tagged
  if (serviceTags.includes('automation_setup')) {
    allRecommendedServices.push({
      id: 'automation_setup',
      name: 'Operations & Automation Setup',
      description: 'Streamline booking, follow-ups, and workflows',
      included: true,
      relevantLanes: ['operations'],
      tags: ['automation_setup'],
    });
  }
  
  // Add conversion optimization if tagged but no website rec
  if (serviceTags.includes('conversion_optimization') && !result.website_recommendation) {
    allRecommendedServices.push({
      id: 'conversion_optimization',
      name: 'Conversion Optimization',
      description: 'Turn more visitors into paying customers',
      included: true,
      relevantLanes: ['build', 'social'],
      tags: ['conversion_optimization'],
    });
  }
  
  // Prioritize: services matching service_tags first, then lane-relevant, then others
  const recommendedServices = allRecommendedServices.sort((a, b) => {
    const aTagMatch = a.tags.some(t => serviceTags.includes(t)) ? 1 : 0;
    const bTagMatch = b.tags.some(t => serviceTags.includes(t)) ? 1 : 0;
    if (aTagMatch !== bTagMatch) return bTagMatch - aTagMatch;
    
    if (lane) {
      const aLaneMatch = a.relevantLanes.includes(lane) ? 1 : 0;
      const bLaneMatch = b.relevantLanes.includes(lane) ? 1 : 0;
      return bLaneMatch - aLaneMatch;
    }
    return 0;
  });
  
  // Lane-specific expected outcomes
  const LANE_OUTCOMES = {
    social: [
      { metric: 'Reach', description: 'Increased visibility across social platforms' },
      { metric: 'Engagement', description: 'Higher audience interaction and follower growth' },
      { metric: 'Consistency', description: 'Regular, professional content schedule' },
      { metric: 'Brand Voice', description: 'Cohesive messaging across channels' },
    ],
    build: [
      { metric: 'Online Presence', description: 'Professional digital storefront' },
      { metric: 'Lead Capture', description: 'Optimized funnels that convert visitors' },
      { metric: 'User Experience', description: 'Fast, modern, mobile-friendly design' },
      { metric: 'Scalability', description: 'Foundation built for future growth' },
    ],
    operations: [
      { metric: 'Efficiency', description: 'Automated workflows save hours weekly' },
      { metric: 'Organization', description: 'Centralized CRM and client management' },
      { metric: 'Reliability', description: 'Consistent booking and follow-up systems' },
      { metric: 'Growth Capacity', description: 'Handle more clients without more overhead' },
    ],
  };
  
  const expectedOutcomes = (lane && LANE_OUTCOMES[lane]) || [
    { metric: 'Reach', description: 'Increased visibility across platforms' },
    { metric: 'Engagement', description: 'Higher audience interaction rates' },
    { metric: 'Consistency', description: 'Regular, professional content presence' },
    { metric: 'Efficiency', description: 'Time saved on marketing tasks' }
  ];

  // Bundle option (only if relevant)
  const showBundleOption = result.recommended_tier && (result.website_recommendation || result.app_recommendation);

  return (
    <div className="min-h-screen bg-gradient-to-b from-swave-bg to-swave-bg-deep">
      {/* Header */}
      <header className="border-b border-swave-border/30 bg-swave-bg/80 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <img src={SWAVE_LOGO} alt="SWAVE" className="h-8 w-8 object-contain" />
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

      {/* ============================================
          HERO: YOUR GROWTH PLAN
          ============================================ */}
      <section className="relative overflow-hidden py-12 md:py-16 px-4">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-swave-primary/10 rounded-full blur-3xl" />
        </div>

        <div className="max-w-4xl mx-auto text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Badge className="bg-swave-primary/20 text-swave-primary border-swave-primary/30 mb-4">
              <Sparkles className="w-3 h-3 mr-1" />
              Personalized for {result.business_name || 'Your Business'}
            </Badge>
            {laneLabel && (
              <Badge className={`${laneLabel.color} ml-2 mb-4`}>
                {laneLabel.tag}
              </Badge>
            )}
            
            <h1 className="font-outfit text-4xl md:text-5xl font-bold mb-4">
              Hi {firstName}, here&apos;s{' '}
              <span className="gradient-text-primary">Your Growth Plan</span>
            </h1>
            
            <p className="text-lg text-swave-text-body max-w-2xl mx-auto">
              Based on your assessment, we&apos;ve identified key opportunities and recommended services to help {result.business_name || 'your business'} grow.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 pb-16">
        
        {/* ============================================
            SECTION A: IDENTIFIED BUSINESS GAPS
            ============================================ */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-10"
          data-testid="business-gaps-section"
        >
          <div className="flex items-center gap-2 mb-4">
            <Target className="w-5 h-5 text-red-400" />
            <h2 className="font-outfit text-xl font-bold">Identified Business Gaps</h2>
          </div>
          
          <div className="grid sm:grid-cols-2 gap-4">
            {businessGaps.length > 0 ? businessGaps.map((gap, i) => (
              <Card key={i} className="bg-swave-surface border-red-500/20 hover:border-red-500/40 transition-all">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-red-500/20 flex items-center justify-center flex-shrink-0">
                      <AlertCircle className="w-4 h-4 text-red-400" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">{gap.title}</p>
                      <p className="text-xs text-swave-text-muted mt-1">{gap.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )) : (
              <Card className="bg-swave-surface border-swave-border sm:col-span-2">
                <CardContent className="p-6 text-center">
                  <CheckCircle2 className="w-10 h-10 text-green-500 mx-auto mb-2" />
                  <p className="text-swave-text-muted">Your digital presence is in good shape! We can help you scale further.</p>
                </CardContent>
              </Card>
            )}
          </div>
        </motion.section>

        {/* ============================================
            SECTION B: RECOMMENDED SERVICES
            ============================================ */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-10"
          data-testid="recommended-services-section"
        >
          <div className="flex items-center gap-2 mb-4">
            <Zap className="w-5 h-5 text-swave-primary" />
            <h2 className="font-outfit text-xl font-bold">Recommended Services</h2>
          </div>
          
          <Card className="bg-swave-surface border-swave-border overflow-hidden">
            <div className={`h-1 bg-gradient-to-r ${tierStyle.color}`} />
            <CardContent className="p-6">
              {/* Core Service - Social Media */}
              <div className="space-y-4">
                {recommendedServices.map((service, i) => {
                  const Icon = SERVICE_ICONS[service.id] || Sparkles;
                  return (
                    <div key={i} className="flex items-center gap-4 p-4 rounded-xl bg-swave-bg border border-swave-border/50">
                      <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${tierStyle.color} flex items-center justify-center`}>
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-medium">{service.name}</h3>
                        <p className="text-sm text-swave-text-muted">{service.description}</p>
                      </div>
                      <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                    </div>
                  );
                })}
                
                {/* Tier features */}
                {result.tier_details?.features && (
                  <div className="mt-4 pt-4 border-t border-swave-border/30">
                    <p className="text-sm text-swave-text-muted mb-3">Additional features included:</p>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {result.tier_details.features.slice(0, 6).map((feature, i) => (
                        <div key={i} className="flex items-center gap-2 text-sm">
                          <CheckCircle2 className="w-4 h-4 text-swave-primary flex-shrink-0" />
                          <span className="text-swave-text-body">{feature}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.section>

        {/* ============================================
            SECTION C: EXPECTED OUTCOMES
            ============================================ */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mb-10"
          data-testid="expected-outcomes-section"
        >
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-green-500" />
            <h2 className="font-outfit text-xl font-bold">Expected Outcomes</h2>
          </div>
          
          <Card className="bg-swave-surface border-swave-border">
            <CardContent className="p-6">
              <p className="text-sm text-swave-text-muted mb-4">
                While results vary by business, our clients typically experience:
              </p>
              <div className="grid sm:grid-cols-2 gap-4">
                {expectedOutcomes.map((outcome, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-green-500/5 border border-green-500/20">
                    <div className="w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <CheckCircle2 className="w-3 h-3 text-green-500" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">{outcome.metric}</p>
                      <p className="text-xs text-swave-text-muted">{outcome.description}</p>
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Non-promissory disclaimer */}
              <p className="text-xs text-swave-text-muted mt-4 italic">
                * Outcomes depend on various factors including industry, market conditions, and implementation. 
                We&apos;ll discuss specific expectations during your strategy call.
              </p>
            </CardContent>
          </Card>
        </motion.section>

        {/* ============================================
            SECTION D: NEXT STEP OPTIONS (CTAs)
            ============================================ */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mb-10"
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
                  Ready to Get Started?
                </h3>
                <p className="text-swave-text-muted">
                  Choose how you&apos;d like to proceed with your growth plan
                </p>
              </div>
              
              <div className="grid sm:grid-cols-3 gap-4">
                {/* Email My Plan */}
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
                  <h4 className="font-semibold mb-1">{emailSent ? 'Plan Sent!' : 'Email My Plan'}</h4>
                  <p className="text-xs text-swave-text-muted">
                    {emailSent ? 'Check your inbox' : 'Get a copy to review later'}
                  </p>
                </button>
                
                {/* Book Strategy Call - PRIMARY */}
                <button
                  onClick={handleBookCall}
                  className="p-6 rounded-xl border-2 border-swave-primary bg-swave-primary/10 hover:bg-swave-primary/20 transition-all text-left group relative overflow-hidden"
                  data-testid="book-call-btn"
                >
                  <div className="absolute top-2 right-2">
                    <Badge className="bg-swave-cta text-white text-xs">Recommended</Badge>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-swave-primary/30 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <Phone className="w-6 h-6 text-swave-primary" />
                  </div>
                  <h4 className="font-semibold mb-1">Book Strategy Call</h4>
                  <p className="text-xs text-swave-text-muted">
                    Discuss your plan with our team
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
                  <h4 className="font-semibold mb-1">Start Now</h4>
                  <p className="text-xs text-swave-text-muted">
                    Create account & begin onboarding
                  </p>
                </button>
              </div>
              
              {/* Note about strategy call */}
              <div className="mt-6 p-4 rounded-lg bg-swave-bg border border-swave-border/50 flex items-start gap-3">
                <Clock className="w-5 h-5 text-swave-text-muted flex-shrink-0 mt-0.5" />
                <p className="text-sm text-swave-text-muted">
                  <strong className="text-white">Note:</strong> Service activation requires a strategy call with our team to ensure we&apos;re aligned on your goals and can deliver the best results.
                </p>
              </div>
              
              {/* Custom Proposal Option */}
              <div className="mt-6 pt-6 border-t border-swave-border/30 text-center">
                <p className="text-sm text-swave-text-muted mb-3">
                  Need something different? Have specific requirements?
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

        {/* ============================================
            BUNDLE & SAVE OPTIONS (Conditional)
            ============================================ */}
        {showBundleOption && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mb-10"
            data-testid="bundle-section"
          >
            <div className="flex items-center gap-2 mb-4">
              <Star className="w-5 h-5 text-swave-cta" />
              <h2 className="font-outfit text-xl font-bold">Bundle & Save Options</h2>
            </div>
            
            <Card className="bg-swave-surface border-swave-border">
              <CardHeader>
                <CardDescription>
                  Combine services for better results and savings
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className={`p-6 rounded-xl border ${tierStyle.border} ${tierStyle.bg}`}>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <Badge className={`${tierStyle.bg} ${tierStyle.text} border-none`}>
                        {result.tier_details?.name || 'Growth'} Bundle
                      </Badge>
                      <h3 className="font-outfit text-lg font-bold mt-2">
                        Complete {result.tier_details?.name || 'Growth'} Package
                      </h3>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-swave-text-muted">Starting from</p>
                      <p className="text-2xl font-bold">
                        EC${result.monthly_investment?.min || 0}
                        <span className="text-sm font-normal text-swave-text-muted">/mo</span>
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex flex-wrap gap-2 mb-4">
                    <Badge variant="outline" className="border-swave-border">Social Media</Badge>
                    {result.website_recommendation && <Badge variant="outline" className="border-swave-border">Website</Badge>}
                    {result.app_recommendation && <Badge variant="outline" className="border-swave-border">Mobile App</Badge>}
                  </div>
                  
                  <Button onClick={handleBookCall} className="w-full btn-cta">
                    Discuss Bundle Options
                    <ChevronRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.section>
        )}

        {/* Investment Summary (Collapsed) */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle className="font-outfit text-lg flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-green-500" />
                Investment Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-swave-bg border border-swave-border/50">
                  <p className="text-sm text-swave-text-muted mb-1">Monthly Investment</p>
                  <p className="text-xl font-bold">
                    EC${result.monthly_investment?.min || 0} - {result.monthly_investment?.max || 0}
                    <span className="text-sm font-normal text-swave-text-muted">/mo</span>
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-swave-bg border border-swave-border/50">
                  <p className="text-sm text-swave-text-muted mb-1">One-Time Setup</p>
                  <p className="text-xl font-bold">
                    EC${result.setup_investment?.min || 0} - {result.setup_investment?.max || 0}
                  </p>
                </div>
              </div>
              
              <p className="text-xs text-swave-text-muted mt-4">
                Final pricing will be confirmed during your strategy call based on your specific requirements.
              </p>
            </CardContent>
          </Card>
        </motion.section>
      </main>

      {/* Footer */}
      <footer className="border-t border-swave-border/30 py-8">
        <div className="max-w-6xl mx-auto px-4 text-center text-sm text-swave-text-muted">
          <p>© 2026 SWAVE Services. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
