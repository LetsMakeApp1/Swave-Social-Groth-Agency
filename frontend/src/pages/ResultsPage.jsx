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
  Phone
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

const tierBadges = {
  starter: 'Perfect for Getting Started',
  growth: 'Most Popular Choice',
  scale: 'For Serious Growth'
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

  const recommendedTier = allTiers[result.tier];

  return (
    <div className="min-h-screen bg-swave-bg">
      {/* Header */}
      <header className="border-b border-swave-border">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3" data-testid="results-logo-link">
            <img src={SWAVE_LOGO} alt="SWAVE" className="h-8 w-8 object-contain" />
            <span className="font-outfit font-bold text-xl text-white">SWAVE</span>
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-12">
        {/* Results Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 bg-swave-primary/10 text-swave-primary px-4 py-2 rounded-full mb-6">
            <Sparkles className="w-4 h-4" />
            <span className="text-sm font-medium">Your Growth Plan Is Ready</span>
          </div>
          <h1 className="font-outfit text-4xl md:text-5xl font-bold mb-4" data-testid="results-title">
            We Found Your Perfect Fit
          </h1>
          <p className="text-xl text-swave-text-muted max-w-2xl mx-auto">
            Based on your answers, here's what SWAVE learned about your business and our recommendation.
          </p>
        </motion.div>

        {/* Business Analysis */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-12"
        >
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle className="font-outfit text-2xl">Your Business Profile</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-6">
                {Object.entries(result.business_analysis).map(([key, value]) => (
                  key !== 'recommendation' && (
                    <div key={key} className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-swave-success mt-1 flex-shrink-0" />
                      <div>
                        <p className="text-swave-text-muted text-sm capitalize">
                          {key.replace(/_/g, ' ')}
                        </p>
                        <p className="font-medium">{value}</p>
                      </div>
                    </div>
                  )
                ))}
              </div>
              <div className="mt-6 p-4 bg-swave-primary/10 rounded-lg border border-swave-primary/20">
                <p className="text-swave-primary font-medium">
                  {result.business_analysis.recommendation}
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Recommended Plan */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-12"
        >
          <h2 className="font-outfit text-2xl font-bold mb-6 text-center">
            Your Recommended System
          </h2>
          
          <Card className={`bg-swave-surface border-2 border-swave-primary shadow-glow-purple overflow-hidden`}>
            <div className={`h-2 bg-gradient-to-r ${tierColors[result.tier]}`} />
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <div className="inline-flex items-center gap-2 bg-swave-secondary/10 text-swave-secondary px-3 py-1 rounded-full text-sm mb-2">
                    {tierBadges[result.tier]}
                  </div>
                  <CardTitle className="font-outfit text-3xl capitalize">
                    {result.tier} Plan
                  </CardTitle>
                </div>
                <div className="text-right">
                  <p className="text-swave-text-muted text-sm">Starting from</p>
                  <p className="font-outfit text-4xl font-bold text-swave-secondary">
                    ${result.monthly_cost}
                    <span className="text-lg text-swave-text-muted font-normal">/mo</span>
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-8">
                <div>
                  <h4 className="font-semibold mb-4">What's Included:</h4>
                  <ul className="space-y-3">
                    {result.features.map((feature, i) => (
                      <li key={i} className="flex items-center gap-3">
                        <CheckCircle2 className="w-5 h-5 text-swave-success flex-shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-4">
                  <div className="bg-swave-bg rounded-xl p-6">
                    <h4 className="font-semibold mb-4">Investment Breakdown</h4>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-swave-text-muted">Setup Fee</span>
                        <span className="font-semibold">${result.setup_cost.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-swave-text-muted">Monthly Care</span>
                        <span className="font-semibold">${result.monthly_cost}/mo</span>
                      </div>
                      <div className="border-t border-swave-border pt-3 mt-3">
                        <div className="flex justify-between items-center">
                          <span className="text-swave-text-muted">Onboarding Deposit (50%)</span>
                          <span className="font-bold text-swave-secondary">
                            ${(result.setup_cost * 0.5).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Action Buttons */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto"
        >
          <Card className="bg-swave-surface border-swave-border p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-xl bg-swave-primary/10 flex items-center justify-center">
                <Calendar className="w-6 h-6 text-swave-primary" />
              </div>
              <div>
                <h3 className="font-outfit text-xl font-semibold">Book Strategy Call</h3>
                <p className="text-swave-text-muted text-sm">Free 30-minute consultation</p>
              </div>
            </div>
            <p className="text-swave-text-muted mb-6">
              Not ready to commit? Let's talk through your needs and answer any questions.
            </p>
            <Button 
              onClick={handleBookCall}
              variant="outline"
              className="w-full border-swave-primary text-swave-primary hover:bg-swave-primary/10 rounded-full py-6"
              data-testid="book-call-btn"
            >
              <Phone className="mr-2 h-5 w-5" />
              Schedule a Call
            </Button>
          </Card>

          <Card className="bg-swave-surface border-swave-secondary shadow-glow-orange p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-xl bg-swave-secondary/10 flex items-center justify-center">
                <CreditCard className="w-6 h-6 text-swave-secondary" />
              </div>
              <div>
                <h3 className="font-outfit text-xl font-semibold">Start Onboarding</h3>
                <p className="text-swave-text-muted text-sm">Begin your growth journey</p>
              </div>
            </div>
            <p className="text-swave-text-muted mb-6">
              Ready to move fast? Pay the onboarding deposit and we'll start building.
            </p>
            <Button 
              onClick={handleStartOnboarding}
              className="w-full bg-swave-secondary hover:bg-swave-secondary-glow rounded-full py-6 shadow-glow-orange"
              data-testid="start-onboarding-btn"
            >
              Start Building
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </Card>
        </motion.div>

        {/* Other Tiers Preview */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mt-16"
        >
          <h3 className="font-outfit text-xl font-semibold mb-6 text-center text-swave-text-muted">
            Other Available Plans
          </h3>
          <div className="grid md:grid-cols-3 gap-6">
            {Object.entries(allTiers).map(([key, tier]) => (
              <Card 
                key={key}
                className={`bg-swave-surface border-swave-border ${
                  key === result.tier ? 'opacity-50' : ''
                }`}
              >
                <CardHeader className="pb-2">
                  <CardTitle className="font-outfit text-lg capitalize">{tier.name}</CardTitle>
                  <CardDescription>
                    ${tier.monthly_cost}/mo
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm">
                    {tier.features.slice(0, 3).map((f, i) => (
                      <li key={i} className="flex items-center gap-2 text-swave-text-muted">
                        <CheckCircle2 className="w-4 h-4 text-swave-success" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  {key === result.tier && (
                    <p className="mt-4 text-xs text-swave-primary font-medium">
                      This is your recommended plan
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </motion.div>
      </main>
    </div>
  );
}
