import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ChevronRight, 
  Scissors,
  Dumbbell,
  Key,
  TrendingUp,
  CheckCircle2,
  ArrowRight,
  Globe,
  Smartphone,
  Share2,
  BarChart3,
  Menu,
  X,
  Star,
  ChevronLeft,
  Quote,
  Users,
  Zap,
  Target,
  ArrowUpRight,
  Play
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';
const SWAVE_LOGO = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg";

const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

// Floating Dashboard Panel Component
const FloatingPanel = ({ children, className = '', delay = 0, rotation = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 40, rotateY: -10 }}
    animate={{ opacity: 1, y: 0, rotateY: 0 }}
    transition={{ duration: 0.8, delay, ease: "easeOut" }}
    className={`glass-card p-4 ${className}`}
    style={{ 
      transform: `rotate(${rotation}deg)`,
      transformStyle: 'preserve-3d'
    }}
  >
    <motion.div
      animate={{ y: [0, -5, 0] }}
      transition={{ duration: 4 + delay, repeat: Infinity, ease: "easeInOut" }}
    >
      {children}
    </motion.div>
  </motion.div>
);

// Mini Chart Component
const MiniChart = ({ color = '#7B61FF' }) => (
  <svg viewBox="0 0 100 40" className="w-full h-10">
    <defs>
      <linearGradient id={`chartGrad-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={color} stopOpacity="0.3" />
        <stop offset="100%" stopColor={color} stopOpacity="0" />
      </linearGradient>
    </defs>
    <path
      d="M0,35 Q15,30 25,25 T50,20 T75,15 T100,10"
      fill="none"
      stroke={color}
      strokeWidth="2"
      className="chart-line-glow"
    />
    <path
      d="M0,35 Q15,30 25,25 T50,20 T75,15 T100,10 V40 H0 Z"
      fill={`url(#chartGrad-${color.replace('#', '')})`}
    />
  </svg>
);

export default function HomePage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [currentReviewIndex, setCurrentReviewIndex] = useState(0);

  // Fetch featured reviews
  useEffect(() => {
    const fetchReviews = async () => {
      try {
        const res = await axios.get(`${API_URL}/reviews`);
        setReviews(res.data.reviews || []);
      } catch (error) {
        console.error('Failed to fetch reviews:', error);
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

  const nextReview = () => {
    setCurrentReviewIndex((prev) => (prev + 1) % reviews.length);
  };

  const prevReview = () => {
    setCurrentReviewIndex((prev) => (prev - 1 + reviews.length) % reviews.length);
  };

  const industries = [
    { icon: Scissors, title: "Hair & Beauty" },
    { icon: Dumbbell, title: "Fitness & Wellness" },
    { icon: Key, title: "Rentals & Services" },
    { icon: TrendingUp, title: "Growing Brands" }
  ];

  const systemParts = [
    { icon: Globe, title: "Website", desc: "Professional & conversion-ready" },
    { icon: Smartphone, title: "App", desc: "Bookings & customer engagement" },
    { icon: Share2, title: "Social", desc: "Consistent content & growth" },
    { icon: BarChart3, title: "Analytics", desc: "Track what's working" }
  ];

  const processSteps = [
    { icon: Target, title: "Analyze", desc: "Understand your goals" },
    { icon: Zap, title: "Plan", desc: "Custom strategy" },
    { icon: Play, title: "Execute", desc: "Launch campaigns" },
    { icon: TrendingUp, title: "Optimize", desc: "Continuous improvement" }
  ];

  const stats = [
    { value: "500+", label: "Clients Served" },
    { value: "2.4M", label: "Posts Created" },
    { value: "98%", label: "Satisfaction Rate" },
    { value: "3x", label: "Avg. Growth" }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-swave-bg to-swave-bg-deep overflow-hidden">
      {/* Header */}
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
            <a href="#features" className="text-swave-text-body hover:text-white transition-colors text-sm">Features</a>
            <a href="#process" className="text-swave-text-body hover:text-white transition-colors text-sm">Process</a>
            <a href="#testimonials" className="text-swave-text-body hover:text-white transition-colors text-sm">Testimonials</a>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <Button 
                onClick={() => navigate('/dashboard')}
                className="btn-cta text-sm py-2 px-5"
              >
                Dashboard
              </Button>
            ) : (
              <>
                <Button 
                  variant="ghost"
                  onClick={() => navigate('/login')}
                  className="text-swave-text-body hover:text-white text-sm"
                >
                  Login
                </Button>
                <Button 
                  onClick={() => navigate('/assessment')}
                  className="btn-cta text-sm py-2 px-5"
                >
                  Get Started
                </Button>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button 
            className="md:hidden text-white"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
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
                {isAuthenticated ? (
                  <Button 
                    onClick={() => { navigate('/dashboard'); setMobileMenuOpen(false); }}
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
                      Get My Growth Plan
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

      {/* Hero Section with Floating Panels */}
      <section className="pt-24 pb-12 md:pt-32 md:pb-24 px-4 relative">
        {/* Background Glow Effects */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-swave-primary/10 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-swave-cta/10 rounded-full blur-3xl" />
        </div>

        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left - Text Content */}
            <motion.div 
              initial="hidden"
              animate="visible"
              variants={staggerContainer}
              className="text-center lg:text-left relative z-10"
            >
              <motion.div variants={fadeInUp} className="mb-4">
                <span className="badge-primary text-xs">
                  🚀 AI-Powered Growth Platform
                </span>
              </motion.div>
              
              <motion.h1 
                variants={fadeInUp}
                className="font-outfit text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight leading-tight mb-6"
              >
                Turn your business into a{' '}
                <span className="gradient-text-primary">
                  growth machine
                </span>
              </motion.h1>
              
              <motion.p 
                variants={fadeInUp}
                className="text-lg md:text-xl text-swave-text-body mb-8 max-w-xl"
              >
                Websites. Apps. Social Media. Analytics. 
                <span className="text-white font-medium"> All managed for you.</span>
              </motion.p>
              
              <motion.div variants={fadeInUp} className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                <Button 
                  onClick={() => navigate('/assessment')}
                  className="btn-cta text-base"
                  data-testid="hero-cta-btn"
                >
                  Get My Free Growth Plan
                  <ChevronRight className="ml-2 h-5 w-5" />
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => navigate('/login')}
                  className="btn-secondary text-base"
                >
                  Book a Demo
                </Button>
              </motion.div>
              
              <motion.p variants={fadeInUp} className="mt-4 text-sm text-swave-text-muted">
                Takes 2 minutes • No credit card required
              </motion.p>
            </motion.div>

            {/* Right - Floating Dashboard Panels */}
            <div className="relative h-[400px] md:h-[500px] hidden lg:block">
              {/* Main Dashboard Panel */}
              <FloatingPanel 
                delay={0.2} 
                className="absolute top-0 right-0 w-80 z-30"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium">Growth Overview</span>
                  <span className="text-xs text-swave-success flex items-center">
                    <ArrowUpRight className="w-3 h-3 mr-1" /> +24%
                  </span>
                </div>
                <div className="text-3xl font-bold gradient-text-primary mb-2">$12,847</div>
                <div className="text-xs text-swave-text-muted mb-3">Revenue this month</div>
                <MiniChart color="#7B61FF" />
              </FloatingPanel>

              {/* Engagement Panel */}
              <FloatingPanel 
                delay={0.4} 
                className="absolute top-20 left-0 w-64 z-20"
                rotation={-2}
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="hex-soft w-10 h-10 bg-gradient-to-br from-swave-cta/30 to-swave-cta-pink/30 flex items-center justify-center">
                    <Users className="w-5 h-5 text-swave-cta" />
                  </div>
                  <div>
                    <div className="text-xs text-swave-text-muted">Engagement</div>
                    <div className="text-lg font-bold">8.4K</div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <span className="text-xs px-2 py-1 rounded-full bg-swave-success/20 text-swave-success">+156 today</span>
                </div>
              </FloatingPanel>

              {/* Content Panel */}
              <FloatingPanel 
                delay={0.6} 
                className="absolute bottom-20 left-10 w-56 z-10"
                rotation={3}
              >
                <div className="text-xs text-swave-text-muted mb-2">Content Published</div>
                <div className="flex items-end gap-2">
                  <span className="text-2xl font-bold">247</span>
                  <span className="text-xs text-swave-text-muted mb-1">posts</span>
                </div>
                <div className="mt-2 h-1 bg-swave-surface rounded-full overflow-hidden">
                  <div className="h-full w-3/4 bg-gradient-to-r from-swave-secondary to-swave-secondary-purple rounded-full" />
                </div>
              </FloatingPanel>

              {/* Analytics Panel */}
              <FloatingPanel 
                delay={0.8} 
                className="absolute bottom-0 right-10 w-72 z-20"
                rotation={-1}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Platform Analytics</span>
                  <BarChart3 className="w-4 h-4 text-swave-primary" />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'IG', value: '45%', color: 'bg-pink-500' },
                    { label: 'FB', value: '32%', color: 'bg-blue-500' },
                    { label: 'TT', value: '23%', color: 'bg-gray-700' },
                  ].map((item, i) => (
                    <div key={i} className="text-center">
                      <div className={`w-8 h-8 mx-auto rounded-lg ${item.color} flex items-center justify-center text-xs font-bold text-white mb-1`}>
                        {item.label}
                      </div>
                      <div className="text-xs text-swave-text-muted">{item.value}</div>
                    </div>
                  ))}
                </div>
              </FloatingPanel>

              {/* Decorative Glowing Circle */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 rounded-full border border-swave-primary/20 animate-pulse" />
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full border border-swave-primary/10" />
            </div>
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="py-8 border-y border-swave-border/30 bg-swave-surface/30">
        <div className="max-w-6xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="text-center"
              >
                <div className="stat-number-gradient text-3xl md:text-4xl font-bold mb-1">{stat.value}</div>
                <div className="text-sm text-swave-text-muted">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Process Steps - Hex Tiles */}
      <section id="process" className="py-16 md:py-24 px-4">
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
              Our proven 4-step process to transform your business
            </p>
          </motion.div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
            {processSteps.map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="relative group"
              >
                {/* Connector Line */}
                {i < processSteps.length - 1 && (
                  <div className="hidden md:block absolute top-12 left-full w-full h-0.5 bg-gradient-to-r from-swave-primary/50 to-transparent z-0" />
                )}
                
                <div className="flex flex-col items-center text-center">
                  {/* Hex Icon */}
                  <div className="relative mb-4">
                    <div className="hex-tile-bordered w-20 h-20 md:w-24 md:h-24 transition-all group-hover:scale-110">
                      <div className="hex-inner">
                        <step.icon className="w-8 h-8 md:w-10 md:h-10 text-swave-primary" />
                      </div>
                    </div>
                    <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-gradient-to-br from-swave-cta to-swave-cta-pink flex items-center justify-center text-xs font-bold text-white">
                      {i + 1}
                    </div>
                  </div>
                  <h3 className="font-outfit font-bold text-lg mb-1">{step.title}</h3>
                  <p className="text-sm text-swave-text-muted">{step.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-16 md:py-24 px-4 bg-swave-surface/30">
        <div className="max-w-6xl mx-auto">
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeInUp}
            className="text-center mb-12"
          >
            <h2 className="font-outfit text-3xl md:text-4xl font-bold mb-4">
              One System. <span className="gradient-text-secondary">Everything Connected.</span>
            </h2>
            <p className="text-swave-text-body max-w-2xl mx-auto">
              Everything you need to grow your business, all in one place
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {systemParts.map((part, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <div className="glass-card p-6 h-full group hover:border-swave-primary/30 transition-all">
                  <div className="hex-soft w-14 h-14 bg-gradient-to-br from-swave-primary/20 to-swave-primary-blue/20 flex items-center justify-center mb-4 transition-all group-hover:scale-110 group-hover:shadow-glow-purple">
                    <part.icon className="w-6 h-6 text-swave-primary" />
                  </div>
                  <h3 className="font-outfit font-bold text-lg mb-2">{part.title}</h3>
                  <p className="text-sm text-swave-text-muted">{part.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      {reviews.length > 0 && (
        <section id="testimonials" className="py-16 md:py-24 px-4">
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
                <motion.div
                  key={currentReviewIndex}
                  initial={{ opacity: 0, x: 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -50 }}
                  transition={{ duration: 0.3 }}
                  className="glass-card p-8 text-center"
                >
                  <Quote className="w-10 h-10 text-swave-primary/30 mx-auto mb-4" />
                  <p className="text-lg md:text-xl text-swave-text-body mb-6 italic">
                    "{reviews[currentReviewIndex]?.content}"
                  </p>
                  <div className="flex items-center justify-center gap-1 mb-3">
                    {[...Array(5)].map((_, i) => (
                      <Star 
                        key={i} 
                        className={`w-5 h-5 ${i < (reviews[currentReviewIndex]?.rating || 5) ? 'text-swave-cta fill-swave-cta' : 'text-swave-border'}`} 
                      />
                    ))}
                  </div>
                  <div className="font-medium">{reviews[currentReviewIndex]?.reviewer_name}</div>
                  <div className="text-sm text-swave-text-muted">{reviews[currentReviewIndex]?.business_type}</div>
                </motion.div>
              </AnimatePresence>

              {reviews.length > 1 && (
                <div className="flex justify-center gap-4 mt-6">
                  <button 
                    onClick={prevReview}
                    className="p-2 rounded-full glass-card hover:border-swave-primary/30 transition-all"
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
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* CTA Section */}
      <section className="py-16 md:py-24 px-4">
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
                Ready to <span className="gradient-text-cta">Grow?</span>
              </h2>
              <p className="text-swave-text-body mb-8 max-w-xl mx-auto">
                Get your personalized growth plan in just 2 minutes. No credit card required.
              </p>
              <Button 
                onClick={() => navigate('/assessment')}
                className="btn-cta text-lg px-8 py-4"
              >
                Get My Free Growth Plan
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-swave-border/30 bg-swave-surface/30">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="hex-soft w-8 h-8 bg-gradient-to-br from-swave-primary to-swave-primary-blue flex items-center justify-center">
                <img src={SWAVE_LOGO} alt="SWAVE" className="h-5 w-5 object-contain" />
              </div>
              <span className="font-outfit font-bold gradient-text-primary">SWAVE</span>
            </div>
            <p className="text-sm text-swave-text-muted">
              © 2026 SWAVE. Caribbean Growth Operating System.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
