import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ChevronRight, 
  TrendingUp,
  ArrowRight,
  Menu,
  X,
  Star,
  ChevronLeft,
  Quote,
  Users,
  Zap,
  Target,
  ArrowUpRight,
  Phone,
  BarChart3,
  Sparkles,
  CheckCircle2,
  Calendar,
  Rocket,
  MessageSquare,
  Instagram,
  Facebook,
  Twitter,
  Linkedin,
  Mail,
  MapPin,
  Play,
  Eye,
  DollarSign,
  Globe,
  Smartphone,
  Share2,
  PenTool,
  Megaphone,
  Camera,
  Video
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';
const SWAVE_LOGO = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg";

// Animation variants
const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

// Services data based on Rate Card
const SERVICES = [
  {
    id: 'social_management',
    name: 'Social Media Management',
    shortDesc: 'Consistent content & engagement across platforms',
    icon: Share2,
    color: 'from-purple-500 to-pink-500'
  },
  {
    id: 'content_creation',
    name: 'Content Creation',
    shortDesc: 'Professional photos, videos & graphics',
    icon: Camera,
    color: 'from-blue-500 to-cyan-500'
  },
  {
    id: 'website_development',
    name: 'Website Development',
    shortDesc: 'Professional & conversion-ready websites',
    icon: Globe,
    color: 'from-green-500 to-emerald-500'
  },
  {
    id: 'app_development',
    name: 'App Development',
    shortDesc: 'Bookings, loyalty & customer engagement',
    icon: Smartphone,
    color: 'from-orange-500 to-red-500'
  },
  {
    id: 'paid_advertising',
    name: 'Paid Advertising',
    shortDesc: 'Strategic ad campaigns that convert',
    icon: Megaphone,
    color: 'from-yellow-500 to-orange-500'
  },
  {
    id: 'brand_strategy',
    name: 'Brand Strategy',
    shortDesc: 'Logo, identity & brand refresh',
    icon: PenTool,
    color: 'from-indigo-500 to-purple-500'
  },
  {
    id: 'video_production',
    name: 'Video Production',
    shortDesc: 'Reels, stories & professional video content',
    icon: Video,
    color: 'from-pink-500 to-rose-500'
  },
  {
    id: 'analytics_reporting',
    name: 'Analytics & Reporting',
    shortDesc: 'Track growth and optimize performance',
    icon: BarChart3,
    color: 'from-teal-500 to-cyan-500'
  }
];

// How It Works Steps
const HOW_IT_WORKS_STEPS = [
  {
    step: 1,
    title: 'Build Your Growth Plan',
    description: 'Answer a few questions about your business goals and challenges',
    icon: Target,
    detail: 'Takes just 2 minutes'
  },
  {
    step: 2,
    title: 'Receive Your Strategy',
    description: 'Get a personalized roadmap with recommended services',
    icon: Sparkles,
    detail: 'AI-powered analysis'
  },
  {
    step: 3,
    title: 'Review & Align',
    description: 'Book a strategy call to discuss your plan with our team',
    icon: MessageSquare,
    detail: 'Free consultation'
  },
  {
    step: 4,
    title: 'Launch & Scale',
    description: 'We execute while you focus on running your business',
    icon: Rocket,
    detail: 'Ongoing support'
  }
];

// Testimonials data (fallback if no reviews fetched)
const DEFAULT_TESTIMONIALS = [
  {
    id: 1,
    content: "SWAVE transformed our social media presence. We went from struggling to post once a week to having a consistent, professional presence across all platforms.",
    reviewer_name: "Maria Santos",
    business_type: "Hair & Beauty Salon",
    result: "3x increase in bookings",
    rating: 5
  },
  {
    id: 2,
    content: "The team understood exactly what my fitness studio needed. Our engagement has never been higher and we're getting new members every week.",
    reviewer_name: "Andre Williams",
    business_type: "Fitness Studio",
    result: "250% more engagement",
    rating: 5
  },
  {
    id: 3,
    content: "Finally, a team that gets Caribbean business! They know our market and deliver content that resonates with our audience.",
    reviewer_name: "Keisha Thompson",
    business_type: "Restaurant & Bar",
    result: "40% revenue increase",
    rating: 5
  }
];

// Before/After Stats
const PROOF_STATS = [
  {
    metric: 'Average Reach Growth',
    before: '500',
    after: '15K+',
    change: '+2900%',
    icon: Eye
  },
  {
    metric: 'Monthly Engagement',
    before: '50',
    after: '2,400',
    change: '+4700%',
    icon: Users
  },
  {
    metric: 'Revenue Impact',
    before: 'Baseline',
    after: '+35%',
    change: 'Avg lift',
    icon: DollarSign
  },
  {
    metric: 'Content Published',
    before: '2/month',
    after: '30+/month',
    change: '15x more',
    icon: Share2
  }
];

// Mini Chart Component
const GrowthChart = () => (
  <svg viewBox="0 0 200 60" className="w-full h-16">
    <defs>
      <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#7B61FF" stopOpacity="0.4" />
        <stop offset="100%" stopColor="#7B61FF" stopOpacity="0" />
      </linearGradient>
    </defs>
    {/* Before line (flat) */}
    <path
      d="M0,50 L50,48 L100,45"
      fill="none"
      stroke="#666"
      strokeWidth="2"
      strokeDasharray="4"
    />
    {/* After line (growth) */}
    <path
      d="M100,45 Q120,40 140,25 T180,10 L200,8"
      fill="none"
      stroke="#7B61FF"
      strokeWidth="3"
      className="chart-line-glow"
    />
    {/* Area under growth curve */}
    <path
      d="M100,45 Q120,40 140,25 T180,10 L200,8 V60 H100 Z"
      fill="url(#chartGradient)"
    />
    {/* Labels */}
    <text x="50" y="55" fontSize="8" fill="#666">Before</text>
    <text x="150" y="20" fontSize="8" fill="#7B61FF" fontWeight="bold">After SWAVE</text>
  </svg>
);

export default function HomePage() {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [currentReviewIndex, setCurrentReviewIndex] = useState(0);

  // Fetch featured reviews
  useEffect(() => {
    const fetchReviews = async () => {
      try {
        const res = await axios.get(`${API_URL}/reviews`);
        const fetchedReviews = res.data.reviews || [];
        setReviews(fetchedReviews.length > 0 ? fetchedReviews : DEFAULT_TESTIMONIALS);
      } catch (error) {
        console.error('Failed to fetch reviews:', error);
        setReviews(DEFAULT_TESTIMONIALS);
      }
    };
    fetchReviews();
  }, []);

  // Auto-rotate reviews
  useEffect(() => {
    if (reviews.length > 1) {
      const interval = setInterval(() => {
        setCurrentReviewIndex((prev) => (prev + 1) % reviews.length);
      }, 6000);
      return () => clearInterval(interval);
    }
  }, [reviews.length]);

  const nextReview = () => setCurrentReviewIndex((prev) => (prev + 1) % reviews.length);
  const prevReview = () => setCurrentReviewIndex((prev) => (prev - 1 + reviews.length) % reviews.length);

  // Handle dashboard navigation based on user role
  const handleDashboardClick = () => {
    if (user?.role === 'admin') {
      navigate('/admin');
    } else {
      navigate('/app/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-swave-bg to-swave-bg-deep overflow-hidden">
      {/* ============================================
          HEADER / NAVIGATION
          ============================================ */}
      <header className="fixed top-0 left-0 right-0 z-50 glass-card rounded-none border-b border-swave-border/30">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 group" data-testid="logo-link">
            <div className="hex-soft w-9 h-9 bg-gradient-to-br from-swave-primary to-swave-primary-blue flex items-center justify-center transition-all group-hover:shadow-glow-purple">
              <img src={SWAVE_LOGO} alt="SWAVE" className="h-6 w-6 object-contain" />
            </div>
            <span className="font-outfit font-bold text-xl gradient-text-primary">SWAVE</span>
          </Link>
          
          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-6">
            <a href="#proof" className="text-swave-text-body hover:text-white transition-colors text-sm">Results</a>
            <a href="#how-it-works" className="text-swave-text-body hover:text-white transition-colors text-sm">How It Works</a>
            <a href="#services" className="text-swave-text-body hover:text-white transition-colors text-sm">Services</a>
            <a href="#testimonials" className="text-swave-text-body hover:text-white transition-colors text-sm">Testimonials</a>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <Button 
                onClick={handleDashboardClick}
                className="btn-cta text-sm py-2 px-5"
                data-testid="dashboard-btn"
              >
                Dashboard
              </Button>
            ) : (
              <>
                <Button 
                  variant="ghost"
                  onClick={() => navigate('/login')}
                  className="text-swave-text-body hover:text-white text-sm"
                  data-testid="login-btn"
                >
                  Login
                </Button>
                <Button 
                  onClick={() => navigate('/assessment')}
                  className="btn-cta text-sm py-2 px-5"
                  data-testid="get-started-btn"
                >
                  Build My Growth Plan
                </Button>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button 
            className="md:hidden text-white"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            data-testid="mobile-menu-btn"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden glass-card rounded-none border-t border-swave-border/30 px-4 py-4"
            >
              <div className="flex flex-col gap-3">
                <a href="#proof" onClick={() => setMobileMenuOpen(false)} className="py-2 text-swave-text-body">Results</a>
                <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="py-2 text-swave-text-body">How It Works</a>
                <a href="#services" onClick={() => setMobileMenuOpen(false)} className="py-2 text-swave-text-body">Services</a>
                <a href="#testimonials" onClick={() => setMobileMenuOpen(false)} className="py-2 text-swave-text-body">Testimonials</a>
                <hr className="border-swave-border/30" />
                {isAuthenticated ? (
                  <Button 
                    onClick={() => { handleDashboardClick(); setMobileMenuOpen(false); }}
                    className="btn-cta"
                  >
                    Dashboard
                  </Button>
                ) : (
                  <>
                    <Button 
                      onClick={() => { navigate('/assessment'); setMobileMenuOpen(false); }}
                      className="btn-cta"
                    >
                      Build My Growth Plan
                    </Button>
                    <Button 
                      variant="outline"
                      onClick={() => { navigate('/login'); setMobileMenuOpen(false); }}
                      className="btn-secondary"
                    >
                      Login
                    </Button>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ============================================
          SECTION 1: HERO
          ============================================ */}
      <section className="pt-24 pb-12 md:pt-32 md:pb-20 px-4 relative" data-testid="hero-section">
        {/* Background Glow Effects */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-swave-primary/10 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-swave-cta/10 rounded-full blur-3xl" />
        </div>

        <div className="max-w-5xl mx-auto text-center relative z-10">
          <motion.div 
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
          >
            <motion.div variants={fadeInUp} className="mb-4">
              <span className="badge-primary text-xs">
                Caribbean's #1 Growth Operating System
              </span>
            </motion.div>
            
            {/* Strong Problem-Solving Headline */}
            <motion.h1 
              variants={fadeInUp}
              className="font-outfit text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight leading-tight mb-6"
            >
              Stop guessing.{' '}
              <span className="gradient-text-primary">
                Start growing.
              </span>
            </motion.h1>
            
            {/* Subheadline */}
            <motion.p 
              variants={fadeInUp}
              className="text-lg md:text-xl text-swave-text-body mb-8 max-w-2xl mx-auto"
            >
              We handle your social media, content, and digital presence so you can focus on what you do best —{' '}
              <span className="text-white font-medium">running your business.</span>
            </motion.p>
            
            {/* CTA Buttons */}
            <motion.div variants={fadeInUp} className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                onClick={() => navigate('/assessment')}
                className="btn-cta text-base px-8 py-4"
                data-testid="hero-cta-btn"
              >
                Build My Growth Plan
                <ChevronRight className="ml-2 h-5 w-5" />
              </Button>
              <Button 
                variant="outline"
                onClick={() => document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' })}
                className="btn-secondary text-base px-8 py-4"
                data-testid="hero-secondary-btn"
              >
                View Services
              </Button>
            </motion.div>
            
            <motion.p variants={fadeInUp} className="mt-4 text-sm text-swave-text-muted">
              Takes 2 minutes • No credit card required
            </motion.p>
          </motion.div>
        </div>
      </section>

      {/* ============================================
          SECTION 2: BEFORE & AFTER PROOF
          ============================================ */}
      <section id="proof" className="py-16 md:py-24 px-4 bg-swave-surface/30" data-testid="proof-section">
        <div className="max-w-6xl mx-auto">
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeInUp}
            className="text-center mb-12"
          >
            <h2 className="font-outfit text-3xl md:text-4xl font-bold mb-4">
              Real Results. <span className="gradient-text-cta">Proven Growth.</span>
            </h2>
            <p className="text-swave-text-body max-w-2xl mx-auto">
              See what happens when you partner with SWAVE
            </p>
          </motion.div>

          {/* Growth Chart Visualization */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="glass-card p-6 md:p-8 mb-8"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-medium text-swave-text-muted">Average Client Growth Trajectory</span>
              <span className="text-xs px-3 py-1 rounded-full bg-swave-success/20 text-swave-success flex items-center">
                <ArrowUpRight className="w-3 h-3 mr-1" /> Typical Results
              </span>
            </div>
            <GrowthChart />
          </motion.div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {PROOF_STATS.map((stat, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="glass-card p-5 text-center group hover:border-swave-primary/30 transition-all"
              >
                <div className="hex-soft w-12 h-12 bg-gradient-to-br from-swave-primary/20 to-swave-primary-blue/20 flex items-center justify-center mx-auto mb-3 transition-all group-hover:scale-110">
                  <stat.icon className="w-5 h-5 text-swave-primary" />
                </div>
                <div className="text-xs text-swave-text-muted mb-2">{stat.metric}</div>
                <div className="flex items-center justify-center gap-2 mb-2">
                  <span className="text-sm text-swave-text-muted line-through">{stat.before}</span>
                  <ArrowRight className="w-3 h-3 text-swave-primary" />
                  <span className="text-lg font-bold text-white">{stat.after}</span>
                </div>
                <div className="text-xs font-medium text-swave-success">{stat.change}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================
          SECTION 3: TESTIMONIALS
          ============================================ */}
      <section id="testimonials" className="py-16 md:py-24 px-4" data-testid="testimonials-section">
        <div className="max-w-4xl mx-auto">
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeInUp}
            className="text-center mb-12"
          >
            <h2 className="font-outfit text-3xl md:text-4xl font-bold mb-4">
              Trusted by <span className="gradient-text-primary">Growing Businesses</span>
            </h2>
          </motion.div>

          <div className="relative">
            <AnimatePresence mode="wait">
              {reviews.length > 0 && (
                <motion.div
                  key={currentReviewIndex}
                  initial={{ opacity: 0, x: 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -50 }}
                  transition={{ duration: 0.3 }}
                  className="glass-card p-8 text-center"
                  data-testid="testimonial-card"
                >
                  <Quote className="w-10 h-10 text-swave-primary/30 mx-auto mb-4" />
                  <p className="text-lg md:text-xl text-swave-text-body mb-6 italic">
                    "{reviews[currentReviewIndex]?.content}"
                  </p>
                  
                  {/* Result Badge */}
                  {reviews[currentReviewIndex]?.result && (
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-swave-success/10 text-swave-success text-sm mb-4">
                      <TrendingUp className="w-4 h-4" />
                      {reviews[currentReviewIndex].result}
                    </div>
                  )}
                  
                  {/* Rating */}
                  <div className="flex items-center justify-center gap-1 mb-3">
                    {[...Array(5)].map((_, i) => (
                      <Star 
                        key={i} 
                        className={`w-5 h-5 ${i < (reviews[currentReviewIndex]?.rating || 5) ? 'text-swave-cta fill-swave-cta' : 'text-swave-border'}`} 
                      />
                    ))}
                  </div>
                  
                  {/* Reviewer Info */}
                  <div className="font-medium text-white">{reviews[currentReviewIndex]?.reviewer_name}</div>
                  <div className="text-sm text-swave-text-muted">{reviews[currentReviewIndex]?.business_type}</div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Navigation */}
            {reviews.length > 1 && (
              <div className="flex justify-center gap-4 mt-6">
                <button 
                  onClick={prevReview}
                  className="p-2 rounded-full glass-card hover:border-swave-primary/30 transition-all"
                  data-testid="testimonial-prev"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div className="flex items-center gap-2">
                  {reviews.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setCurrentReviewIndex(i)}
                      className={`w-2 h-2 rounded-full transition-all ${i === currentReviewIndex ? 'bg-swave-primary w-6' : 'bg-swave-border'}`}
                    />
                  ))}
                </div>
                <button 
                  onClick={nextReview}
                  className="p-2 rounded-full glass-card hover:border-swave-primary/30 transition-all"
                  data-testid="testimonial-next"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ============================================
          SECTION 4: HOW IT WORKS (4 Steps)
          ============================================ */}
      <section id="how-it-works" className="py-16 md:py-24 px-4 bg-swave-surface/30" data-testid="how-it-works-section">
        <div className="max-w-6xl mx-auto">
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeInUp}
            className="text-center mb-12"
          >
            <h2 className="font-outfit text-3xl md:text-4xl font-bold mb-4">
              How It <span className="gradient-text-cta">Works</span>
            </h2>
            <p className="text-swave-text-body max-w-2xl mx-auto">
              From assessment to execution in 4 simple steps
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 md:gap-4">
            {HOW_IT_WORKS_STEPS.map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="relative group"
              >
                {/* Connector Line (desktop only) */}
                {i < HOW_IT_WORKS_STEPS.length - 1 && (
                  <div className="hidden md:block absolute top-12 left-[60%] w-[80%] h-0.5 bg-gradient-to-r from-swave-primary/50 to-transparent z-0" />
                )}
                
                <div className="glass-card p-6 h-full relative z-10 group-hover:border-swave-primary/30 transition-all">
                  {/* Step Number */}
                  <div className="absolute -top-3 -left-3 w-8 h-8 rounded-full bg-gradient-to-br from-swave-primary to-swave-primary-blue flex items-center justify-center text-sm font-bold text-white shadow-glow-purple">
                    {step.step}
                  </div>
                  
                  {/* Icon */}
                  <div className="hex-soft w-14 h-14 bg-gradient-to-br from-swave-primary/20 to-swave-primary-blue/20 flex items-center justify-center mb-4 transition-all group-hover:scale-110 group-hover:shadow-glow-purple mx-auto md:mx-0">
                    <step.icon className="w-6 h-6 text-swave-primary" />
                  </div>
                  
                  <h3 className="font-outfit font-bold text-lg mb-2 text-center md:text-left">{step.title}</h3>
                  <p className="text-sm text-swave-text-muted mb-3 text-center md:text-left">{step.description}</p>
                  <span className="text-xs px-2 py-1 rounded-full bg-swave-primary/10 text-swave-primary">{step.detail}</span>
                </div>
              </motion.div>
            ))}
          </div>

          {/* CTA after steps */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mt-12"
          >
            <Button 
              onClick={() => navigate('/assessment')}
              className="btn-cta text-base"
            >
              Start Step 1: Build My Growth Plan
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </motion.div>
        </div>
      </section>

      {/* ============================================
          SECTION 5: SERVICES OVERVIEW
          ============================================ */}
      <section id="services" className="py-16 md:py-24 px-4" data-testid="services-section">
        <div className="max-w-6xl mx-auto">
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeInUp}
            className="text-center mb-12"
          >
            <h2 className="font-outfit text-3xl md:text-4xl font-bold mb-4">
              Our <span className="gradient-text-secondary">Services</span>
            </h2>
            <p className="text-swave-text-body max-w-2xl mx-auto">
              Everything you need to grow your business, all in one place
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {SERVICES.map((service, i) => (
              <motion.div
                key={service.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <div 
                  className="glass-card p-6 h-full group hover:border-swave-primary/30 transition-all cursor-pointer"
                  onClick={() => navigate(`/assessment?service=${service.id}`)}
                  data-testid={`service-card-${service.id}`}
                >
                  <div className={`hex-soft w-14 h-14 bg-gradient-to-br ${service.color} opacity-20 flex items-center justify-center mb-4 transition-all group-hover:scale-110 group-hover:opacity-30`}>
                    <service.icon className="w-6 h-6 text-white opacity-100" style={{ opacity: 1 }} />
                  </div>
                  <div className={`hex-soft w-14 h-14 bg-gradient-to-br ${service.color} flex items-center justify-center mb-4 transition-all group-hover:scale-110 -mt-14`}>
                    <service.icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="font-outfit font-bold text-lg mb-2">{service.name}</h3>
                  <p className="text-sm text-swave-text-muted mb-4">{service.shortDesc}</p>
                  <span className="text-sm text-swave-primary font-medium flex items-center gap-1 group-hover:gap-2 transition-all">
                    Learn More <ChevronRight className="w-4 h-4" />
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================
          SECTION 6: FINAL CTA
          ============================================ */}
      <section className="py-16 md:py-24 px-4" data-testid="final-cta-section">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="card-gradient-border p-8 md:p-12 text-center relative overflow-hidden"
          >
            {/* Background Glow */}
            <div className="absolute inset-0 bg-gradient-to-br from-swave-primary/10 to-swave-cta/10 pointer-events-none" />
            
            <div className="relative z-10">
              <h2 className="font-outfit text-3xl md:text-4xl font-bold mb-4">
                Ready to <span className="gradient-text-cta">Transform Your Business?</span>
              </h2>
              <p className="text-swave-text-body mb-8 max-w-xl mx-auto">
                Get your personalized growth plan in just 2 minutes. No credit card required.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button 
                  onClick={() => navigate('/assessment')}
                  className="btn-cta text-lg px-8 py-4"
                  data-testid="final-cta-growth-plan"
                >
                  Start My Growth Plan
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => navigate('/book-call')}
                  className="btn-secondary text-lg px-8 py-4"
                  data-testid="final-cta-book-call"
                >
                  <Phone className="mr-2 h-5 w-5" />
                  Book a Call
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ============================================
          SECTION 7: FOOTER
          ============================================ */}
      <footer className="py-12 border-t border-swave-border/30 bg-swave-surface/30" data-testid="footer-section">
        <div className="max-w-6xl mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            {/* Brand Column */}
            <div className="md:col-span-1">
              <div className="flex items-center gap-2 mb-4">
                <div className="hex-soft w-10 h-10 bg-gradient-to-br from-swave-primary to-swave-primary-blue flex items-center justify-center">
                  <img src={SWAVE_LOGO} alt="SWAVE" className="h-6 w-6 object-contain" />
                </div>
                <span className="font-outfit font-bold text-xl gradient-text-primary">SWAVE</span>
              </div>
              <p className="text-sm text-swave-text-muted mb-4">
                Caribbean's Growth Operating System. Websites, apps, social media, and analytics — all managed for you.
              </p>
              {/* Social Links */}
              <div className="flex gap-3">
                <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="p-2 rounded-full glass-card hover:border-swave-primary/30 transition-all">
                  <Instagram className="w-4 h-4 text-swave-text-muted hover:text-white" />
                </a>
                <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="p-2 rounded-full glass-card hover:border-swave-primary/30 transition-all">
                  <Facebook className="w-4 h-4 text-swave-text-muted hover:text-white" />
                </a>
                <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="p-2 rounded-full glass-card hover:border-swave-primary/30 transition-all">
                  <Twitter className="w-4 h-4 text-swave-text-muted hover:text-white" />
                </a>
                <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="p-2 rounded-full glass-card hover:border-swave-primary/30 transition-all">
                  <Linkedin className="w-4 h-4 text-swave-text-muted hover:text-white" />
                </a>
              </div>
            </div>

            {/* Navigation Column */}
            <div>
              <h4 className="font-outfit font-semibold mb-4">Navigation</h4>
              <ul className="space-y-2">
                <li><a href="#proof" className="text-sm text-swave-text-muted hover:text-white transition-colors">Results</a></li>
                <li><a href="#how-it-works" className="text-sm text-swave-text-muted hover:text-white transition-colors">How It Works</a></li>
                <li><a href="#services" className="text-sm text-swave-text-muted hover:text-white transition-colors">Services</a></li>
                <li><a href="#testimonials" className="text-sm text-swave-text-muted hover:text-white transition-colors">Testimonials</a></li>
              </ul>
            </div>

            {/* Services Column */}
            <div>
              <h4 className="font-outfit font-semibold mb-4">Services</h4>
              <ul className="space-y-2">
                <li><Link to="/assessment" className="text-sm text-swave-text-muted hover:text-white transition-colors">Social Media Management</Link></li>
                <li><Link to="/assessment" className="text-sm text-swave-text-muted hover:text-white transition-colors">Content Creation</Link></li>
                <li><Link to="/assessment" className="text-sm text-swave-text-muted hover:text-white transition-colors">Website Development</Link></li>
                <li><Link to="/assessment" className="text-sm text-swave-text-muted hover:text-white transition-colors">Paid Advertising</Link></li>
              </ul>
            </div>

            {/* Contact Column */}
            <div>
              <h4 className="font-outfit font-semibold mb-4">Contact</h4>
              <ul className="space-y-3">
                <li className="flex items-center gap-2 text-sm text-swave-text-muted">
                  <Mail className="w-4 h-4 text-swave-primary" />
                  hello@swaveservices.com
                </li>
                <li className="flex items-center gap-2 text-sm text-swave-text-muted">
                  <Phone className="w-4 h-4 text-swave-primary" />
                  +1 (767) 123-4567
                </li>
                <li className="flex items-center gap-2 text-sm text-swave-text-muted">
                  <MapPin className="w-4 h-4 text-swave-primary" />
                  Caribbean
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="pt-8 border-t border-swave-border/30 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-swave-text-muted">
              © 2026 SWAVE. All rights reserved.
            </p>
            <div className="flex gap-6">
              <Link to="/privacy" className="text-sm text-swave-text-muted hover:text-white transition-colors">Privacy Policy</Link>
              <Link to="/terms" className="text-sm text-swave-text-muted hover:text-white transition-colors">Terms of Service</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
