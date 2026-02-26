import { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Loader2, Eye, EyeOff, CheckCircle2, ArrowRight } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent } from '../components/ui/card';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';

const SWAVE_LOGO = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg";

export default function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { register } = useAuth();
  
  // Pre-populate from assessment data if available
  const assessmentData = location.state || {};
  const fromAssessment = assessmentData.from_assessment || assessmentData.from_quiz;
  
  const [formData, setFormData] = useState({
    email: assessmentData.email || '',
    password: '',
    confirmPassword: '',
    business_name: assessmentData.business_name || '',
    phone: assessmentData.phone || ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const passwordRequirements = [
    { text: 'At least 8 characters', met: formData.password.length >= 8 },
    { text: 'Contains a number', met: /\d/.test(formData.password) },
    { text: 'Contains uppercase letter', met: /[A-Z]/.test(formData.password) }
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.email || !formData.password || !formData.business_name) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    if (!passwordRequirements.every(r => r.met)) {
      toast.error('Please meet all password requirements');
      return;
    }

    setIsLoading(true);
    try {
      // Pass assessment_id if coming from assessment
      // Set requires_strategy_call if coming from "Start Now" flow
      const requiresStrategyCall = assessmentData.requires_strategy_call || false;
      
      await register(
        formData.email, 
        formData.password, 
        formData.business_name, 
        formData.phone,
        assessmentData.assessment_id,
        assessmentData.tier,
        requiresStrategyCall
      );
      toast.success('Account created! Let\'s complete your setup.');
      // If from assessment, go to onboarding; otherwise to assessment
      navigate(fromAssessment ? '/app/onboarding' : '/assessment');
    } catch (error) {
      console.error('Registration error:', error);
      toast.error(error.response?.data?.detail || 'Registration failed');
    } finally {
      setIsLoading(false);
    }
  };

  // Redirect users to assessment instead of direct signup
  const handleStartAssessment = () => {
    navigate('/assessment');
  };

  return (
    <div className="min-h-screen bg-swave-bg flex items-center justify-center px-6 py-12">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-3 mb-6">
            <img src={SWAVE_LOGO} alt="SWAVE" className="h-12 w-12 object-contain" />
            <span className="font-outfit font-bold text-2xl text-white">SWAVE</span>
          </Link>
          <h1 className="font-outfit text-3xl font-bold mb-2" data-testid="register-title">
            Join SWAVE
          </h1>
          <p className="text-swave-text-muted">
            Start your growth journey today
          </p>
        </div>

        {/* Recommended Path - Assessment */}
        <Card className="bg-gradient-to-br from-swave-primary/20 to-swave-secondary/20 border-swave-primary/50 mb-6">
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-swave-primary to-swave-secondary flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-white" />
              </div>
              <h2 className="font-outfit text-xl font-bold mb-2">Recommended: Get Your Growth Plan</h2>
              <p className="text-swave-text-muted text-sm mb-4">
                Take our 2-minute assessment to get a personalized growth strategy tailored to your business.
              </p>
              <Button
                onClick={handleStartAssessment}
                className="w-full bg-gradient-to-r from-swave-primary to-swave-secondary hover:opacity-90 rounded-full py-6 shadow-glow"
                data-testid="assessment-cta-btn"
              >
                Start Free Assessment
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Divider */}
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-swave-border"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-4 bg-swave-bg text-swave-text-muted">or create account directly</span>
          </div>
        </div>

        {/* Direct Signup Form (collapsed by default) */}
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="business_name">Business Name *</Label>
                <Input
                  id="business_name"
                  value={formData.business_name}
                  onChange={(e) => setFormData(prev => ({ ...prev, business_name: e.target.value }))}
                  className="input-swave mt-1"
                  placeholder="Your Business"
                  data-testid="register-business-input"
                />
              </div>
              <div>
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  className="input-swave mt-1"
                  placeholder="you@example.com"
                  data-testid="register-email-input"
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
                  data-testid="register-phone-input"
                />
              </div>
              <div>
                <Label htmlFor="password">Password *</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                    className="input-swave mt-1 pr-10"
                    placeholder="••••••••"
                    data-testid="register-password-input"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-swave-text-muted hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                <div className="mt-2 space-y-1">
                  {passwordRequirements.map((req, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm">
                      <CheckCircle2 className={`w-4 h-4 ${req.met ? 'text-swave-success' : 'text-swave-text-muted'}`} />
                      <span className={req.met ? 'text-swave-success' : 'text-swave-text-muted'}>
                        {req.text}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <Label htmlFor="confirmPassword">Confirm Password *</Label>
                <Input
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                  className="input-swave mt-1"
                  placeholder="••••••••"
                  data-testid="register-confirm-password-input"
                />
              </div>

              <p className="text-xs text-swave-text-muted text-center">
                Note: You'll be directed to complete your business profile after signup
              </p>

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full bg-swave-surface hover:bg-swave-bg border border-swave-border rounded-full py-6 mt-4"
                data-testid="register-submit-btn"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Creating Account...
                  </>
                ) : (
                  'Create Account'
                )}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-swave-text-muted">
                Already have an account?{' '}
                <Link 
                  to="/login" 
                  className="text-swave-primary hover:underline"
                  data-testid="login-link"
                >
                  Sign in
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>

        <p className="mt-8 text-center text-sm text-swave-text-muted">
          <Link to="/" className="hover:text-white transition-colors">
            ← Back to Home
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
