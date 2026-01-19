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
  Quote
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

  return (
    <div className="min-h-screen bg-swave-bg">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-swave-bg/90 backdrop-blur-md border-b border-swave-border">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2" data-testid="logo-link">
            <img src={SWAVE_LOGO} alt="SWAVE" className="h-9 w-9 object-contain" />
            <span className="font-outfit font-bold text-xl text-white">SWAVE</span>
          </Link>
          
          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-4">
            {isAuthenticated ? (
              <Button 
                onClick={() => navigate('/dashboard')}
                className="bg-swave-secondary hover:bg-swave-secondary-glow rounded-full px-5"
                data-testid="dashboard-btn"
              >
                Dashboard
              </Button>
            ) : (
              <>
                <Button 
                  variant="ghost" 
                  onClick={() => navigate('/login')}
                  className="text-swave-text-muted hover:text-white"
                  data-testid="login-btn"
                >
                  Login
                </Button>
                <Button 
                  onClick={() => navigate('/assessment')}
                  className="bg-swave-secondary hover:bg-swave-secondary-glow rounded-full px-5"
                  data-testid="get-started-btn"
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
        {mobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="md:hidden bg-swave-surface border-b border-swave-border px-4 py-4"
          >
            <div className="flex flex-col gap-3">
              {isAuthenticated ? (
                <Button 
                  onClick={() => { navigate('/dashboard'); setMobileMenuOpen(false); }}
                  className="bg-swave-secondary hover:bg-swave-secondary-glow rounded-full"
                >
                  Dashboard
                </Button>
              ) : (
                <>
                  <Button 
                    onClick={() => { navigate('/assessment'); setMobileMenuOpen(false); }}
                    className="bg-swave-secondary hover:bg-swave-secondary-glow rounded-full"
                  >
                    Get My Growth Plan
                  </Button>
                  <Button 
                    variant="outline"
                    onClick={() => { navigate('/login'); setMobileMenuOpen(false); }}
                    className="border-swave-border"
                  >
                    Login
                  </Button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </header>

      {/* Hero Section - Mobile Optimized */}
      <section className="pt-20 pb-12 md:pt-28 md:pb-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div 
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
          >
            <motion.h1 
              variants={fadeInUp}
              className="font-outfit text-3xl md:text-5xl lg:text-6xl font-bold tracking-tight leading-tight mb-4 md:mb-6"
            >
              Turn your business into a{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-swave-primary to-swave-secondary">
                growth machine
              </span>
            </motion.h1>
            
            <motion.p 
              variants={fadeInUp}
              className="text-base md:text-xl text-swave-text-muted mb-6 md:mb-8 max-w-2xl mx-auto"
            >
              Websites. Apps. Social. Analytics. All managed for you.
            </motion.p>
            
            <motion.div variants={fadeInUp}>
              <Button 
                onClick={() => navigate('/assessment')}
                className="bg-swave-secondary hover:bg-swave-secondary-glow text-white rounded-full px-6 py-5 md:px-8 md:py-6 text-base md:text-lg font-semibold shadow-glow-orange"
                data-testid="hero-cta-btn"
              >
                Get My Free Growth Plan
                <ChevronRight className="ml-2 h-5 w-5" />
              </Button>
              <p className="mt-3 text-sm text-swave-text-muted">Takes 2 minutes</p>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* One System Section - Compact for Mobile */}
      <section className="py-10 md:py-16 px-4 bg-swave-surface/30">
        <div className="max-w-4xl mx-auto">
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeInUp}
            className="text-center mb-8"
          >
            <h2 className="font-outfit text-2xl md:text-3xl font-bold mb-3">
              One System. Everything Connected.
            </h2>
            <p className="text-swave-text-muted text-sm md:text-base">
              Stop juggling tools. We build and manage it all.
            </p>
          </motion.div>

          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4"
          >
            {systemParts.map((part, i) => (
              <motion.div 
                key={i}
                variants={fadeInUp}
                className="bg-swave-surface border border-swave-border rounded-xl p-4 text-center"
              >
                <div className="w-10 h-10 md:w-12 md:h-12 mx-auto mb-2 rounded-lg bg-swave-primary/10 flex items-center justify-center">
                  <part.icon className="w-5 h-5 md:w-6 md:h-6 text-swave-primary" strokeWidth={1.5} />
                </div>
                <h3 className="font-semibold text-sm md:text-base">{part.title}</h3>
                <p className="text-xs text-swave-text-muted mt-1 hidden md:block">{part.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Who We Help - Compact */}
      <section className="py-10 md:py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeInUp}
            className="text-center mb-6"
          >
            <h2 className="font-outfit text-2xl md:text-3xl font-bold">
              Built for St. Lucian Businesses
            </h2>
          </motion.div>

          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="flex flex-wrap justify-center gap-2 md:gap-3"
          >
            {industries.map((industry, i) => (
              <motion.div 
                key={i}
                variants={fadeInUp}
                className="flex items-center gap-2 bg-swave-surface border border-swave-border rounded-full px-4 py-2"
              >
                <industry.icon className="w-4 h-4 text-swave-secondary" strokeWidth={1.5} />
                <span className="text-sm font-medium">{industry.title}</span>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Value Props - Mobile Friendly */}
      <section className="py-10 md:py-12 px-4 border-y border-swave-border">
        <div className="max-w-4xl mx-auto">
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="grid grid-cols-3 gap-4 text-center"
          >
            <motion.div variants={fadeInUp}>
              <p className="font-outfit text-xl md:text-3xl font-bold text-swave-primary">All-in-One</p>
              <p className="text-xs md:text-sm text-swave-text-muted mt-1">Website, App, Social</p>
            </motion.div>
            <motion.div variants={fadeInUp}>
              <p className="font-outfit text-xl md:text-3xl font-bold text-swave-secondary">Done-For-You</p>
              <p className="text-xs md:text-sm text-swave-text-muted mt-1">We Build & Manage</p>
            </motion.div>
            <motion.div variants={fadeInUp}>
              <p className="font-outfit text-xl md:text-3xl font-bold text-white">Predictable</p>
              <p className="text-xs md:text-sm text-swave-text-muted mt-1">Clear Pricing</p>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* What You Get - Compact List */}
      <section className="py-10 md:py-16 px-4">
        <div className="max-w-2xl mx-auto">
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
          >
            <motion.h2 
              variants={fadeInUp}
              className="font-outfit text-2xl md:text-3xl font-bold mb-6 text-center"
            >
              What You Get
            </motion.h2>
            <motion.div variants={staggerContainer} className="space-y-3">
              {[
                "Professional website that converts",
                "Booking & payment systems",
                "Social media management",
                "Analytics & growth tracking",
                "Monthly support & optimization"
              ].map((item, i) => (
                <motion.div 
                  key={i}
                  variants={fadeInUp}
                  className="flex items-center gap-3 bg-swave-surface/50 rounded-lg px-4 py-3"
                >
                  <CheckCircle2 className="w-5 h-5 text-swave-success flex-shrink-0" />
                  <span className="text-sm md:text-base">{item}</span>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Reviews & Testimonials Carousel */}
      {reviews.length > 0 && (
        <section className="py-12 md:py-20 px-4 bg-swave-surface/30" data-testid="reviews-section">
          <div className="max-w-4xl mx-auto">
            <motion.div 
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeInUp}
              className="text-center mb-8"
            >
              <h2 className="font-outfit text-2xl md:text-3xl font-bold mb-2">
                What Our Clients Say
              </h2>
              <p className="text-swave-text-muted text-sm md:text-base">
                Real results from real St. Lucian businesses
              </p>
            </motion.div>

            <div className="relative">
              {/* Navigation Arrows */}
              {reviews.length > 1 && (
                <>
                  <button 
                    onClick={prevReview}
                    className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-2 md:-translate-x-4 z-10 w-10 h-10 rounded-full bg-swave-surface border border-swave-border flex items-center justify-center hover:bg-swave-primary/10 transition-colors"
                    data-testid="prev-review-btn"
                  >
                    <ChevronLeft className="w-5 h-5 text-white" />
                  </button>
                  <button 
                    onClick={nextReview}
                    className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-2 md:translate-x-4 z-10 w-10 h-10 rounded-full bg-swave-surface border border-swave-border flex items-center justify-center hover:bg-swave-primary/10 transition-colors"
                    data-testid="next-review-btn"
                  >
                    <ChevronRight className="w-5 h-5 text-white" />
                  </button>
                </>
              )}

              {/* Review Card */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentReviewIndex}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="bg-swave-surface border border-swave-border rounded-2xl p-6 md:p-8 mx-6 md:mx-12"
                  data-testid="review-card"
                >
                  <div className="flex flex-col items-center text-center">
                    {/* Quote Icon */}
                    <div className="w-12 h-12 rounded-full bg-swave-primary/10 flex items-center justify-center mb-4">
                      <Quote className="w-6 h-6 text-swave-primary" />
                    </div>

                    {/* Stars */}
                    <div className="flex items-center gap-1 mb-4">
                      {[...Array(5)].map((_, i) => (
                        <Star 
                          key={i} 
                          className={`w-5 h-5 ${i < reviews[currentReviewIndex].rating ? 'text-yellow-400 fill-yellow-400' : 'text-swave-border'}`}
                        />
                      ))}
                    </div>

                    {/* Review Text */}
                    <p className="text-base md:text-lg text-white mb-6 leading-relaxed max-w-2xl">
                      "{reviews[currentReviewIndex].review_text}"
                    </p>

                    {/* Author Info */}
                    <div className="flex items-center gap-3">
                      {reviews[currentReviewIndex].author_image_url ? (
                        <img 
                          src={reviews[currentReviewIndex].author_image_url} 
                          alt={reviews[currentReviewIndex].author_name}
                          className="w-12 h-12 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-swave-secondary/20 flex items-center justify-center">
                          <span className="text-lg font-bold text-swave-secondary">
                            {reviews[currentReviewIndex].author_name.charAt(0)}
                          </span>
                        </div>
                      )}
                      <div className="text-left">
                        <p className="font-semibold text-white">{reviews[currentReviewIndex].author_name}</p>
                        {reviews[currentReviewIndex].business_name && (
                          <p className="text-sm text-swave-text-muted">{reviews[currentReviewIndex].business_name}</p>
                        )}
                      </div>
                      {reviews[currentReviewIndex].tier && (
                        <span className={`ml-2 text-xs px-2 py-1 rounded-full ${
                          reviews[currentReviewIndex].tier === 'scale' ? 'bg-swave-secondary/10 text-swave-secondary' :
                          reviews[currentReviewIndex].tier === 'growth' ? 'bg-swave-primary/10 text-swave-primary' :
                          'bg-blue-500/10 text-blue-400'
                        }`}>
                          {reviews[currentReviewIndex].tier.charAt(0).toUpperCase() + reviews[currentReviewIndex].tier.slice(1)}
                        </span>
                      )}
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Dots Indicator */}
              {reviews.length > 1 && (
                <div className="flex justify-center gap-2 mt-6">
                  {reviews.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setCurrentReviewIndex(i)}
                      className={`w-2.5 h-2.5 rounded-full transition-colors ${
                        i === currentReviewIndex ? 'bg-swave-primary' : 'bg-swave-border hover:bg-swave-text-muted'
                      }`}
                      data-testid={`review-dot-${i}`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* CTA Section - Mobile Optimized */}
      <section className="py-12 md:py-20 px-4 bg-gradient-to-b from-swave-surface/50 to-swave-bg">
        <div className="max-w-xl mx-auto text-center">
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
          >
            <motion.h2 
              variants={fadeInUp}
              className="font-outfit text-2xl md:text-4xl font-bold mb-4"
            >
              Ready to Grow?
            </motion.h2>
            <motion.p 
              variants={fadeInUp}
              className="text-swave-text-muted mb-6 text-sm md:text-base"
            >
              Answer a few questions and get a personalized growth plan with clear pricing.
            </motion.p>
            <motion.div variants={fadeInUp}>
              <Button 
                onClick={() => navigate('/assessment')}
                className="bg-swave-secondary hover:bg-swave-secondary-glow text-white rounded-full px-8 py-6 text-lg font-semibold shadow-glow-orange w-full sm:w-auto"
                data-testid="final-cta-btn"
              >
                Get My Free Growth Plan
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Footer - Compact */}
      <footer className="py-8 border-t border-swave-border px-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <img src={SWAVE_LOGO} alt="SWAVE" className="h-7 w-7 object-contain" />
              <span className="font-outfit font-bold text-lg text-white">SWAVE</span>
              <span className="text-swave-text-muted text-sm ml-1">Growth Agency</span>
            </div>
            <div className="flex items-center gap-4 text-sm">
              {isAuthenticated ? (
                <Link to="/dashboard" className="text-swave-text-muted hover:text-white">
                  Dashboard
                </Link>
              ) : (
                <Link to="/login" className="text-swave-text-muted hover:text-white">
                  Client Login
                </Link>
              )}
            </div>
          </div>
          <p className="mt-4 text-center text-xs text-swave-text-muted">
            © {new Date().getFullYear()} SWAVE Online Growth Agency. St. Lucia.
          </p>
        </div>
      </footer>
    </div>
  );
}
