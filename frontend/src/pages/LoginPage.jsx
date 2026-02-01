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

const SWAVE_LOGO = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg";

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
      console.log('Login userData:', userData);
      console.log('userData.role:', userData?.role);
      console.log('userData.is_team_member:', userData?.is_team_member);
      const redirectPath = getPostLoginRedirect(userData);
      console.log('Redirect path:', redirectPath);
      navigate(redirectPath);
    } catch (error) {
      console.error('Login error:', error);
      toast.error(error.response?.data?.detail || 'Invalid credentials');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-swave-bg flex items-center justify-center px-6">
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
          <h1 className="font-outfit text-3xl font-bold mb-2" data-testid="login-title">
            Welcome Back
          </h1>
          <p className="text-swave-text-muted">
            Sign in to your SWAVE Growth App
          </p>
        </div>

        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="pt-6">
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
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full bg-swave-secondary hover:bg-swave-secondary-glow rounded-full py-6 mt-6 shadow-glow-orange"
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

            <div className="mt-6 text-center">
              <p className="text-swave-text-muted">
                Don't have an account?{' '}
                <Link 
                  to="/register" 
                  className="text-swave-primary hover:underline"
                  data-testid="register-link"
                >
                  Sign up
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
