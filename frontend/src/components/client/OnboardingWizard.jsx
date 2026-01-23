import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Sparkles, FileText, BarChart3, Target, ThumbsUp, MessageSquare,
  CreditCard, Bell, Zap, ChevronRight, X, CheckCircle2, Award
} from 'lucide-react';
import { Button } from '../ui/button';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const onboardingSteps = [
  // Step 0: Welcome
  {
    title: "Welcome to Your Growth Cockpit! 🚀",
    subtitle: "Let's get you set up for success",
    content: ({ profile }) => (
      <div className="text-center space-y-6">
        <div className="w-24 h-24 mx-auto bg-gradient-to-br from-swave-primary to-swave-secondary rounded-2xl flex items-center justify-center">
          <Sparkles className="w-12 h-12 text-white" />
        </div>
        <div>
          <h3 className="text-xl font-bold mb-2">Hi {profile?.user?.business_name || 'there'}!</h3>
          <p className="text-swave-text-muted">
            Your Growth Cockpit is your command center for managing content, tracking performance, 
            and growing your social media presence. Let's take a quick tour!
          </p>
        </div>
        <div className="grid grid-cols-3 gap-4 pt-4">
          {[
            { icon: FileText, label: 'Review Content', color: 'text-pink-500' },
            { icon: BarChart3, label: 'Track Growth', color: 'text-green-500' },
            { icon: Target, label: 'Hit Goals', color: 'text-purple-500' },
          ].map((item, i) => (
            <div key={i} className="text-center">
              <div className={`w-12 h-12 mx-auto rounded-xl bg-swave-bg flex items-center justify-center mb-2 ${item.color}`}>
                <item.icon className="w-6 h-6" />
              </div>
              <span className="text-xs text-swave-text-muted">{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    )
  },
  // Step 1: Content Hub
  {
    title: "Content Hub",
    subtitle: "Review and approve your content",
    content: () => (
      <div className="space-y-4">
        <div className="bg-pink-500/10 border border-pink-500/30 rounded-xl p-4 flex gap-4">
          <div className="w-12 h-12 rounded-xl bg-pink-500/20 flex items-center justify-center flex-shrink-0">
            <FileText className="w-6 h-6 text-pink-500" />
          </div>
          <div>
            <h4 className="font-medium mb-1">Your Creative Feed</h4>
            <p className="text-sm text-swave-text-muted">
              All content created by your SWAVE team appears here in a social media-style feed. 
              Scroll through posts, preview how they'll look, and approve or request changes.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-swave-bg rounded-xl p-3">
            <div className="flex items-center gap-2 mb-2">
              <ThumbsUp className="w-4 h-4 text-green-500" />
              <span className="text-sm font-medium">Approve</span>
            </div>
            <p className="text-xs text-swave-text-muted">One click to approve content for posting</p>
          </div>
          <div className="bg-swave-bg rounded-xl p-3">
            <div className="flex items-center gap-2 mb-2">
              <MessageSquare className="w-4 h-4 text-orange-500" />
              <span className="text-sm font-medium">Request Changes</span>
            </div>
            <p className="text-xs text-swave-text-muted">Leave feedback for revisions</p>
          </div>
        </div>
      </div>
    )
  },
  // Step 2: Growth Cockpit
  {
    title: "Growth Cockpit",
    subtitle: "Your command center",
    content: () => (
      <div className="space-y-4">
        <div className="bg-[#FF6B6B]/10 border border-[#FF6B6B]/30 rounded-xl p-4 flex gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#FF6B6B]/20 flex items-center justify-center flex-shrink-0">
            <BarChart3 className="w-6 h-6 text-[#FF6B6B]" />
          </div>
          <div>
            <h4 className="font-medium mb-1">See Everything at a Glance</h4>
            <p className="text-sm text-swave-text-muted">
              Your Growth Cockpit shows pending approvals, recent activity, and key metrics 
              all in one place. It's your daily starting point.
            </p>
          </div>
        </div>
        <div className="bg-swave-bg rounded-xl p-4">
          <div className="grid grid-cols-4 gap-2 text-center">
            {[
              { value: '12', label: 'Posts', color: 'text-pink-500' },
              { value: '3', label: 'Pending', color: 'text-yellow-500' },
              { value: '85%', label: 'Approved', color: 'text-green-500' },
              { value: '+23%', label: 'Growth', color: 'text-blue-500' },
            ].map((stat, i) => (
              <div key={i}>
                <p className={`text-lg font-bold ${stat.color}`}>{stat.value}</p>
                <p className="text-xs text-swave-text-muted">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  },
  // Step 3: Performance Insights
  {
    title: "Performance Insights",
    subtitle: "Track your growth",
    content: () => (
      <div className="space-y-4">
        <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 flex gap-4">
          <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center flex-shrink-0">
            <Target className="w-6 h-6 text-green-500" />
          </div>
          <div>
            <h4 className="font-medium mb-1">Monthly Performance Reports</h4>
            <p className="text-sm text-swave-text-muted">
              After each billing cycle, you'll receive a detailed performance email with insights 
              about your content performance, engagement metrics, and growth recommendations.
            </p>
          </div>
        </div>
        <div className="bg-swave-bg rounded-xl p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-swave-secondary/20 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-swave-secondary" />
            </div>
            <div>
              <p className="font-medium text-sm">AI-Powered Insights</p>
              <p className="text-xs text-swave-text-muted">Delivered straight to your inbox</p>
            </div>
          </div>
        </div>
      </div>
    )
  },
  // Step 4: Billing
  {
    title: "Billing & Payments",
    subtitle: "Manage your subscription",
    content: () => (
      <div className="space-y-4">
        <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-xl p-4 flex gap-4">
          <div className="w-12 h-12 rounded-xl bg-cyan-500/20 flex items-center justify-center flex-shrink-0">
            <CreditCard className="w-6 h-6 text-cyan-500" />
          </div>
          <div>
            <h4 className="font-medium mb-1">Easy Payment Management</h4>
            <p className="text-sm text-swave-text-muted">
              View your current plan, see upcoming invoices, and pay securely with 
              Stripe or PayPal. You'll also receive email reminders before due dates.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-swave-bg rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-cyan-400">EC$250</p>
            <p className="text-xs text-swave-text-muted">Monthly Plan</p>
          </div>
          <div className="bg-swave-bg rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-green-400">0</p>
            <p className="text-xs text-swave-text-muted">Due Now</p>
          </div>
        </div>
      </div>
    )
  },
  // Step 5: Support
  {
    title: "Get Support",
    subtitle: "We're here to help",
    content: () => (
      <div className="space-y-4">
        <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4 flex gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center flex-shrink-0">
            <MessageSquare className="w-6 h-6 text-purple-500" />
          </div>
          <div>
            <h4 className="font-medium mb-1">Direct Access to Your Team</h4>
            <p className="text-sm text-swave-text-muted">
              Have questions? Need help? The Support tab lets you message your SWAVE team 
              directly. We typically respond within 24 hours.
            </p>
          </div>
        </div>
        <div className="bg-gradient-to-r from-swave-primary/10 to-swave-secondary/10 rounded-xl p-4 border border-swave-primary/30">
          <div className="flex items-center gap-3">
            <Award className="w-8 h-8 text-swave-secondary" />
            <div>
              <p className="font-medium">You're All Set!</p>
              <p className="text-sm text-swave-text-muted">Click "Let's Go!" to start using your Growth Cockpit</p>
            </div>
          </div>
        </div>
      </div>
    )
  }
];

export default function OnboardingWizard({ 
  profile, 
  userId,
  token,
  onComplete, 
  onSkip 
}) {
  const [step, setStep] = useState(0);
  const totalSteps = onboardingSteps.length;
  const currentStep = onboardingSteps[step];
  const StepContent = currentStep.content;

  const markOnboardingComplete = async () => {
    // Save locally first
    localStorage.setItem(`swave_onboarding_${userId}`, 'completed');
    // Then update database
    try {
      await axios.post(`${API_URL}/client/onboarding/complete`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (error) {
      console.error('Failed to mark onboarding complete:', error);
    }
  };

  const handleNext = async () => {
    if (step < totalSteps - 1) {
      setStep(step + 1);
    } else {
      // Complete onboarding
      await markOnboardingComplete();
      onComplete?.();
    }
  };

  const handleSkip = async () => {
    await markOnboardingComplete();
    onSkip?.();
  };

  const handleBack = () => {
    if (step > 0) {
      setStep(step - 1);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={handleSkip}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-swave-surface border border-swave-border rounded-2xl max-w-2xl w-full shadow-2xl relative my-4 flex flex-col"
        style={{ maxHeight: 'calc(100vh - 2rem)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={handleSkip}
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-swave-bg transition-colors z-10"
          data-testid="onboarding-close-btn"
          aria-label="Close onboarding"
        >
          <X className="w-5 h-5 text-swave-text-muted hover:text-white" />
        </button>
        
        {/* Progress Bar */}
        <div className="h-1 bg-swave-border flex-shrink-0">
          <motion.div
            className="h-full bg-gradient-to-r from-swave-primary to-swave-secondary"
            initial={{ width: 0 }}
            animate={{ width: `${((step + 1) / totalSteps) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>

        {/* Content - Scrollable */}
        <div className="p-6 overflow-y-auto flex-1">
          {/* Step Indicators */}
          <div className="flex justify-center gap-2 mb-6">
            {onboardingSteps.map((_, i) => (
              <div
                key={i}
                className={`w-2 h-2 rounded-full transition-colors ${
                  i <= step ? 'bg-swave-primary' : 'bg-swave-border'
                }`}
              />
            ))}
          </div>

          {/* Step Header */}
          <div className="text-center mb-6">
            <h2 className="font-outfit text-xl sm:text-2xl font-bold mb-2">{currentStep.title}</h2>
            <p className="text-swave-text-muted text-sm sm:text-base">{currentStep.subtitle}</p>
          </div>

          {/* Step Content */}
          <div className="min-h-[200px] sm:min-h-[280px]">
            <StepContent profile={profile} />
          </div>
        </div>

        {/* Navigation - Fixed at bottom */}
        <div className="flex items-center justify-between p-4 sm:p-6 border-t border-swave-border bg-swave-surface flex-shrink-0">
          <Button
            variant="ghost"
            onClick={handleSkip}
            className="text-swave-text-muted hover:text-white text-sm sm:text-base"
            data-testid="onboarding-skip-btn"
          >
            Skip Tour
          </Button>
          <div className="flex gap-2 sm:gap-3">
            {step > 0 && (
              <Button
                variant="outline"
                onClick={handleBack}
                className="border-swave-border text-sm sm:text-base"
                data-testid="onboarding-back-btn"
              >
                Back
              </Button>
            )}
            <Button
              onClick={handleNext}
              className="bg-swave-primary hover:bg-swave-primary-glow min-w-[80px] sm:min-w-[100px] text-sm sm:text-base"
              data-testid="onboarding-next-btn"
            >
              {step < totalSteps - 1 ? (
                <>
                  Next
                  <ChevronRight className="w-4 h-4 ml-1" />
                </>
              ) : (
                "Let's Go!"
              )}
            </Button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
