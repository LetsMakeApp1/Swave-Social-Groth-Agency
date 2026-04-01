import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Loader2, Mail, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { toast } from 'sonner';
import axios from 'axios';

import AppLogo from '../components/AppLogo';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) {
      toast.error('Please enter your email');
      return;
    }

    setIsLoading(true);
    try {
      await axios.post(`${API_URL}/auth/forgot-password`, { email });
      setSent(true);
      toast.success('Check your email for reset instructions');
    } catch (error) {
      if (error.response) {
        // Backend responded — show success to prevent email enumeration
        setSent(true);
      } else {
        // Network error — backend is down or unreachable
        toast.error('Unable to reach the server', {
          description: 'Please check your connection or try again in a moment.'
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="min-h-screen bg-swave-bg flex items-center justify-center px-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <div className="text-center mb-8">
            <Link to="/" className="inline-flex items-center gap-3 mb-6">
              <AppLogo className="h-12 w-12 object-contain" />
              <span className="font-outfit font-bold text-2xl text-white">SWAVE</span>
            </Link>
          </div>

          <Card className="bg-swave-surface border-swave-border">
            <CardContent className="pt-8 pb-8 px-8 text-center">
              <div className="w-16 h-16 rounded-full bg-swave-success/10 flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="w-8 h-8 text-swave-success" />
              </div>
              <h2 className="font-outfit text-2xl font-bold mb-3">Check Your Email</h2>
              <p className="text-swave-text-muted mb-6">
                If an account exists for <strong className="text-white">{email}</strong>, we've sent password reset instructions.
              </p>
              <p className="text-sm text-swave-text-muted mb-6">
                The link will expire in 1 hour. Check your spam folder if you don't see it.
              </p>
              <Link 
                to="/login" 
                className="inline-flex items-center gap-2 text-swave-primary hover:underline"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Login
              </Link>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-swave-bg flex items-center justify-center px-6">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-3 mb-6">
            <AppLogo className="h-12 w-12 object-contain" />
            <span className="font-outfit font-bold text-2xl text-white">SWAVE</span>
          </Link>
          <h1 className="font-outfit text-3xl font-bold mb-2">Forgot Password?</h1>
          <p className="text-swave-text-muted">
            No worries, we'll send you reset instructions.
          </p>
        </div>

        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="pt-6 px-6 pb-6">
            <form onSubmit={handleSubmit}>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="email">Email Address</Label>
                  <div className="relative mt-1">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-swave-text-muted" />
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="input-swave pl-10"
                      placeholder="you@example.com"
                      data-testid="forgot-email-input"
                    />
                  </div>
                </div>
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full bg-swave-secondary hover:bg-swave-secondary-glow rounded-full py-6 mt-6 shadow-glow-orange"
                data-testid="forgot-submit-btn"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Sending...
                  </>
                ) : (
                  'Send Reset Link'
                )}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <Link 
                to="/login" 
                className="inline-flex items-center gap-2 text-swave-text-muted hover:text-white transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Login
              </Link>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
