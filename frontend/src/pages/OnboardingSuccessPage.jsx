import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, Loader2, PartyPopper, ArrowRight } from 'lucide-react';
import { Button } from '../components/ui/button';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';
const SWAVE_LOGO = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg";

export default function OnboardingSuccessPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session_id');
  
  const [paymentStatus, setPaymentStatus] = useState('checking');
  const [pollCount, setPollCount] = useState(0);

  useEffect(() => {
    if (sessionId) {
      pollPaymentStatus();
    }
  }, [sessionId]);

  const pollPaymentStatus = async () => {
    const maxAttempts = 5;
    const pollInterval = 2000;

    if (pollCount >= maxAttempts) {
      setPaymentStatus('timeout');
      return;
    }

    try {
      const response = await axios.get(`${API_URL}/payments/status/${sessionId}`);
      
      if (response.data.payment_status === 'paid') {
        setPaymentStatus('success');
        return;
      } else if (response.data.status === 'expired') {
        setPaymentStatus('expired');
        return;
      }

      // Continue polling
      setPollCount(prev => prev + 1);
      setTimeout(pollPaymentStatus, pollInterval);
    } catch (error) {
      console.error('Error checking payment status:', error);
      setPaymentStatus('error');
    }
  };

  if (paymentStatus === 'checking') {
    return (
      <div className="min-h-screen bg-swave-bg flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-swave-primary mx-auto mb-4" />
          <p className="text-swave-text-muted">Verifying your payment...</p>
        </div>
      </div>
    );
  }

  if (paymentStatus === 'error' || paymentStatus === 'expired' || paymentStatus === 'timeout') {
    return (
      <div className="min-h-screen bg-swave-bg flex items-center justify-center px-6">
        <div className="text-center max-w-lg">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-swave-error/10 flex items-center justify-center">
            <span className="text-4xl">😕</span>
          </div>
          <h1 className="font-outfit text-3xl font-bold mb-4">
            {paymentStatus === 'timeout' ? 'Payment Verification Timeout' : 'Payment Issue'}
          </h1>
          <p className="text-swave-text-muted mb-6">
            {paymentStatus === 'timeout' 
              ? 'We couldn\'t verify your payment in time. Please check your email for confirmation or contact support.'
              : 'There was an issue with your payment. Please try again or contact support.'}
          </p>
          <Button 
            onClick={() => navigate('/onboarding')}
            className="bg-swave-secondary hover:bg-swave-secondary-glow rounded-full px-8"
          >
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-swave-bg">
      {/* Header */}
      <header className="border-b border-swave-border">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <img src={SWAVE_LOGO} alt="SWAVE" className="h-8 w-8 object-contain" />
            <span className="font-outfit font-bold text-xl text-white">SWAVE</span>
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-16">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <div className="w-24 h-24 mx-auto mb-8 rounded-full bg-swave-success/10 flex items-center justify-center">
            <PartyPopper className="w-12 h-12 text-swave-success" />
          </div>
          
          <h1 className="font-outfit text-4xl md:text-5xl font-bold mb-6" data-testid="success-title">
            Welcome to SWAVE!
          </h1>
          
          <p className="text-xl text-swave-text-muted mb-8 max-w-2xl mx-auto">
            Your payment was successful. You're now officially part of the SWAVE family. 
            We're excited to start building your growth system!
          </p>

          <div className="bg-swave-surface border border-swave-border rounded-2xl p-8 max-w-lg mx-auto mb-12">
            <h2 className="font-outfit text-xl font-semibold mb-6">What Happens Next?</h2>
            <div className="space-y-4 text-left">
              {[
                'You\'ll receive a confirmation email with all the details',
                'Our team will reach out within 24 hours to schedule your kickoff call',
                'We\'ll start gathering your business info and assets',
                'Your growth system build begins!'
              ].map((step, i) => (
                <div key={i} className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-swave-success mt-0.5 flex-shrink-0" />
                  <span className="text-swave-text-muted">{step}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button 
              onClick={() => navigate('/register')}
              className="bg-swave-secondary hover:bg-swave-secondary-glow rounded-full px-8 py-6 shadow-glow-orange"
              data-testid="create-account-btn"
            >
              Create Your Account
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <Button 
              variant="outline"
              onClick={() => navigate('/')}
              className="border-swave-border text-white hover:bg-swave-surface rounded-full px-8 py-6"
            >
              Back to Home
            </Button>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
