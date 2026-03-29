import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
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
  Target,
  ArrowUpRight,
  Phone,
  BarChart3,
  Sparkles,
  CheckCircle2,
  Rocket,
  MessageSquare,
  Instagram,
  Facebook,
  Twitter,
  Linkedin,
  Mail,
  MapPin,
  Eye,
  DollarSign,
  Globe,
  Smartphone,
  Share2,
  PenTool,
  Megaphone,
  Camera,
  Video,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import AppLogo from '../components/AppLogo';
import { SERVICE_LANE_ROUTING_MAP } from '../lib/assessmentFlow';
import { DEFAULT_HOMEPAGE_CONTENT, normalizeHomepageContent, setPageMeta } from '../lib/publicSiteDefaults';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const fadeInUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: 'easeOut' } }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.12 } }
};

const SERVICES = [
  {
    id: 'social_management',
    name: 'Social Media Management',
    shortDesc: 'Consistent content, engagement, and brand visibility across key platforms.',
    icon: Share2,
    color: 'from-fuchsia-500 via-violet-500 to-sky-500'
  },
  {
    id: 'content_creation',
    name: 'Content Creation',
    shortDesc: 'Creative assets that make your brand look sharper and sell more clearly.',
    icon: Camera,
    color: 'from-sky-500 via-cyan-500 to-teal-400'
  },
  {
    id: 'website_development',
    name: 'Website Development',
    shortDesc: 'High-converting websites built to communicate value and move people to action.',
    icon: Globe,
    color: 'from-emerald-400 via-green-500 to-lime-500'
  },
  {
    id: 'app_development',
    name: 'App Development',
    shortDesc: 'Digital products that improve convenience, retention, and customer experience.',
    icon: Smartphone,
    color: 'from-orange-400 via-amber-500 to-rose-500'
  },
  {
    id: 'paid_advertising',
    name: 'Paid Advertising',
    shortDesc: 'Campaigns built around the right offer, audience, and conversion path.',
    icon: Megaphone,
    color: 'from-amber-400 via-orange-500 to-pink-500'
  },
  {
    id: 'brand_strategy',
    name: 'Brand Strategy',
    shortDesc: 'Clarify your positioning so the market understands why you matter.',
    icon: PenTool,
    color: 'from-indigo-500 via-violet-500 to-fuchsia-500'
  },
  {
    id: 'video_production',
    name: 'Video Production',
    shortDesc: 'Short-form and campaign video built for attention, trust, and recall.',
    icon: Video,
    color: 'from-pink-500 via-rose-500 to-orange-500'
  },
  {
    id: 'analytics_reporting',
    name: 'Analytics & Reporting',
    shortDesc: 'See what is working, what is stalling, and what should happen next.',
    icon: BarChart3,
    color: 'from-cyan-400 via-sky-500 to-indigo-500'
  }
];

const HOW_IT_WORKS_STEPS = [
  {
    step: 1,
    title: 'Build Your Growth Plan',
    description: 'Answer a few focused questions so we can understand where the business is getting stuck.',
    icon: Target,
    detail: 'Takes just 2 minutes'
  },
  {
    step: 2,
    title: 'Receive Your Strategy',
    description: 'See the highest-priority area to fix first, plus the supporting opportunities around it.',
    icon: Sparkles,
    detail: 'Prioritized recommendations'
  },
  {
    step: 3,
    title: 'Review & Align',
    description: 'If needed, we walk through the plan with you and align on the right next move.',
    icon: MessageSquare,
    detail: 'Clear next-step guidance'
  },
  {
    step: 4,
    title: 'Launch & Scale',
    description: 'We implement the solution so your marketing and digital presence start working together.',
    icon: Rocket,
    detail: 'Execution with support'
  }
];

const DEFAULT_TESTIMONIALS = [
  {
    id: 1,
    content: 'Before SWAVE, we were posting randomly and hoping something stuck. Now we have a clear system — consistent content, real engagement, and bookings coming in without me chasing them.',
    reviewer_name: 'Maria Santos',
    business_type: 'Founder, Hair & Beauty Salon',
    result: '3x increase in bookings',
    rating: 5
  },
  {
    id: 2,
    content: 'I knew I needed better marketing but had no idea where to start. SWAVE diagnosed the real problem in minutes and built a plan that actually made sense for my stage of growth.',
    reviewer_name: 'Andre Williams',
    business_type: 'Founder, Fitness Studio',
    result: '250% more engagement',
    rating: 5
  },
  {
    id: 3,
    content: 'They did not just hand me a proposal — they showed me what was broken, why it mattered, and exactly what to fix first. That clarity changed everything for my business.',
    reviewer_name: 'Keisha Thompson',
    business_type: 'Founder, Restaurant & Bar',
    result: '40% revenue increase',
    rating: 5
  }
];

const PROOF_STATS = [
  {
    metric: 'Average Reach Growth',
    before: '500',
    after: '2.2K',
    change: '+340%',
    icon: Eye
  },
  {
    metric: 'Monthly Engagement',
    before: '50',
    after: '240',
    change: '+380%',
    icon: Users
  },
  {
    metric: 'Revenue Impact',
    before: 'Baseline',
    after: '+12%',
    change: 'Typical lift',
    icon: DollarSign
  },
  {
    metric: 'Content Published',
    before: '2/month',
    after: '8/month',
    change: '4x more',
    icon: Share2
  }
];

const HERO_SIGNALS = [
  {
    title: 'Find the bottleneck',
    description: 'Spot what is actually slowing growth instead of guessing at symptoms.'
  },
  {
    title: 'Prioritize the fix',
    description: 'See what needs attention first, and what can wait until later.'
  },
  {
    title: 'Implement with clarity',
    description: 'Move from recommendation to execution without jumping between disconnected vendors.'
  }
];

const ICON_MAP = {
  share2: Share2,
  camera: Camera,
  globe: Globe,
  smartphone: Smartphone,
  megaphone: Megaphone,
  pen_tool: PenTool,
  video: Video,
  bar_chart_3: BarChart3,
  target: Target,
  sparkles: Sparkles,
  message_square: MessageSquare,
  rocket: Rocket,
  eye: Eye,
  users: Users,
  dollar_sign: DollarSign,
};

const SERVICE_COLORS = {
  social_management: 'from-fuchsia-500 via-violet-500 to-sky-500',
  content_creation: 'from-sky-500 via-cyan-500 to-teal-400',
  website_development: 'from-emerald-400 via-green-500 to-lime-500',
  app_development: 'from-orange-400 via-amber-500 to-rose-500',
  paid_advertising: 'from-amber-400 via-orange-500 to-pink-500',
  brand_strategy: 'from-indigo-500 via-violet-500 to-fuchsia-500',
  video_production: 'from-pink-500 via-rose-500 to-orange-500',
  analytics_reporting: 'from-cyan-400 via-sky-500 to-indigo-500',
};

const SOCIAL_ICON_MAP = {
  instagram: Instagram,
  facebook: Facebook,
  twitter: Twitter,
  linkedin: Linkedin,
};

const resolveManagedAsset = (asset) => {
  const url = typeof asset === 'string' ? asset : asset?.url;
  if (!url) return '';
  return url.startsWith('http') ? url : `${process.env.REACT_APP_BACKEND_URL}${url}`;
};

const GrowthChart = () => (
  <svg viewBox="0 0 200 60" className="h-20 w-full" data-testid="growth-chart-visual">
    <defs>
      <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#7B61FF" stopOpacity="0.4" />
        <stop offset="100%" stopColor="#7B61FF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d="M0,50 L50,48 L100,45" fill="none" stroke="#666" strokeWidth="2" strokeDasharray="4" />
    <path d="M100,45 Q120,40 140,25 T180,10 L200,8" fill="none" stroke="#7B61FF" strokeWidth="3" className="chart-line-glow" />
    <path d="M100,45 Q120,40 140,25 T180,10 L200,8 V60 H100 Z" fill="url(#chartGradient)" />
  </svg>
);

const getReviewContent = (review) => review?.content || review?.review_text || '';
const getReviewName = (review) => review?.reviewer_name || review?.author_name || 'SWAVE Client';
const getReviewBusiness = (review) => review?.business_type || review?.business_name || 'Growing Business';

const animateWindowScroll = (targetTop, duration = 950) => {
  const startTop = window.scrollY;
  const distance = targetTop - startTop;
  const startTime = window.performance.now();

  const easeInOutCubic = (progress) => (
    progress < 0.5
      ? 4 * progress * progress * progress
      : 1 - Math.pow(-2 * progress + 2, 3) / 2
  );

  const tick = (timestamp) => {
    const elapsed = timestamp - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const easedProgress = easeInOutCubic(progress);
    window.scrollTo({ top: startTop + distance * easedProgress, left: 0 });

    if (progress < 1) {
      window.requestAnimationFrame(tick);
    }
  };

  window.requestAnimationFrame(tick);
};

export default function HomePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated, user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [currentReviewIndex, setCurrentReviewIndex] = useState(0);
  const [homepageContent, setHomepageContent] = useState(DEFAULT_HOMEPAGE_CONTENT);

  useEffect(() => {
    const fetchHomepageContent = async () => {
      const previewMode = searchParams.get('preview') === 'draft';
      const token = localStorage.getItem('swave_token');
      try {
        const res = previewMode && token
          ? await axios.get(`${API_URL}/admin/public-site/homepage`, { headers: { Authorization: `Bearer ${token}` } })
          : await axios.get(`${API_URL}/public-site/homepage`);
        const normalized = normalizeHomepageContent(previewMode && token ? res.data.draft : res.data.content);
        setHomepageContent(normalized);
        setPageMeta(normalized.seo);
      } catch (error) {
        console.error('Failed to load managed homepage content:', error);
        try {
          const fallbackRes = await axios.get(`${API_URL}/public-site/homepage`);
          const normalized = normalizeHomepageContent(fallbackRes.data.content);
          setHomepageContent(normalized);
          setPageMeta(normalized.seo);
        } catch (fallbackError) {
          console.error('Failed to load fallback homepage content:', fallbackError);
          setHomepageContent(DEFAULT_HOMEPAGE_CONTENT);
          setPageMeta(DEFAULT_HOMEPAGE_CONTENT.seo);
        }
      }
    };

    fetchHomepageContent();
  }, [searchParams]);

  useEffect(() => {
    const fetchReviews = async () => {
      try {
        const res = await axios.get(`${API_URL}/reviews`);
        const fetchedReviews = res.data.reviews || [];
        setReviews(fetchedReviews.length > 0 ? fetchedReviews : homepageContent.testimonials.fallback_items);
      } catch (error) {
        console.error('Failed to fetch reviews:', error);
        setReviews(homepageContent.testimonials.fallback_items);
      }
    };
    fetchReviews();
  }, [homepageContent.testimonials.fallback_items]);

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

  const handleDashboardClick = () => {
    if (user?.role === 'admin') {
      navigate('/admin');
    } else {
      navigate('/app/dashboard');
    }
  };

  const scrollToSection = (sectionId) => {
    const section = document.getElementById(sectionId);
    if (!section) return;

    const headerOffset = window.innerWidth < 768 ? 108 : 92;
    const targetTop = section.getBoundingClientRect().top + window.scrollY - headerOffset;
    animateWindowScroll(Math.max(targetTop, 0));
    setMobileMenuOpen(false);
  };

  const handleServiceCardClick = (serviceId) => {
    const routeConfig = SERVICE_LANE_ROUTING_MAP[serviceId];
    navigate('/start', {
      state: routeConfig ? {
        preselectedLane: routeConfig.lane,
        preselectedPrimaryGoal: routeConfig.primaryGoal,
        sourceServiceId: serviceId
      } : undefined
    });
  };

  const goToManagedDestination = (destination, options = {}) => {
    if (!destination) return;
    if (destination.startsWith('#')) {
      scrollToSection(destination.replace('#', ''));
      return;
    }
    if (destination === '/start' && options.serviceId) {
      handleServiceCardClick(options.serviceId);
      return;
    }
    if (destination.startsWith('http')) {
      window.open(destination, '_blank', 'noopener,noreferrer');
      return;
    }
    navigate(destination, options.state ? { state: options.state } : undefined);
  };

  const currentReview = reviews[currentReviewIndex] || homepageContent.testimonials.fallback_items[0];
  const heroBackgroundUrl = resolveManagedAsset(homepageContent.hero.background_image);
  const brandLockupUrl = resolveManagedAsset(homepageContent.hero.brand_image);
  const finalCtaBackgroundUrl = resolveManagedAsset(homepageContent.final_cta.background_image);
  const managedServices = homepageContent.services_overview.cards.map((card) => ({
    ...card,
    Icon: ICON_MAP[card.icon] || Globe,
    color: SERVICE_COLORS[card.id] || 'from-slate-500 via-slate-400 to-slate-300',
  }));
  const managedProofStats = homepageContent.proof.stats.map((stat) => ({
    ...stat,
    Icon: ICON_MAP[stat.icon] || Eye,
  }));
  const managedHowItWorks = homepageContent.how_it_works.steps.map((step) => ({
    ...step,
    Icon: ICON_MAP[step.icon] || Target,
  }));

  return (
    <div className="min-h-screen overflow-hidden bg-[#06040d] text-white" data-testid="homepage-root">
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-black/45 backdrop-blur-2xl" data-testid="homepage-header">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3" data-testid="logo-link">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/5 shadow-[0_0_24px_rgba(123,97,255,0.18)]">
              <AppLogo className="h-6 w-6 object-contain" alt="SWAVE logo" data-testid="header-app-logo" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-outfit text-lg font-semibold tracking-[0.22em] text-white" data-testid="header-brand-name">SWAVE</span>
              <span className="text-[10px] uppercase tracking-[0.32em] text-swave-text-muted" data-testid="header-brand-tagline">Growth Operating System</span>
            </div>
          </Link>

          <nav className="hidden items-center gap-7 md:flex" data-testid="desktop-nav">
            {homepageContent.header.nav_items.filter((item) => item.visible !== false).map((item) => (
              <button
                key={item.id}
                onClick={() => goToManagedDestination(item.target)}
                className="text-sm text-swave-text-body transition-colors hover:text-white"
                data-testid={`nav-link-${item.id}`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex" data-testid="desktop-auth-actions">
            {isAuthenticated ? (
              <Button
                onClick={handleDashboardClick}
                className="btn-cta px-5 py-2.5 text-sm"
                data-testid="dashboard-btn"
              >
                Dashboard
              </Button>
            ) : (
              <>
                <Button
                  variant="ghost"
                  onClick={() => goToManagedDestination(homepageContent.header.login_cta.destination)}
                  className="rounded-full border border-white/10 bg-white/5 px-5 py-2 text-sm text-swave-text-body hover:bg-white/10 hover:text-white"
                  data-testid="login-btn"
                >
                  {homepageContent.header.login_cta.label}
                </Button>
                <Button
                  onClick={() => goToManagedDestination(homepageContent.header.primary_cta.destination)}
                  className="btn-cta px-5 py-2.5 text-sm"
                  data-testid="get-started-btn"
                >
                  {homepageContent.header.primary_cta.label}
                </Button>
              </>
            )}
          </div>

          <button
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white md:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            data-testid="mobile-menu-btn"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="border-t border-white/10 bg-[#090710]/95 px-4 py-4 backdrop-blur-2xl md:hidden"
              data-testid="mobile-menu-panel"
            >
              <div className="flex flex-col gap-3">
                {homepageContent.header.nav_items.filter((item) => item.visible !== false).map((item) => (
                  <button
                    key={item.id}
                    onClick={() => goToManagedDestination(item.target)}
                    className="rounded-2xl px-3 py-2 text-left text-swave-text-body transition-colors hover:bg-white/5 hover:text-white"
                    data-testid={`mobile-nav-link-${item.id}`}
                  >
                    {item.label}
                  </button>
                ))}
                <div className="h-px bg-white/10" />
                {isAuthenticated ? (
                  <Button
                    onClick={() => { handleDashboardClick(); setMobileMenuOpen(false); }}
                    className="btn-cta"
                    data-testid="mobile-dashboard-btn"
                  >
                    Dashboard
                  </Button>
                ) : (
                  <>
                    <Button
                      onClick={() => { goToManagedDestination(homepageContent.header.primary_cta.destination); setMobileMenuOpen(false); }}
                      className="btn-cta"
                      data-testid="mobile-start-btn"
                    >
                      {homepageContent.header.primary_cta.label}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => { goToManagedDestination(homepageContent.header.login_cta.destination); setMobileMenuOpen(false); }}
                      className="btn-secondary"
                      data-testid="mobile-login-btn"
                    >
                      {homepageContent.header.login_cta.label}
                    </Button>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main data-testid="homepage-main">
        <section className="relative isolate overflow-hidden px-4 pb-16 pt-24 scroll-mt-28 sm:px-6 md:pt-28 lg:px-8 lg:pb-24" data-testid="hero-section">
          <div className="absolute inset-0">
            <div
              className="absolute inset-0 bg-cover bg-center opacity-30"
              style={{ backgroundImage: heroBackgroundUrl ? `url(${heroBackgroundUrl})` : undefined }}
              data-testid="hero-background-image"
            />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(123,97,255,0.38),transparent_35%),radial-gradient(circle_at_bottom_right,rgba(255,122,24,0.24),transparent_28%),linear-gradient(180deg,rgba(6,4,13,0.08),rgba(6,4,13,0.86))]" />
            <div className="absolute left-1/2 top-24 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-fuchsia-500/12 blur-3xl" />
          </div>

          <div className="relative z-10 mx-auto max-w-7xl">
            <motion.div
              initial="hidden"
              animate="visible"
              variants={staggerContainer}
              className="grid items-end gap-8 lg:grid-cols-[minmax(0,1.02fr)_minmax(360px,0.98fr)]"
            >
              <motion.div variants={fadeInUp} className="relative flex justify-center lg:col-span-2" data-testid="hero-brand-lockup-wrap">
                <div className="absolute inset-x-12 top-1/2 h-20 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(123,97,255,0.35),rgba(255,122,24,0.16),transparent_72%)] blur-3xl" />
                <div className="absolute left-1/2 top-1/2 h-[1px] w-full max-w-[640px] -translate-x-1/2 bg-gradient-to-r from-transparent via-white/15 to-transparent" />
                <div className="relative z-10 w-full max-w-[380px] overflow-hidden sm:max-w-[460px] lg:max-w-[560px]" data-testid="hero-brand-lockup-frame">
                  <img
                    src={brandLockupUrl}
                    alt={homepageContent.hero.brand_image?.alt || 'SWAVE Online Growth Agency'}
                    className="h-auto w-full scale-[1.18] object-contain opacity-95 drop-shadow-[0_18px_50px_rgba(123,97,255,0.3)] sm:scale-[1.2]"
                    data-testid="hero-brand-lockup"
                  />
                </div>
              </motion.div>

              <div className="max-w-3xl lg:max-w-none">
                <motion.div variants={fadeInUp} className="mb-4 flex justify-center lg:justify-start">
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/6 px-3 py-1.5 text-[10px] uppercase tracking-[0.22em] text-swave-text-body sm:px-4 sm:py-2 sm:text-xs sm:tracking-[0.26em]" data-testid="hero-badge">
                    <Sparkles className="h-3.5 w-3.5 text-swave-cta" />
                    {homepageContent.hero.badge_text}
                  </div>
                </motion.div>

                <motion.h1 variants={fadeInUp} className="text-center font-outfit text-4xl font-semibold leading-[0.96] tracking-[-0.04em] text-white sm:text-5xl lg:text-left lg:text-7xl" data-testid="hero-headline">
                  {homepageContent.hero.headline.replace(homepageContent.hero.headline_highlight, '').trim()}{' '}
                  <span className="bg-gradient-to-r from-white via-fuchsia-200 to-orange-200 bg-clip-text text-transparent">{homepageContent.hero.headline_highlight}</span>
                </motion.h1>

                <motion.p variants={fadeInUp} className="mx-auto mt-5 max-w-2xl text-center text-base leading-7 text-swave-text-body sm:text-lg lg:mx-0 lg:text-left" data-testid="hero-subtext">
                  {homepageContent.hero.subheadline}
                  <br className="hidden sm:block" />
                  <br className="hidden sm:block" />
                  {homepageContent.hero.helper_text}
                </motion.p>

                <motion.div variants={fadeInUp} className="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:justify-center lg:justify-start" data-testid="hero-cta-group">
                  <Button
                    onClick={() => goToManagedDestination(homepageContent.hero.primary_cta.destination)}
                    className="btn-cta min-h-[56px] px-8 text-base"
                    data-testid="hero-cta-btn"
                  >
                    {homepageContent.hero.primary_cta.label}
                    <ChevronRight className="ml-2 h-5 w-5" />
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => goToManagedDestination(homepageContent.hero.secondary_cta.destination)}
                    className="btn-secondary min-h-[56px] px-8 text-base"
                    data-testid="hero-secondary-btn"
                  >
                    {homepageContent.hero.secondary_cta.label}
                  </Button>
                </motion.div>

                <motion.div variants={fadeInUp} className="mt-5 flex flex-wrap justify-center gap-3 lg:justify-start" data-testid="hero-helper-row">
                  {(homepageContent.hero.helper_pills || []).map((pill, index) => (
                    <div key={pill} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-swave-text-body" data-testid={`hero-helper-pill-${index + 1}`}>
                      <CheckCircle2 className="h-4 w-4 text-swave-success" />
                      {pill}
                    </div>
                  ))}
                </motion.div>
              </div>

              <motion.div variants={fadeInUp} className="relative lg:pl-6" data-testid="hero-insight-column">
                <div className="absolute -left-4 top-10 hidden h-32 w-32 rounded-full bg-fuchsia-500/16 blur-3xl lg:block" />
                <div className="relative overflow-hidden rounded-[32px] border border-white/10 bg-[linear-gradient(180deg,rgba(17,14,28,0.84),rgba(10,8,18,0.96))] p-6 shadow-[0_8px_32px_rgba(0,0,0,0.3),0_2px_8px_rgba(0,0,0,0.2)] backdrop-blur-2xl md:p-7" data-testid="hero-diagnostic-panel">
                  <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-5">
                    <div>
                      <p className="text-xs uppercase tracking-[0.28em] text-swave-text-muted" data-testid="hero-panel-eyebrow">{homepageContent.hero_panel.eyebrow}</p>
                      <h2 className="mt-2 font-outfit text-2xl font-semibold text-white" data-testid="hero-panel-title">{homepageContent.hero_panel.title}</h2>
                    </div>
                    <div className="rounded-2xl border border-fuchsia-400/30 bg-fuchsia-500/10 px-3 py-2 text-right" data-testid="hero-panel-badge">
                      <div className="text-[10px] uppercase tracking-[0.22em] text-swave-text-muted">{homepageContent.hero_panel.outcome_label}</div>
                      <div className="text-sm font-semibold text-white">{homepageContent.hero_panel.outcome_value}</div>
                    </div>
                  </div>

                  <div className="mt-6 space-y-4">
                    {(homepageContent.hero_panel.signals || HERO_SIGNALS).map((item, index) => (
                      <div key={item.title} className="rounded-[26px] border border-white/10 bg-white/[0.04] p-4" data-testid={`hero-signal-${index + 1}`}>
                        <div className="mb-2 flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-fuchsia-500/30 to-orange-400/20 text-sm font-semibold text-white">
                            0{index + 1}
                          </div>
                          <h3 className="font-outfit text-lg font-semibold text-white">{item.title}</h3>
                        </div>
                        <p className="text-sm leading-6 text-swave-text-body">{item.description}</p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 grid gap-3 sm:grid-cols-3" data-testid="hero-panel-metrics">
                    {(homepageContent.hero_panel.metrics || []).map((metric, index) => (
                      <div key={metric.label} className="rounded-2xl border border-white/10 bg-black/20 p-4" data-testid={`hero-panel-metric-${index + 1}`}>
                        <p className="text-[10px] uppercase tracking-[0.22em] text-swave-text-muted">{metric.label}</p>
                        <p className="mt-2 font-outfit text-lg font-medium text-white">{metric.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </section>

        <section id="proof" className="relative scroll-mt-28 px-4 py-16 sm:px-6 lg:px-8 lg:py-24" data-testid="proof-section">
          <div className="mx-auto max-w-7xl">
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeInUp} className="grid gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-end">
              <div className="max-w-xl">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs uppercase tracking-[0.26em] text-swave-text-body" data-testid="proof-badge">
                  <ArrowUpRight className="h-3.5 w-3.5 text-swave-cta" />
                  {homepageContent.proof.badge_text}
                </div>
                <h2 className="font-outfit text-4xl font-semibold tracking-[-0.03em] text-white sm:text-5xl" data-testid="proof-heading">
                  {homepageContent.proof.heading}
                </h2>
                <p className="mt-5 max-w-lg text-base leading-7 text-swave-text-body sm:text-lg" data-testid="proof-subtext">
                  {homepageContent.proof.subheading}
                </p>
              </div>

              <div className="overflow-hidden rounded-[32px] border border-white/10 bg-[linear-gradient(180deg,rgba(19,15,30,0.82),rgba(9,7,16,0.96))] p-6 shadow-[0_8px_32px_rgba(0,0,0,0.24),0_2px_8px_rgba(0,0,0,0.16)] md:p-8" data-testid="proof-chart-card">
                <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.24em] text-swave-text-muted" data-testid="proof-chart-eyebrow">{homepageContent.proof.chart_eyebrow}</p>
                    <p className="mt-2 font-outfit text-xl font-medium text-white" data-testid="proof-chart-title">{homepageContent.proof.chart_title}</p>
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-full bg-swave-success/12 px-4 py-2 text-xs font-medium text-swave-success" data-testid="proof-chart-badge">
                    <TrendingUp className="h-4 w-4" />
                    {homepageContent.proof.chart_badge}
                  </div>
                </div>
                <GrowthChart />
                <div className="mt-4 flex items-center justify-between text-[11px] uppercase tracking-[0.22em] text-swave-text-muted" data-testid="proof-chart-label-row">
                  <span data-testid="proof-chart-label-before">Before</span>
                  <span className="text-swave-primary" data-testid="proof-chart-label-after">{homepageContent.proof.chart_caption}</span>
                </div>
              </div>
            </motion.div>

            <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6" data-testid="proof-stats-grid">
              {managedProofStats.map((stat, i) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 26 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                  className="group rounded-[28px] border border-white/10 bg-white/[0.045] p-5 backdrop-blur-xl transition-[transform,border-color,background-color,box-shadow] duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-white/15 hover:bg-white/[0.06] hover:shadow-[0_6px_20px_rgba(0,0,0,0.2)]"
                  data-testid={`proof-stat-card-${stat.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                >
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-fuchsia-500/20 to-sky-500/20 text-swave-primary">
                    <stat.Icon className="h-5 w-5" />
                  </div>
                  <p className="text-xs uppercase tracking-[0.18em] text-swave-text-muted" data-testid={`proof-stat-metric-${i + 1}`}>{stat.label}</p>
                  <div className="mt-4 flex items-center gap-2">
                    <span className="text-sm text-swave-text-muted line-through">{stat.before}</span>
                    <ArrowRight className="h-3 w-3 text-swave-primary" />
                    <span className="font-outfit text-2xl font-semibold text-white">{stat.value}</span>
                  </div>
                  <p className="mt-3 text-sm font-medium text-swave-success" data-testid={`proof-stat-change-${i + 1}`}>{stat.change}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <section id="testimonials" className="relative scroll-mt-28 px-4 py-16 sm:px-6 lg:px-8 lg:py-24" data-testid="testimonials-section">
          <div className="mx-auto max-w-7xl">
            <div className="grid gap-10 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)] lg:items-center">
              <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeInUp} className="max-w-lg">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs uppercase tracking-[0.26em] text-swave-text-body" data-testid="testimonials-badge">
                  <Quote className="h-3.5 w-3.5 text-swave-cta" />
                  {homepageContent.testimonials.badge_text}
                </div>
                <h2 className="font-outfit text-4xl font-semibold tracking-[-0.03em] text-white sm:text-5xl" data-testid="testimonials-heading">
                  {homepageContent.testimonials.heading}
                </h2>
                <p className="mt-5 text-base leading-7 text-swave-text-body sm:text-lg" data-testid="testimonials-subtext">
                  {homepageContent.testimonials.subheading}
                </p>
              </motion.div>

              <div className="relative" data-testid="testimonials-carousel-wrapper">
                <div className="absolute inset-x-10 top-10 h-32 rounded-full bg-fuchsia-500/10 blur-3xl" />
                <AnimatePresence mode="wait">
                  {reviews.length > 0 && (
                    <motion.div
                      key={currentReviewIndex}
                      initial={{ opacity: 0, x: 18 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -18 }}
                      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                      className="relative flex min-h-[480px] flex-col overflow-hidden rounded-[34px] border border-white/10 bg-[linear-gradient(180deg,rgba(18,14,29,0.9),rgba(8,7,14,0.96))] p-7 shadow-[0_8px_32px_rgba(0,0,0,0.26),0_2px_8px_rgba(0,0,0,0.16)] sm:min-h-[520px] md:min-h-[400px] md:p-10"
                      data-testid="testimonial-card"
                    >
                      <div className="absolute right-0 top-0 h-44 w-44 rounded-full bg-orange-400/10 blur-3xl" />
                      <div className="relative z-10 flex h-full flex-col">
                        <div className="flex flex-wrap items-center justify-between gap-4">
                          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-swave-primary">
                            <Quote className="h-7 w-7" />
                          </div>
                          {currentReview?.result && (
                            <div className="inline-flex items-center gap-2 rounded-full bg-swave-success/10 px-4 py-2 text-sm text-swave-success" data-testid="testimonial-result-badge">
                              <TrendingUp className="h-4 w-4" />
                              {currentReview.result}
                            </div>
                          )}
                        </div>

                        <div className="mt-8 flex-1">
                          <p className="min-h-[180px] text-lg leading-8 text-white/90 sm:min-h-[210px] md:min-h-[140px] md:text-2xl" data-testid="testimonial-content">
                            “{getReviewContent(currentReview)}”
                          </p>
                        </div>

                        <div className="mt-8 flex items-center gap-1" data-testid="testimonial-rating-row">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`h-5 w-5 ${i < (currentReview?.rating || 5) ? 'fill-swave-cta text-swave-cta' : 'text-white/15'}`}
                              data-testid={`testimonial-rating-star-${i + 1}`}
                            />
                          ))}
                        </div>

                        <div className="mt-6 border-t border-white/10 pt-6" data-testid="testimonial-author-block">
                          <p className="font-outfit text-xl font-medium text-white" data-testid="testimonial-author-name">{getReviewName(currentReview)}</p>
                          <p className="mt-1 text-sm uppercase tracking-[0.22em] text-swave-text-muted" data-testid="testimonial-author-business">{getReviewBusiness(currentReview)}</p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {reviews.length > 1 && (
                  <div className="mt-6 flex items-center justify-between gap-4" data-testid="testimonials-controls">
                    <div className="flex items-center gap-3">
                      <button onClick={prevReview} className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white transition-[background-color,border-color] duration-300 ease-out hover:border-white/15 hover:bg-white/10" data-testid="testimonial-prev">
                        <ChevronLeft className="h-5 w-5" />
                      </button>
                      <button onClick={nextReview} className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white transition-[background-color,border-color] duration-300 ease-out hover:border-white/15 hover:bg-white/10" data-testid="testimonial-next">
                        <ChevronRight className="h-5 w-5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2" data-testid="testimonial-dots">
                      {reviews.map((_, i) => (
                        <button
                          key={i}
                          onClick={() => setCurrentReviewIndex(i)}
                          className={`h-2 rounded-full transition-all ${i === currentReviewIndex ? 'w-8 bg-white' : 'w-2 bg-white/25'}`}
                          data-testid={`testimonial-dot-${i + 1}`}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="relative scroll-mt-28 px-4 py-16 sm:px-6 lg:px-8 lg:py-24" data-testid="how-it-works-section">
          <div className="mx-auto max-w-7xl rounded-[36px] border border-white/10 bg-white/[0.035] px-6 py-10 shadow-[0_4px_24px_rgba(0,0,0,0.16)] backdrop-blur-xl md:px-8 md:py-12 lg:px-10">
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeInUp} className="mx-auto max-w-3xl text-center">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs uppercase tracking-[0.26em] text-swave-text-body" data-testid="how-it-works-badge">
                <Target className="h-3.5 w-3.5 text-swave-cta" />
                  {homepageContent.how_it_works.badge_text}
              </div>
              <h2 className="mt-5 font-outfit text-4xl font-semibold tracking-[-0.03em] text-white sm:text-5xl" data-testid="how-it-works-heading">{homepageContent.how_it_works.heading}</h2>
              <p className="mt-5 text-base leading-7 text-swave-text-body sm:text-lg" data-testid="how-it-works-subtext">
                {homepageContent.how_it_works.subheading}
              </p>
            </motion.div>

            <div className="mt-12 grid gap-5 lg:grid-cols-4" data-testid="how-it-works-grid">
              {managedHowItWorks.map((step, i) => (
                <motion.div
                  key={step.step}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.12 }}
                  className="relative overflow-hidden rounded-[28px] border border-white/10 bg-[linear-gradient(180deg,rgba(17,14,27,0.9),rgba(10,8,18,0.92))] p-6"
                  data-testid={`how-it-works-step-${step.step}`}
                >
                  <div className="mb-6 flex items-start justify-between gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-fuchsia-500/20 to-orange-400/20 text-white">
                      <step.Icon className="h-6 w-6 text-swave-primary" />
                    </div>
                    <div className="rounded-full border border-white/10 px-3 py-1 text-xs font-medium uppercase tracking-[0.22em] text-swave-text-muted">0{step.step}</div>
                  </div>
                  <h3 className="font-outfit text-2xl font-medium text-white" data-testid={`how-it-works-title-${step.step}`}>{step.title}</h3>
                  <p className="mt-4 text-sm leading-6 text-swave-text-body" data-testid={`how-it-works-description-${step.step}`}>{step.description}</p>
                  <div className="mt-6 inline-flex rounded-full bg-white/6 px-3 py-1.5 text-xs text-swave-text-body" data-testid={`how-it-works-detail-${step.step}`}>{step.detail}</div>
                </motion.div>
              ))}
            </div>

            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mt-12 text-center">
              <Button onClick={() => goToManagedDestination(homepageContent.how_it_works.cta.destination)} className="btn-cta text-base" data-testid="how-it-works-cta-btn">
                {homepageContent.how_it_works.cta.label}
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </motion.div>
          </div>
        </section>

        <section id="services" className="relative scroll-mt-28 px-4 py-16 sm:px-6 lg:px-8 lg:py-24" data-testid="services-section">
          <div className="mx-auto max-w-7xl">
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeInUp} className="mx-auto max-w-3xl text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs uppercase tracking-[0.26em] text-swave-text-body" data-testid="services-badge">
                <BarChart3 className="h-3.5 w-3.5 text-swave-cta" />
                {homepageContent.services_overview.badge_text}
              </div>
              <h2 className="mt-5 font-outfit text-4xl font-semibold tracking-[-0.03em] text-white sm:text-5xl" data-testid="services-heading">{homepageContent.services_overview.heading}</h2>
              <p className="mt-5 text-base leading-7 text-swave-text-body sm:text-lg" data-testid="services-subtext">
                {homepageContent.services_overview.subheading}
              </p>
            </motion.div>

            <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-4" data-testid="services-grid">
              {managedServices.map((service, i) => (
                <motion.button
                  key={service.id}
                  type="button"
                  initial={{ opacity: 0, y: 26 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.06 }}
                  onClick={() => goToManagedDestination(service.destination, { serviceId: service.service_id || service.id })}
                  className="group relative overflow-hidden rounded-[30px] border border-white/10 bg-[linear-gradient(180deg,rgba(18,15,29,0.86),rgba(10,8,18,0.94))] p-6 text-left transition-[transform,border-color,box-shadow] duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-white/15 hover:shadow-[0_8px_24px_rgba(0,0,0,0.22)]"
                  data-testid={`service-card-${service.id}`}
                >
                  <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${service.color}`} />
                  <div className={`mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${service.color} text-white shadow-[0_10px_30px_rgba(0,0,0,0.2)]`} data-testid={`service-icon-${service.id}`}>
                    <service.Icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-outfit text-2xl font-medium text-white" data-testid={`service-title-${service.id}`}>{service.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-swave-text-body" data-testid={`service-description-${service.id}`}>{service.description}</p>
                  <div className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-white" data-testid={`service-action-${service.id}`}>
                    Build the right plan first
                    <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </section>

        <section className="relative px-4 py-16 sm:px-6 lg:px-8 lg:py-24" data-testid="final-cta-section">
          <div className="mx-auto max-w-6xl overflow-hidden rounded-[36px] border border-white/10 bg-[linear-gradient(135deg,rgba(14,11,24,0.92),rgba(8,7,14,0.98))] shadow-[0_8px_32px_rgba(0,0,0,0.28),0_2px_8px_rgba(0,0,0,0.18)]">
            <div className="relative px-6 py-12 md:px-10 md:py-14 lg:px-14">
              <div className="absolute inset-0 opacity-20" style={{ backgroundImage: finalCtaBackgroundUrl ? `url(${finalCtaBackgroundUrl})` : undefined, backgroundSize: 'cover', backgroundPosition: 'center' }} />
              <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(123,97,255,0.16),transparent_40%,rgba(255,122,24,0.14))]" />
              <div className="relative z-10 grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(300px,0.9fr)] lg:items-center">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs uppercase tracking-[0.26em] text-swave-text-body" data-testid="final-cta-badge">
                    <MessageSquare className="h-3.5 w-3.5 text-swave-cta" />
                    {homepageContent.final_cta.badge_text}
                  </div>
                  <h2 className="mt-5 font-outfit text-4xl font-semibold tracking-[-0.03em] text-white sm:text-5xl" data-testid="final-cta-heading">{homepageContent.final_cta.headline}</h2>
                  <p className="mt-5 max-w-2xl text-base leading-7 text-swave-text-body sm:text-lg" data-testid="final-cta-subtext">
                    {homepageContent.final_cta.subheadline}
                  </p>
                </div>

                <div className="flex flex-col gap-4 lg:items-end" data-testid="final-cta-actions">
                  <Button onClick={() => goToManagedDestination(homepageContent.final_cta.primary_cta.destination)} className="btn-cta min-h-[56px] w-full max-w-sm px-8 text-base" data-testid="final-cta-growth-plan">
                    {homepageContent.final_cta.primary_cta.label}
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                  <Button variant="outline" onClick={() => goToManagedDestination(homepageContent.final_cta.secondary_cta.destination)} className="btn-secondary min-h-[56px] w-full max-w-sm px-8 text-base" data-testid="final-cta-book-call">
                    <Phone className="mr-2 h-5 w-5" />
                    {homepageContent.final_cta.secondary_cta.label}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-[#08060f] px-4 py-12 sm:px-6 lg:px-8 lg:py-14" data-testid="footer-section">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-10 md:grid-cols-4">
            <div className="md:col-span-1" data-testid="footer-brand-column">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
                  <AppLogo className="h-7 w-7 object-contain" alt="SWAVE logo" data-testid="footer-app-logo" />
                </div>
                <div>
                  <p className="font-outfit text-xl font-semibold tracking-[0.2em] text-white" data-testid="footer-brand-name">SWAVE</p>
                  <p className="text-[11px] uppercase tracking-[0.24em] text-swave-text-muted" data-testid="footer-brand-tagline">Online Growth Agency</p>
                </div>
              </div>
              <p className="max-w-xs text-sm leading-6 text-swave-text-muted" data-testid="footer-brand-copy">
                {homepageContent.footer.description}
              </p>
              <div className="mt-6 flex gap-3" data-testid="footer-social-links">
                {homepageContent.footer.social_links.map((item) => {
                  const SocialIcon = SOCIAL_ICON_MAP[item.id] || Globe;
                  return (
                    <a key={item.id} href={item.url} target="_blank" rel="noopener noreferrer" className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 transition-[background-color,border-color] duration-300 ease-out hover:border-white/15 hover:bg-white/10" data-testid={`footer-social-${item.id}`}>
                      <SocialIcon className="h-4 w-4 text-swave-text-body" />
                    </a>
                  );
                })}
              </div>
            </div>

            <div data-testid="footer-navigation-column">
              <h4 className="font-outfit text-lg font-medium text-white" data-testid="footer-navigation-heading">Navigation</h4>
              <ul className="mt-5 space-y-3">
                {homepageContent.footer.footer_nav.map((item) => (
                  <li key={item.id || item.label}>
                    <button onClick={() => goToManagedDestination(item.target)} className="text-sm text-swave-text-muted transition-colors hover:text-white" data-testid={`footer-link-${(item.id || item.label).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>{item.label}</button>
                  </li>
                ))}
              </ul>
            </div>

            <div data-testid="footer-services-column">
              <h4 className="font-outfit text-lg font-medium text-white" data-testid="footer-services-heading">Services</h4>
              <ul className="mt-5 space-y-3">
                {homepageContent.footer.footer_services.map((item, index) => (
                  <li key={`${item.label}-${index}`}><button onClick={() => goToManagedDestination(item.target)} className="text-sm text-swave-text-muted transition-colors hover:text-white" data-testid={`footer-service-${index + 1}`}>{item.label}</button></li>
                ))}
              </ul>
            </div>

            <div data-testid="footer-contact-column">
              <h4 className="font-outfit text-lg font-medium text-white" data-testid="footer-contact-heading">Contact</h4>
              <ul className="mt-5 space-y-4">
                <li className="flex items-center gap-3 text-sm text-swave-text-muted" data-testid="footer-contact-email">
                  <Mail className="h-4 w-4 text-swave-primary" />
                  {homepageContent.footer.contact.email}
                </li>
                <li className="flex items-center gap-3 text-sm text-swave-text-muted" data-testid="footer-contact-phone">
                  <Phone className="h-4 w-4 text-swave-primary" />
                  {homepageContent.footer.contact.phone}
                </li>
                <li className="flex items-center gap-3 text-sm text-swave-text-muted" data-testid="footer-contact-location">
                  <MapPin className="h-4 w-4 text-swave-primary" />
                  {homepageContent.footer.contact.location}
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-4 border-t border-white/10 pt-8 md:flex-row md:items-center md:justify-between" data-testid="footer-bottom-bar">
            <p className="text-sm text-swave-text-muted" data-testid="footer-copyright">{homepageContent.footer.copyright}</p>
            <div className="flex flex-wrap gap-6" data-testid="footer-legal-links">
              {homepageContent.footer.legal_links.map((item, index) => (
                <button key={`${item.label}-${index}`} onClick={() => goToManagedDestination(item.target)} className="text-sm text-swave-text-muted transition-colors hover:text-white" data-testid={`footer-legal-${index + 1}`}>{item.label}</button>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}