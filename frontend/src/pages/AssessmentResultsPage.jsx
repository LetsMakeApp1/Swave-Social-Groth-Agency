import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Loader2, Check, ChevronRight, Star, Zap, Globe, Smartphone, 
  TrendingUp, DollarSign, Calendar, Phone, Mail, Download,
  CheckCircle2, ArrowRight, Sparkles, Target, Users, BarChart3,
  AlertCircle, Clock, Building2
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Progress } from '../components/ui/progress';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';
const SWAVE_LOGO = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg";

// Tier configuration
const TIER_CONFIG = {
  starter: {
    name: 'Starter',
    tagline: 'Launch Your Digital Presence',
    color: 'from-blue-500 to-cyan-500',
    textColor: 'text-blue-400',
    bgColor: 'bg-blue-500/10',
    borderColor: 'border-blue-500/30',
    icon: Zap
  },
  growth: {
    name: 'Growth',
    tagline: 'Scale Your Business',
    color: 'from-purple-500 to-pink-500',
    textColor: 'text-purple-400',
    bgColor: 'bg-purple-500/10',
    borderColor: 'border-purple-500/30',
    icon: TrendingUp,
    popular: true
  },
  scale: {
    name: 'Scale',
    tagline: 'Dominate Your Market',
    color: 'from-orange-500 to-red-500',
    textColor: 'text-orange-400',
    bgColor: 'bg-orange-500/10',
    borderColor: 'border-orange-500/30',
    icon: Star
  }
};

// Website package configuration
const WEBSITE_PACKAGES = {
  rapid_launch: {
    name: 'Rapid Launch',
    description: 'Get online fast with a professional presence',
    features: ['Up to 5 pages', 'Mobile-first design', 'Contact/booking forms', 'Basic SEO'],
    icon: Zap
  },
  growth_site: {
    name: 'Growth Site',
    description: 'A website designed to generate leads',
    features: ['Up to 10 pages', 'Lead capture funnels', 'Advanced SEO', 'Analytics dashboard'],
    icon: TrendingUp
  },
  premium_platform: {
    name: 'Premium Platform',
    description: 'A scalable digital platform',
    features: ['15+ pages', 'Custom UI/UX', 'CRM integration', 'Multi-location support'],
    icon: Star
  }
};

// App package configuration
const APP_PACKAGES = {
  app_lite: {
    name: 'App Lite',
    description: 'Essential mobile features',
    features: ['Booking system', 'Push notifications', 'Basic catalog', 'iOS & Android'],
    icon: Smartphone
  },
  app_growth: {
    name: 'App Growth',
    description: 'Full-featured business app',
    features: ['All Lite features', 'Loyalty program', 'In-app payments', 'Analytics'],
    icon: TrendingUp
  },
  app_premium: {
    name: 'App Premium',
    description: 'Enterprise-grade solution',
    features: ['All Growth features', 'Custom integrations', 'Advanced automation', 'Priority support'],
    icon: Star
  }
};

// Business type personalization for results page
const BUSINESS_TYPE_RESULTS_COPY = {
  service: {
    heroTitle: "Your Service Business Growth Plan",
    heroSubtitle: "We've analyzed your service business needs and created a personalized roadmap.",
    ctaText: "Let's build your booking system"
  },
  ecommerce: {
    heroTitle: "Your E-Commerce Growth Plan",
    heroSubtitle: "Here's how we can help your online store scale.",
    ctaText: "Let's optimize your store"
  },
  local: {
    heroTitle: "Your Local Business Growth Plan",
    heroSubtitle: "Get found by more customers in your area.",
    ctaText: "Let's boost your local presence"
  },
  creator: {
    heroTitle: "Your Creator Growth Plan",
    heroSubtitle: "Build your personal brand and monetize your audience.",
    ctaText: "Let's grow your audience"
  },
  startup: {
    heroTitle: "Your Startup Growth Plan",
    heroSubtitle: "Launch and scale with the right digital foundation.",
    ctaText: "Let's accelerate your startup"
  },
  agency: {
    heroTitle: "Your Agency Growth Plan",
    heroSubtitle: "Scale your agency with better systems and client management.",
    ctaText: "Let's streamline your agency"
  },
  other: {
    heroTitle: "Your Custom Growth Plan",
    heroSubtitle: "Based on your unique needs, here's our recommendation.",
    ctaText: "Let's get started"
  }
};

const getBusinessTypeCopy = (submission) => {
  const types = submission?.business_type || [];
  const primaryType = types[0] || 'other';
  return BUSINESS_TYPE_RESULTS_COPY[primaryType] || BUSINESS_TYPE_RESULTS_COPY.other;
};

export default function AssessmentResultsPage() {
  const { resultId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [activeSection, setActiveSection] = useState('overview');

  useEffect(() => {
    loadResult();
  }, [resultId]);

  const loadResult = async () => {
    try {
      // Use assessment endpoint (not quiz)
      const res = await axios.get(`${API_URL}/assessment/result/${resultId}`);
      setResult(res.data);
    } catch (err) {
      console.error('Failed to load assessment result:', err);
      setError('Assessment result not found');
    } finally {
      setLoading(false);
    }
  };

  const handleScheduleCall = () => {
    navigate('/book-call', { state: { assessmentId: resultId, ...result } });
  };

  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const handleEmailEstimate = async () => {
    if (!result?.email) {
      toast.error('No email associated with this assessment');
      return;
    }
    
    setSendingEmail(true);
    try {
      // Use assessment endpoint (not quiz)
      await axios.post(`${API_URL}/assessment/result/${resultId}/email-estimate`);
      setEmailSent(true);
      toast.success('Estimate sent!', {
        description: `Check your inbox at ${result.email}`
      });
    } catch (error) {
      console.error('Failed to send email:', error);
      toast.error('Failed to send estimate', {
        description: error.response?.data?.detail || 'Please try again'
      });
    } finally {
      setSendingEmail(false);
    }
  };

  const handleStartOnboarding = async () => {
    // Create lead from assessment result
    try {
      // Use assessment endpoint (not quiz)
      const leadRes = await axios.post(`${API_URL}/assessment/result/${resultId}/create-lead`);
      if (leadRes.data.status === 'exists') {
        toast.info('Account exists', { description: 'Redirecting to login...' });
        navigate('/login', { state: { email: result.email } });
      } else {
        toast.success('Let\'s get you set up!', { description: 'Redirecting to registration...' });
        // Pass assessment data to registration
        navigate('/register', { state: { 
          email: result.email, 
          business_name: result.business_name,
          contact_name: result.contact_name,
          phone: result.phone,
          tier: result.recommended_tier,
          assessment_id: resultId,
          from_assessment: true
        }});
      }
    } catch (error) {
      console.error('Failed to create lead:', error);
      // Still redirect to register with assessment data
      navigate('/register', { state: { 
        email: result.email, 
        business_name: result.business_name,
        contact_name: result.contact_name,
        phone: result.phone,
        tier: result.recommended_tier,
        assessment_id: resultId,
        from_assessment: true
      }});
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-swave-bg flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-swave-secondary mx-auto mb-4" />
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
              We couldn&apos;t find your assessment results. Please try again.
            </p>
            <Button onClick={() => navigate('/assessment')} className="bg-swave-secondary">
              Start New Assessment
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const tier = TIER_CONFIG[result.recommended_tier] || TIER_CONFIG.growth;
  const TierIcon = tier.icon;
  const businessTypeCopy = getBusinessTypeCopy(result.submission);

  return (
    <div className="min-h-screen bg-swave-bg">
      {/* Header */}
      <header className="border-b border-swave-border bg-swave-bg/80 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <img src={SWAVE_LOGO} alt="SWAVE" className="h-8 w-8 object-contain" />
            <span className="font-outfit font-bold text-lg text-white">SWAVE</span>
          </Link>
          <Button 
            onClick={handleScheduleCall}
            className="bg-swave-secondary hover:bg-swave-secondary-glow rounded-full"
          >
            <Phone className="w-4 h-4 mr-2" />
            Schedule Call
          </Button>
        </div>
      </header>

      {/* Hero Section - Personalized by business type */}
      <section className="relative overflow-hidden">
        <div className={`absolute inset-0 bg-gradient-to-br ${tier.color} opacity-10`} />
        <div className="max-w-6xl mx-auto px-4 py-12 relative">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-swave-surface border border-swave-border mb-6">
              <Sparkles className="w-4 h-4 text-swave-secondary" />
              <span className="text-sm">{businessTypeCopy.heroTitle}</span>
            </div>
            
            <h1 className="font-outfit text-3xl md:text-5xl font-bold mb-4">
              Hi {result.contact_name?.split(' ')[0] || 'there'}, here&apos;s your roadmap
            </h1>
            
            <p className="text-lg text-swave-text-muted max-w-2xl mx-auto mb-8">
              {businessTypeCopy.heroSubtitle}{' '}
              <span className="text-white font-medium">{result.business_name || 'your business'}</span>
            </p>
            
            {/* Quick Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto">
              {[
                { label: 'Recommended Tier', value: tier.name, icon: TierIcon, color: tier.textColor },
                { label: 'Monthly Investment', value: `EC$${result.monthly_investment?.min || 0} - ${result.monthly_investment?.max || 0}`, icon: DollarSign, color: 'text-green-400' },
                { label: 'Setup Investment', value: `EC$${result.setup_investment?.min || 0} - ${result.setup_investment?.max || 0}`, icon: Building2, color: 'text-blue-400' },
                { label: 'Readiness Score', value: `${result.readiness_score || 0}%`, icon: Target, color: 'text-purple-400' }
              ].map((stat, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 * i }}
                  className="p-4 rounded-xl bg-swave-surface border border-swave-border"
                >
                  <stat.icon className={`w-5 h-5 ${stat.color} mb-2`} />
                  <p className="text-xs text-swave-text-muted">{stat.label}</p>
                  <p className="font-bold">{stat.value}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Navigation Tabs */}
        <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'social', label: 'Social Media' },
            { id: 'website', label: 'Website' },
            { id: 'app', label: 'Mobile App' },
            { id: 'investment', label: 'Investment' }
          ].map((tab) => (
            <Button
              key={tab.id}
              variant={activeSection === tab.id ? 'default' : 'outline'}
              onClick={() => setActiveSection(tab.id)}
              className={activeSection === tab.id 
                ? 'bg-swave-secondary' 
                : 'border-swave-border text-swave-text-muted hover:text-white'}
            >
              {tab.label}
            </Button>
          ))}
        </div>

        {/* Overview Section */}
        {activeSection === 'overview' && (
          <div className="space-y-8">
            {/* Recommended Tier Card */}
            <Card className={`bg-swave-surface border-2 ${tier.borderColor} overflow-hidden`}>
              <div className={`h-2 bg-gradient-to-r ${tier.color}`} />
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <Badge className={`${tier.bgColor} ${tier.textColor} mb-2`}>
                      Recommended Plan
                    </Badge>
                    <CardTitle className="font-outfit text-2xl">
                      {result.tier_details?.name || tier.name} Tier
                    </CardTitle>
                    <CardDescription>{tier.tagline}</CardDescription>
                  </div>
                  <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${tier.color} flex items-center justify-center`}>
                    <TierIcon className="w-8 h-8 text-white" />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-swave-text-muted mb-4">
                  {result.tier_details?.description || 'This tier is perfect for your current business stage and goals.'}
                </p>
                
                <h4 className="font-medium mb-3">What&apos;s included:</h4>
                <div className="grid sm:grid-cols-2 gap-2 mb-6">
                  {(result.tier_details?.features || []).map((feature, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
                      <span className="text-sm">{feature}</span>
                    </div>
                  ))}
                </div>
                
                <div className="flex items-center justify-between p-4 rounded-xl bg-swave-bg">
                  <div>
                    <p className="text-sm text-swave-text-muted">Monthly Investment</p>
                    <p className="text-2xl font-bold">
                      EC${result.tier_details?.monthly_cost || 0}<span className="text-sm font-normal text-swave-text-muted">/month</span>
                    </p>
                  </div>
                  <Button onClick={handleScheduleCall} className="bg-swave-secondary rounded-full">
                    Get Started
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Key Insights */}
            <Card className="bg-swave-surface border-swave-border">
              <CardHeader>
                <CardTitle className="font-outfit text-lg flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-purple-500" />
                  Key Insights
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {(result.insights || []).map((insight, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1 * i }}
                      className={`p-4 rounded-xl border ${
                        insight.priority === 'high' 
                          ? 'bg-red-500/5 border-red-500/20' 
                          : insight.priority === 'medium'
                            ? 'bg-yellow-500/5 border-yellow-500/20'
                            : 'bg-swave-bg border-swave-border'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          insight.priority === 'high' ? 'bg-red-500/20' : 
                          insight.priority === 'medium' ? 'bg-yellow-500/20' : 'bg-swave-surface'
                        }`}>
                          {insight.icon === 'alert' ? <AlertCircle className="w-4 h-4 text-red-400" /> :
                           insight.icon === 'target' ? <Target className="w-4 h-4 text-purple-400" /> :
                           insight.icon === 'trending' ? <TrendingUp className="w-4 h-4 text-green-400" /> :
                           <Sparkles className="w-4 h-4 text-swave-secondary" />}
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-sm">{insight.title}</p>
                          <p className="text-sm text-swave-text-muted">{insight.description}</p>
                        </div>
                        {insight.priority && (
                          <Badge variant="outline" className={
                            insight.priority === 'high' ? 'border-red-500/50 text-red-400' :
                            insight.priority === 'medium' ? 'border-yellow-500/50 text-yellow-400' :
                            'border-swave-border text-swave-text-muted'
                          }>
                            {insight.priority}
                          </Badge>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Challenges Addressed */}
            {result.challenges_addressed && result.challenges_addressed.length > 0 && (
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit text-lg flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-green-500" />
                    How We&apos;ll Solve Your Challenges
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {result.challenges_addressed.map((item, i) => (
                      <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-swave-bg">
                        <div className="w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Check className="w-3 h-3 text-green-500" />
                        </div>
                        <div>
                          <p className="font-medium text-sm">{item.challenge}</p>
                          <p className="text-sm text-swave-text-muted">{item.solution}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Social Media Section */}
        {activeSection === 'social' && (
          <div className="space-y-6">
            <Card className="bg-swave-surface border-swave-border">
              <CardHeader>
                <CardTitle className="font-outfit text-lg">Social Media Strategy</CardTitle>
                <CardDescription>Your recommended content and engagement plan</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* Posting Limits */}
                  <div className="p-4 rounded-xl bg-swave-bg">
                    <h4 className="font-medium mb-3">Monthly Content Allocation</h4>
                    <div className="grid sm:grid-cols-3 gap-4">
                      <div className="text-center p-4 rounded-lg bg-swave-surface">
                        <p className="text-3xl font-bold text-swave-secondary">
                          {result.social_media?.posts_per_month || 12}
                        </p>
                        <p className="text-sm text-swave-text-muted">Posts/Month</p>
                      </div>
                      <div className="text-center p-4 rounded-lg bg-swave-surface">
                        <p className="text-3xl font-bold text-pink-400">
                          {result.social_media?.reels_enabled ? '✓' : '—'}
                        </p>
                        <p className="text-sm text-swave-text-muted">Reels/Videos</p>
                      </div>
                      <div className="text-center p-4 rounded-lg bg-swave-surface">
                        <p className="text-3xl font-bold text-blue-400">
                          {result.social_media?.carousels_enabled ? '✓' : '—'}
                        </p>
                        <p className="text-sm text-swave-text-muted">Carousels</p>
                      </div>
                    </div>
                  </div>
                  
                  {/* Platforms */}
                  <div>
                    <h4 className="font-medium mb-3">Recommended Platforms</h4>
                    <div className="flex flex-wrap gap-2">
                      {(result.social_media?.platforms || []).map((platform, i) => (
                        <Badge key={i} className="bg-swave-bg text-white border border-swave-border">
                          {platform}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  
                  {/* Features */}
                  <div>
                    <h4 className="font-medium mb-3">Included Features</h4>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {[
                        'AI-powered content creation',
                        'Hashtag optimization',
                        'Best time scheduling',
                        'Performance analytics',
                        'Content calendar',
                        'Approval workflow'
                      ].map((feature, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-green-500" />
                          <span className="text-sm">{feature}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Website Section */}
        {activeSection === 'website' && (
          <div className="space-y-6">
            {result.website_recommendation ? (
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <Badge className="w-fit bg-blue-500/10 text-blue-400 mb-2">
                    {result.website_recommendation.urgency === 'high' ? 'High Priority' : 'Recommended'}
                  </Badge>
                  <CardTitle className="font-outfit text-lg">
                    {result.website_recommendation.package_name || 'Website Package'}
                  </CardTitle>
                  <CardDescription>
                    {result.website_recommendation.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {/* Features */}
                    <div>
                      <h4 className="font-medium mb-3">What&apos;s Included</h4>
                      <div className="grid sm:grid-cols-2 gap-2">
                        {(result.website_recommendation.features || []).map((feature, i) => (
                          <div key={i} className="flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-green-500" />
                            <span className="text-sm">{feature}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    {/* Investment */}
                    <div className="p-4 rounded-xl bg-swave-bg">
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm text-swave-text-muted">Setup Investment</p>
                          <p className="text-xl font-bold">
                            EC${result.website_recommendation.setup_min || 0} - {result.website_recommendation.setup_max || 0}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-swave-text-muted">Monthly Maintenance</p>
                          <p className="text-xl font-bold">
                            EC${result.website_recommendation.monthly || 0}/mo
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="bg-swave-surface border-swave-border">
                <CardContent className="p-8 text-center">
                  <Globe className="w-12 h-12 text-swave-text-muted mx-auto mb-4" />
                  <h3 className="font-medium text-lg mb-2">Website Assessment</h3>
                  <p className="text-swave-text-muted">
                    Based on your assessment, your current website meets your needs.
                    We can discuss optimization options during your consultation.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* App Section */}
        {activeSection === 'app' && (
          <div className="space-y-6">
            {result.app_recommendation ? (
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <Badge className="w-fit bg-purple-500/10 text-purple-400 mb-2">
                    {result.app_recommendation.interest_level === 'ready' ? 'Ready to Build' : 'Recommended'}
                  </Badge>
                  <CardTitle className="font-outfit text-lg">
                    {result.app_recommendation.package_name || 'Mobile App Package'}
                  </CardTitle>
                  <CardDescription>
                    {result.app_recommendation.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {/* Features */}
                    <div>
                      <h4 className="font-medium mb-3">App Features</h4>
                      <div className="grid sm:grid-cols-2 gap-2">
                        {(result.app_recommendation.features || []).map((feature, i) => (
                          <div key={i} className="flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-green-500" />
                            <span className="text-sm">{feature}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    {/* Investment */}
                    <div className="p-4 rounded-xl bg-swave-bg">
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm text-swave-text-muted">Development Investment</p>
                          <p className="text-xl font-bold">
                            EC${result.app_recommendation.setup_min || 0} - {result.app_recommendation.setup_max || 0}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-swave-text-muted">Monthly Maintenance</p>
                          <p className="text-xl font-bold">
                            EC${result.app_recommendation.monthly || 0}/mo
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="bg-swave-surface border-swave-border">
                <CardContent className="p-8 text-center">
                  <Smartphone className="w-12 h-12 text-swave-text-muted mx-auto mb-4" />
                  <h3 className="font-medium text-lg mb-2">Mobile App</h3>
                  <p className="text-swave-text-muted">
                    Based on your assessment, a mobile app isn&apos;t a priority right now.
                    We can revisit this as your business grows.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Investment Section */}
        {activeSection === 'investment' && (
          <div className="space-y-6">
            <Card className="bg-swave-surface border-swave-border">
              <CardHeader>
                <CardTitle className="font-outfit text-lg">Investment Summary</CardTitle>
                <CardDescription>Your complete growth package breakdown</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* One-time Setup */}
                  <div>
                    <h4 className="font-medium mb-3 flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-blue-400" />
                      One-Time Setup Investment
                    </h4>
                    <div className="space-y-2">
                      {(result.investment_breakdown?.setup || []).map((item, i) => (
                        <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-swave-bg">
                          <span className="text-sm">{item.name}</span>
                          <span className="font-medium">EC${item.min} - {item.max}</span>
                        </div>
                      ))}
                      <div className="flex items-center justify-between p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                        <span className="font-medium">Total Setup</span>
                        <span className="font-bold text-blue-400">
                          EC${result.setup_investment?.min || 0} - {result.setup_investment?.max || 0}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  {/* Monthly Recurring */}
                  <div>
                    <h4 className="font-medium mb-3 flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-green-400" />
                      Monthly Investment
                    </h4>
                    <div className="space-y-2">
                      {(result.investment_breakdown?.monthly || []).map((item, i) => (
                        <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-swave-bg">
                          <span className="text-sm">{item.name}</span>
                          <span className="font-medium">EC${item.amount}/mo</span>
                        </div>
                      ))}
                      <div className="flex items-center justify-between p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                        <span className="font-medium">Total Monthly</span>
                        <span className="font-bold text-green-400">
                          EC${result.monthly_investment?.min || 0} - {result.monthly_investment?.max || 0}/mo
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  {/* ROI Note */}
                  <div className="p-4 rounded-xl bg-gradient-to-r from-swave-secondary/10 to-orange-500/10 border border-swave-secondary/20">
                    <div className="flex items-start gap-3">
                      <TrendingUp className="w-5 h-5 text-swave-secondary mt-0.5" />
                      <div>
                        <p className="font-medium text-sm">Expected ROI</p>
                        <p className="text-sm text-swave-text-muted">
                          Most clients see 3-5x return on their investment within the first 6 months 
                          through increased bookings, leads, and operational efficiency.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* CTA Section */}
        <Card className="bg-gradient-to-r from-swave-secondary/20 to-orange-500/20 border-swave-secondary/30 mt-8">
          <CardContent className="p-8 text-center">
            <h3 className="font-outfit text-2xl font-bold mb-3">
              Ready to Start Growing?
            </h3>
            <p className="text-swave-text-muted mb-6 max-w-xl mx-auto">
              Schedule a free consultation with our growth team to discuss your plan 
              and get started on your transformation.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                onClick={handleScheduleCall}
                size="lg"
                className="bg-swave-secondary hover:bg-swave-secondary-glow rounded-full"
              >
                <Phone className="w-5 h-5 mr-2" />
                Schedule Free Consultation
              </Button>
              <Button 
                onClick={handleStartOnboarding}
                size="lg"
                variant="outline"
                className="border-swave-primary text-swave-primary hover:bg-swave-primary/10 rounded-full"
              >
                <ArrowRight className="w-5 h-5 mr-2" />
                Start Onboarding
              </Button>
            </div>
            
            {/* Secondary Actions */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center mt-6 pt-6 border-t border-swave-border/30">
              <Button 
                variant="ghost"
                size="sm"
                onClick={handleEmailEstimate}
                disabled={sendingEmail || emailSent}
                className="text-swave-text-muted hover:text-white"
              >
                {sendingEmail ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : emailSent ? (
                  <CheckCircle2 className="w-4 h-4 mr-2 text-green-400" />
                ) : (
                  <Mail className="w-4 h-4 mr-2" />
                )}
                {emailSent ? 'Estimate Sent!' : 'Email My Estimate'}
              </Button>
              <Button 
                variant="ghost"
                size="sm"
                className="text-swave-text-muted hover:text-white"
                onClick={() => window.print()}
              >
                <Download className="w-4 h-4 mr-2" />
                Download PDF
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>

      {/* Footer */}
      <footer className="border-t border-swave-border mt-12 py-8">
        <div className="max-w-6xl mx-auto px-4 text-center text-sm text-swave-text-muted">
          <p>© 2025 SWAVE Services. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
