import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  CreditCard, 
  Loader2, 
  CheckCircle2, 
  ArrowLeft,
  Shield,
  Sparkles
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';
const SWAVE_LOGO = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg";

export default function OnboardingPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { resultId, tier: initialTier } = location.state || {};
  
  const [tier, setTier] = useState(initialTier || 'growth');
  const [tiers, setTiers] = useState({});
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    email: '',
    business_name: '',
    phone: ''
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);

  // Check for cancelled payment
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('cancelled') === 'true') {
      toast.error('Payment was cancelled. Please try again when ready.');
    }
  }, []);

  useEffect(() => {
    fetchTiers();
  }, []);

  const fetchTiers = async () => {
    try {
      const response = await axios.get(`${API_URL}/pricing/tiers`);
      setTiers(response.data);
    } catch (error) {
      console.error('Error fetching tiers:', error);
      toast.error('Failed to load pricing. Please refresh.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartPayment = async () => {
    if (!formData.email || !formData.business_name) {
      toast.error('Please fill in your email and business name');
      return;
    }

    setIsProcessing(true);
    try {
      // Create lead first
      await axios.post(`${API_URL}/leads`, {
        email: formData.email,
        business_name: formData.business_name,
        phone: formData.phone,
        source: 'onboarding',
        quiz_result_id: resultId,
        tier: tier
      });

      // Create checkout session
      const response = await axios.post(`${API_URL}/payments/checkout`, {
        tier: tier,
        origin_url: window.location.origin
      });

      // Redirect to Stripe
      if (response.data && response.data.url) {
        setIsRedirecting(true);
        toast.success('Redirecting to secure checkout...');
        // Small delay to show the redirecting state
        setTimeout(() => {
          window.location.replace(response.data.url);
        }, 500);
      } else {
        throw new Error('No checkout URL received');
      }
    } catch (error) {
      console.error('Payment error:', error);
      const errorMessage = error.response?.data?.detail || error.message || 'Something went wrong. Please try again.';
      toast.error(errorMessage);
      setIsProcessing(false);
      setIsRedirecting(false);
    }
  };

  const selectedTier = tiers[tier];
  const onboardingFee = selectedTier ? (selectedTier.onboarding_min || selectedTier.setup_cost * 0.2) : 300;
  const currency = selectedTier?.currency || 'EC$';

  if (loading) {
    return (
      <div className="min-h-screen bg-swave-bg flex items-center justify-center">
        <Loader2 className="w-12 h-12 animate-spin text-swave-primary" />
      </div>
    );
  }

  if (isRedirecting) {
    return (
      <div className="min-h-screen bg-swave-bg flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-16 h-16 animate-spin text-swave-secondary mx-auto mb-6" />
          <h2 className="font-outfit text-2xl font-bold mb-2">Redirecting to Secure Checkout</h2>
          <p className="text-swave-text-muted">You'll be redirected to Stripe to complete your payment...</p>
          <p className="text-sm text-swave-text-muted mt-4">If you're not redirected automatically, <a href="#" onClick={() => window.location.reload()} className="text-swave-primary underline">click here</a></p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-swave-bg">
      {/* Header */}
      <header className="border-b border-swave-border">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3" data-testid="onboarding-logo-link">
            <img src={SWAVE_LOGO} alt="SWAVE" className="h-8 w-8 object-contain" />
            <span className="font-outfit font-bold text-xl text-white">SWAVE</span>
          </Link>
          <Button 
            variant="ghost" 
            onClick={() => navigate(-1)}
            className="text-swave-text-muted"
            data-testid="back-btn"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 bg-swave-secondary/10 text-swave-secondary px-4 py-2 rounded-full mb-6">
            <Sparkles className="w-4 h-4" />
            <span className="text-sm font-medium">Start Building Today</span>
          </div>
          <h1 className="font-outfit text-3xl md:text-4xl font-bold mb-4" data-testid="onboarding-title">
            Begin Your SWAVE Journey
          </h1>
          <p className="text-xl text-swave-text-muted">
            Pay your onboarding deposit and we'll start building your growth system
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Plan Selection */}
          <div className="space-y-6">
            <Card className="bg-swave-surface border-swave-border">
              <CardHeader>
                <CardTitle className="font-outfit">Select Your Plan</CardTitle>
                <CardDescription>Choose the plan that fits your needs</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {Object.entries(tiers).map(([key, tierData]) => (
                  <button
                    key={key}
                    onClick={() => setTier(key)}
                    className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                      tier === key
                        ? 'border-swave-primary bg-swave-primary/10'
                        : 'border-swave-border bg-swave-bg hover:border-swave-border/80'
                    }`}
                    data-testid={`tier-${key}`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-lg">{tierData.name}</p>
                        <p className="text-swave-text-muted text-sm">
                          {tierData.currency || 'EC$'}{tierData.monthly_cost}/mo care
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-swave-secondary">
                          {tierData.currency || 'EC$'}{tierData.setup_cost_min?.toLocaleString() || tierData.setup_cost?.toLocaleString()}
                        </p>
                        <p className="text-xs text-swave-text-muted">starting</p>
                      </div>
                    </div>
                  </button>
                ))}
              </CardContent>
            </Card>

            {/* What's Included */}
            {selectedTier && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="font-outfit text-lg">
                      What's Included in {selectedTier.name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {selectedTier.features.map((feature, i) => (
                        <li key={i} className="flex items-center gap-3">
                          <CheckCircle2 className="w-5 h-5 text-swave-success flex-shrink-0" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </div>

          {/* Payment Form */}
          <div>
            <Card className="bg-swave-surface border-swave-border">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 font-outfit">
                  <CreditCard className="w-5 h-5 text-swave-secondary" />
                  Your Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    className="input-swave mt-1"
                    placeholder="you@example.com"
                    data-testid="email-input"
                  />
                </div>
                <div>
                  <Label htmlFor="business_name">Business Name *</Label>
                  <Input
                    id="business_name"
                    value={formData.business_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, business_name: e.target.value }))}
                    className="input-swave mt-1"
                    placeholder="Your Business"
                    data-testid="business-name-input"
                  />
                </div>
                <div>
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    className="input-swave mt-1"
                    placeholder="+1 (555) 000-0000"
                    data-testid="phone-input"
                  />
                </div>

                {/* Order Summary */}
                <div className="bg-swave-bg rounded-xl p-4 mt-6">
                  <h4 className="font-semibold mb-3">Order Summary</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-swave-text-muted">{selectedTier?.name} Plan</span>
                      <span>{currency}{selectedTier?.setup_cost_min?.toLocaleString()} – {currency}{selectedTier?.setup_cost_max?.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-swave-text-muted">
                      <span>Onboarding Fee (Due Today)</span>
                      <span className="text-white font-semibold">
                        {currency}{onboardingFee.toLocaleString()}
                      </span>
                    </div>
                    <div className="text-xs text-swave-text-muted mt-2">
                      After onboarding: 50% deposit, then 50% over 2 months
                    </div>
                  </div>
                  <div className="border-t border-swave-border mt-4 pt-4">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold">Due Today</span>
                      <span className="font-bold text-2xl text-swave-secondary">
                        {currency}{onboardingFee.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>

                <Button
                  onClick={handleStartPayment}
                  disabled={isProcessing || !formData.email || !formData.business_name}
                  className="w-full bg-swave-secondary hover:bg-swave-secondary-glow rounded-full py-6 mt-4 shadow-glow-orange"
                  data-testid="pay-now-btn"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      Pay {currency}{onboardingFee.toLocaleString()} Now
                      <CreditCard className="ml-2 h-5 w-5" />
                    </>
                  )}
                </Button>

                <div className="flex items-center justify-center gap-2 text-sm text-swave-text-muted mt-4">
                  <Shield className="w-4 h-4" />
                  <span>Secure payment powered by Stripe</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
