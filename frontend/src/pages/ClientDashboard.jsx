import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  LayoutDashboard, TrendingUp, TrendingDown, FileText, CreditCard, 
  MessageSquare, Settings, LogOut, Menu, X, ChevronRight, Loader2,
  CheckCircle2, Clock, AlertCircle, Bell, Zap, BarChart3, Target,
  ArrowUpRight, Eye, ThumbsUp, ThumbsDown, Send, Upload, Calendar,
  DollarSign, Star, Users, Globe, Smartphone, Share2, Instagram,
  Facebook, Twitter, Music, Plus, ExternalLink, Sparkles, Award,
  PieChart, Activity, RefreshCw, Download, Filter, Search, Heart,
  MessageCircle, Bookmark, Play, Image, MoreHorizontal, Wifi, WifiOff,
  Hexagon, User, Sun, Moon, HelpCircle
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Progress } from '../components/ui/progress';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Badge } from '../components/ui/badge';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import useWebSocket from '../hooks/useWebSocket';
import { toast } from 'sonner';
import axios from 'axios';

// Import extracted components
import { PostPreviewModal, SupportSection, BillingSection, ContentCalendar, ProfileSettings, CockpitSection, ContentSection, OnboardingWizard, GrowthHub, ClientOnboardingForm } from '../components/client';
import ProjectsSection from '../components/client/ProjectsSection';
import { API_URL, navItems, tierConfig, platformConfig } from '../components/client/constants';
import AppLogo from '../components/AppLogo';
import NotificationCenter from '../components/shared/NotificationCenter';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user, token, logout, isAuthenticated, loading: authLoading } = useAuth();
  const { theme, toggleTheme, isDark } = useTheme();
  const [activeTab, setActiveTab] = useState('hub');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // Onboarding wizard state (quick tour)
  const [showOnboarding, setShowOnboarding] = useState(false);
  // Full onboarding form state (credentials & details collection)
  const [showOnboardingForm, setShowOnboardingForm] = useState(false);
  const [onboardingStatus, setOnboardingStatus] = useState(null);
  
  // Data states
  const [profile, setProfile] = useState(null);
  const [tierUsage, setTierUsage] = useState(null);
  const [contentPosts, setContentPosts] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [growthPlan, setGrowthPlan] = useState(null);
  const [allGrowthPlans, setAllGrowthPlans] = useState([]);
  
  // UI states
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileSettings, setShowProfileSettings] = useState(false);
  const [previewPost, setPreviewPost] = useState(null);
  const [showFeedbackForm, setShowFeedbackForm] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [supportForm, setSupportForm] = useState({ subject: '', message: '' });
  const [sendingMessage, setSendingMessage] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [payingInvoiceId, setPayingInvoiceId] = useState(null);
  const [selectedPostIds, setSelectedPostIds] = useState([]); // For bulk approve
  const [bulkApproving, setBulkApproving] = useState(false); // Bulk approve loading state
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [requestingUpgrade, setRequestingUpgrade] = useState(false);
  
  const notificationsRef = useRef(null);
  
  // WebSocket for real-time updates
  const { isConnected: wsConnected, lastMessage: wsMessage, connectionStatus } = useWebSocket(token);
  
  // Handle WebSocket messages for real-time notifications
  useEffect(() => {
    if (wsMessage) {
      switch (wsMessage.type) {
        case 'connected':
          console.log('WebSocket connected:', wsMessage.message);
          break;
        case 'new_content':
          // New content ready for approval
          toast.info('New content ready for your review!', {
            description: wsMessage.data?.title || 'Your SWAVE team has created new content',
            action: {
              label: 'View',
              onClick: () => setActiveTab('content')
            }
          });
          loadAllData(); // Refresh data
          break;
        case 'approval_update':
          // Content status changed
          toast.success('Content status updated', {
            description: wsMessage.data?.message || 'Your content has been updated'
          });
          loadAllData();
          break;
        case 'invoice_created':
          // New invoice
          toast.info('New invoice available', {
            description: `Invoice for ${wsMessage.data?.amount || 'your services'} is ready`,
            action: {
              label: 'View',
              onClick: () => setActiveTab('billing')
            }
          });
          loadAllData();
          break;
        case 'notification':
          // General notification
          setNotifications(prev => [
            {
              id: Date.now(),
              type: wsMessage.data?.type || 'system',
              title: wsMessage.data?.title || 'Notification',
              message: wsMessage.data?.message || '',
              timestamp: wsMessage.timestamp
            },
            ...prev.slice(0, 19) // Keep last 20 notifications
          ]);
          toast.info(wsMessage.data?.title || 'Notification', {
            description: wsMessage.data?.message
          });
          break;
        default:
          console.log('Unknown WebSocket message type:', wsMessage.type);
      }
    }
  }, [wsMessage]);

  // Auth redirect
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login');
      return;
    }
    if (!authLoading && isAuthenticated && user?.role === 'admin') {
      navigate('/admin');
      return;
    }
  }, [isAuthenticated, authLoading, navigate, user]);

  // Handle payment success/cancelled from URL params - wait for auth to be ready
  useEffect(() => {
    // Only run when auth is ready (not loading and authenticated)
    if (authLoading || !isAuthenticated || !token) return;
    
    const params = new URLSearchParams(window.location.search);
    const payment = params.get('payment');
    const invoiceId = params.get('invoice');
    
    if (payment === 'success' && invoiceId) {
      // Verify payment with backend and update invoice status
      const verifyPayment = async () => {
        try {
          console.log('Verifying payment for invoice:', invoiceId);
          const response = await axios.post(`${API_URL}/payments/verify-payment`, { invoice_id: invoiceId });
          console.log('Payment verification response:', response.data);
          
          if (response.data?.status === 'paid') {
            toast.success('Payment Successful! 🎉', {
              description: 'Thank you for your payment. Your invoice has been marked as paid.',
              duration: 5000
            });
          } else {
            toast.success('Payment Received!', {
              description: 'Your payment is being processed.',
              duration: 5000
            });
          }
        } catch (error) {
          console.error('Payment verification error:', error);
          toast.success('Payment Received!', {
            description: 'Your payment is being processed.',
            duration: 5000
          });
        }
        // Refresh invoices data
        loadAllData();
        // Clear the URL params
        window.history.replaceState({}, '', window.location.pathname);
        // Switch to billing tab
        setActiveTab('billing');
      };
      verifyPayment();
    } else if (payment === 'cancelled') {
      toast.info('Payment Cancelled', {
        description: 'Your payment was cancelled. You can try again anytime.',
        duration: 4000
      });
      window.history.replaceState({}, '', window.location.pathname);
      setActiveTab('billing');
    }
  }, [authLoading, isAuthenticated, token]);

  // Load data
  useEffect(() => {
    if (isAuthenticated && user?.role !== 'admin') {
      loadAllData();
    }
  }, [isAuthenticated, user]);

  // Click outside to close notifications
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notificationsRef.current && !notificationsRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [profileRes, usageRes, contentRes, invoicesRes, reportsRes, growthPlanRes, onboardingRes] = await Promise.all([
        axios.get(`${API_URL}/client/profile`).catch(() => ({ data: null })),
        axios.get(`${API_URL}/client/usage`).catch(() => ({ data: null })),
        axios.get(`${API_URL}/client/content`).catch(() => ({ data: { posts: [] } })),
        axios.get(`${API_URL}/client/invoices`).catch(() => ({ data: { invoices: [] } })),
        axios.get(`${API_URL}/client/monthly-reports`).catch(() => ({ data: { reports: [] } })),
        axios.get(`${API_URL}/growth-plans/latest`).catch(() => ({ data: { has_plan: false } })),
        axios.get(`${API_URL}/onboarding/status`).catch(() => ({ data: { status: 'not_started', progress: 0 } }))
      ]);
      
      setProfile(profileRes.data);
      setTierUsage(usageRes.data);
      setContentPosts(contentRes.data?.posts || []);
      setInvoices(invoicesRes.data?.invoices || []);
      setOnboardingStatus(onboardingRes.data);
      
      // Set growth plan
      if (growthPlanRes.data?.has_plan) {
        setGrowthPlan(growthPlanRes.data.plan);
      }
      
      // Check if client needs onboarding tour (quick tour)
      const dbOnboardingComplete = profileRes.data?.user?.onboarding_complete;
      const localOnboardingComplete = localStorage.getItem(`swave_onboarding_${user?.id}`);
      
      if (!dbOnboardingComplete && !localOnboardingComplete && profileRes.data) {
        setShowOnboarding(true);
      }
      
      // Check if client needs to complete full onboarding form (credentials collection)
      // Only show for non-admin users
      const onboardingFormStatus = onboardingRes.data?.status;
      if (user?.role !== 'admin' && (onboardingFormStatus === 'not_started' || onboardingFormStatus === 'in_progress')) {
        // Show the onboarding form prompt
        setShowOnboardingForm(true);
      }
      
      // Generate notifications
      const newNotifs = [];
      const pending = (contentRes.data?.posts || []).filter(p => p.status === 'pending_review');
      if (pending.length > 0) {
        newNotifs.push({ type: 'approval', count: pending.length, message: `${pending.length} post${pending.length > 1 ? 's' : ''} awaiting your approval` });
      }
      const dueInvoices = (invoicesRes.data?.invoices || []).filter(i => i.status === 'pending' || i.status === 'overdue');
      if (dueInvoices.length > 0) {
        newNotifs.push({ type: 'invoice', count: dueInvoices.length, message: `${dueInvoices.length} invoice${dueInvoices.length > 1 ? 's' : ''} due` });
      }
      setNotifications(newNotifs);
      
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadAllGrowthPlans = async () => {
    setLoadingPlans(true);
    try {
      const res = await axios.get(`${API_URL}/growth-plans`);
      setAllGrowthPlans(res.data?.plans || []);
    } catch (error) {
      console.error('Failed to load growth plans:', error);
    } finally {
      setLoadingPlans(false);
    }
  };

  const handleApprovePost = async (postId) => {
    try {
      await axios.post(`${API_URL}/client/content/${postId}/approve`);
      toast.success('Content approved!');
      setContentPosts(prev => prev.map(p => p.id === postId ? { ...p, status: 'approved' } : p));
      setPreviewPost(null);
      // Remove from selected if it was selected
      setSelectedPostIds(prev => prev.filter(id => id !== postId));
    } catch (error) {
      console.error('Approval error:', error);
      const errorMessage = error.response?.data?.detail || 'Failed to approve content';
      toast.error(errorMessage, {
        description: error.response?.status === 404 
          ? 'Post not found. It may have been deleted.' 
          : 'Please try again or contact support.'
      });
    }
  };

  // Bulk approve all selected posts
  const handleBulkApprove = async () => {
    if (selectedPostIds.length === 0) {
      toast.error('No posts selected');
      return;
    }
    
    setBulkApproving(true);
    let successCount = 0;
    let failCount = 0;
    
    for (const postId of selectedPostIds) {
      try {
        await axios.post(`${API_URL}/client/content/${postId}/approve`);
        successCount++;
        // Update local state immediately
        setContentPosts(prev => prev.map(p => p.id === postId ? { ...p, status: 'approved' } : p));
      } catch (error) {
        failCount++;
        console.error(`Failed to approve post ${postId}:`, error);
      }
    }
    
    setBulkApproving(false);
    setSelectedPostIds([]);
    
    if (successCount > 0 && failCount === 0) {
      toast.success(`${successCount} post${successCount > 1 ? 's' : ''} approved! 🎉`);
    } else if (successCount > 0 && failCount > 0) {
      toast.warning(`${successCount} approved, ${failCount} failed`);
    } else {
      toast.error('Failed to approve posts');
    }
  };

  // Toggle post selection for bulk approve
  const togglePostSelection = (postId) => {
    setSelectedPostIds(prev => 
      prev.includes(postId) 
        ? prev.filter(id => id !== postId)
        : [...prev, postId]
    );
  };

  // Select/deselect all pending posts
  const toggleSelectAll = () => {
    const pendingIds = contentPosts.filter(p => p.status === 'pending_review').map(p => p.id);
    if (selectedPostIds.length === pendingIds.length) {
      setSelectedPostIds([]);
    } else {
      setSelectedPostIds(pendingIds);
    }
  };

  const handleRequestChanges = async (postId) => {
    if (!feedbackText.trim()) {
      toast.error('Please provide feedback');
      return;
    }
    try {
      await axios.post(`${API_URL}/client/content/${postId}/feedback`, { feedback: feedbackText });
      toast.success('Feedback sent!');
      setContentPosts(prev => prev.map(p => p.id === postId ? { ...p, status: 'revision_requested' } : p));
      setFeedbackText('');
    } catch (error) {
      toast.error('Failed to send feedback');
    }
  };

  const handleSendSupport = async () => {
    if (!supportForm.subject.trim() || !supportForm.message.trim()) {
      toast.error('Please fill in all fields');
      return;
    }
    setSendingMessage(true);
    try {
      await axios.post(`${API_URL}/support/message`, supportForm);
      toast.success('Message sent! We\'ll respond within 24 hours.');
      setSupportForm({ subject: '', message: '' });
    } catch (error) {
      toast.error('Failed to send message');
    } finally {
      setSendingMessage(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Handle one-click invoice payment
  const handlePayInvoice = async (invoice) => {
    setPayingInvoiceId(invoice.id);
    try {
      const response = await axios.post(`${API_URL}/payments/invoice-checkout`, {
        invoice_id: invoice.id,
        origin_url: window.location.origin
      });
      
      if (response.data?.url) {
        // Redirect to Stripe checkout
        window.location.href = response.data.url;
      } else {
        throw new Error('No checkout URL received');
      }
    } catch (error) {
      console.error('Payment error:', error);
      toast.error('Payment failed', {
        description: error.response?.data?.detail || 'Unable to process payment. Please try again.'
      });
      setPayingInvoiceId(null);
    }
  };

  // Handle upgrade request
  const handleUpgradeRequest = async (targetTier) => {
    setRequestingUpgrade(true);
    try {
      await axios.post(`${API_URL}/payments/upgrade`, {
        tier: targetTier,
        notes: null
      });
      
      toast.success('Upgrade request submitted!', {
        description: 'Our team will reach out to you shortly to discuss the upgrade.'
      });
      setShowUpgradeModal(false);
    } catch (error) {
      console.error('Upgrade request error:', error);
      toast.error('Failed to submit request', {
        description: error.response?.data?.detail || 'Please try again or contact support.'
      });
    } finally {
      setRequestingUpgrade(false);
    }
  };

  // Check URL for upgrade parameter (from admin suggestion email)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const upgradeParam = params.get('upgrade');
    if (upgradeParam && ['growth', 'scale'].includes(upgradeParam)) {
      setShowUpgradeModal(true);
    }
  }, []);

  // Computed values
  const tier = tierConfig[profile?.user?.tier] || tierConfig.growth;
  const currentTierKey = profile?.user?.tier || 'starter';
  const pendingApprovals = contentPosts.filter(p => p.status === 'pending_review');
  const approvedPosts = contentPosts.filter(p => p.status === 'approved');
  const publishedPosts = contentPosts.filter(p => p.status === 'published');
  const pendingInvoices = invoices.filter(i => i.status === 'pending' || i.status === 'overdue');

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-swave-bg flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-swave-secondary" />
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-swave-bg flex">
      {/* Upgrade Modal */}
      <AnimatePresence>
        {showUpgradeModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
            onClick={() => setShowUpgradeModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-swave-surface border border-swave-border rounded-2xl max-w-lg w-full overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-6 border-b border-swave-border">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                      <TrendingUp className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h2 className="font-outfit font-bold text-xl">Upgrade Your Plan</h2>
                      <p className="text-sm text-swave-text-muted">Unlock more features for your growth</p>
                    </div>
                  </div>
                  <button onClick={() => setShowUpgradeModal(false)} className="p-2 hover:bg-swave-bg rounded-lg">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              
              <div className="p-6 space-y-4">
                {/* Current Plan */}
                <div className="p-4 bg-swave-bg rounded-xl">
                  <p className="text-xs text-swave-text-muted mb-1">Current Plan</p>
                  <div className="flex items-center gap-2">
                    <Badge className={`${tier.bg} ${tier.color}`}>{tier.name}</Badge>
                    <span className="text-sm text-swave-text-muted">EC${tier.price || 0}/mo</span>
                  </div>
                </div>
                
                {/* Upgrade Options */}
                <div className="space-y-3">
                  {currentTierKey !== 'growth' && currentTierKey !== 'scale' && (
                    <button
                      onClick={() => handleUpgradeRequest('growth')}
                      disabled={requestingUpgrade}
                      className="w-full p-4 rounded-xl border-2 border-blue-500/30 bg-blue-500/5 hover:bg-blue-500/10 hover:border-blue-500/50 transition-all text-left"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold text-blue-400">Growth Plan</span>
                        <span className="text-sm">EC$350/mo</span>
                      </div>
                      <ul className="text-xs text-swave-text-muted space-y-1">
                        <li>• 20 posts/month</li>
                        <li>• Reels & video content</li>
                        <li>• AI content assistant</li>
                        <li>• Priority support</li>
                      </ul>
                    </button>
                  )}
                  
                  {currentTierKey !== 'scale' && (
                    <button
                      onClick={() => handleUpgradeRequest('scale')}
                      disabled={requestingUpgrade}
                      className="w-full p-4 rounded-xl border-2 border-purple-500/30 bg-purple-500/5 hover:bg-purple-500/10 hover:border-purple-500/50 transition-all text-left"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold text-purple-400">Scale Plan</span>
                        <span className="text-sm">EC$550/mo</span>
                      </div>
                      <ul className="text-xs text-swave-text-muted space-y-1">
                        <li>• Unlimited posts</li>
                        <li>• All content types</li>
                        <li>• Dedicated account manager</li>
                        <li>• Custom integrations</li>
                      </ul>
                    </button>
                  )}
                  
                  {currentTierKey === 'scale' && (
                    <div className="p-4 bg-green-500/10 border border-green-500/30 rounded-xl text-center">
                      <CheckCircle2 className="w-8 h-8 text-green-400 mx-auto mb-2" />
                      <p className="text-green-400 font-medium">You&apos;re on our top-tier plan!</p>
                      <p className="text-xs text-swave-text-muted mt-1">Contact us for enterprise solutions</p>
                    </div>
                  )}
                </div>
                
                {requestingUpgrade && (
                  <div className="flex items-center justify-center gap-2 text-swave-primary">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-sm">Submitting request...</span>
                  </div>
                )}
              </div>
              
              <div className="p-4 border-t border-swave-border bg-swave-bg/50">
                <p className="text-xs text-swave-text-muted text-center">
                  Our team will contact you to finalize the upgrade and discuss any questions.
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full Onboarding Form (credentials & details collection) */}
      <AnimatePresence>
        {showOnboardingForm && (
          <ClientOnboardingForm
            onComplete={() => {
              setShowOnboardingForm(false);
              loadAllData();
            }}
            onSkip={() => setShowOnboardingForm(false)}
          />
        )}
      </AnimatePresence>

      {/* Onboarding Wizard Modal (quick tour) */}
      <AnimatePresence>
        {showOnboarding && !showOnboardingForm && (
          <OnboardingWizard
            profile={profile}
            userId={user?.id}
            token={token}
            onComplete={() => setShowOnboarding(false)}
            onSkip={() => setShowOnboarding(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar - Glassmorphism with Coral theme */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 glass border-r border-white/5 transform transition-transform lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-3 sm:p-4 border-b border-white/5">
            <Link to="/" className="flex items-center gap-2 sm:gap-3 group">
              <div className="hexagon w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-[#FF6B6B] to-[#FF8E53] flex items-center justify-center transition-transform group-hover:scale-105">
                <AppLogo className="w-6 h-6 sm:w-8 sm:h-8 rounded" />
              </div>
              <div>
                <span className="font-outfit font-bold text-base sm:text-lg gradient-text">SWAVE</span>
                <span className={`ml-1 sm:ml-2 text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 rounded-full bg-gradient-to-r from-[#FF6B6B]/20 to-[#FF8E53]/20 text-[#FF6B6B] border border-[#FF6B6B]/30`}>
                  {tier.name}
                </span>
              </div>
            </Link>
          </div>
          
          {/* Navigation */}
          <nav className="flex-1 p-3 sm:p-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => { setActiveTab(item.id); setSidebarOpen(false); }}
                  className={`w-full flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl transition-all duration-300 ${
                    isActive 
                      ? 'bg-gradient-to-r from-[#FF6B6B]/20 to-[#FF8E53]/10 text-white border border-[#FF6B6B]/30 shadow-glow-coral' 
                      : 'text-swave-text-muted hover:bg-white/5 hover:text-white'
                  }`}
                  data-testid={`nav-${item.id}`}
                >
                  <Icon className={`w-4 h-4 sm:w-5 sm:h-5 transition-colors ${isActive ? 'text-[#FF6B6B]' : ''}`} />
                  <span className="font-medium text-sm sm:text-base">{item.label}</span>
                  {item.id === 'content' && pendingApprovals.length > 0 && (
                    <span className="ml-auto bg-gradient-to-r from-[#FF6B6B] to-[#FF8E53] text-white text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 rounded-full font-bold shadow-glow-coral">
                      {pendingApprovals.length}
                    </span>
                  )}
                </button>
              );
            })}
            
            {/* Upgrade Button - Show if not on Scale plan */}
            {currentTierKey !== 'scale' && (
              <button
                onClick={() => setShowUpgradeModal(true)}
                className="w-full flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl transition-all duration-300 mt-2 bg-gradient-to-r from-purple-500/10 to-pink-500/10 text-purple-400 border border-purple-500/30 hover:border-purple-500/50 hover:from-purple-500/20 hover:to-pink-500/20"
                data-testid="upgrade-plan-btn"
              >
                <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="font-medium text-sm sm:text-base">Upgrade Plan</span>
                <Sparkles className="w-3 h-3 ml-auto text-yellow-400" />
              </button>
            )}
          </nav>
          
          {/* User Info */}
          <div className="p-3 sm:p-4 border-t border-white/5">
            <div className="flex items-center gap-2 sm:gap-3 mb-3">
              {/* Avatar - clickable to open profile settings */}
              <button
                onClick={() => setShowProfileSettings(true)}
                className="relative group"
                data-testid="sidebar-avatar-btn"
              >
                {profile?.avatar_url ? (
                  <img 
                    src={profile.avatar_url} 
                    alt={user?.business_name}
                    className="w-8 h-8 sm:w-10 sm:h-10 rounded-full object-cover border-2 border-swave-primary/30 group-hover:border-swave-primary transition-colors"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.business_name || 'U')}&background=7B61FF&color=fff&size=80`;
                    }}
                  />
                ) : (
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-[#FF6B6B] to-[#FF8E53] flex items-center justify-center font-bold text-white text-sm sm:text-base group-hover:scale-105 transition-transform">
                    {user?.business_name?.charAt(0) || 'U'}
                  </div>
                )}
                <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-swave-surface border border-swave-border flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Settings className="w-2.5 h-2.5 text-swave-text-muted" />
                </div>
              </button>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm sm:text-base truncate">{user?.business_name}</p>
                <p className="text-[10px] sm:text-xs text-swave-text-muted truncate">{user?.email}</p>
              </div>
            </div>
            <div className="flex gap-2">
              {/* Account Setup Button - Always visible */}
              <Button 
                variant="outline" 
                size="sm"
                className={`flex-1 border-white/10 rounded-lg transition-all text-xs ${
                  onboardingStatus?.status === 'submitted' 
                    ? 'text-green-400 hover:text-green-300 hover:border-green-500/50' 
                    : onboardingStatus?.status === 'in_progress'
                    ? 'text-yellow-400 hover:text-yellow-300 hover:border-yellow-500/50 animate-pulse'
                    : 'text-swave-secondary hover:text-swave-secondary hover:border-swave-secondary/50'
                }`}
                onClick={() => setShowOnboardingForm(true)}
                data-testid="account-setup-btn"
              >
                {onboardingStatus?.status === 'submitted' ? (
                  <>
                    <CheckCircle2 className="w-3 h-3 mr-1.5" />
                    Setup
                  </>
                ) : onboardingStatus?.status === 'in_progress' ? (
                  <>
                    <Clock className="w-3 h-3 mr-1.5" />
                    Continue
                  </>
                ) : (
                  <>
                    <Zap className="w-3 h-3 mr-1.5" />
                    Setup
                  </>
                )}
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                className="flex-1 border-white/10 text-swave-text-muted hover:text-swave-primary hover:border-swave-primary/50 rounded-lg transition-all text-xs"
                onClick={() => setShowProfileSettings(true)}
                data-testid="profile-settings-btn"
              >
                <User className="w-3 h-3 mr-1.5" />
                Profile
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                className="flex-1 border-white/10 text-swave-text-muted hover:text-swave-error hover:border-swave-error/50 rounded-lg transition-all text-xs"
                onClick={handleLogout}
              >
                <LogOut className="w-3 h-3 mr-1.5" />
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </aside>
      
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}
      
      {/* Main Content */}
      <main className="flex-1 lg:ml-64 hex-grid">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-swave-bg/80 backdrop-blur-xl border-b border-swave-border">
          <div className="flex items-center justify-between px-3 sm:px-4 lg:px-8 py-3 sm:py-4">
            <div className="flex items-center gap-2 sm:gap-4">
              <button 
                onClick={() => setSidebarOpen(true)} 
                className="lg:hidden p-1.5 sm:p-2 hover:bg-swave-surface rounded-lg"
              >
                <Menu className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
              <div>
                <h1 className="font-outfit text-base sm:text-xl font-bold">{navItems.find(n => n.id === activeTab)?.label}</h1>
                <p className="text-xs sm:text-sm text-swave-text-muted hidden sm:block">
                  {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2 sm:gap-3">
              {/* Theme Toggle */}
              <button
                onClick={toggleTheme}
                className="p-1.5 sm:p-2 hover:bg-swave-surface rounded-lg transition-colors"
                title={`Switch to ${isDark ? 'light' : 'dark'} theme`}
                data-testid="client-theme-toggle"
              >
                {isDark ? <Sun className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-500" /> : <Moon className="w-4 h-4 sm:w-5 sm:h-5 text-swave-secondary" />}
              </button>
              
              {/* WebSocket Connection Status */}
              <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-full bg-swave-surface text-xs">
                {wsConnected ? (
                  <>
                    <Wifi className="w-3 h-3 text-green-500" />
                    <span className="text-green-500">Live</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3 h-3 text-swave-text-muted" />
                    <span className="text-swave-text-muted">Offline</span>
                  </>
                )}
              </div>
              
              {/* Notification Center */}
              <NotificationCenter onNavigate={setActiveTab} />
              
              <Button 
                onClick={loadAllData}
                variant="outline" 
                size="sm"
                className="hidden sm:flex border-swave-border"
                data-testid="refresh-btn"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </Button>
              
              {/* Mobile Logout Button */}
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="lg:hidden p-2 text-swave-text-muted hover:text-swave-error"
                data-testid="mobile-logout-btn"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </header>
        
        {/* Onboarding Reminder Banner - Shows for skipped onboarding clients */}
        {user?.onboarding_skipped && !user?.onboarding_complete && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-3 sm:mx-4 lg:mx-8 mt-3 sm:mt-4 p-4 rounded-xl bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30"
          >
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center">
                  <AlertCircle className="w-5 h-5 text-amber-500" />
                </div>
                <div>
                  <p className="font-medium text-amber-100">Complete your onboarding to unlock your full growth plan</p>
                  <p className="text-sm text-amber-200/70">Set up your brand assets, connect social accounts, and configure preferences.</p>
                </div>
              </div>
              <Button
                onClick={() => navigate('/app/onboarding')}
                className="bg-amber-500 hover:bg-amber-600 text-black font-medium rounded-full"
                data-testid="complete-onboarding-btn"
              >
                Complete Onboarding
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </motion.div>
        )}
        
        {/* Content Area */}
        <div className="p-3 sm:p-4 lg:p-8">
          {/* ============== GROWTH HUB (NEW) ============== */}
          {activeTab === 'hub' && (
            <GrowthHub
              user={user}
              tier={tier}
              tierUsage={tierUsage}
              contentPosts={contentPosts}
              setActiveTab={setActiveTab}
              pendingApprovals={pendingApprovals}
              pendingInvoices={pendingInvoices}
              onboardingStatus={onboardingStatus}
              onOpenOnboarding={() => setShowOnboardingForm(true)}
            />
          )}
          
          {/* ============== GROWTH COCKPIT ============== */}
          {activeTab === 'cockpit' && (
            <CockpitSection
              user={user}
              tier={tier}
              tierUsage={tierUsage}
              pendingApprovals={pendingApprovals}
              pendingInvoices={pendingInvoices}
              approvedPosts={approvedPosts}
              publishedPosts={publishedPosts}
              contentPosts={contentPosts}
              setActiveTab={setActiveTab}
            />
          )}
          
          {/* ============== CONTENT HUB ============== */}
          {activeTab === 'services' && (
            <ProjectsSection token={token} />
          )}
          
          {/* ============== CONTENT HUB ============== */}
          {activeTab === 'content' && (
            <ContentSection
              user={user}
              profile={profile}
              contentPosts={contentPosts}
              pendingApprovals={pendingApprovals}
              approvedPosts={approvedPosts}
              publishedPosts={publishedPosts}
              handleApprovePost={handleApprovePost}
              setPreviewPost={setPreviewPost}
              loadAllData={loadAllData}
            />
          )}
          
          {/* ============== BILLING ============== */}
          {activeTab === 'billing' && (
            <BillingSection
              tier={tier}
              tierUsage={tierUsage}
              pendingInvoices={pendingInvoices}
              invoices={invoices}
              payingInvoiceId={payingInvoiceId}
              handlePayInvoice={handlePayInvoice}
            />
          )}
          
          {/* ============== SUPPORT ============== */}
          {activeTab === 'support' && (
            <SupportSection
              supportForm={supportForm}
              setSupportForm={setSupportForm}
              handleSendSupport={handleSendSupport}
              sendingMessage={sendingMessage}
            />
          )}
        </div>
      </main>
      
      {/* Profile Settings Modal */}
      <AnimatePresence>
        {showProfileSettings && (
          <ProfileSettings
            user={user}
            profile={profile}
            onClose={() => setShowProfileSettings(false)}
            onProfileUpdate={loadAllData}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
