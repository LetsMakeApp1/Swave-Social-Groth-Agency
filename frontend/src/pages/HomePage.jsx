import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  ChevronRight, 
  Zap, 
  BarChart3, 
  Users, 
  Target,
  Scissors,
  Dumbbell,
  Key,
  TrendingUp,
  CheckCircle2,
  ArrowRight,
  Play
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { useAuth } from '../context/AuthContext';

const SWAVE_LOGO = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg";

const fadeInUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6 } }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.15 } }
};

export default function HomePage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [isHovering, setIsHovering] = useState(false);

  const industries = [
    { icon: Scissors, title: "Hair & Beauty", desc: "More bookings. Fewer no-shows. Repeat clients." },
    { icon: Dumbbell, title: "Fitness & Wellness", desc: "Fill your schedule. Keep people coming back." },
    { icon: Key, title: "Rentals & Services", desc: "Automate bookings, payments & reminders." },
    { icon: TrendingUp, title: "Growing Brands", desc: "One dashboard for marketing, customers & analytics." }
  ];

  const features = [
    { icon: Zap, title: "Automated Insights", desc: "AI-driven analytics" },
    { icon: BarChart3, title: "Sales & Marketing Tools", desc: "Boost your pipeline" },
    { icon: Users, title: "Team Collaboration", desc: "Align your team" },
    { icon: Target, title: "Performance Tracking", desc: "Track key metrics" }
  ];

  const steps = [
    { num: "01", title: "Analyze", desc: "Gain deep insights" },
    { num: "02", title: "Plan", desc: "Strategize your actions" },
    { num: "03", title: "Execute", desc: "Implement strategies" },
    { num: "04", title: "Optimize", desc: "Refine and scale" }
  ];

  return (
    <div className="min-h-screen bg-swave-bg">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 glass">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3" data-testid="logo-link">
            <img src={SWAVE_LOGO} alt="SWAVE" className="h-10 w-10 object-contain" />
            <span className="font-outfit font-bold text-2xl text-white">SWAVE</span>
          </Link>
          <nav className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-swave-text-muted hover:text-white transition-colors">Features</a>
            <a href="#how-it-works" className="text-swave-text-muted hover:text-white transition-colors">How It Works</a>
            <a href="#industries" className="text-swave-text-muted hover:text-white transition-colors">Industries</a>
          </nav>
          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <Button 
                onClick={() => navigate('/dashboard')}
                className="bg-swave-secondary hover:bg-swave-secondary-glow rounded-full px-6"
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
                  onClick={() => navigate('/quiz')}
                  className="bg-swave-secondary hover:bg-swave-secondary-glow rounded-full px-6 shadow-glow-orange"
                  data-testid="get-started-btn"
                >
                  Get Started
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center pt-20 hex-grid overflow-hidden">
        {/* Background effects */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-swave-primary/20 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-swave-secondary/20 rounded-full blur-3xl" />
        
        <div className="max-w-7xl mx-auto px-6 py-24 grid md:grid-cols-2 gap-12 items-center relative z-10">
          <motion.div 
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
            className="space-y-8"
          >
            <motion.h1 
              variants={fadeInUp}
              className="font-outfit text-5xl md:text-7xl font-bold tracking-tight leading-tight"
            >
              Turn your business into a{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-swave-primary to-swave-secondary">
                booking & growth machine
              </span>
            </motion.h1>
            
            <motion.p 
              variants={fadeInUp}
              className="text-xl text-swave-text-muted leading-relaxed max-w-lg"
            >
              Websites. Social. Apps. Automation. All managed inside one simple growth system.
            </motion.p>
            
            <motion.div variants={fadeInUp} className="flex flex-wrap gap-4">
              <Button 
                onClick={() => navigate('/quiz')}
                className="bg-swave-secondary hover:bg-swave-secondary-glow text-white rounded-full px-8 py-6 text-lg font-semibold shadow-glow-orange hover:shadow-glow-orange-lg transition-all hover:scale-105"
                data-testid="hero-cta-btn"
              >
                Get My Free Growth Plan
                <ChevronRight className="ml-2 h-5 w-5" />
              </Button>
              <Button 
                variant="outline"
                className="border-swave-primary text-swave-primary hover:bg-swave-primary/10 rounded-full px-8 py-6 text-lg font-medium"
                data-testid="how-it-works-btn"
              >
                <Play className="mr-2 h-5 w-5" />
                See How It Works
              </Button>
            </motion.div>
          </motion.div>

          {/* Dashboard Preview */}
          <motion.div 
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="relative"
          >
            <div className="relative bg-swave-surface rounded-2xl border border-swave-border p-4 shadow-glow-purple">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-3 h-3 rounded-full bg-red-500" />
                <div className="w-3 h-3 rounded-full bg-yellow-500" />
                <div className="w-3 h-3 rounded-full bg-green-500" />
                <span className="ml-4 text-swave-text-muted text-sm">Dashboard</span>
              </div>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="bg-swave-bg rounded-lg p-4">
                  <p className="text-swave-text-muted text-sm">Revenue</p>
                  <p className="text-2xl font-bold text-swave-secondary">$8,320</p>
                </div>
                <div className="bg-swave-bg rounded-lg p-4">
                  <p className="text-swave-text-muted text-sm">Leads</p>
                  <p className="text-2xl font-bold text-swave-primary">1,245</p>
                </div>
              </div>
              <div className="bg-swave-bg rounded-lg p-4 h-32 flex items-end gap-2">
                {[40, 65, 45, 80, 55, 90, 70].map((h, i) => (
                  <div 
                    key={i} 
                    className="flex-1 bg-gradient-to-t from-swave-primary to-swave-secondary rounded-t"
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
            </div>
            <div className="absolute -z-10 inset-0 bg-gradient-to-r from-swave-primary/30 to-swave-secondary/30 blur-3xl" />
          </motion.div>
        </div>
      </section>

      {/* Pain Points Section */}
      <section className="py-24 relative">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeInUp}
            className="text-center mb-16"
          >
            <h2 className="font-outfit text-4xl md:text-5xl font-bold mb-6">
              You Don't Need More Marketing — You Need a <span className="text-swave-primary">System</span>
            </h2>
            <p className="text-xl text-swave-text-muted max-w-2xl mx-auto">
              Most small businesses are juggling Instagram, WhatsApp, a website, manual bookings, no data, and no follow-ups. 
              SWAVE replaces all of that with one connected growth engine.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 bg-swave-surface/50">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeInUp}
            className="text-center mb-16"
          >
            <h2 className="font-outfit text-4xl md:text-5xl font-bold mb-6">
              Powerful Features to Drive Success
            </h2>
          </motion.div>

          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="grid md:grid-cols-4 gap-6"
          >
            {features.map((feature, i) => (
              <motion.div 
                key={i}
                variants={fadeInUp}
                className="card-swave p-6 text-center group cursor-pointer"
              >
                <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-swave-primary/10 flex items-center justify-center group-hover:bg-swave-primary/20 transition-colors">
                  <feature.icon className="w-8 h-8 text-swave-primary" strokeWidth={1.5} />
                </div>
                <h3 className="font-outfit text-xl font-semibold mb-2">{feature.title}</h3>
                <p className="text-swave-text-muted">{feature.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeInUp}
            className="text-center mb-16"
          >
            <h2 className="font-outfit text-4xl md:text-5xl font-bold mb-6">
              Streamline Your Growth Journey
            </h2>
          </motion.div>

          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="grid md:grid-cols-4 gap-8"
          >
            {steps.map((step, i) => (
              <motion.div 
                key={i}
                variants={fadeInUp}
                className="relative"
              >
                <div className="tracing-border rounded-2xl p-6 h-full">
                  <span className="font-mono text-swave-secondary text-sm">{step.num}</span>
                  <h3 className="font-outfit text-2xl font-bold mt-2 mb-2">{step.title}</h3>
                  <p className="text-swave-text-muted">{step.desc}</p>
                </div>
                {i < steps.length - 1 && (
                  <ArrowRight className="hidden md:block absolute top-1/2 -right-4 transform -translate-y-1/2 text-swave-secondary w-6 h-6" />
                )}
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Value Props Section */}
      <section className="py-16 border-y border-swave-border">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="grid md:grid-cols-3 gap-8 text-center"
          >
            <motion.div variants={fadeInUp}>
              <p className="font-outfit text-4xl font-bold text-swave-primary">All-in-One</p>
              <p className="text-swave-text-muted mt-2">Website, App, Social & Analytics</p>
            </motion.div>
            <motion.div variants={fadeInUp}>
              <p className="font-outfit text-4xl font-bold text-swave-secondary">Done-For-You</p>
              <p className="text-swave-text-muted mt-2">We Build, Manage & Optimize</p>
            </motion.div>
            <motion.div variants={fadeInUp}>
              <p className="font-outfit text-4xl font-bold text-white">Predictable</p>
              <p className="text-swave-text-muted mt-2">Clear Pricing, No Surprises</p>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Industries Section */}
      <section id="industries" className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeInUp}
            className="text-center mb-16"
          >
            <h2 className="font-outfit text-4xl md:text-5xl font-bold mb-6">
              Who SWAVE Is Built For
            </h2>
            <p className="text-xl text-swave-text-muted">No matter your size — SWAVE grows with you.</p>
          </motion.div>

          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="grid md:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {industries.map((industry, i) => (
              <motion.div 
                key={i}
                variants={fadeInUp}
                className="card-swave p-8 group cursor-pointer"
              >
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-swave-primary to-swave-secondary flex items-center justify-center mb-6">
                  <industry.icon className="w-7 h-7 text-white" strokeWidth={1.5} />
                </div>
                <h3 className="font-outfit text-xl font-semibold mb-3">{industry.title}</h3>
                <p className="text-swave-text-muted">{industry.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* What You Get */}
      <section className="py-24 bg-swave-surface/50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <motion.div 
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={staggerContainer}
            >
              <motion.h2 
                variants={fadeInUp}
                className="font-outfit text-4xl md:text-5xl font-bold mb-8"
              >
                What You Get with SWAVE
              </motion.h2>
              <motion.div variants={staggerContainer} className="space-y-4">
                {[
                  "A professional website",
                  "Access to the SWAVE Growth App",
                  "Customer & booking management",
                  "Marketing & content systems",
                  "Performance tracking",
                  "Ongoing support & optimization"
                ].map((item, i) => (
                  <motion.div 
                    key={i}
                    variants={fadeInUp}
                    className="flex items-center gap-4"
                  >
                    <CheckCircle2 className="w-6 h-6 text-swave-success flex-shrink-0" />
                    <span className="text-lg">{item}</span>
                  </motion.div>
                ))}
              </motion.div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="relative"
            >
              <div className="card-swave p-8">
                <p className="text-swave-text-muted mb-4">Because it's easier to grow when:</p>
                <ul className="space-y-3">
                  <li className="flex items-start gap-3">
                    <ArrowRight className="w-5 h-5 text-swave-secondary mt-1 flex-shrink-0" />
                    <span>Your website talks to your social</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <ArrowRight className="w-5 h-5 text-swave-secondary mt-1 flex-shrink-0" />
                    <span>Your social feeds your app</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <ArrowRight className="w-5 h-5 text-swave-secondary mt-1 flex-shrink-0" />
                    <span>Your app tracks your customers</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <ArrowRight className="w-5 h-5 text-swave-secondary mt-1 flex-shrink-0" />
                    <span>Your data shows what's working</span>
                  </li>
                </ul>
                <p className="mt-6 text-xl font-semibold text-swave-primary">No more guessing. No more chaos. Just growth.</p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-swave-primary/10 to-swave-secondary/10" />
        <div className="max-w-4xl mx-auto px-6 text-center relative z-10">
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
          >
            <motion.h2 
              variants={fadeInUp}
              className="font-outfit text-4xl md:text-5xl font-bold mb-6"
            >
              Ready to See What Your Business Needs?
            </motion.h2>
            <motion.p 
              variants={fadeInUp}
              className="text-xl text-swave-text-muted mb-8 max-w-2xl mx-auto"
            >
              Answer a few questions and SWAVE will analyze your current setup, recommend the right system, 
              and show you an estimated investment.
            </motion.p>
            <motion.div variants={fadeInUp}>
              <Button 
                onClick={() => navigate('/quiz')}
                onMouseEnter={() => setIsHovering(true)}
                onMouseLeave={() => setIsHovering(false)}
                className="bg-swave-secondary hover:bg-swave-secondary-glow text-white rounded-full px-10 py-7 text-xl font-semibold shadow-glow-orange hover:shadow-glow-orange-lg transition-all hover:scale-105"
                data-testid="final-cta-btn"
              >
                Get My Free Growth Plan
                <ChevronRight className={`ml-2 h-6 w-6 transition-transform ${isHovering ? 'translate-x-1' : ''}`} />
              </Button>
              <p className="mt-4 text-swave-text-muted">Takes about 60 seconds</p>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-swave-border">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <img src={SWAVE_LOGO} alt="SWAVE" className="h-8 w-8 object-contain" />
              <span className="font-outfit font-bold text-xl text-white">SWAVE</span>
              <span className="text-swave-text-muted ml-2">Online Growth Agency</span>
            </div>
            <div className="flex items-center gap-6">
              {isAuthenticated ? (
                <Link 
                  to="/dashboard" 
                  className="text-swave-text-muted hover:text-white transition-colors"
                  data-testid="footer-dashboard-link"
                >
                  Dashboard
                </Link>
              ) : (
                <Link 
                  to="/login" 
                  className="text-swave-text-muted hover:text-white transition-colors"
                  data-testid="footer-login-link"
                >
                  Login to SWAVE
                </Link>
              )}
            </div>
          </div>
          <div className="mt-8 text-center text-swave-text-muted text-sm">
            &copy; {new Date().getFullYear()} SWAVE. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
