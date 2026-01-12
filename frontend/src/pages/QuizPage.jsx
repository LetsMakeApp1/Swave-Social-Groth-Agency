import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, ChevronLeft, Loader2 } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Progress } from '../components/ui/progress';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';
const SWAVE_LOGO = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg";

const questions = [
  {
    id: 'business_type',
    title: 'What type of business do you run?',
    subtitle: 'This helps us understand your industry',
    options: [
      { value: 'hair_beauty', label: 'Hair & Beauty', desc: 'Salons, spas, beauty services' },
      { value: 'fitness_wellness', label: 'Fitness & Wellness', desc: 'Gyms, yoga, personal training' },
      { value: 'rentals_services', label: 'Rentals & Services', desc: 'Equipment, spaces, professional services' },
      { value: 'growing_brand', label: 'Growing Brand', desc: 'E-commerce, retail, consumer products' },
      { value: 'other', label: 'Other', desc: 'Something else entirely' }
    ]
  },
  {
    id: 'online_presence',
    title: 'How would you describe your online presence?',
    subtitle: 'Be honest — this helps us recommend the right solution',
    options: [
      { value: 'none', label: 'Just Starting', desc: 'No website or social presence yet' },
      { value: 'social_only', label: 'Social Media Only', desc: 'Active social media, but no website' },
      { value: 'basic', label: 'Basic Website', desc: 'Simple website, minimal social' },
      { value: 'moderate', label: 'Moderate', desc: 'Website + active social media' },
      { value: 'strong', label: 'Strong', desc: 'Well-established online presence' }
    ]
  },
  {
    id: 'booking_needs',
    title: 'What are your booking needs?',
    subtitle: 'How do customers schedule with you?',
    options: [
      { value: 'none', label: 'None', desc: 'I don\'t need bookings' },
      { value: 'basic', label: 'Basic', desc: 'Simple appointment scheduling' },
      { value: 'advanced', label: 'Advanced', desc: 'Multiple services, staff, resources' },
      { value: 'full_automation', label: 'Full Automation', desc: 'Payments, reminders, follow-ups' }
    ]
  },
  {
    id: 'growth_goals',
    title: 'What are your growth goals?',
    subtitle: 'Where do you want to be in 12 months?',
    options: [
      { value: 'maintain', label: 'Maintain', desc: 'Keep things stable' },
      { value: 'steady_growth', label: 'Steady Growth', desc: '20-50% increase' },
      { value: 'aggressive_growth', label: 'Aggressive Growth', desc: '2-3x growth' },
      { value: 'scale', label: 'Scale', desc: 'Build for rapid expansion' }
    ]
  },
  {
    id: 'budget_mindset',
    title: 'What\'s your investment mindset?',
    subtitle: 'This helps us recommend the right package',
    options: [
      { value: 'minimal', label: 'Budget-Conscious', desc: 'Looking for affordable options' },
      { value: 'moderate', label: 'Value-Focused', desc: 'Balance of price and features' },
      { value: 'investment', label: 'Investment-Minded', desc: 'Willing to invest for results' },
      { value: 'premium', label: 'Premium', desc: 'Best-in-class, full service' }
    ]
  }
];

export default function QuizPage() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const progress = ((currentStep + 1) / questions.length) * 100;
  const currentQuestion = questions[currentStep];

  const handleSelect = (value) => {
    setAnswers(prev => ({ ...prev, [currentQuestion.id]: value }));
  };

  const handleNext = () => {
    if (currentStep < questions.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      handleSubmit();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const response = await axios.post(`${API_URL}/quiz/submit`, answers);
      navigate(`/results/${response.data.id}`);
    } catch (error) {
      console.error('Quiz submission error:', error);
      toast.error('Something went wrong. Please try again.');
      setIsSubmitting(false);
    }
  };

  const isCurrentAnswered = answers[currentQuestion?.id];

  return (
    <div className="min-h-screen bg-swave-bg flex flex-col">
      {/* Header */}
      <header className="border-b border-swave-border">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3" data-testid="quiz-logo-link">
            <img src={SWAVE_LOGO} alt="SWAVE" className="h-8 w-8 object-contain" />
            <span className="font-outfit font-bold text-xl text-white">SWAVE</span>
          </Link>
          <span className="text-swave-text-muted text-sm">
            Step {currentStep + 1} of {questions.length}
          </span>
        </div>
      </header>

      {/* Progress Bar */}
      <div className="w-full bg-swave-surface">
        <Progress value={progress} className="h-1 rounded-none" />
      </div>

      {/* Quiz Content */}
      <main className="flex-1 flex items-center justify-center py-12 px-6">
        <div className="w-full max-w-2xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="space-y-8"
            >
              <div className="text-center mb-12">
                <h1 
                  className="font-outfit text-3xl md:text-4xl font-bold mb-3"
                  data-testid="quiz-question-title"
                >
                  {currentQuestion.title}
                </h1>
                <p className="text-swave-text-muted text-lg">
                  {currentQuestion.subtitle}
                </p>
              </div>

              <div className="space-y-4">
                {currentQuestion.options.map((option) => (
                  <motion.button
                    key={option.value}
                    onClick={() => handleSelect(option.value)}
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    className={`w-full text-left p-6 rounded-xl border-2 transition-all ${
                      answers[currentQuestion.id] === option.value
                        ? 'border-swave-primary bg-swave-primary/10 shadow-glow-purple'
                        : 'border-swave-border bg-swave-surface hover:border-swave-border/80'
                    }`}
                    data-testid={`quiz-option-${option.value}`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-lg mb-1">{option.label}</p>
                        <p className="text-swave-text-muted">{option.desc}</p>
                      </div>
                      <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                        answers[currentQuestion.id] === option.value
                          ? 'border-swave-primary bg-swave-primary'
                          : 'border-swave-border'
                      }`}>
                        {answers[currentQuestion.id] === option.value && (
                          <div className="w-2 h-2 rounded-full bg-white" />
                        )}
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Navigation */}
          <div className="flex items-center justify-between mt-12">
            <Button
              variant="ghost"
              onClick={handleBack}
              disabled={currentStep === 0}
              className="text-swave-text-muted hover:text-white"
              data-testid="quiz-back-btn"
            >
              <ChevronLeft className="mr-2 h-5 w-5" />
              Back
            </Button>

            <Button
              onClick={handleNext}
              disabled={!isCurrentAnswered || isSubmitting}
              className="bg-swave-secondary hover:bg-swave-secondary-glow rounded-full px-8 shadow-glow-orange disabled:opacity-50 disabled:cursor-not-allowed"
              data-testid="quiz-next-btn"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Analyzing...
                </>
              ) : currentStep === questions.length - 1 ? (
                <>
                  Get My Results
                  <ChevronRight className="ml-2 h-5 w-5" />
                </>
              ) : (
                <>
                  Continue
                  <ChevronRight className="ml-2 h-5 w-5" />
                </>
              )}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
