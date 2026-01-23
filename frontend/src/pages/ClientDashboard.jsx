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
  Hexagon, User, Sun, Moon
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
import { PostPreviewModal, SupportSection, BillingSection, ContentCalendar, ProfileSettings, CockpitSection, ContentSection, OnboardingWizard, GrowthHub } from '../components/client';
import { API_URL, SWAVE_LOGO, navItems, tierConfig, platformConfig } from '../components/client/constants';
import NotificationCenter from '../components/shared/NotificationCenter';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user, token, logout, isAuthenticated, loading: authLoading } = useAuth();
  const { theme, toggleTheme, isDark } = useTheme();
  const [activeTab, setActiveTab] = useState('hub');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // Onboarding wizard state
  const [showOnboarding, setShowOnboarding] = useState(false);
  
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
      const [profileRes, usageRes, contentRes, invoicesRes, reportsRes, growthPlanRes] = await Promise.all([
        axios.get(`${API_URL}/client/profile`).catch(() => ({ data: null })),
        axios.get(`${API_URL}/client/usage`).catch(() => ({ data: null })),
        axios.get(`${API_URL}/client/content`).catch(() => ({ data: { posts: [] } })),
        axios.get(`${API_URL}/client/invoices`).catch(() => ({ data: { invoices: [] } })),
        axios.get(`${API_URL}/client/monthly-reports`).catch(() => ({ data: { reports: [] } })),
        axios.get(`${API_URL}/growth-plans/latest`).catch(() => ({ data: { has_plan: false } }))
      ]);
      
      setProfile(profileRes.data);
      setTierUsage(usageRes.data);
      setContentPosts(contentRes.data?.posts || []);
      setInvoices(invoicesRes.data?.invoices || []);
      
      // Set growth plan
      if (growthPlanRes.data?.has_plan) {
        setGrowthPlan(growthPlanRes.data.plan);
      }
      
      // Check if client needs onboarding (use DB flag, fallback to localStorage)
      const dbOnboardingComplete = profileRes.data?.user?.onboarding_complete;
      const localOnboardingComplete = localStorage.getItem(`swave_onboarding_${user?.id}`);
      
      if (!dbOnboardingComplete && !localOnboardingComplete && profileRes.data) {
        setShowOnboarding(true);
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
      toast.error('Failed to approve content');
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

  // Computed values
  const tier = tierConfig[profile?.user?.tier] || tierConfig.growth;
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
      {/* Onboarding Wizard Modal */}
      <AnimatePresence>
        {showOnboarding && (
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
                <img src={SWAVE_LOGO} alt="SWAVE" className="w-6 h-6 sm:w-8 sm:h-8 rounded" />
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
              
              {/* Notifications */}
              <div className="relative" ref={notificationsRef}>
                <button 
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="relative p-1.5 sm:p-2 hover:bg-swave-surface rounded-lg transition-colors"
                  data-testid="notifications-btn"
                >
                  <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
                  {notifications.length > 0 && (
                    <span className="absolute top-0.5 sm:top-1 right-0.5 sm:right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                  )}
                </button>
                
                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 bg-swave-surface border border-swave-border rounded-xl shadow-xl z-50">
                    <div className="p-3 border-b border-swave-border flex items-center justify-between">
                      <h3 className="font-medium">Notifications</h3>
                      {notifications.length > 0 && (
                        <Badge className="bg-red-500/20 text-red-400">{notifications.length}</Badge>
                      )}
                    </div>
                    <div className="p-2 max-h-80 overflow-y-auto">
                      {notifications.length > 0 ? notifications.map((n, i) => (
                        <button
                          key={n.id || i}
                          onClick={() => {
                            setActiveTab(n.type === 'approval' || n.type === 'new_content' ? 'content' : 'billing');
                            setShowNotifications(false);
                          }}
                          className="w-full flex items-start gap-3 p-3 hover:bg-swave-bg rounded-lg text-left transition-colors"
                        >
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                            n.type === 'approval' || n.type === 'new_content' ? 'bg-yellow-500/20' : 
                            n.type === 'invoice' ? 'bg-orange-500/20' : 'bg-blue-500/20'
                          }`}>
                            {n.type === 'approval' || n.type === 'new_content' ? (
                              <Clock className="w-4 h-4 text-yellow-500" />
                            ) : n.type === 'invoice' ? (
                              <CreditCard className="w-4 h-4 text-orange-500" />
                            ) : (
                              <Bell className="w-4 h-4 text-blue-500" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium">{n.title || 'Notification'}</p>
                            <p className="text-xs text-swave-text-muted truncate">{n.message}</p>
                            {n.timestamp && (
                              <p className="text-xs text-swave-text-muted mt-1">
                                {new Date(n.timestamp).toLocaleTimeString()}
                              </p>
                            )}
                          </div>
                        </button>
                      )) : (
                        <div className="text-center py-8 text-swave-text-muted">
                          <Bell className="w-8 h-8 mx-auto mb-2 opacity-50" />
                          <p className="text-sm">No notifications</p>
                          <p className="text-xs mt-1">You&apos;re all caught up!</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
              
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
            </div>
          </div>
        </header>
        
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
