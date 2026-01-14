import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, ChevronLeft, Loader2, Check } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Progress } from '../components/ui/progress';
import { Checkbox } from '../components/ui/checkbox';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';
const SWAVE_LOGO = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg";

const sections = [
  { id: 'business', title: 'Business Profile', questions: [0, 1, 2] },
  { id: 'services', title: 'What You Need', questions: [3, 4] },
  { id: 'presence', title: 'Online Presence', questions: [5, 6, 7] },
  { id: 'growth', title: 'Sales & Growth', questions: [8, 9] },
  { id: 'operations', title: 'Bookings & Operations', questions: [10, 11] },
  { id: 'marketing', title: 'Marketing', questions: [12, 13] },
  { id: 'intent', title: 'Growth Intent', questions: [14, 15, 16] }
];

const questions = [
  // Section 1: Business Profile
  {
    id: 'business_type',
    title: 'What type of business are you?',
    subtitle: 'Select all that apply',
    type: 'multi',
    options: [
      { value: 'hair_beauty', label: 'Hair & Beauty' },
      { value: 'fitness_wellness', label: 'Fitness / Wellness' },
      { value: 'rentals', label: 'Rentals (cars, equipment, property, events)' },
      { value: 'professional_services', label: 'Professional Services' },
      { value: 'retail_ecommerce', label: 'Retail / E-commerce' },
      { value: 'other', label: 'Other' }
    ]
  },
  {
    id: 'years_operating',
    title: 'How long have you been operating?',
    type: 'single',
    options: [
      { value: 'not_launched', label: 'Not launched yet' },
      { value: 'under_1', label: 'Under 1 year' },
      { value: '1_3_years', label: '1–3 years' },
      { value: '3_plus', label: '3+ years' }
    ]
  },
  {
    id: 'contact_channels',
    title: 'How do customers currently contact you?',
    subtitle: 'Select all that apply',
    type: 'multi',
    options: [
      { value: 'whatsapp', label: 'WhatsApp' },
      { value: 'instagram', label: 'Instagram DM' },
      { value: 'phone', label: 'Phone' },
      { value: 'walkins', label: 'Walk-ins' },
      { value: 'website', label: 'Website' },
      { value: 'other', label: 'Other' }
    ]
  },
  // Section 2: What You Need (NEW - Service Type)
  {
    id: 'service_interest',
    title: 'What services are you most interested in?',
    subtitle: 'Select all that apply',
    type: 'multi',
    options: [
      { value: 'graphic_design', label: 'Graphic Design / Images' },
      { value: 'video_content', label: 'Video Production / Editing' },
      { value: 'social_media', label: 'Social Media Marketing' },
      { value: 'website', label: 'Website Design & Development' },
      { value: 'app', label: 'Mobile App Development' },
      { value: 'all_in_one', label: 'All-in-One Growth System' }
    ]
  },
  {
    id: 'primary_goal',
    title: 'What\'s your primary goal right now?',
    type: 'single',
    options: [
      { value: 'brand_visuals', label: 'I need professional brand visuals (logos, graphics)' },
      { value: 'content_creation', label: 'I need help creating content (photos, videos)' },
      { value: 'social_presence', label: 'I want to grow my social media presence' },
      { value: 'online_presence', label: 'I need a website or app for my business' },
      { value: 'full_system', label: 'I want a complete system to grow my business' }
    ]
  },
  // Section 3: Online Presence
  {
    id: 'has_website',
    title: 'Do you currently have a website?',
    type: 'single',
    options: [
      { value: 'no', label: 'No' },
      { value: 'outdated', label: 'Yes, but outdated' },
      { value: 'no_leads', label: 'Yes, but it doesn\'t get leads' },
      { value: 'works_well', label: 'Yes, and it works well' }
    ]
  },
  {
    id: 'brand_quality',
    title: 'How would you rate your brand\'s look online?',
    type: 'single',
    options: [
      { value: 'unprofessional', label: 'Unprofessional' },
      { value: 'basic', label: 'Basic' },
      { value: 'clean_inconsistent', label: 'Clean but inconsistent' },
      { value: 'strong', label: 'Strong and recognizable' }
    ]
  },
  {
    id: 'collects_info',
    title: 'Do you collect customer info (emails, bookings, etc.)?',
    type: 'single',
    options: [
      { value: 'no', label: 'No' },
      { value: 'a_little', label: 'A little' },
      { value: 'messy', label: 'Yes, but it\'s messy' },
      { value: 'organized', label: 'Yes, it\'s organized' }
    ]
  },
  // Section 4: Sales & Growth
  {
    id: 'biggest_challenge',
    title: 'What\'s your biggest challenge right now?',
    type: 'single',
    options: [
      { value: 'not_enough_customers', label: 'Not enough customers' },
      { value: 'inquire_no_book', label: 'People inquire but don\'t book' },
      { value: 'unprofessional_brand', label: 'My brand doesn\'t look professional' },
      { value: 'busy_not_growing', label: 'I\'m busy but not growing' },
      { value: 'want_to_scale', label: 'I want to scale' }
    ]
  },
  {
    id: 'what_helps',
    title: 'What would help you most?',
    subtitle: 'Select all that apply',
    type: 'multi',
    options: [
      { value: 'more_bookings', label: 'More bookings' },
      { value: 'higher_value_clients', label: 'Higher-value clients' },
      { value: 'repeat_customers', label: 'Repeat customers' },
      { value: 'better_branding', label: 'Better branding' },
      { value: 'automation', label: 'Automation' }
    ]
  },
  // Section 5: Bookings & Operations
  {
    id: 'relies_on_bookings',
    title: 'Does your business rely on appointments, rentals, or scheduling?',
    type: 'single',
    options: [
      { value: 'yes_heavily', label: 'Yes, heavily' },
      { value: 'sometimes', label: 'Sometimes' },
      { value: 'not_really', label: 'Not really' }
    ]
  },
  {
    id: 'system_features',
    title: 'Would it help if your system could:',
    subtitle: 'Select all that apply',
    type: 'multi',
    options: [
      { value: 'booking_reminders', label: 'Send booking reminders' },
      { value: 'auto_followup', label: 'Follow up with leads automatically' },
      { value: 'online_payments', label: 'Take online payments' },
      { value: 'track_customers', label: 'Track customers' },
      { value: 'run_promotions', label: 'Run promotions' }
    ]
  },
  // Section 6: Marketing
  {
    id: 'runs_promotions',
    title: 'Do you run promotions, launches, or ads?',
    type: 'single',
    options: [
      { value: 'no', label: 'No' },
      { value: 'sometimes', label: 'Sometimes' },
      { value: 'regularly', label: 'Regularly' },
      { value: 'want_to', label: 'I want to' }
    ]
  },
  {
    id: 'has_graphics',
    title: 'Do you currently have branded graphics for marketing?',
    type: 'single',
    options: [
      { value: 'no', label: 'No' },
      { value: 'a_few', label: 'A few' },
      { value: 'inconsistent', label: 'Yes, but inconsistent' },
      { value: 'professional', label: 'Yes, professionally designed' }
    ]
  },
  // Section 7: Growth Intent
  {
    id: 'growth_seriousness',
    title: 'How serious are you about growing this business?',
    type: 'single',
    options: [
      { value: 'simple', label: 'I just want something simple' },
      { value: 'steady', label: 'I want steady growth' },
      { value: 'real_brand', label: 'I want to build a real brand' }
    ]
  },
  {
    id: 'monthly_budget',
    title: 'What\'s your monthly budget for growth services?',
    type: 'single',
    options: [
      { value: 'budget_100_500', label: 'EC$100–500/month' },
      { value: 'budget_550_1500', label: 'EC$550–1,500/month' },
      { value: 'budget_1500_3000', label: 'EC$1,500–3,000/month' },
      { value: 'budget_3000_plus', label: 'EC$3,000+/month' }
    ]
  },
  {
    id: 'investment_mindset',
    title: 'Which best fits you?',
    type: 'single',
    options: [
      { value: 'affordable', label: 'I need the most affordable option' },
      { value: 'works', label: 'I want something that works' },
      { value: 'invest_to_scale', label: 'I want to invest to scale' }
    ]
  }
];

export default function QuizPage() {
  const navigate = useNavigate();
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const progress = ((currentQuestion + 1) / questions.length) * 100;
  const question = questions[currentQuestion];
  const currentSection = sections.find(s => s.questions.includes(currentQuestion));

  const handleSingleSelect = (value) => {
    setAnswers(prev => ({ ...prev, [question.id]: value }));
  };

  const handleMultiSelect = (value) => {
    const current = answers[question.id] || [];
    const updated = current.includes(value)
      ? current.filter(v => v !== value)
      : [...current, value];
    setAnswers(prev => ({ ...prev, [question.id]: updated }));
  };

  const isAnswered = () => {
    const answer = answers[question.id];
    if (question.type === 'multi') {
      return answer && answer.length > 0;
    }
    return !!answer;
  };

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(prev => prev + 1);
    } else {
      handleSubmit();
    }
  };

  const handleBack = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(prev => prev - 1);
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

  return (
    <div className="min-h-screen bg-swave-bg flex flex-col">
      {/* Header */}
      <header className="border-b border-swave-border">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2" data-testid="quiz-logo-link">
            <img src={SWAVE_LOGO} alt="SWAVE" className="h-8 w-8 object-contain" />
            <span className="font-outfit font-bold text-lg text-white hidden sm:block">SWAVE</span>
          </Link>
          <div className="text-right">
            <p className="text-xs text-swave-text-muted">{currentSection?.title}</p>
            <p className="text-sm font-medium">{currentQuestion + 1} of {questions.length}</p>
          </div>
        </div>
      </header>

      {/* Progress Bar */}
      <div className="w-full bg-swave-surface">
        <Progress value={progress} className="h-1 rounded-none" />
      </div>

      {/* Quiz Content */}
      <main className="flex-1 flex items-center justify-center py-6 px-4">
        <div className="w-full max-w-xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentQuestion}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="space-y-6"
            >
              <div className="text-center mb-8">
                <h1 
                  className="font-outfit text-2xl md:text-3xl font-bold mb-2"
                  data-testid="quiz-question-title"
                >
                  {question.title}
                </h1>
                {question.subtitle && (
                  <p className="text-swave-text-muted">
                    {question.subtitle}
                  </p>
                )}
              </div>

              <div className="space-y-3">
                {question.options.map((option) => {
                  const isSelected = question.type === 'multi'
                    ? (answers[question.id] || []).includes(option.value)
                    : answers[question.id] === option.value;

                  return (
                    <motion.button
                      key={option.value}
                      onClick={() => question.type === 'multi' 
                        ? handleMultiSelect(option.value) 
                        : handleSingleSelect(option.value)
                      }
                      whileTap={{ scale: 0.98 }}
                      className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                        isSelected
                          ? 'border-swave-primary bg-swave-primary/10'
                          : 'border-swave-border bg-swave-surface hover:border-swave-border/80'
                      }`}
                      data-testid={`quiz-option-${option.value}`}
                    >
                      <div className="flex items-center gap-3">
                        {question.type === 'multi' ? (
                          <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                            isSelected ? 'border-swave-primary bg-swave-primary' : 'border-swave-border'
                          }`}>
                            {isSelected && <Check className="w-3 h-3 text-white" />}
                          </div>
                        ) : (
                          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                            isSelected ? 'border-swave-primary' : 'border-swave-border'
                          }`}>
                            {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-swave-primary" />}
                          </div>
                        )}
                        <span className="font-medium">{option.label}</span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Navigation */}
          <div className="flex items-center justify-between mt-8">
            <Button
              variant="ghost"
              onClick={handleBack}
              disabled={currentQuestion === 0}
              className="text-swave-text-muted hover:text-white"
              data-testid="quiz-back-btn"
            >
              <ChevronLeft className="mr-1 h-5 w-5" />
              Back
            </Button>

            <Button
              onClick={handleNext}
              disabled={!isAnswered() || isSubmitting}
              className="bg-swave-secondary hover:bg-swave-secondary-glow rounded-full px-6 shadow-glow-orange disabled:opacity-50"
              data-testid="quiz-next-btn"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Analyzing...
                </>
              ) : currentQuestion === questions.length - 1 ? (
                <>
                  Get Results
                  <ChevronRight className="ml-1 h-5 w-5" />
                </>
              ) : (
                <>
                  Next
                  <ChevronRight className="ml-1 h-5 w-5" />
                </>
              )}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
