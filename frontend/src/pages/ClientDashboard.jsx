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
  Hexagon, User
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Progress } from '../components/ui/progress';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Badge } from '../components/ui/badge';
import { useAuth } from '../context/AuthContext';
import useWebSocket from '../hooks/useWebSocket';
import { toast } from 'sonner';
import axios from 'axios';

// Import extracted components
import { PostPreviewModal, SupportSection, BillingSection, ContentCalendar, ProfileSettings, CockpitSection, ContentSection, OnboardingWizard } from '../components/client';
import { API_URL, SWAVE_LOGO, navItems, tierConfig, platformConfig } from '../components/client/constants';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user, token, logout, isAuthenticated, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState('cockpit');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // Onboarding wizard state
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  
  // Data states
  const [profile, setProfile] = useState(null);
  const [tierUsage, setTierUsage] = useState(null);
  const [contentPosts, setContentPosts] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [aiReports, setAiReports] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [growthPlan, setGrowthPlan] = useState(null);
  const [allGrowthPlans, setAllGrowthPlans] = useState([]);
  
  // UI states
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileSettings, setShowProfileSettings] = useState(false); // Profile settings modal
  const [selectedPost, setSelectedPost] = useState(null);
  const [previewPost, setPreviewPost] = useState(null); // For post preview modal
  const [showFeedbackForm, setShowFeedbackForm] = useState(false); // Toggle feedback form in preview modal
  const [feedbackText, setFeedbackText] = useState('');
  const [supportForm, setSupportForm] = useState({ subject: '', message: '' });
  const [sendingMessage, setSendingMessage] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [expandedPost, setExpandedPost] = useState(null);
  const [viewMode, setViewMode] = useState('feed'); // 'feed' or 'grid'
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [payingInvoiceId, setPayingInvoiceId] = useState(null); // Track which invoice is being paid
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
      setAiReports(reportsRes.data?.reports || []);
      
      // Set growth plan
      if (growthPlanRes.data?.has_plan) {
        setGrowthPlan(growthPlanRes.data.plan);
      }
      
      // Check if client needs onboarding (new user or hasn't completed)
      const hasCompletedOnboarding = localStorage.getItem(`swave_onboarding_${user?.id}`);
      if (!hasCompletedOnboarding && profileRes.data) {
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
      setSelectedPost(null);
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
      setSelectedPost(null);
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
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-swave-surface border border-swave-border rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl"
            >
              {/* Onboarding Steps */}
              {[
                // Step 0: Welcome
                {
                  title: "Welcome to Your Growth Cockpit! 🚀",
                  subtitle: "Let's get you set up for success",
                  content: (
                    <div className="text-center space-y-6">
                      <div className="w-24 h-24 mx-auto bg-gradient-to-br from-swave-primary to-swave-secondary rounded-2xl flex items-center justify-center">
                        <Sparkles className="w-12 h-12 text-white" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold mb-2">Hi {profile?.user?.business_name || 'there'}!</h3>
                        <p className="text-swave-text-muted">
                          Your Growth Cockpit is your command center for managing content, tracking performance, 
                          and growing your social media presence. Let's take a quick tour!
                        </p>
                      </div>
                      <div className="grid grid-cols-3 gap-4 pt-4">
                        {[
                          { icon: FileText, label: 'Review Content', color: 'text-pink-500' },
                          { icon: BarChart3, label: 'Track Growth', color: 'text-green-500' },
                          { icon: Target, label: 'Hit Goals', color: 'text-purple-500' },
                        ].map((item, i) => (
                          <div key={i} className="text-center">
                            <div className={`w-12 h-12 mx-auto rounded-xl bg-swave-bg flex items-center justify-center mb-2 ${item.color}`}>
                              <item.icon className="w-6 h-6" />
                            </div>
                            <span className="text-xs text-swave-text-muted">{item.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                },
                // Step 1: Content Hub
                {
                  title: "Content Hub",
                  subtitle: "Review and approve your content",
                  content: (
                    <div className="space-y-4">
                      <div className="bg-pink-500/10 border border-pink-500/30 rounded-xl p-4 flex gap-4">
                        <div className="w-12 h-12 rounded-xl bg-pink-500/20 flex items-center justify-center flex-shrink-0">
                          <FileText className="w-6 h-6 text-pink-500" />
                        </div>
                        <div>
                          <h4 className="font-medium mb-1">Your Creative Feed</h4>
                          <p className="text-sm text-swave-text-muted">
                            All content created by your SWAVE team appears here in a social media-style feed. 
                            Scroll through posts, preview how they'll look, and approve or request changes.
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-swave-bg rounded-xl p-3">
                          <div className="flex items-center gap-2 mb-2">
                            <ThumbsUp className="w-4 h-4 text-green-500" />
                            <span className="text-sm font-medium">Approve</span>
                          </div>
                          <p className="text-xs text-swave-text-muted">One click to approve content for posting</p>
                        </div>
                        <div className="bg-swave-bg rounded-xl p-3">
                          <div className="flex items-center gap-2 mb-2">
                            <MessageSquare className="w-4 h-4 text-yellow-500" />
                            <span className="text-sm font-medium">Request Changes</span>
                          </div>
                          <p className="text-xs text-swave-text-muted">Leave feedback for revisions</p>
                        </div>
                      </div>
                      <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3 flex items-start gap-2">
                        <Bell className="w-4 h-4 text-yellow-500 mt-0.5" />
                        <p className="text-xs text-yellow-400">
                          You'll receive real-time notifications when new content is ready for review!
                        </p>
                      </div>
                    </div>
                  )
                },
                // Step 2: Performance
                {
                  title: "Performance Tracking",
                  subtitle: "Monitor your growth metrics",
                  content: (
                    <div className="space-y-4">
                      <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 flex gap-4">
                        <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center flex-shrink-0">
                          <BarChart3 className="w-6 h-6 text-green-500" />
                        </div>
                        <div>
                          <h4 className="font-medium mb-1">Real-Time Analytics</h4>
                          <p className="text-sm text-swave-text-muted">
                            Track engagement, reach, and growth across all your platforms. See what's working 
                            and where there's room to improve.
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        {[
                          { label: 'Engagement', value: '+24%', color: 'text-green-500' },
                          { label: 'Reach', value: '12.4K', color: 'text-blue-500' },
                          { label: 'Growth', value: '+156', color: 'text-purple-500' },
                        ].map((stat, i) => (
                          <div key={i} className="bg-swave-bg rounded-xl p-3 text-center">
                            <div className={`text-lg font-bold ${stat.color}`}>{stat.value}</div>
                            <div className="text-xs text-swave-text-muted">{stat.label}</div>
                          </div>
                        ))}
                      </div>
                      <div className="bg-swave-primary/10 border border-swave-primary/30 rounded-lg p-3">
                        <div className="flex items-center gap-2 mb-1">
                          <Sparkles className="w-4 h-4 text-swave-primary" />
                          <span className="text-sm font-medium text-swave-primary">AI Growth Plans</span>
                        </div>
                        <p className="text-xs text-swave-text-muted">
                          Your performance tab includes AI-generated monthly growth strategies customized for your business!
                        </p>
                      </div>
                    </div>
                  )
                },
                // Step 3: Billing
                {
                  title: "Billing & Payments",
                  subtitle: "Manage your subscription",
                  content: (
                    <div className="space-y-4">
                      <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-xl p-4 flex gap-4">
                        <div className="w-12 h-12 rounded-xl bg-cyan-500/20 flex items-center justify-center flex-shrink-0">
                          <CreditCard className="w-6 h-6 text-cyan-500" />
                        </div>
                        <div>
                          <h4 className="font-medium mb-1">Easy Billing</h4>
                          <p className="text-sm text-swave-text-muted">
                            View your invoices, track payments, and manage your subscription all in one place. 
                            Pay securely with Stripe or PayPal.
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-swave-bg rounded-xl p-4">
                          <div className="flex items-center gap-2 mb-2">
                            <DollarSign className="w-5 h-5 text-green-500" />
                            <span className="font-medium">Your Plan</span>
                          </div>
                          <div className={`text-lg font-bold ${tier.color}`}>{tier.name}</div>
                          <p className="text-xs text-swave-text-muted mt-1">Current subscription tier</p>
                        </div>
                        <div className="bg-swave-bg rounded-xl p-4">
                          <div className="flex items-center gap-2 mb-2">
                            <Calendar className="w-5 h-5 text-blue-500" />
                            <span className="font-medium">Billing Cycle</span>
                          </div>
                          <div className="text-lg font-bold">Monthly</div>
                          <p className="text-xs text-swave-text-muted mt-1">Auto-generated invoices</p>
                        </div>
                      </div>
                    </div>
                  )
                },
                // Step 4: Support
                {
                  title: "Need Help?",
                  subtitle: "We're here for you",
                  content: (
                    <div className="space-y-4">
                      <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4 flex gap-4">
                        <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center flex-shrink-0">
                          <MessageSquare className="w-6 h-6 text-purple-500" />
                        </div>
                        <div>
                          <h4 className="font-medium mb-1">Support Hub</h4>
                          <p className="text-sm text-swave-text-muted">
                            Have questions or need assistance? Send us a message directly from your dashboard 
                            and we'll get back to you quickly.
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        {[
                          { icon: Clock, label: 'Quick Response', desc: 'Within 24 hours' },
                          { icon: Users, label: 'Dedicated Team', desc: 'Personal support' },
                          { icon: Zap, label: 'Priority Help', desc: 'For urgent issues' },
                        ].map((item, i) => (
                          <div key={i} className="bg-swave-bg rounded-xl p-3 text-center">
                            <item.icon className="w-5 h-5 mx-auto mb-2 text-purple-400" />
                            <div className="text-xs font-medium">{item.label}</div>
                            <div className="text-[10px] text-swave-text-muted">{item.desc}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                },
                // Step 5: Ready!
                {
                  title: "You're All Set! 🎉",
                  subtitle: "Let's grow your brand",
                  content: (
                    <div className="text-center space-y-6">
                      <div className="w-24 h-24 mx-auto bg-gradient-to-br from-green-500 to-emerald-500 rounded-full flex items-center justify-center">
                        <CheckCircle2 className="w-14 h-14 text-white" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold mb-2">Ready to Grow!</h3>
                        <p className="text-swave-text-muted">
                          You now know the essentials of your Growth Cockpit. Start by checking out any 
                          content awaiting your approval, or explore your performance metrics.
                        </p>
                      </div>
                      <div className="flex justify-center gap-3">
                        <div className="px-4 py-2 bg-swave-bg rounded-lg flex items-center gap-2">
                          <FileText className="w-4 h-4 text-pink-500" />
                          <span className="text-sm">{pendingApprovals.length} pending reviews</span>
                        </div>
                        <div className="px-4 py-2 bg-swave-bg rounded-lg flex items-center gap-2">
                          <BarChart3 className="w-4 h-4 text-green-500" />
                          <span className="text-sm">{publishedPosts.length} published posts</span>
                        </div>
                      </div>
                    </div>
                  )
                },
              ][onboardingStep] && (
                <div>
                  {/* Progress Bar */}
                  <div className="px-6 pt-6">
                    <div className="flex gap-1">
                      {[0, 1, 2, 3, 4, 5].map((step) => (
                        <div 
                          key={step}
                          className={`h-1 flex-1 rounded-full transition-all ${
                            step <= onboardingStep ? 'bg-swave-primary' : 'bg-swave-border'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  
                  {/* Content */}
                  <div className="p-6">
                    <div className="text-center mb-6">
                      <h2 className="text-xl font-bold font-outfit">{[
                        "Welcome to Your Growth Cockpit! 🚀",
                        "Content Hub",
                        "Performance Tracking",
                        "Billing & Payments",
                        "Need Help?",
                        "You're All Set! 🎉"
                      ][onboardingStep]}</h2>
                      <p className="text-sm text-swave-text-muted mt-1">{[
                        "Let's get you set up for success",
                        "Review and approve your content",
                        "Monitor your growth metrics",
                        "Manage your subscription",
                        "We're here for you",
                        "Let's grow your brand"
                      ][onboardingStep]}</p>
                    </div>
                    
                    {/* Dynamic Content */}
                    <div className="min-h-[280px]">
                      {[
                        // Step 0: Welcome
                        <div key="0" className="text-center space-y-6">
                          <div className="w-24 h-24 mx-auto bg-gradient-to-br from-swave-primary to-swave-secondary rounded-2xl flex items-center justify-center">
                            <Sparkles className="w-12 h-12 text-white" />
                          </div>
                          <div>
                            <h3 className="text-xl font-bold mb-2">Hi {profile?.user?.business_name || 'there'}!</h3>
                            <p className="text-swave-text-muted">
                              Your Growth Cockpit is your command center for managing content, tracking performance, 
                              and growing your social media presence. Let's take a quick tour!
                            </p>
                          </div>
                          <div className="grid grid-cols-3 gap-4 pt-4">
                            {[
                              { icon: FileText, label: 'Review Content', color: 'text-pink-500' },
                              { icon: BarChart3, label: 'Track Growth', color: 'text-green-500' },
                              { icon: Target, label: 'Hit Goals', color: 'text-purple-500' },
                            ].map((item, i) => (
                              <div key={i} className="text-center">
                                <div className={`w-12 h-12 mx-auto rounded-xl bg-swave-bg flex items-center justify-center mb-2 ${item.color}`}>
                                  <item.icon className="w-6 h-6" />
                                </div>
                                <span className="text-xs text-swave-text-muted">{item.label}</span>
                              </div>
                            ))}
                          </div>
                        </div>,
                        // Step 1: Content Hub
                        <div key="1" className="space-y-4">
                          <div className="bg-pink-500/10 border border-pink-500/30 rounded-xl p-4 flex gap-4">
                            <div className="w-12 h-12 rounded-xl bg-pink-500/20 flex items-center justify-center flex-shrink-0">
                              <FileText className="w-6 h-6 text-pink-500" />
                            </div>
                            <div>
                              <h4 className="font-medium mb-1">Your Creative Feed</h4>
                              <p className="text-sm text-swave-text-muted">
                                All content created by your SWAVE team appears here. Preview posts and approve or request changes.
                              </p>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="bg-swave-bg rounded-xl p-3">
                              <div className="flex items-center gap-2 mb-2">
                                <ThumbsUp className="w-4 h-4 text-green-500" />
                                <span className="text-sm font-medium">Approve</span>
                              </div>
                              <p className="text-xs text-swave-text-muted">One click to approve content</p>
                            </div>
                            <div className="bg-swave-bg rounded-xl p-3">
                              <div className="flex items-center gap-2 mb-2">
                                <MessageSquare className="w-4 h-4 text-yellow-500" />
                                <span className="text-sm font-medium">Request Changes</span>
                              </div>
                              <p className="text-xs text-swave-text-muted">Leave feedback for revisions</p>
                            </div>
                          </div>
                          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3 flex items-start gap-2">
                            <Bell className="w-4 h-4 text-yellow-500 mt-0.5" />
                            <p className="text-xs text-yellow-400">Real-time notifications when new content is ready!</p>
                          </div>
                        </div>,
                        // Step 2: Performance
                        <div key="2" className="space-y-4">
                          <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 flex gap-4">
                            <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center flex-shrink-0">
                              <BarChart3 className="w-6 h-6 text-green-500" />
                            </div>
                            <div>
                              <h4 className="font-medium mb-1">Real-Time Analytics</h4>
                              <p className="text-sm text-swave-text-muted">Track engagement, reach, and growth across all platforms.</p>
                            </div>
                          </div>
                          <div className="grid grid-cols-3 gap-3">
                            {[
                              { label: 'Engagement', value: '+24%', color: 'text-green-500' },
                              { label: 'Reach', value: '12.4K', color: 'text-blue-500' },
                              { label: 'Growth', value: '+156', color: 'text-purple-500' },
                            ].map((stat, i) => (
                              <div key={i} className="bg-swave-bg rounded-xl p-3 text-center">
                                <div className={`text-lg font-bold ${stat.color}`}>{stat.value}</div>
                                <div className="text-xs text-swave-text-muted">{stat.label}</div>
                              </div>
                            ))}
                          </div>
                          <div className="bg-swave-primary/10 border border-swave-primary/30 rounded-lg p-3">
                            <div className="flex items-center gap-2 mb-1">
                              <Sparkles className="w-4 h-4 text-swave-primary" />
                              <span className="text-sm font-medium text-swave-primary">AI Growth Plans</span>
                            </div>
                            <p className="text-xs text-swave-text-muted">Monthly AI-generated growth strategies for your business!</p>
                          </div>
                        </div>,
                        // Step 3: Billing
                        <div key="3" className="space-y-4">
                          <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-xl p-4 flex gap-4">
                            <div className="w-12 h-12 rounded-xl bg-cyan-500/20 flex items-center justify-center flex-shrink-0">
                              <CreditCard className="w-6 h-6 text-cyan-500" />
                            </div>
                            <div>
                              <h4 className="font-medium mb-1">Easy Billing</h4>
                              <p className="text-sm text-swave-text-muted">View invoices, track payments, manage subscription. Pay with Stripe or PayPal.</p>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="bg-swave-bg rounded-xl p-4">
                              <div className="flex items-center gap-2 mb-2">
                                <DollarSign className="w-5 h-5 text-green-500" />
                                <span className="font-medium">Your Plan</span>
                              </div>
                              <div className={`text-lg font-bold ${tier.color}`}>{tier.name}</div>
                            </div>
                            <div className="bg-swave-bg rounded-xl p-4">
                              <div className="flex items-center gap-2 mb-2">
                                <Calendar className="w-5 h-5 text-blue-500" />
                                <span className="font-medium">Billing Cycle</span>
                              </div>
                              <div className="text-lg font-bold">Monthly</div>
                            </div>
                          </div>
                        </div>,
                        // Step 4: Support
                        <div key="4" className="space-y-4">
                          <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4 flex gap-4">
                            <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center flex-shrink-0">
                              <MessageSquare className="w-6 h-6 text-purple-500" />
                            </div>
                            <div>
                              <h4 className="font-medium mb-1">Support Hub</h4>
                              <p className="text-sm text-swave-text-muted">Have questions? Send us a message and we'll respond quickly.</p>
                            </div>
                          </div>
                          <div className="grid grid-cols-3 gap-3">
                            {[
                              { icon: Clock, label: 'Quick Response', desc: 'Within 24 hours' },
                              { icon: Users, label: 'Dedicated Team', desc: 'Personal support' },
                              { icon: Zap, label: 'Priority Help', desc: 'For urgent issues' },
                            ].map((item, i) => (
                              <div key={i} className="bg-swave-bg rounded-xl p-3 text-center">
                                <item.icon className="w-5 h-5 mx-auto mb-2 text-purple-400" />
                                <div className="text-xs font-medium">{item.label}</div>
                                <div className="text-[10px] text-swave-text-muted">{item.desc}</div>
                              </div>
                            ))}
                          </div>
                        </div>,
                        // Step 5: Ready!
                        <div key="5" className="text-center space-y-6">
                          <div className="w-24 h-24 mx-auto bg-gradient-to-br from-green-500 to-emerald-500 rounded-full flex items-center justify-center">
                            <CheckCircle2 className="w-14 h-14 text-white" />
                          </div>
                          <div>
                            <h3 className="text-xl font-bold mb-2">Ready to Grow!</h3>
                            <p className="text-swave-text-muted">
                              You now know the essentials. Start by checking content awaiting approval or explore your metrics.
                            </p>
                          </div>
                          <div className="flex justify-center gap-3">
                            <div className="px-4 py-2 bg-swave-bg rounded-lg flex items-center gap-2">
                              <FileText className="w-4 h-4 text-pink-500" />
                              <span className="text-sm">{pendingApprovals.length} pending</span>
                            </div>
                            <div className="px-4 py-2 bg-swave-bg rounded-lg flex items-center gap-2">
                              <BarChart3 className="w-4 h-4 text-green-500" />
                              <span className="text-sm">{publishedPosts.length} published</span>
                            </div>
                          </div>
                        </div>,
                      ][onboardingStep]}
                    </div>
                  </div>
                  
                  {/* Navigation */}
                  <div className="px-6 pb-6 flex items-center justify-between">
                    <Button
                      variant="ghost"
                      onClick={async () => {
                        localStorage.setItem(`swave_onboarding_${user?.id}`, 'skipped');
                        setShowOnboarding(false);
                        // Start drip campaign for users who skip
                        try {
                          await axios.post(`${API_URL}/intelligence/drip-campaign/start/${user?.id}`);
                          toast.info('We\'ll send you helpful tips over the next week! 📧', {
                            description: 'Check your email for Growth Cockpit guides.'
                          });
                        } catch (err) {
                          console.log('Could not start drip campaign');
                        }
                      }}
                      className="text-swave-text-muted hover:text-white"
                    >
                      Skip Tour
                    </Button>
                    <div className="flex gap-2">
                      {onboardingStep > 0 && (
                        <Button
                          variant="outline"
                          onClick={() => setOnboardingStep(prev => prev - 1)}
                          className="border-swave-border"
                        >
                          Back
                        </Button>
                      )}
                      <Button
                        onClick={async () => {
                          if (onboardingStep < 5) {
                            setOnboardingStep(prev => prev + 1);
                          } else {
                            localStorage.setItem(`swave_onboarding_${user?.id}`, 'completed');
                            setShowOnboarding(false);
                            setOnboardingComplete(true);
                            // Stop any drip campaign if they completed onboarding
                            try {
                              await axios.post(`${API_URL}/intelligence/drip-campaign/stop/${user?.id}`);
                            } catch (err) {
                              // Ignore
                            }
                            toast.success('Welcome aboard! 🎉', {
                              description: 'Your Growth Cockpit is ready to use.'
                            });
                          }
                        }}
                        className="bg-swave-primary hover:bg-swave-primary-glow min-w-[100px]"
                        data-testid="onboarding-next-btn"
                      >
                        {onboardingStep < 5 ? (
                          <>
                            Next
                            <ChevronRight className="w-4 h-4 ml-1" />
                          </>
                        ) : (
                          "Let's Go!"
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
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
                          <p className="text-xs mt-1">You're all caught up!</p>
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
