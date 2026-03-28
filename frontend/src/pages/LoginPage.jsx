import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Loader2, Eye, EyeOff } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import { getPostLoginRedirect } from '../components/RouteGuard';
import AppLogo from '../components/AppLogo';

const FUNNEL_BACKGROUND_URL = 'https://customer-assets.emergentagent.com/job_abf6cd61-56f9-4dd5-a919-48efb083b76e/artifacts/eijv6t2o_Swave%20WEBSITE%20BG.png';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email || !formData.password) {
      toast.error('Please fill in all fields');
      return;
    }

    setIsLoading(true);
    try {
      const userData = await login(formData.email, formData.password);
      toast.success('Welcome back!');
      // Use state-driven redirect logic
      const redirectPath = getPostLoginRedirect(userData);
      
      // Use window.location for hard redirect to ensure new page loads with fresh auth state
      window.location.href = redirectPath;
    } catch (error) {
      console.error('Login error:', error);
      toast.error(error.response?.data?.detail || 'Invalid credentials');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen overflow-hidden bg-[#06040d] text-white" data-testid="login-page-root">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.12]" style={{ backgroundImage: `url(${FUNNEL_BACKGROUND_URL})`, backgroundSize: 'cover', backgroundPosition: 'center top' }} />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(123,97,255,0.22),transparent_30%),radial-gradient(circle_at_bottom_right,rgba(255,122,24,0.14),transparent_24%),linear-gradient(180deg,rgba(6,4,13,0.16),rgba(6,4,13,0.96))]" />
      </div>

      <main className="relative min-h-screen px-6 py-8 sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-10 lg:grid lg:grid-cols-[minmax(0,0.92fr)_minmax(420px,0.88fr)] lg:items-center">
          <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-xl pt-4 lg:pt-0" data-testid="login-brand-panel">
            <Link to="/" className="inline-flex items-center gap-3 mb-8" data-testid="login-home-link">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
                <AppLogo className="h-7 w-7 object-contain" />
              </div>
              <div>
                <p className="font-outfit text-xl font-semibold tracking-[0.2em] text-white">SWAVE</p>
                <p className="text-[11px] uppercase tracking-[0.26em] text-swave-text-muted">Growth Operating System</p>
              </div>
            </Link>

            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs uppercase tracking-[0.24em] text-swave-text-body" data-testid="login-kicker">
              Client access
            </div>
            <h1 className="mt-6 font-outfit text-4xl font-semibold tracking-[-0.04em] text-white sm:text-5xl lg:text-6xl" data-testid="login-title">
              Welcome back to your <span className="bg-gradient-to-r from-white via-fuchsia-200 to-orange-200 bg-clip-text text-transparent">growth system.</span>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-swave-text-body sm:text-lg" data-testid="login-subtitle">
              Sign in to review your plan, manage projects, and keep the next move moving.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2" data-testid="login-benefits-grid">
              <div className="rounded-[24px] border border-white/10 bg-white/[0.045] p-5">
                <p className="text-[11px] uppercase tracking-[0.22em] text-swave-text-muted">Inside your account</p>
                <p className="mt-3 text-sm leading-6 text-swave-text-body">Access your growth plan, CTA next steps, and delivery timeline in one place.</p>
              </div>
              <div className="rounded-[24px] border border-white/10 bg-white/[0.045] p-5">
                <p className="text-[11px] uppercase tracking-[0.22em] text-swave-text-muted">Need a plan first?</p>
                <p className="mt-3 text-sm leading-6 text-swave-text-body">Start the assessment if you still need clarity on what to fix first.</p>
                <Link to="/start" className="mt-4 inline-flex items-center text-sm font-medium text-white hover:text-swave-primary" data-testid="login-start-link">
                  Build my growth plan →
                </Link>
              </div>
            </div>
          </motion.section>

          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="w-full" data-testid="login-form-panel">
            <Card className="border-white/10 bg-[linear-gradient(180deg,rgba(18,15,29,0.9),rgba(8,7,14,0.96))] shadow-[0_30px_80px_rgba(0,0,0,0.36)] backdrop-blur-2xl">
              <CardHeader className="space-y-3">
                <CardTitle className="font-outfit text-2xl text-white">Sign in</CardTitle>
                <CardDescription className="text-swave-text-body">Use the same email you used for your plan or client account.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                      className="input-swave mt-1"
                      placeholder="you@example.com"
                      data-testid="login-email-input"
                    />
                  </div>
                  <div>
                    <Label htmlFor="password">Password</Label>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        value={formData.password}
                        onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                        className="input-swave mt-1 pr-10"
                        placeholder="••••••••"
                        data-testid="login-password-input"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-swave-text-muted hover:text-white"
                        data-testid="login-password-visibility-btn"
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="btn-cta mt-6 w-full py-6 text-base"
                    data-testid="login-submit-btn"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Signing in...
                      </>
                    ) : (
                      'Sign In'
                    )}
                  </Button>
                </form>

                <div className="mt-6 rounded-[22px] border border-white/10 bg-white/[0.04] p-4 text-sm text-swave-text-body">
                  Your account keeps your results, delivery progress, and service next steps in one place.
                </div>

                <div className="mt-6 text-center">
                  <p className="text-swave-text-muted">
                    Don't have an account?{' '}
                    <Link 
                      to="/register" 
                      className="text-swave-primary hover:underline"
                      data-testid="register-link"
                    >
                      Create one
                    </Link>
                  </p>
                  <p className="text-swave-text-muted mt-2">
                    <Link 
                      to="/forgot-password" 
                      className="text-swave-text-muted hover:text-swave-primary transition-colors"
                      data-testid="forgot-password-link"
                    >
                      Forgot your password?
                    </Link>
                  </p>
                </div>

                <p className="mt-8 text-center text-sm text-swave-text-muted">
                  <Link to="/" className="hover:text-white transition-colors" data-testid="login-back-home-link">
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
