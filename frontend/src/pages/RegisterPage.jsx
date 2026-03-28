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
import AppLogo from '../components/AppLogo';

const FUNNEL_BACKGROUND_URL = 'https://customer-assets.emergentagent.com/job_abf6cd61-56f9-4dd5-a919-48efb083b76e/artifacts/eijv6t2o_Swave%20WEBSITE%20BG.png';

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
    <div className="min-h-screen overflow-hidden bg-[#06040d] text-white" data-testid="register-page-root">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.12]" style={{ backgroundImage: `url(${FUNNEL_BACKGROUND_URL})`, backgroundSize: 'cover', backgroundPosition: 'center top' }} />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(123,97,255,0.22),transparent_30%),radial-gradient(circle_at_bottom_right,rgba(255,122,24,0.14),transparent_24%),linear-gradient(180deg,rgba(6,4,13,0.16),rgba(6,4,13,0.96))]" />
      </div>

      <main className="relative min-h-screen px-6 py-8 sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-10 lg:grid lg:grid-cols-[minmax(0,0.96fr)_minmax(420px,0.9fr)] lg:items-start">
          <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-xl pt-4 lg:pt-0" data-testid="register-brand-panel">
            <Link to="/" className="inline-flex items-center gap-3 mb-8" data-testid="register-home-link">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
                <AppLogo className="h-7 w-7 object-contain" />
              </div>
              <div>
                <p className="font-outfit text-xl font-semibold tracking-[0.2em] text-white">SWAVE</p>
                <p className="text-[11px] uppercase tracking-[0.26em] text-swave-text-muted">Growth Operating System</p>
              </div>
            </Link>

            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs uppercase tracking-[0.24em] text-swave-text-body" data-testid="register-kicker">
              New account
            </div>
            <h1 className="mt-6 font-outfit text-4xl font-semibold tracking-[-0.04em] text-white sm:text-5xl lg:text-6xl" data-testid="register-title">
              Get your business into the <span className="bg-gradient-to-r from-white via-fuchsia-200 to-orange-200 bg-clip-text text-transparent">right growth flow.</span>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-swave-text-body sm:text-lg" data-testid="register-subtitle">
              The best path is still to start with the assessment, get your plan, then create your account with full context.
            </p>

            <div className="mt-8 rounded-[28px] border border-swave-primary/30 bg-swave-primary/10 p-6 shadow-[0_20px_50px_rgba(123,97,255,0.18)]" data-testid="register-assessment-card">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-swave-primary to-swave-secondary flex items-center justify-center mb-4">
                <CheckCircle2 className="w-7 h-7 text-white" />
              </div>
              <h2 className="font-outfit text-2xl font-semibold text-white">Recommended: start with your growth plan</h2>
              <p className="mt-3 text-sm leading-6 text-swave-text-body">
                Spend two minutes getting clarity on what to fix first, then create your account with the right next step already mapped.
              </p>
              <Button
                onClick={handleStartAssessment}
                className="btn-cta mt-5 w-full sm:w-auto"
                data-testid="assessment-cta-btn"
              >
                Start Free Assessment
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </div>
          </motion.section>

          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="w-full" data-testid="register-form-panel">
            <Card className="border-white/10 bg-[linear-gradient(180deg,rgba(18,15,29,0.9),rgba(8,7,14,0.96))] shadow-[0_30px_80px_rgba(0,0,0,0.36)] backdrop-blur-2xl">
              <CardContent className="pt-6">
                <div className="mb-6 text-center">
                  <p className="text-[11px] uppercase tracking-[0.24em] text-swave-text-muted">Direct account setup</p>
                  <h2 className="mt-3 font-outfit text-2xl font-semibold text-white">Create your account</h2>
                  <p className="mt-2 text-sm leading-6 text-swave-text-body">Use this if you already know you want to move forward.</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="business_name">Business name *</Label>
                    <Input
                      id="business_name"
                      value={formData.business_name}
                      onChange={(e) => setFormData(prev => ({ ...prev, business_name: e.target.value }))}
                      className="input-swave mt-1"
                      placeholder="Your business name"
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
                        data-testid="register-password-visibility-btn"
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                    <div className="mt-3 space-y-2 rounded-[20px] border border-white/10 bg-white/[0.04] p-4">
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
                    <Label htmlFor="confirmPassword">Confirm password *</Label>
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
                    After signup, we&apos;ll guide you into the right next step for your business.
                  </p>

                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="btn-secondary w-full py-6 text-base mt-4"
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

                <p className="mt-8 text-center text-sm text-swave-text-muted">
                  <Link to="/" className="hover:text-white transition-colors" data-testid="register-back-home-link">
                    ← Back to Home
                  </Link>
                </p>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
