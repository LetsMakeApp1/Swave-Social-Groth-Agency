import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  CheckCircle2, 
  ArrowRight, 
  Calendar, 
  CreditCard, 
  Loader2,
  Sparkles,
  Phone,
  Plus,
  RefreshCw,
  Edit3,
  Target,
  Layers,
  Globe,
  Image,
  DollarSign,
  AlertCircle,
  TrendingDown,
  Palette,
  Users,
  TrendingUp,
  PhoneMissed,
  Zap,
  Star,
  BarChart3,
  Rocket,
  Lightbulb
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';
const SWAVE_LOGO = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg";

const tierColors = {
  starter: 'from-blue-500 to-cyan-500',
  growth: 'from-swave-primary to-purple-600',
  scale: 'from-swave-secondary to-orange-600'
};

// Map insight icons to Lucide components
const insightIcons = {
  'target': Target,
  'layers': Layers,
  'globe': Globe,
  'image': Image,
  'dollar': DollarSign,
  'alert': AlertCircle,
  'trending-down': TrendingDown,
  'palette': Palette,
  'users': Users,
  'trending-up': TrendingUp,
  'phone-missed': PhoneMissed,
  'calendar': Calendar,
  'zap': Zap,
  'star': Star,
  'bar-chart': BarChart3,
  'rocket': Rocket,
  'check-circle': CheckCircle2,
  'lightbulb': Lightbulb
};

export default function ResultsPage() {
  const { resultId } = useParams();
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [allTiers, setAllTiers] = useState({});

  useEffect(() => {
    fetchResult();
    fetchTiers();
  }, [resultId]);

  const fetchResult = async () => {
    try {
      const response = await axios.get(`${API_URL}/quiz/result/${resultId}`);
      setResult(response.data);
    } catch (error) {
      console.error('Error fetching result:', error);
      toast.error('Could not load your results');
      navigate('/quiz');
    } finally {
      setLoading(false);
    }
  };

  const fetchTiers = async () => {
    try {
      const response = await axios.get(`${API_URL}/pricing/tiers`);
      setAllTiers(response.data);
    } catch (error) {
      console.error('Error fetching tiers:', error);
    }
  };

  const handleBookCall = () => {
    navigate('/book-call', { state: { resultId, tier: result?.tier } });
  };

  const handleStartOnboarding = () => {
    navigate('/onboarding', { state: { resultId, tier: result?.tier } });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-swave-bg flex items-center justify-center">
        <Loader2 className="w-12 h-12 animate-spin text-swave-primary" />
      </div>
    );
  }

  if (!result) {
    return null;
  }

  return (
    <div className="min-h-screen bg-swave-bg">
      {/* Header */}
      <header className="border-b border-swave-border">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2" data-testid="results-logo-link">
            <img src={SWAVE_LOGO} alt="SWAVE" className="h-8 w-8 object-contain" />
            <span className="font-outfit font-bold text-lg text-white hidden sm:block">SWAVE</span>
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Results Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <div className="inline-flex items-center gap-2 bg-swave-primary/10 text-swave-primary px-3 py-1 rounded-full mb-4">
            <Sparkles className="w-4 h-4" />
            <span className="text-sm font-medium">Your Growth Plan</span>
          </div>
          <h1 className="font-outfit text-3xl md:text-4xl font-bold mb-3" data-testid="results-title">
            {result.tier_name || 'Growth Business'}
          </h1>
          <p className="text-swave-text-muted max-w-lg mx-auto">
            {result.outcome || 'A website designed to generate leads and bookings consistently.'}
          </p>
        </motion.div>

        {/* What We Learned */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-8"
        >
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader className="pb-3">
              <CardTitle className="font-outfit text-lg">What We Learned</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3">
                {result.business_analysis && Object.entries(result.business_analysis)
                  .filter(([key]) => key !== 'recommendation')
                  .map(([key, value]) => (
                  <div key={key} className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-swave-success mt-0.5 flex-shrink-0" />
                    <span className="text-sm">{value}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Why This Recommendation - Insights Section */}
        {result.insights && result.insights.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mb-8"
          >
            <Card className="bg-swave-surface border-swave-border">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-yellow-500" />
                  <CardTitle className="font-outfit text-lg">Why This Recommendation</CardTitle>
                </div>
                <CardDescription>Based on your quiz responses, here&apos;s why we suggest {result.tier_name}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {result.insights.map((insight, idx) => {
                    const IconComponent = insightIcons[insight.icon] || CheckCircle2;
                    const impactColors = {
                      'high': 'border-l-swave-primary bg-swave-primary/5',
                      'medium': 'border-l-swave-secondary bg-swave-secondary/5',
                      'low': 'border-l-blue-500 bg-blue-500/5',
                      'summary': 'border-l-green-500 bg-green-500/5'
                    };
                    const iconColors = {
                      'high': 'text-swave-primary',
                      'medium': 'text-swave-secondary',
                      'low': 'text-blue-500',
                      'summary': 'text-green-500'
                    };
                    
                    return (
                      <div 
                        key={idx} 
                        className={`flex items-start gap-3 p-3 rounded-lg border-l-4 ${impactColors[insight.impact] || impactColors.medium}`}
                      >
                        <IconComponent className={`w-5 h-5 mt-0.5 flex-shrink-0 ${iconColors[insight.impact] || iconColors.medium}`} />
                        <div className="flex-1">
                          <p className="text-xs font-medium text-swave-text-muted mb-0.5">{insight.category}</p>
                          <p className="text-sm">{insight.text}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Pricing Card */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-8"
        >
          <Card className={`bg-swave-surface border-2 border-swave-primary shadow-glow-purple overflow-hidden`}>
            <div className={`h-1.5 bg-gradient-to-r ${tierColors[result.tier] || tierColors.growth}`} />
            <CardContent className="p-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                <div>
                  <p className="text-swave-text-muted text-sm mb-1">Recommended System</p>
                  <h3 className="font-outfit text-2xl font-bold">{result.tier_name}</h3>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-swave-text-muted text-sm">Investment</p>
                  <p className="font-outfit text-2xl font-bold text-swave-secondary">
                    {result.currency}{result.setup_cost_min?.toLocaleString()} – {result.currency}{result.setup_cost_max?.toLocaleString()}
                  </p>
                  <p className="text-sm text-swave-text-muted">
                    + {result.currency}{result.monthly_cost}/mo care
                  </p>
                </div>
              </div>

              <div className="bg-swave-bg rounded-lg p-4 mb-6">
                <h4 className="font-semibold mb-3 text-sm">What&apos;s Included:</h4>
                <div className="grid sm:grid-cols-2 gap-2">
                  {result.features?.map((feature, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-swave-success flex-shrink-0" />
                      <span className="text-sm">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-swave-primary/5 rounded-lg p-4 border border-swave-primary/20">
                <h4 className="font-semibold mb-2 text-sm">How Payment Works</h4>
                <div className="space-y-2 text-sm text-swave-text-muted">
                  <p>1. <strong className="text-white">Onboarding:</strong> {result.currency}{result.onboarding_min} – {result.currency}{result.onboarding_max} (one-time)</p>
                  <p>2. <strong className="text-white">50% Deposit</strong> due after onboarding</p>
                  <p>3. <strong className="text-white">Remaining 50%</strong> split over 2 months</p>
                  <p>4. <strong className="text-white">Monthly Care:</strong> {result.currency}{result.monthly_cost}/mo starts during build</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Recommended Add-ons */}
        {result.recommended_addons && result.recommended_addons.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mb-8"
          >
            <h3 className="font-outfit text-lg font-semibold mb-4">
              Recommended Add-ons
            </h3>
            <p className="text-sm text-swave-text-muted mb-4">
              Based on your answers, these will significantly improve your results:
            </p>
            <div className="space-y-3">
              {result.recommended_addons.map((addon, i) => (
                <Card key={i} className="bg-swave-surface border-swave-border">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <Plus className="w-5 h-5 text-swave-secondary mt-0.5" />
                        <div>
                          <h4 className="font-semibold">{addon.name}</h4>
                          <p className="text-sm text-swave-text-muted">{addon.description}</p>
                        </div>
                      </div>
                      <div className="text-right text-sm flex-shrink-0">
                        <p className="font-semibold">
                          {addon.currency}{addon.setup_min} – {addon.currency}{addon.setup_max}
                        </p>
                        {addon.monthly_min && (
                          <p className="text-swave-text-muted">
                            + {addon.currency}{addon.monthly_min}-{addon.monthly_max}/mo
                          </p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </motion.div>
        )}

        {/* Action Buttons */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="space-y-4"
        >
          <Button 
            onClick={handleStartOnboarding}
            className="w-full bg-swave-secondary hover:bg-swave-secondary-glow rounded-full py-6 text-lg shadow-glow-orange"
            data-testid="start-onboarding-btn"
          >
            Start Onboarding
            <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
          
          <Button 
            onClick={handleBookCall}
            variant="outline"
            className="w-full border-swave-primary text-swave-primary hover:bg-swave-primary/10 rounded-full py-6"
            data-testid="book-call-btn"
          >
            <Phone className="mr-2 h-5 w-5" />
            Book Strategy Call First
          </Button>
          
          <p className="text-center text-sm text-swave-text-muted">
            Not sure? Book a free call to discuss your needs.
          </p>
        </motion.div>

        {/* Edit / Retake Options */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mt-8 pt-6 border-t border-swave-border"
        >
          <p className="text-center text-sm text-swave-text-muted mb-4">
            Want a different recommendation?
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3">
            <Button 
              variant="outline"
              onClick={() => navigate('/quiz/edit', { state: { resultId, answers: result.submission } })}
              className="border-swave-border hover:bg-swave-surface"
              data-testid="edit-responses-btn"
            >
              <Edit3 className="w-4 h-4 mr-2" />
              Edit My Responses
            </Button>
            <Button 
              variant="outline"
              onClick={() => navigate('/quiz')}
              className="border-swave-border hover:bg-swave-surface"
              data-testid="retake-quiz-btn"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Retake Quiz
            </Button>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
