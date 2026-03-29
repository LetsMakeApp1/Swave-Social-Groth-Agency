import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { 
  ChevronRight, 
  ChevronLeft,
  ArrowRight,
  Menu,
  X,
  CheckCircle2,
  Globe,
  Smartphone,
  Share2,
  PenTool,
  Megaphone,
  Camera,
  Video,
  BarChart3,
  Phone,
  Star,
  Zap,
  TrendingUp,
  Loader2,
  FileText
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { useAuth } from '../context/AuthContext';
import { RequestProposalButton } from '../components/CustomProposalModal';
import AppLogo from '../components/AppLogo';
import { DEFAULT_SERVICES_PAGE_CONTENT, normalizeServicesPageContent, setPageMeta } from '../lib/publicSiteDefaults';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';
const APP_ORIGIN = process.env.REACT_APP_BACKEND_URL;

const resolveManagedAsset = (asset) => {
  const url = typeof asset === 'string' ? asset : asset?.url;
  if (!url) return '';
  return url.startsWith('http') ? url : `${APP_ORIGIN}${url}`;
};

// Animation variants
const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

// Service icons mapping
const SERVICE_ICONS = {
  social_management: { icon: Share2, color: 'from-purple-500 to-pink-500' },
  content_creation: { icon: Camera, color: 'from-blue-500 to-cyan-500' },
  content: { icon: Camera, color: 'from-blue-500 to-cyan-500' },
  website_development: { icon: Globe, color: 'from-green-500 to-emerald-500' },
  development: { icon: Globe, color: 'from-green-500 to-emerald-500' },
  app_development: { icon: Smartphone, color: 'from-orange-500 to-red-500' },
  paid_advertising: { icon: Megaphone, color: 'from-yellow-500 to-orange-500' },
  advertising: { icon: Megaphone, color: 'from-yellow-500 to-orange-500' },
  brand_strategy: { icon: PenTool, color: 'from-indigo-500 to-purple-500' },
  branding: { icon: PenTool, color: 'from-indigo-500 to-purple-500' },
  video_production: { icon: Video, color: 'from-pink-500 to-rose-500' },
  analytics_reporting: { icon: BarChart3, color: 'from-teal-500 to-cyan-500' },
  analytics: { icon: BarChart3, color: 'from-teal-500 to-cyan-500' },
  consulting: { icon: Zap, color: 'from-yellow-500 to-amber-500' }
};

// Fallback services data (used while rate card loads)
const FALLBACK_SERVICES = {
  social_management: {
    id: 'social_management',
    name: 'Social Media Management',
    description: 'Consistent content & engagement across platforms',
    features: ['Content calendar', 'Daily posting', 'Community management', 'Monthly reports'],
    platforms: ['Instagram', 'Facebook', 'TikTok', 'LinkedIn'],
    pricing: [
      { tier: 'Starter', price: 150, posts: '8-12 posts/month', platforms: '2 platforms' },
      { tier: 'Growth', price: 250, posts: '15-30 posts/month', platforms: '3 platforms' },
      { tier: 'Scale', price: 400, posts: '30+ posts/month', platforms: 'Unlimited platforms' }
    ]
  }
};

// Full services data with details
const SERVICES_DATA = {
  social_management: {
    id: 'social_management',
    name: 'Social Media Management',
    tagline: 'Consistent content & engagement across platforms',
    icon: Share2,
    color: 'from-purple-500 to-pink-500',
    description: 'We handle your entire social media presence — from content planning to posting to engagement. You focus on your business while we grow your audience.',
    features: [
      'Custom content calendar tailored to your brand',
      'Daily posting across all platforms',
      'Community management & engagement',
      'Hashtag strategy & optimization',
      'Monthly performance reports',
      'Competitor analysis'
    ],
    platforms: ['Instagram', 'Facebook', 'TikTok', 'LinkedIn', 'Twitter/X'],
    pricing: [
      { tier: 'Starter', price: 150, posts: '8-12 posts/month', platforms: '2 platforms' },
      { tier: 'Growth', price: 250, posts: '15-30 posts/month', platforms: '3 platforms' },
      { tier: 'Scale', price: 400, posts: '30+ posts/month', platforms: 'Unlimited platforms' }
    ],
    cta: 'Get My Social Media Strategy'
  },
  content_creation: {
    id: 'content_creation',
    name: 'Content Creation',
    tagline: 'Professional photos, videos & graphics',
    icon: Camera,
    color: 'from-blue-500 to-cyan-500',
    description: 'From stunning photos to scroll-stopping videos, we create content that captures attention and drives engagement.',
    features: [
      'Professional photo shoots',
      'Video production & editing',
      'Graphic design & templates',
      'Brand-aligned visual identity',
      'Reels & short-form video',
      'Story content creation'
    ],
    platforms: ['All Social Platforms', 'Website', 'Ads'],
    pricing: [
      { tier: 'Photo Package', price: 250, posts: 'On-location session', platforms: '50+ edited photos' },
      { tier: 'Video Package', price: 100, posts: '4 video posts/month', platforms: 'Reels & Stories' },
      { tier: 'Stories Package', price: 75, posts: 'Daily story content', platforms: 'All platforms' }
    ],
    cta: 'Start Creating Content'
  },
  website_development: {
    id: 'website_development',
    name: 'Website Development',
    tagline: 'Professional & conversion-ready websites',
    icon: Globe,
    color: 'from-green-500 to-emerald-500',
    description: 'Get a stunning, mobile-first website that converts visitors into customers. Built for speed, SEO, and results.',
    features: [
      'Custom responsive design',
      'Mobile-first approach',
      'SEO optimization',
      'Contact & booking forms',
      'Analytics integration',
      'Fast loading speeds'
    ],
    platforms: ['Desktop', 'Mobile', 'Tablet'],
    pricing: [
      { tier: 'Rapid Launch', price: 500, posts: 'Up to 5 pages', platforms: 'Basic SEO' },
      { tier: 'Growth Site', price: 1500, posts: 'Up to 10 pages', platforms: 'Advanced SEO + Analytics' },
      { tier: 'Premium Platform', price: 3000, posts: '15+ pages', platforms: 'Full custom + CRM' }
    ],
    cta: 'Build My Website'
  },
  app_development: {
    id: 'app_development',
    name: 'App Development',
    tagline: 'Bookings, loyalty & customer engagement',
    icon: Smartphone,
    color: 'from-orange-500 to-red-500',
    description: 'A custom mobile app for your business. Bookings, loyalty programs, push notifications, and more — all in your customers\' pockets.',
    features: [
      'iOS & Android apps',
      'Online booking system',
      'Push notifications',
      'Loyalty program',
      'In-app payments',
      'Customer analytics'
    ],
    platforms: ['iOS', 'Android'],
    pricing: [
      { tier: 'App Lite', price: 200, posts: 'Essential features', platforms: 'Booking + Push' },
      { tier: 'App Growth', price: 350, posts: 'Full-featured', platforms: '+ Loyalty + Payments' },
      { tier: 'App Premium', price: 500, posts: 'Enterprise-grade', platforms: '+ Custom integrations' }
    ],
    cta: 'Build My App'
  },
  paid_advertising: {
    id: 'paid_advertising',
    name: 'Paid Advertising',
    tagline: 'Strategic ad campaigns that convert',
    icon: Megaphone,
    color: 'from-yellow-500 to-orange-500',
    description: 'Targeted ad campaigns on Facebook, Instagram, and Google that reach your ideal customers and drive real results.',
    features: [
      'Campaign strategy & setup',
      'Audience targeting',
      'Ad creative design',
      'A/B testing',
      'Budget optimization',
      'Performance reporting'
    ],
    platforms: ['Facebook Ads', 'Instagram Ads', 'Google Ads', 'TikTok Ads'],
    pricing: [
      { tier: 'Campaign Setup', price: 150, posts: 'One-time setup', platforms: 'Strategy + Creative' },
      { tier: 'Monthly Management', price: 100, posts: 'Ongoing optimization', platforms: '+ Monthly reports' },
      { tier: 'Full Service', price: 250, posts: 'Setup + Management', platforms: 'Complete solution' }
    ],
    cta: 'Launch My Ad Campaign'
  },
  brand_strategy: {
    id: 'brand_strategy',
    name: 'Brand Strategy',
    tagline: 'Logo, identity & brand refresh',
    icon: PenTool,
    color: 'from-indigo-500 to-purple-500',
    description: 'Build a brand that stands out. From logo design to complete brand identity systems, we help you look professional and memorable.',
    features: [
      'Logo design',
      'Brand color palette',
      'Typography selection',
      'Brand guidelines',
      'Social media templates',
      'Business card design'
    ],
    platforms: ['Print', 'Digital', 'Social Media'],
    pricing: [
      { tier: 'Logo Package', price: 150, posts: 'Logo + variations', platforms: 'Basic guidelines' },
      { tier: 'Brand Refresh', price: 300, posts: 'Full identity update', platforms: 'Complete guidelines' },
      { tier: 'Brand System', price: 500, posts: 'Complete brand kit', platforms: '+ Templates + Assets' }
    ],
    cta: 'Build My Brand'
  },
  video_production: {
    id: 'video_production',
    name: 'Video Production',
    tagline: 'Reels, stories & professional video content',
    icon: Video,
    color: 'from-pink-500 to-rose-500',
    description: 'Video content that captures attention. From quick Reels to professional brand videos, we make your business shine.',
    features: [
      'Reels & TikToks',
      'Story content',
      'Brand videos',
      'Product showcases',
      'Testimonial videos',
      'Event coverage'
    ],
    platforms: ['Instagram', 'TikTok', 'YouTube', 'Facebook'],
    pricing: [
      { tier: 'Reels Package', price: 100, posts: '4 videos/month', platforms: 'Edited & optimized' },
      { tier: 'Content Day', price: 350, posts: 'Full day shoot', platforms: '10+ videos' },
      { tier: 'Brand Video', price: 500, posts: 'Professional production', platforms: 'Full production' }
    ],
    cta: 'Create My Videos'
  },
  analytics_reporting: {
    id: 'analytics_reporting',
    name: 'Analytics & Reporting',
    tagline: 'Track growth and optimize performance',
    icon: BarChart3,
    color: 'from-teal-500 to-cyan-500',
    description: 'Know exactly what\'s working. Get detailed reports on your social media performance, website traffic, and business growth.',
    features: [
      'Monthly performance reports',
      'Engagement analytics',
      'Growth tracking',
      'Competitor benchmarking',
      'ROI analysis',
      'Actionable recommendations'
    ],
    platforms: ['All Platforms', 'Website', 'Ads'],
    pricing: [
      { tier: 'Basic Reports', price: 0, posts: 'Included with plans', platforms: 'Monthly summary' },
      { tier: 'Advanced Analytics', price: 75, posts: 'Deep dive analysis', platforms: '+ Competitor tracking' },
      { tier: 'Strategy Session', price: 75, posts: '1-hour consultation', platforms: '+ Action plan' }
    ],
    cta: 'Get My Analytics'
  }
};

export default function ServicesPage() {
  const navigate = useNavigate();
  const { serviceId } = useParams();
  const [searchParams] = useSearchParams();
  const { isAuthenticated, user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [services, setServices] = useState([]);
  const [tiers, setTiers] = useState({});
  const [servicesPageContent, setServicesPageContent] = useState(DEFAULT_SERVICES_PAGE_CONTENT);
  
  // Fetch rate card on mount
  useEffect(() => {
    loadRateCard();
  }, []);

  const loadRateCard = async () => {
    try {
      let normalizedContent = DEFAULT_SERVICES_PAGE_CONTENT;
      const previewMode = searchParams.get('preview') === 'draft';
      const token = localStorage.getItem('swave_token');
      try {
        const contentRes = previewMode && token
          ? await axios.get(`${API_URL}/admin/public-site/services`, { headers: { Authorization: `Bearer ${token}` } })
          : await axios.get(`${API_URL}/public-site/services`);
        normalizedContent = normalizeServicesPageContent(previewMode && token ? contentRes.data.draft : contentRes.data.content);
        setServicesPageContent(normalizedContent);
        setPageMeta(normalizedContent.seo);
      } catch (contentError) {
        console.error('Failed to load managed services content:', contentError);
        try {
          const fallbackRes = await axios.get(`${API_URL}/public-site/services`);
          normalizedContent = normalizeServicesPageContent(fallbackRes.data.content);
          setServicesPageContent(normalizedContent);
          setPageMeta(normalizedContent.seo);
        } catch (fallbackError) {
          console.error('Failed to load fallback services content:', fallbackError);
          setServicesPageContent(DEFAULT_SERVICES_PAGE_CONTENT);
          setPageMeta(DEFAULT_SERVICES_PAGE_CONTENT.seo);
        }
      }

      const res = await axios.get(`${API_URL}/rate-card/`);
      const rateCard = res.data;
      
      // Convert services array to map for easier lookup
      const servicesMap = {};
      const overrideMap = Object.fromEntries((normalizedContent.service_overrides || DEFAULT_SERVICES_PAGE_CONTENT.service_overrides).map((item) => [item.id, item]));
      (rateCard.services || []).forEach(svc => {
        if (svc.active !== false) {
          const iconData = SERVICE_ICONS[svc.id] || SERVICE_ICONS[svc.category] || { icon: Star, color: 'from-gray-500 to-gray-400' };
          // Merge with SERVICES_DATA for features/platforms/pricing if not present
          const staticData = SERVICES_DATA[svc.id] || {};
          const override = overrideMap[svc.id] || {};
          servicesMap[svc.id] = {
            ...staticData,
            ...svc,
            icon: iconData.icon,
            color: iconData.color,
            name: override.title || svc.service_name || svc.name || staticData.name,
            tagline: override.tagline || svc.description || staticData.tagline,
            description: override.description || svc.description || staticData.description,
            cta: override.cta_label || staticData.cta || `Get ${svc.service_name || svc.name}`,
            features: svc.features || staticData.features || [],
            platforms: svc.platforms || staticData.platforms || [],
            pricing: svc.pricing || staticData.pricing || [],
            hero_image: override.hero_image || null,
          };
        }
      });
      
      setServices(Object.values(servicesMap));
      setTiers(rateCard.tiers || {});
    } catch (error) {
      console.error('Failed to load rate card:', error);
      // Use fallback
      setServices(Object.values(FALLBACK_SERVICES));
    } finally {
      setLoading(false);
    }
  };

  // Get active service from URL or default to first
  const activeServiceId = serviceId || searchParams.get('service') || 'social_management';
  const service = services.find(s => s.id === activeServiceId) || services[0] || FALLBACK_SERVICES.social_management;
  
  const currentIndex = services.findIndex(s => s.id === service?.id);

  const handleDashboardClick = () => {
    if (user?.role === 'admin') {
      navigate('/admin');
    } else {
      navigate('/app/dashboard');
    }
  };

  const navigateToService = (id) => {
    navigate(`/services/${id}`);
  };

  const goToManagedDestination = (destination) => {
    if (!destination) return;
    if (destination === 'proposal_modal') return;
    if (destination.startsWith('http')) {
      window.open(destination, '_blank', 'noopener,noreferrer');
      return;
    }
    if (destination.startsWith('/#')) {
      window.location.href = destination;
      return;
    }
    navigate(destination);
  };

  const nextService = () => {
    const nextIndex = (currentIndex + 1) % services.length;
    navigateToService(services[nextIndex]?.id);
  };

  const prevService = () => {
    const prevIndex = (currentIndex - 1 + services.length) % services.length;
    navigateToService(services[prevIndex]?.id);
  };

  // Build pricing display from tier data
  const getPricing = () => {
    return Object.entries(tiers).map(([id, tier]) => ({
      tier: tier.name,
      price: tier.monthly_cost,
      posts: tier.limits?.posts_per_month === -1 ? 'Unlimited' : `${tier.limits?.posts_per_month || 0} posts/mo`,
      platforms: `${tier.limits?.platforms === -1 ? 'All' : tier.limits?.platforms || 0} platforms`
    }));
  };

  const detailHeadline = servicesPageContent.detail_defaults.final_cta_headline.replace('{service_name}', service?.name || 'this service');
  const detailImageUrl = resolveManagedAsset(service?.hero_image);

  useEffect(() => {
    if (!service) return;
    const pageTitle = serviceId
      ? (servicesPageContent.seo.detail_title_template || '{service_name} | SWAVE').replace('{service_name}', service.name)
      : servicesPageContent.seo.page_title;
    const metaDescription = serviceId
      ? (servicesPageContent.seo.detail_description_template || 'Explore how SWAVE delivers {service_name} for growth-focused businesses.').replace('{service_name}', service.name)
      : servicesPageContent.seo.meta_description;

    setPageMeta({
      ...servicesPageContent.seo,
      page_title: pageTitle,
      meta_description: metaDescription,
      og_title: serviceId ? pageTitle : servicesPageContent.seo.og_title,
      og_description: serviceId ? metaDescription : servicesPageContent.seo.og_description,
    });
  }, [service, serviceId, servicesPageContent]);

  if (loading) {
    return (
      <div className="min-h-screen bg-swave-bg flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-swave-primary" />
      </div>
    );
  }

  // Get icon component
  const ServiceIcon = service?.icon || Star;

  return (
    <div className="min-h-screen bg-gradient-to-b from-swave-bg to-swave-bg-deep">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 glass-card rounded-none border-b border-swave-border/30">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="hex-soft w-9 h-9 bg-gradient-to-br from-swave-primary to-swave-primary-blue flex items-center justify-center transition-all group-hover:shadow-glow-purple">
              <AppLogo className="h-6 w-6 object-contain" />
            </div>
            <span className="font-outfit font-bold text-xl gradient-text-primary">SWAVE</span>
          </Link>
          
          <nav className="hidden md:flex items-center gap-6">
            {servicesPageContent.header.nav_items.filter((item) => item.visible !== false).map((item) => (
              <button key={item.id} onClick={() => goToManagedDestination(item.target)} className={`transition-colors text-sm ${item.id === 'services' ? 'text-white font-medium' : 'text-swave-text-body hover:text-white'}`}>
                {item.label}
              </button>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <Button onClick={handleDashboardClick} className="btn-cta text-sm py-2 px-5">
                Dashboard
              </Button>
            ) : (
              <>
                <Button variant="ghost" onClick={() => goToManagedDestination(servicesPageContent.header.login_cta.destination)} className="text-swave-text-body hover:text-white text-sm">
                  {servicesPageContent.header.login_cta.label}
                </Button>
                <Button onClick={() => goToManagedDestination(servicesPageContent.header.primary_cta.destination)} className="btn-cta text-sm py-2 px-5">
                  {servicesPageContent.header.primary_cta.label}
                </Button>
              </>
            )}
          </div>

          <button className="md:hidden text-white" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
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
                {servicesPageContent.header.nav_items.filter((item) => item.visible !== false).map((item) => (
                  <button key={item.id} onClick={() => { goToManagedDestination(item.target); setMobileMenuOpen(false); }} className="py-2 text-left text-swave-text-body">{item.label}</button>
                ))}
                {isAuthenticated ? (
                  <Button onClick={() => { handleDashboardClick(); setMobileMenuOpen(false); }} className="btn-cta">
                    Dashboard
                  </Button>
                ) : (
                  <>
                    <Button onClick={() => { goToManagedDestination(servicesPageContent.header.primary_cta.destination); setMobileMenuOpen(false); }} className="btn-cta">
                      {servicesPageContent.header.primary_cta.label}
                    </Button>
                    <Button variant="outline" onClick={() => { goToManagedDestination(servicesPageContent.header.login_cta.destination); setMobileMenuOpen(false); }} className="btn-secondary">
                      {servicesPageContent.header.login_cta.label}
                    </Button>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Service Detail Content */}
      <main className="pt-20 pb-16">
        {/* Service Header */}
        <section className="py-12 md:py-20 px-4 relative">
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-swave-primary/10 rounded-full blur-3xl" />
          </div>

          <div className="max-w-5xl mx-auto relative z-10">
            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-sm text-swave-text-muted mb-6">
              <Link to="/" className="hover:text-white transition-colors">{servicesPageContent.detail_defaults.breadcrumb_home_label}</Link>
              <ChevronRight className="w-4 h-4" />
              <Link to="/services" className="hover:text-white transition-colors">{servicesPageContent.detail_defaults.breadcrumb_services_label}</Link>
              <ChevronRight className="w-4 h-4" />
              <span className="text-white">{service.name}</span>
            </div>

            <motion.div
              initial="hidden"
              animate="visible"
              variants={fadeInUp}
              className="text-center md:text-left"
            >
              <div className={`hex-soft w-20 h-20 bg-gradient-to-br ${service?.color || 'from-purple-500 to-pink-500'} flex items-center justify-center mb-6 mx-auto md:mx-0`}>
                <ServiceIcon className="w-10 h-10 text-white" />
              </div>
              {detailImageUrl && (
                <div className="mb-6 overflow-hidden rounded-[28px] border border-white/10 bg-white/5 max-w-2xl" data-testid="service-detail-hero-image">
                  <img src={detailImageUrl} alt={service?.hero_image?.alt || service?.name} className="h-56 w-full object-cover" />
                </div>
              )}
              
              <h1 className="font-outfit text-4xl md:text-5xl font-bold mb-4">
                {service?.name}
              </h1>
              <p className="text-xl text-swave-text-body mb-6 max-w-2xl">
                {service?.tagline || service?.description}
              </p>
              <p className="text-base text-swave-text-body/80 mb-6 max-w-2xl">{service?.description}</p>
              
              <div className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start">
                <Button 
                  onClick={() => goToManagedDestination(servicesPageContent.detail_defaults.primary_cta.destination)}
                  className="btn-cta text-base"
                >
                  {service?.cta || 'Get Started'}
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
                {servicesPageContent.list_page.secondary_cta.destination === 'proposal_modal' || servicesPageContent.detail_defaults.secondary_cta.destination === 'proposal_modal' ? (
                  <RequestProposalButton variant="outline" className="btn-secondary text-base">
                    <Phone className="mr-2 h-5 w-5" />
                    {servicesPageContent.list_page.secondary_cta.label}
                  </RequestProposalButton>
                ) : (
                  <Button variant="outline" onClick={() => goToManagedDestination(servicesPageContent.list_page.secondary_cta.destination)} className="btn-secondary text-base">
                    <Phone className="mr-2 h-5 w-5" />
                    {servicesPageContent.list_page.secondary_cta.label}
                  </Button>
                )}
              </div>
            </motion.div>
          </div>
        </section>

        {/* Features & Pricing */}
        <section className="py-12 px-4 bg-swave-surface/30">
          <div className="max-w-5xl mx-auto">
            <div className="grid md:grid-cols-2 gap-8">
              {/* Features */}
              <motion.div
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="glass-card p-6"
              >
                <h2 className="font-outfit text-2xl font-bold mb-6">{servicesPageContent.detail_defaults.features_heading}</h2>
                <ul className="space-y-3">
                  {(service?.features || []).map((feature, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-swave-success flex-shrink-0 mt-0.5" />
                      <span className="text-swave-text-body">{feature}</span>
                    </li>
                  ))}
                </ul>
                
                {/* Platforms */}
                <div className="mt-6 pt-6 border-t border-swave-border/30">
                  <h3 className="text-sm font-medium text-swave-text-muted mb-3">{servicesPageContent.detail_defaults.platforms_label}</h3>
                  <div className="flex flex-wrap gap-2">
                    {(service?.platforms || []).map((platform, i) => (
                      <span key={i} className="text-xs px-3 py-1 rounded-full bg-swave-primary/10 text-swave-primary">
                        {platform}
                      </span>
                    ))}
                  </div>
                </div>
              </motion.div>

              {/* Pricing */}
              <motion.div
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                className="glass-card p-6"
              >
                <h2 className="font-outfit text-2xl font-bold mb-6">{servicesPageContent.detail_defaults.pricing_heading}</h2>
                <div className="space-y-4">
                  {(service?.pricing || []).map((tier, i) => (
                    <div 
                      key={i} 
                      className={`p-4 rounded-lg border transition-all cursor-pointer hover:border-swave-primary/50 ${
                        i === 1 ? 'border-swave-primary/30 bg-swave-primary/5' : 'border-swave-border/30'
                      }`}
                      onClick={() => navigate('/assessment')}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-outfit font-semibold">{tier.tier}</h3>
                        <span className="text-xl font-bold gradient-text-primary">
                          EC${tier.price}{tier.price > 0 && <span className="text-sm text-swave-text-muted">/mo</span>}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-swave-text-muted">
                        <span>{tier.posts}</span>
                        <span>•</span>
                        <span>{tier.platforms}</span>
                      </div>
                    </div>
                  ))}
                </div>
                
                <p className="text-xs text-swave-text-muted mt-4">
                  {servicesPageContent.list_page.pricing_note}
                </p>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Navigation to Other Services */}
        <section className="py-12 px-4">
          <div className="max-w-5xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-outfit text-xl font-bold">{servicesPageContent.list_page.explore_heading}</h2>
              <div className="flex gap-2">
                <button onClick={prevService} className="p-2 rounded-full glass-card hover:border-swave-primary/30 transition-all">
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button onClick={nextService} className="p-2 rounded-full glass-card hover:border-swave-primary/30 transition-all">
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {services.filter(s => s.id !== service.id).slice(0, 4).map((s) => (
                <motion.div
                  key={s.id}
                  whileHover={{ scale: 1.02 }}
                  className="glass-card p-4 cursor-pointer hover:border-swave-primary/30 transition-all"
                  onClick={() => navigateToService(s.id)}
                >
                  <div className={`hex-soft w-10 h-10 bg-gradient-to-br ${s.color} flex items-center justify-center mb-3`}>
                    <s.icon className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="font-outfit font-semibold text-sm mb-1">{s.name}</h3>
                  <p className="text-xs text-swave-text-muted line-clamp-2">{s.tagline}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-12 px-4">
          <div className="max-w-4xl mx-auto">
            <div className="card-gradient-border p-8 text-center relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-swave-primary/10 to-swave-cta/10 pointer-events-none" />
              <div className="relative z-10">
                <h2 className="font-outfit text-2xl md:text-3xl font-bold mb-4">
                  {detailHeadline}
                </h2>
                <p className="text-swave-text-body mb-6">
                  {servicesPageContent.detail_defaults.final_cta_subheadline}
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Button onClick={() => goToManagedDestination(servicesPageContent.detail_defaults.primary_cta.destination)} className="btn-cta text-lg px-8 py-4">
                    {servicesPageContent.detail_defaults.primary_cta.label}
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                  {servicesPageContent.detail_defaults.secondary_cta.destination === 'proposal_modal' ? (
                    <RequestProposalButton 
                      variant="outline"
                      size="lg"
                      className="border-swave-border hover:border-swave-primary/50 text-lg px-8 py-4"
                    >
                      {servicesPageContent.detail_defaults.secondary_cta.label}
                    </RequestProposalButton>
                  ) : (
                    <Button variant="outline" size="lg" onClick={() => goToManagedDestination(servicesPageContent.detail_defaults.secondary_cta.destination)} className="border-swave-border hover:border-swave-primary/50 text-lg px-8 py-4">
                      {servicesPageContent.detail_defaults.secondary_cta.label}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Simple Footer */}
      <footer className="py-8 border-t border-swave-border/30 bg-swave-surface/30">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="hex-soft w-8 h-8 bg-gradient-to-br from-swave-primary to-swave-primary-blue flex items-center justify-center">
                <AppLogo className="h-5 w-5 object-contain" />
              </div>
              <span className="font-outfit font-bold gradient-text-primary">SWAVE</span>
            </div>
            <p className="text-sm text-swave-text-muted">{servicesPageContent.footer.copyright}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
