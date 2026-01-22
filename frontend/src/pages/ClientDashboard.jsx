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
  Hexagon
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

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';
const SWAVE_LOGO = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg";

// Navigation items for the cockpit - Updated with coral theme
const navItems = [
  { id: 'cockpit', icon: LayoutDashboard, label: 'Growth Cockpit', color: 'text-[#FF6B6B]' },
  { id: 'content', icon: FileText, label: 'Content Hub', color: 'text-pink-500' },
  { id: 'performance', icon: BarChart3, label: 'Performance', color: 'text-green-500' },
  { id: 'billing', icon: CreditCard, label: 'Billing', color: 'text-cyan-500' },
  { id: 'support', icon: MessageSquare, label: 'Support', color: 'text-purple-500' },
];

// Tier configurations
const tierConfig = {
  starter: { name: 'Starter', color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/30', gradient: 'from-blue-500 to-cyan-500' },
  growth: { name: 'Growth', color: 'text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/30', gradient: 'from-purple-500 to-pink-500' },
  scale: { name: 'Scale', color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/30', gradient: 'from-orange-500 to-red-500' }
};

// Platform icons
const platformConfig = {
  instagram: { icon: Instagram, color: 'text-pink-500', bg: 'bg-pink-500/10' },
  facebook: { icon: Facebook, color: 'text-blue-500', bg: 'bg-blue-500/10' },
  tiktok: { icon: Music, color: 'text-white', bg: 'bg-black' },
  twitter: { icon: Twitter, color: 'text-sky-500', bg: 'bg-sky-500/10' }
};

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
              <div className="hexagon w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-[#FF6B6B] to-[#FF8E53] flex items-center justify-center font-bold text-white text-sm sm:text-base">
                {user?.business_name?.charAt(0) || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm sm:text-base truncate">{user?.business_name}</p>
                <p className="text-[10px] sm:text-xs text-swave-text-muted truncate">{user?.email}</p>
              </div>
            </div>
            <Button 
              variant="outline" 
              className="w-full border-white/10 text-swave-text-muted hover:text-swave-error hover:border-swave-error/50 rounded-xl transition-all text-sm"
              onClick={handleLogout}
            >
              <LogOut className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
              Sign Out
            </Button>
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
            <div className="space-y-4 sm:space-y-6">
              {/* Welcome Hero */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`relative overflow-hidden rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 bg-gradient-to-r ${tier.gradient} bg-opacity-20`}
              >
                <div className="absolute inset-0 bg-swave-bg/80" />
                <div className="relative z-10">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 sm:gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1 sm:mb-2">
                        <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-swave-secondary" />
                        <span className="text-xs sm:text-sm text-swave-secondary">Growth Cockpit</span>
                      </div>
                      <h2 className="font-outfit text-lg sm:text-2xl lg:text-3xl font-bold mb-1 sm:mb-2" data-testid="welcome-message">
                        Welcome back, {user?.business_name}!
                      </h2>
                      <p className="text-xs sm:text-sm text-swave-text-muted max-w-lg">
                        Your growth journey is in full swing. Here's your command center for everything happening with your brand.
                      </p>
                    </div>
                    <div className={`flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 sm:py-3 rounded-lg sm:rounded-xl ${tier.bg} ${tier.border} border`}>
                      <Award className={`w-6 h-6 sm:w-8 sm:h-8 ${tier.color}`} />
                      <div>
                        <p className="text-[10px] sm:text-xs text-swave-text-muted">Your Plan</p>
                        <p className={`font-bold text-sm sm:text-lg ${tier.color}`}>{tier.name}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
              
              {/* Priority Actions */}
              {(pendingApprovals.length > 0 || pendingInvoices.length > 0) && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.1 }}
                >
                  <Card className="bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border-yellow-500/30">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-xl bg-yellow-500/20 flex items-center justify-center">
                          <AlertCircle className="w-5 h-5 text-yellow-500" />
                        </div>
                        <div>
                          <h3 className="font-outfit font-semibold">Action Required</h3>
                          <p className="text-sm text-swave-text-muted">Items that need your attention</p>
                        </div>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3">
                        {pendingApprovals.length > 0 && (
                          <button 
                            onClick={() => setActiveTab('content')}
                            className="flex items-center gap-3 p-4 bg-swave-surface/50 rounded-xl border border-yellow-500/30 hover:border-yellow-500 transition-all group"
                            data-testid="action-pending-approvals"
                          >
                            <div className="w-12 h-12 rounded-xl bg-yellow-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                              <Clock className="w-6 h-6 text-yellow-500" />
                            </div>
                            <div className="flex-1 text-left">
                              <p className="font-semibold">{pendingApprovals.length} Content Pending</p>
                              <p className="text-sm text-swave-text-muted">Review and approve</p>
                            </div>
                            <ChevronRight className="w-5 h-5 text-yellow-500 group-hover:translate-x-1 transition-transform" />
                          </button>
                        )}
                        {pendingInvoices.length > 0 && (
                          <button 
                            onClick={() => setActiveTab('billing')}
                            className="flex items-center gap-3 p-4 bg-swave-surface/50 rounded-xl border border-orange-500/30 hover:border-orange-500 transition-all group"
                            data-testid="action-pending-invoices"
                          >
                            <div className="w-12 h-12 rounded-xl bg-orange-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                              <CreditCard className="w-6 h-6 text-orange-500" />
                            </div>
                            <div className="flex-1 text-left">
                              <p className="font-semibold">{pendingInvoices.length} Invoice{pendingInvoices.length > 1 ? 's' : ''} Due</p>
                              <p className="text-sm text-swave-text-muted">View and pay</p>
                            </div>
                            <ChevronRight className="w-5 h-5 text-orange-500 group-hover:translate-x-1 transition-transform" />
                          </button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )}
              
              {/* Quick Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
                {[
                  { label: 'Posts Published', value: publishedPosts.length, icon: FileText, color: 'text-pink-500', bg: 'bg-pink-500/10' },
                  { label: 'Pending Approval', value: pendingApprovals.length, icon: Clock, color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
                  { label: 'Approved', value: approvedPosts.length, icon: CheckCircle2, color: 'text-green-500', bg: 'bg-green-500/10' },
                  { label: 'This Month', value: contentPosts.filter(p => new Date(p.created_at) >= new Date(new Date().setDate(1))).length, icon: Calendar, color: 'text-blue-500', bg: 'bg-blue-500/10' }
                ].map((stat, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 + i * 0.05 }}
                  >
                    <Card className="bg-swave-surface border-swave-border hover:border-swave-primary/30 transition-colors">
                      <CardContent className="p-3 sm:p-4">
                        <div className="flex items-center justify-between mb-2 sm:mb-3">
                          <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl ${stat.bg} flex items-center justify-center`}>
                            <stat.icon className={`w-4 h-4 sm:w-5 sm:h-5 ${stat.color}`} />
                          </div>
                        </div>
                        <p className="text-xl sm:text-2xl font-bold">{stat.value}</p>
                        <p className="text-xs sm:text-sm text-swave-text-muted">{stat.label}</p>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
              
              {/* Plan Usage */}
              {tierUsage && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  <Card className="bg-swave-surface border-swave-border">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="font-outfit text-lg flex items-center gap-2">
                            <Target className="w-5 h-5 text-swave-secondary" />
                            Plan Usage
                          </CardTitle>
                          <CardDescription>Your current usage this month</CardDescription>
                        </div>
                        <Badge className={`${tier.bg} ${tier.color}`}>{tier.name}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {/* Posts */}
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm">Posts Used</span>
                            <span className="text-sm font-medium">
                              {tierUsage.posts_used || 0} / {tierUsage.posts_limit === -1 ? '∞' : tierUsage.posts_limit}
                            </span>
                          </div>
                          <Progress 
                            value={tierUsage.posts_limit === -1 ? 30 : ((tierUsage.posts_used || 0) / tierUsage.posts_limit) * 100} 
                            className="h-2"
                          />
                        </div>
                        
                        {/* Features */}
                        <div className="grid sm:grid-cols-3 gap-3 pt-2">
                          <div className={`p-3 rounded-lg ${tierUsage.allow_reels ? 'bg-green-500/10 border border-green-500/30' : 'bg-swave-bg border border-swave-border'}`}>
                            <p className="text-xs text-swave-text-muted mb-1">Reels/Videos</p>
                            <p className={`font-medium ${tierUsage.allow_reels ? 'text-green-400' : 'text-swave-text-muted'}`}>
                              {tierUsage.allow_reels ? 'Enabled' : 'Not Included'}
                            </p>
                          </div>
                          <div className={`p-3 rounded-lg ${tierUsage.allow_carousels ? 'bg-green-500/10 border border-green-500/30' : 'bg-swave-bg border border-swave-border'}`}>
                            <p className="text-xs text-swave-text-muted mb-1">Carousels</p>
                            <p className={`font-medium ${tierUsage.allow_carousels ? 'text-green-400' : 'text-swave-text-muted'}`}>
                              {tierUsage.allow_carousels ? 'Enabled' : 'Not Included'}
                            </p>
                          </div>
                          <div className="p-3 rounded-lg bg-swave-secondary/10 border border-swave-secondary/30">
                            <p className="text-xs text-swave-text-muted mb-1">AI Assistant</p>
                            <p className="font-medium text-swave-secondary">Active</p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )}
              
              {/* Recent Activity & Reports */}
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Recent Content */}
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="font-outfit text-lg flex items-center gap-2">
                        <Activity className="w-5 h-5 text-pink-500" />
                        Recent Content
                      </CardTitle>
                      <Button variant="ghost" size="sm" onClick={() => setActiveTab('content')}>
                        View All
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {contentPosts.length > 0 ? (
                      <div className="space-y-3">
                        {contentPosts.slice(0, 4).map((post) => {
                          const statusConfig = {
                            pending_review: { color: 'text-yellow-500', bg: 'bg-yellow-500/10', label: 'Pending' },
                            approved: { color: 'text-green-500', bg: 'bg-green-500/10', label: 'Approved' },
                            published: { color: 'text-emerald-500', bg: 'bg-emerald-500/10', label: 'Published' },
                            draft: { color: 'text-gray-400', bg: 'bg-gray-500/10', label: 'Draft' }
                          };
                          const status = statusConfig[post.status] || statusConfig.draft;
                          const platform = platformConfig[post.platform] || platformConfig.instagram;
                          const PlatformIcon = platform.icon;
                          
                          return (
                            <div key={post.id} className="flex items-center gap-3 p-3 bg-swave-bg rounded-lg">
                              <div className={`w-10 h-10 rounded-lg ${platform.bg} flex items-center justify-center`}>
                                <PlatformIcon className={`w-5 h-5 ${platform.color}`} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-sm truncate">{post.content?.substring(0, 50)}...</p>
                                <p className="text-xs text-swave-text-muted">{new Date(post.created_at).toLocaleDateString()}</p>
                              </div>
                              <Badge className={`${status.bg} ${status.color}`}>{status.label}</Badge>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-swave-text-muted">
                        <FileText className="w-10 h-10 mx-auto mb-2 opacity-50" />
                        <p>No content yet</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
                
                {/* AI Reports */}
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="font-outfit text-lg flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-swave-secondary" />
                        AI Reports
                      </CardTitle>
                      <Button variant="ghost" size="sm" onClick={() => setActiveTab('performance')}>
                        View All
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {aiReports.length > 0 ? (
                      <div className="space-y-3">
                        {aiReports.slice(0, 3).map((report) => (
                          <button
                            key={report.id}
                            onClick={() => { setSelectedReport(report); setActiveTab('performance'); }}
                            className="w-full flex items-center gap-3 p-3 bg-swave-bg rounded-lg hover:bg-swave-bg/80 transition-colors text-left"
                          >
                            <div className="w-10 h-10 rounded-lg bg-swave-secondary/10 flex items-center justify-center">
                              <FileText className="w-5 h-5 text-swave-secondary" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm">{report.period_name}</p>
                              <p className="text-xs text-swave-text-muted">AI-generated summary</p>
                            </div>
                            <ChevronRight className="w-4 h-4 text-swave-text-muted" />
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-swave-text-muted">
                        <Sparkles className="w-10 h-10 mx-auto mb-2 opacity-50" />
                        <p>No reports yet</p>
                        <p className="text-sm mt-1">Your first AI summary will appear after your first month</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
          
          {/* ============== CONTENT HUB ============== */}
          {activeTab === 'content' && (
            <div className="space-y-6">
              {/* Header with View Toggle */}
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-outfit text-xl font-bold">Content Approval</h2>
                  <p className="text-sm text-swave-text-muted">Review and approve content before it goes live</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant={viewMode === 'feed' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setViewMode('feed')}
                    className={viewMode === 'feed' ? 'bg-swave-primary' : 'border-swave-border'}
                  >
                    <Activity className="w-4 h-4 mr-1" />
                    Feed
                  </Button>
                  <Button
                    variant={viewMode === 'grid' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setViewMode('grid')}
                    className={viewMode === 'grid' ? 'bg-swave-primary' : 'border-swave-border'}
                  >
                    <PieChart className="w-4 h-4 mr-1" />
                    Grid
                  </Button>
                </div>
              </div>

              {/* Content Stats */}
              <div className="grid sm:grid-cols-4 gap-4">
                {[
                  { label: 'Pending Review', value: pendingApprovals.length, color: 'text-yellow-500', bg: 'bg-yellow-500/10', icon: Clock },
                  { label: 'Approved', value: approvedPosts.length, color: 'text-green-500', bg: 'bg-green-500/10', icon: CheckCircle2 },
                  { label: 'Published', value: publishedPosts.length, color: 'text-emerald-500', bg: 'bg-emerald-500/10', icon: Globe },
                  { label: 'Total', value: contentPosts.length, color: 'text-blue-500', bg: 'bg-blue-500/10', icon: FileText }
                ].map((stat, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                  >
                    <Card className="bg-swave-surface border-swave-border hover:border-swave-primary/30 transition-all cursor-pointer">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className={`w-10 h-10 rounded-xl ${stat.bg} flex items-center justify-center`}>
                            <stat.icon className={`w-5 h-5 ${stat.color}`} />
                          </div>
                        </div>
                        <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
                        <p className="text-sm text-swave-text-muted">{stat.label}</p>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
              
              {/* Pending Approvals Alert with Bulk Actions */}
              {pendingApprovals.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-gradient-to-r from-yellow-500/10 to-orange-500/10 rounded-xl p-4 border border-yellow-500/20"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    <div className="flex items-center gap-3 flex-1">
                      <div className="w-12 h-12 rounded-full bg-yellow-500/20 flex items-center justify-center animate-pulse">
                        <Bell className="w-6 h-6 text-yellow-500" />
                      </div>
                      <div>
                        <p className="font-semibold text-yellow-400">
                          {pendingApprovals.length} post{pendingApprovals.length > 1 ? 's' : ''} waiting for your approval
                        </p>
                        <p className="text-sm text-swave-text-muted">
                          Review content below or use bulk actions
                        </p>
                      </div>
                    </div>
                    
                    {/* Bulk Actions */}
                    {pendingApprovals.length > 1 && (
                      <div className="flex items-center gap-3">
                        <button
                          onClick={toggleSelectAll}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-swave-surface border border-swave-border hover:border-swave-primary/50 transition-colors text-sm"
                          data-testid="select-all-btn"
                        >
                          <div className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors ${
                            selectedPostIds.length === pendingApprovals.length 
                              ? 'bg-swave-primary border-swave-primary' 
                              : 'border-swave-text-muted'
                          }`}>
                            {selectedPostIds.length === pendingApprovals.length && (
                              <CheckCircle2 className="w-3 h-3 text-white" />
                            )}
                          </div>
                          <span>{selectedPostIds.length === pendingApprovals.length ? 'Deselect All' : 'Select All'}</span>
                        </button>
                        
                        <Button
                          onClick={handleBulkApprove}
                          disabled={selectedPostIds.length === 0 || bulkApproving}
                          className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white disabled:opacity-50"
                          data-testid="bulk-approve-btn"
                        >
                          {bulkApproving ? (
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          ) : (
                            <Zap className="w-4 h-4 mr-2" />
                          )}
                          Approve {selectedPostIds.length > 0 ? `(${selectedPostIds.length})` : 'Selected'}
                        </Button>
                      </div>
                    )}
                  </div>
                  
                  {/* Selection indicator */}
                  {selectedPostIds.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-yellow-500/20 flex items-center gap-2 text-sm text-swave-text-muted">
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                      <span>{selectedPostIds.length} of {pendingApprovals.length} posts selected for bulk approval</span>
                    </div>
                  )}
                </motion.div>
              )}

              {/* Social Media Style Feed View */}
              {viewMode === 'feed' && pendingApprovals.length > 0 && (
                <div className="max-w-xl mx-auto space-y-6">
                  {pendingApprovals.map((post, index) => {
                    const platform = platformConfig[post.platform] || platformConfig.instagram;
                    const PlatformIcon = platform.icon;
                    const mediaUrl = post.media_urls?.[0];
                    const isVideo = mediaUrl && (typeof mediaUrl === 'object' ? mediaUrl.is_video : mediaUrl?.match(/\.(mp4|mov|webm)$/i));
                    const imageUrl = typeof mediaUrl === 'string' ? mediaUrl : mediaUrl?.url;
                    const isExpanded = expandedPost === post.id;
                    const isSelected = selectedPostIds.includes(post.id);
                    
                    return (
                      <motion.div
                        key={post.id}
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className={`bg-swave-surface rounded-2xl border overflow-hidden shadow-lg transition-all ${
                          isSelected ? 'border-green-500 ring-2 ring-green-500/30' : 'border-swave-border'
                        }`}
                        data-testid={`content-post-${post.id}`}
                      >
                        {/* Post Header - Social Media Style */}
                        <div className="flex items-center justify-between p-4 border-b border-swave-border/50">
                          <div className="flex items-center gap-3">
                            {/* Selection Checkbox */}
                            {pendingApprovals.length > 1 && (
                              <button
                                onClick={() => togglePostSelection(post.id)}
                                className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                                  isSelected 
                                    ? 'bg-green-500 border-green-500' 
                                    : 'border-swave-text-muted hover:border-green-500'
                                }`}
                                data-testid={`select-post-${post.id}`}
                              >
                                {isSelected && <CheckCircle2 className="w-4 h-4 text-white" />}
                              </button>
                            )}
                            <div className={`w-12 h-12 rounded-full ${platform.bg} flex items-center justify-center ring-2 ring-offset-2 ring-offset-swave-surface ${platform.color.replace('text-', 'ring-')}`}>
                              <PlatformIcon className={`w-6 h-6 ${platform.color}`} />
                            </div>
                            <div>
                              <p className="font-semibold">{user?.business_name || 'Your Business'}</p>
                              <div className="flex items-center gap-2 text-xs text-swave-text-muted">
                                <span className="capitalize">{post.platform}</span>
                                <span>•</span>
                                <span>{post.scheduled_date ? `Scheduled: ${new Date(post.scheduled_date).toLocaleDateString()}` : 'Ready to post'}</span>
                              </div>
                            </div>
                          </div>
                          <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30">
                            <Clock className="w-3 h-3 mr-1" />
                            Pending
                          </Badge>
                        </div>
                        
                        {/* Media Preview */}
                        {imageUrl && (
                          <div className="relative aspect-square bg-swave-bg">
                            {isVideo ? (
                              <div className="relative w-full h-full">
                                <video 
                                  src={imageUrl}
                                  className="w-full h-full object-cover"
                                  preload="metadata"
                                />
                                <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                                  <div className="w-16 h-16 rounded-full bg-white/90 flex items-center justify-center">
                                    <Play className="w-8 h-8 text-swave-bg ml-1" />
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <img 
                                src={imageUrl}
                                alt="Post preview"
                                className="w-full h-full object-cover"
                              />
                            )}
                            {post.media_urls?.length > 1 && (
                              <div className="absolute top-3 right-3 px-2 py-1 bg-black/60 rounded-full text-xs text-white flex items-center gap-1">
                                <Image className="w-3 h-3" />
                                {post.media_urls.length}
                              </div>
                            )}
                          </div>
                        )}
                        
                        {/* Engagement Preview (mock) */}
                        <div className="px-4 py-3 flex items-center gap-4 border-b border-swave-border/50">
                          <button className="flex items-center gap-1 text-swave-text-muted hover:text-red-500 transition-colors">
                            <Heart className="w-5 h-5" />
                          </button>
                          <button className="flex items-center gap-1 text-swave-text-muted hover:text-blue-500 transition-colors">
                            <MessageCircle className="w-5 h-5" />
                          </button>
                          <button className="flex items-center gap-1 text-swave-text-muted hover:text-swave-primary transition-colors">
                            <Send className="w-5 h-5" />
                          </button>
                          <div className="flex-1" />
                          <button className="text-swave-text-muted hover:text-swave-secondary transition-colors">
                            <Bookmark className="w-5 h-5" />
                          </button>
                        </div>
                        
                        {/* Caption */}
                        <div className="px-4 py-3">
                          <p className={`text-sm leading-relaxed ${!isExpanded && 'line-clamp-3'}`}>
                            <span className="font-semibold mr-1">{user?.business_name?.toLowerCase().replace(/\s/g, '') || 'yourbusiness'}</span>
                            {post.content}
                          </p>
                          {post.content?.length > 150 && (
                            <button 
                              onClick={() => setExpandedPost(isExpanded ? null : post.id)}
                              className="text-swave-text-muted text-sm hover:text-white mt-1"
                            >
                              {isExpanded ? 'less' : 'more'}
                            </button>
                          )}
                          
                          {/* Hashtags */}
                          {post.hashtags && (
                            <p className="text-swave-secondary text-sm mt-2">{post.hashtags}</p>
                          )}
                          
                          {/* Post Type Badge */}
                          {post.post_type && (
                            <Badge className="mt-2 bg-swave-bg text-swave-text-muted capitalize">
                              {post.post_type}
                            </Badge>
                          )}
                        </div>
                        
                        {/* Approval Actions */}
                        <div className="p-4 bg-swave-bg/50 border-t border-swave-border/50">
                          <div className="flex gap-3">
                            <Button
                              onClick={() => handleApprovePost(post.id)}
                              className="flex-1 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white shadow-lg shadow-green-500/20"
                              data-testid={`approve-btn-${post.id}`}
                            >
                              <ThumbsUp className="w-4 h-4 mr-2" />
                              Approve & Schedule
                            </Button>
                            <Button
                              onClick={() => setSelectedPost(post)}
                              variant="outline"
                              className="flex-1 border-orange-500/30 text-orange-400 hover:bg-orange-500/10"
                              data-testid={`changes-btn-${post.id}`}
                            >
                              <ThumbsDown className="w-4 h-4 mr-2" />
                              Request Changes
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}

              {/* Grid View for Pending */}
              {viewMode === 'grid' && pendingApprovals.length > 0 && (
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="font-outfit flex items-center gap-2">
                      <Clock className="w-5 h-5 text-yellow-500" />
                      Awaiting Your Approval ({pendingApprovals.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {pendingApprovals.map((post) => {
                        const platform = platformConfig[post.platform] || platformConfig.instagram;
                        const PlatformIcon = platform.icon;
                        const mediaUrl = post.media_urls?.[0];
                        const imageUrl = typeof mediaUrl === 'string' ? mediaUrl : mediaUrl?.url;
                        const isSelected = selectedPostIds.includes(post.id);
                        
                        return (
                          <motion.div
                            key={post.id}
                            layout
                            whileHover={{ scale: 1.02 }}
                            className={`bg-swave-bg rounded-xl border overflow-hidden group relative ${
                              isSelected ? 'border-green-500 ring-2 ring-green-500/30' : 'border-swave-border'
                            }`}
                          >
                            {/* Selection Checkbox - Grid */}
                            {pendingApprovals.length > 1 && (
                              <button
                                onClick={(e) => { e.stopPropagation(); togglePostSelection(post.id); }}
                                className={`absolute top-2 left-2 z-10 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                                  isSelected 
                                    ? 'bg-green-500 border-green-500' 
                                    : 'bg-black/50 border-white/50 hover:border-green-500'
                                }`}
                                data-testid={`select-post-grid-${post.id}`}
                              >
                                {isSelected && <CheckCircle2 className="w-4 h-4 text-white" />}
                              </button>
                            )}
                            {imageUrl && (
                              <div className="aspect-square bg-swave-surface relative overflow-hidden">
                                <img 
                                  src={imageUrl}
                                  alt="Post preview"
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                              </div>
                            )}
                            <div className="p-3">
                              <div className="flex items-center gap-2 mb-2">
                                <div className={`w-6 h-6 rounded-full ${platform.bg} flex items-center justify-center`}>
                                  <PlatformIcon className={`w-3 h-3 ${platform.color}`} />
                                </div>
                                <span className="text-xs font-medium capitalize">{post.platform}</span>
                                <span className="text-xs text-swave-text-muted ml-auto">
                                  {new Date(post.created_at).toLocaleDateString()}
                                </span>
                              </div>
                              <p className="text-xs text-swave-text-muted line-clamp-2 mb-3">{post.content}</p>
                              <div className="flex gap-2">
                                <Button
                                  onClick={() => handleApprovePost(post.id)}
                                  className="flex-1 bg-green-500 hover:bg-green-600 h-8 text-xs"
                                  size="sm"
                                >
                                  <ThumbsUp className="w-3 h-3 mr-1" />
                                  Approve
                                </Button>
                                <Button
                                  onClick={() => setSelectedPost(post)}
                                  variant="outline"
                                  className="flex-1 border-swave-border h-8 text-xs"
                                  size="sm"
                                >
                                  <ThumbsDown className="w-3 h-3 mr-1" />
                                  Edit
                                </Button>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Empty State for Pending */}
              {pendingApprovals.length === 0 && (
                <Card className="bg-swave-surface border-swave-border">
                  <CardContent className="py-12 text-center">
                    <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-4">
                      <CheckCircle2 className="w-8 h-8 text-green-500" />
                    </div>
                    <h3 className="font-outfit text-lg font-semibold mb-2">All caught up!</h3>
                    <p className="text-swave-text-muted max-w-sm mx-auto">
                      No content pending approval. Your SWAVE team will notify you when new content is ready.
                    </p>
                  </CardContent>
                </Card>
              )}
              
              {/* All Content History */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="font-outfit flex items-center gap-2">
                      <Activity className="w-5 h-5 text-swave-primary" />
                      Content History
                    </CardTitle>
                    <Badge className="bg-swave-bg text-swave-text-muted">
                      {contentPosts.filter(p => p.status !== 'pending_review').length} posts
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  {contentPosts.filter(p => p.status !== 'pending_review').length > 0 ? (
                    viewMode === 'grid' ? (
                      // Grid View
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {contentPosts.filter(p => p.status !== 'pending_review').map((post) => {
                          const statusConfig = {
                            approved: { color: 'text-green-500', bg: 'bg-green-500/10', label: 'Approved', icon: CheckCircle2 },
                            published: { color: 'text-emerald-500', bg: 'bg-emerald-500/10', label: 'Published', icon: Globe },
                            scheduled: { color: 'text-blue-500', bg: 'bg-blue-500/10', label: 'Scheduled', icon: Calendar },
                            draft: { color: 'text-gray-400', bg: 'bg-gray-500/10', label: 'Draft', icon: FileText },
                            revision_requested: { color: 'text-orange-500', bg: 'bg-orange-500/10', label: 'Revising', icon: RefreshCw }
                          };
                          const status = statusConfig[post.status] || statusConfig.draft;
                          const platform = platformConfig[post.platform] || platformConfig.instagram;
                          const PlatformIcon = platform.icon;
                          const mediaUrl = post.media_urls?.[0];
                          const imageUrl = typeof mediaUrl === 'string' ? mediaUrl : mediaUrl?.url;
                          
                          return (
                            <motion.div 
                              key={post.id} 
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              className="bg-swave-bg rounded-xl overflow-hidden hover:ring-2 hover:ring-swave-primary/50 transition-all cursor-pointer group"
                              onClick={() => setPreviewPost(post)}
                              data-testid={`history-post-${post.id}`}
                            >
                              {/* Image/Platform Icon */}
                              <div className="aspect-square relative">
                                {imageUrl ? (
                                  <img src={imageUrl} alt="" className="w-full h-full object-cover" />
                                ) : (
                                  <div className={`w-full h-full ${platform.bg} flex items-center justify-center`}>
                                    <PlatformIcon className={`w-12 h-12 ${platform.color} opacity-50`} />
                                  </div>
                                )}
                                {/* Status Badge Overlay */}
                                <div className="absolute top-2 right-2">
                                  <Badge className={`${status.bg} ${status.color} text-xs`}>
                                    {status.label}
                                  </Badge>
                                </div>
                                {/* Platform Badge */}
                                <div className={`absolute bottom-2 left-2 w-8 h-8 rounded-full ${platform.bg} flex items-center justify-center`}>
                                  <PlatformIcon className={`w-4 h-4 ${platform.color}`} />
                                </div>
                                {/* Hover Overlay */}
                                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                  <Eye className="w-8 h-8 text-white" />
                                </div>
                              </div>
                              {/* Caption Preview */}
                              <div className="p-3">
                                <p className="text-sm line-clamp-2">{post.content || post.caption || 'No caption'}</p>
                                <p className="text-xs text-swave-text-muted mt-1">
                                  {new Date(post.created_at || post.scheduled_date).toLocaleDateString()}
                                </p>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    ) : (
                      // Feed View (List)
                      <div className="space-y-3">
                        {contentPosts.filter(p => p.status !== 'pending_review').map((post) => {
                          const statusConfig = {
                            approved: { color: 'text-green-500', bg: 'bg-green-500/10', label: 'Approved', icon: CheckCircle2 },
                            published: { color: 'text-emerald-500', bg: 'bg-emerald-500/10', label: 'Published', icon: Globe },
                            scheduled: { color: 'text-blue-500', bg: 'bg-blue-500/10', label: 'Scheduled', icon: Calendar },
                            draft: { color: 'text-gray-400', bg: 'bg-gray-500/10', label: 'Draft', icon: FileText },
                            revision_requested: { color: 'text-orange-500', bg: 'bg-orange-500/10', label: 'Revising', icon: RefreshCw }
                          };
                          const status = statusConfig[post.status] || statusConfig.draft;
                          const platform = platformConfig[post.platform] || platformConfig.instagram;
                          const PlatformIcon = platform.icon;
                          const StatusIcon = status.icon;
                          const mediaUrl = post.media_urls?.[0];
                          const imageUrl = typeof mediaUrl === 'string' ? mediaUrl : mediaUrl?.url;
                        
                        return (
                          <motion.div 
                            key={post.id} 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="flex items-center gap-4 p-4 bg-swave-bg rounded-xl hover:bg-swave-bg/80 transition-colors cursor-pointer"
                            onClick={() => setPreviewPost(post)}
                            data-testid={`history-post-${post.id}`}
                          >
                            {/* Thumbnail */}
                            {imageUrl ? (
                              <div className="w-14 h-14 rounded-lg overflow-hidden flex-shrink-0">
                                <img src={imageUrl} alt="" className="w-full h-full object-cover" />
                              </div>
                            ) : (
                              <div className={`w-14 h-14 rounded-lg ${platform.bg} flex items-center justify-center flex-shrink-0`}>
                                <PlatformIcon className={`w-6 h-6 ${platform.color}`} />
                              </div>
                            )}
                            
                            <div className="flex-1 min-w-0">
                              <p className="font-medium truncate">{post.content?.substring(0, 50)}...</p>
                              <div className="flex items-center gap-2 text-xs text-swave-text-muted mt-1">
                                <span className="capitalize">{post.platform}</span>
                                <span>•</span>
                                <span>{new Date(post.created_at).toLocaleDateString()}</span>
                              </div>
                            </div>
                            
                            <div className="flex items-center gap-3">
                              <Badge className={`${status.bg} ${status.color} flex items-center gap-1`}>
                                <StatusIcon className="w-3 h-3" />
                                {status.label}
                              </Badge>
                              <Eye className="w-4 h-4 text-swave-text-muted" />
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                    )
                  ) : (
                    <div className="text-center py-12 text-swave-text-muted">
                      <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>No content history yet</p>
                      <p className="text-sm">Your approved content will appear here</p>
                    </div>
                  )}
                </CardContent>
              </Card>
              
              {/* Post Preview Modal - Full Quick View */}
              <AnimatePresence>
                {(selectedPost || previewPost) && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                    onClick={() => { setSelectedPost(null); setPreviewPost(null); setShowFeedbackForm(false); setFeedbackText(''); }}
                    data-testid="post-preview-modal"
                  >
                    <motion.div
                      initial={{ scale: 0.95, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.95, opacity: 0 }}
                      onClick={(e) => e.stopPropagation()}
                      className="bg-swave-surface rounded-2xl border border-swave-border max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl"
                    >
                      {(() => {
                        const post = selectedPost || previewPost;
                        const platform = platformConfig[post.platform] || platformConfig.instagram;
                        const PlatformIcon = platform.icon;
                        const mediaUrl = post.media_urls?.[0];
                        const isVideo = mediaUrl && (typeof mediaUrl === 'object' ? mediaUrl.is_video : mediaUrl?.match(/\.(mp4|mov|webm)$/i));
                        const imageUrl = typeof mediaUrl === 'string' ? mediaUrl : mediaUrl?.url;
                        const statusConfig = {
                          pending_review: { color: 'text-yellow-500', bg: 'bg-yellow-500/10', label: 'Pending Review' },
                          approved: { color: 'text-green-500', bg: 'bg-green-500/10', label: 'Approved' },
                          published: { color: 'text-emerald-500', bg: 'bg-emerald-500/10', label: 'Published' },
                          scheduled: { color: 'text-blue-500', bg: 'bg-blue-500/10', label: 'Scheduled' },
                          revision_requested: { color: 'text-orange-500', bg: 'bg-orange-500/10', label: 'Revisions Requested' },
                          draft: { color: 'text-gray-400', bg: 'bg-gray-500/10', label: 'Draft' }
                        };
                        const status = statusConfig[post.status] || statusConfig.draft;
                        
                        return (
                          <>
                            {/* Modal Header */}
                            <div className="flex items-center justify-between p-4 border-b border-swave-border">
                              <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-full ${platform.bg} flex items-center justify-center`}>
                                  <PlatformIcon className={`w-5 h-5 ${platform.color}`} />
                                </div>
                                <div>
                                  <p className="font-semibold">{user?.business_name || 'Your Business'}</p>
                                  <p className="text-xs text-swave-text-muted capitalize">{post.platform}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <Badge className={`${status.bg} ${status.color}`}>{status.label}</Badge>
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  onClick={() => { setSelectedPost(null); setPreviewPost(null); setShowFeedbackForm(false); setFeedbackText(''); }}
                                  className="h-8 w-8 p-0"
                                >
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>
                            
                            {/* Scrollable Content */}
                            <div className="overflow-y-auto max-h-[calc(90vh-180px)]">
                              {/* Media Preview */}
                              {imageUrl && (
                                <div className="relative bg-swave-bg">
                                  {isVideo ? (
                                    <video 
                                      src={imageUrl}
                                      controls
                                      className="w-full max-h-[400px] object-contain"
                                      data-testid="preview-video"
                                    />
                                  ) : (
                                    <img 
                                      src={imageUrl}
                                      alt="Post preview"
                                      className="w-full max-h-[400px] object-contain"
                                      data-testid="preview-image"
                                    />
                                  )}
                                  {post.media_urls?.length > 1 && (
                                    <div className="absolute top-3 right-3 px-3 py-1 bg-black/70 rounded-full text-sm text-white flex items-center gap-1">
                                      <Image className="w-4 h-4" />
                                      {post.media_urls.length} media files
                                    </div>
                                  )}
                                </div>
                              )}
                              
                              {/* Post Details */}
                              <div className="p-5">
                                {/* Caption */}
                                <div className="mb-4">
                                  <h4 className="text-sm font-semibold text-swave-text-muted mb-2">Caption</h4>
                                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{post.content || post.caption || 'No caption'}</p>
                                </div>
                                
                                {/* Hashtags */}
                                {post.hashtags && (
                                  <div className="mb-4">
                                    <h4 className="text-sm font-semibold text-swave-text-muted mb-2">Hashtags</h4>
                                    <p className="text-sm text-swave-secondary">{post.hashtags}</p>
                                  </div>
                                )}
                                
                                {/* Post Details Grid */}
                                <div className="grid grid-cols-2 gap-4 p-4 bg-swave-bg rounded-xl mb-4">
                                  <div>
                                    <p className="text-xs text-swave-text-muted">Post Type</p>
                                    <p className="text-sm font-medium capitalize">{post.post_type || 'Standard'}</p>
                                  </div>
                                  <div>
                                    <p className="text-xs text-swave-text-muted">Platform</p>
                                    <p className="text-sm font-medium capitalize">{post.platform}</p>
                                  </div>
                                  <div>
                                    <p className="text-xs text-swave-text-muted">Created</p>
                                    <p className="text-sm font-medium">{new Date(post.created_at).toLocaleDateString()}</p>
                                  </div>
                                  {post.scheduled_date && (
                                    <div>
                                      <p className="text-xs text-swave-text-muted">Scheduled For</p>
                                      <p className="text-sm font-medium">{new Date(post.scheduled_date).toLocaleDateString()}</p>
                                    </div>
                                  )}
                                </div>
                                
                                {/* Feedback Form (toggleable) */}
                                {showFeedbackForm && (
                                  <motion.div 
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="mb-4"
                                  >
                                    <h4 className="text-sm font-semibold text-swave-text-muted mb-2">Your Feedback</h4>
                                    <Textarea
                                      value={feedbackText}
                                      onChange={(e) => setFeedbackText(e.target.value)}
                                      placeholder="E.g., Please change the caption to be more casual, adjust the image filter..."
                                      className="bg-swave-bg border-swave-border"
                                      rows={3}
                                      data-testid="feedback-textarea"
                                    />
                                  </motion.div>
                                )}
                              </div>
                            </div>
                            
                            {/* Action Buttons - Fixed at bottom */}
                            <div className="p-4 border-t border-swave-border bg-swave-surface/95">
                              {post.status === 'pending_review' ? (
                                showFeedbackForm ? (
                                  <div className="flex gap-3">
                                    <Button
                                      variant="outline"
                                      className="flex-1 border-swave-border"
                                      onClick={() => { setShowFeedbackForm(false); setFeedbackText(''); }}
                                    >
                                      Cancel
                                    </Button>
                                    <Button
                                      onClick={() => {
                                        handleRequestChanges(post.id);
                                        setShowFeedbackForm(false);
                                      }}
                                      className="flex-1 bg-orange-500 hover:bg-orange-600"
                                      disabled={!feedbackText.trim()}
                                      data-testid="send-feedback-btn"
                                    >
                                      <Send className="w-4 h-4 mr-2" />
                                      Send Feedback
                                    </Button>
                                  </div>
                                ) : (
                                  <div className="flex gap-3">
                                    <Button
                                      onClick={() => {
                                        handleApprovePost(post.id);
                                        setSelectedPost(null);
                                        setPreviewPost(null);
                                      }}
                                      className="flex-1 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white"
                                      data-testid="modal-approve-btn"
                                    >
                                      <ThumbsUp className="w-4 h-4 mr-2" />
                                      Approve & Schedule
                                    </Button>
                                    <Button
                                      onClick={() => setShowFeedbackForm(true)}
                                      variant="outline"
                                      className="flex-1 border-orange-500/30 text-orange-400 hover:bg-orange-500/10"
                                      data-testid="modal-request-changes-btn"
                                    >
                                      <MessageSquare className="w-4 h-4 mr-2" />
                                      Request Changes
                                    </Button>
                                  </div>
                                )
                              ) : (
                                <div className="flex items-center justify-between">
                                  <p className="text-sm text-swave-text-muted">
                                    This post has been {post.status === 'published' ? 'published' : post.status === 'approved' ? 'approved' : 'processed'}.
                                  </p>
                                  <Button
                                    variant="outline"
                                    onClick={() => { setSelectedPost(null); setPreviewPost(null); }}
                                    className="border-swave-border"
                                  >
                                    Close
                                  </Button>
                                </div>
                              )}
                            </div>
                          </>
                        );
                      })()}
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
          
          {/* ============== PERFORMANCE ============== */}
          {activeTab === 'performance' && (
            <div className="space-y-6">
              {/* AI Monthly Reports */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-swave-secondary" />
                    AI Monthly Summaries
                  </CardTitle>
                  <CardDescription>AI-generated performance reports written just for you</CardDescription>
                </CardHeader>
                <CardContent>
                  {aiReports.length > 0 ? (
                    <div className="space-y-4">
                      {aiReports.map((report) => (
                        <div 
                          key={report.id}
                          className={`p-4 rounded-xl border cursor-pointer transition-all ${
                            selectedReport?.id === report.id 
                              ? 'border-swave-secondary bg-swave-secondary/5' 
                              : 'border-swave-border hover:border-swave-primary/30'
                          }`}
                          onClick={() => setSelectedReport(selectedReport?.id === report.id ? null : report)}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-swave-secondary/10 flex items-center justify-center">
                                <FileText className="w-5 h-5 text-swave-secondary" />
                              </div>
                              <div>
                                <p className="font-medium">{report.period_name}</p>
                                <p className="text-xs text-swave-text-muted">
                                  Generated {new Date(report.created_at).toLocaleDateString()}
                                </p>
                              </div>
                            </div>
                            <ChevronRight className={`w-5 h-5 text-swave-text-muted transition-transform ${
                              selectedReport?.id === report.id ? 'rotate-90' : ''
                            }`} />
                          </div>
                          
                          {selectedReport?.id === report.id && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              className="mt-4 pt-4 border-t border-swave-border"
                            >
                              <div className="prose prose-sm prose-invert max-w-none">
                                <div className="whitespace-pre-wrap text-sm text-swave-text-muted leading-relaxed">
                                  {report.report_text}
                                </div>
                              </div>
                              
                              {report.stats && (
                                <div className="mt-4 pt-4 border-t border-swave-border">
                                  <p className="text-xs font-medium mb-3">Quick Stats</p>
                                  <div className="grid grid-cols-3 gap-3">
                                    <div className="p-3 rounded-lg bg-swave-bg text-center">
                                      <p className="text-xl font-bold text-swave-primary">
                                        {report.stats.content?.total_posts || 0}
                                      </p>
                                      <p className="text-xs text-swave-text-muted">Posts</p>
                                    </div>
                                    <div className="p-3 rounded-lg bg-swave-bg text-center">
                                      <p className="text-xl font-bold text-swave-secondary">
                                        {report.stats.engagement?.total || 0}
                                      </p>
                                      <p className="text-xs text-swave-text-muted">Engagement</p>
                                    </div>
                                    <div className="p-3 rounded-lg bg-swave-bg text-center">
                                      <p className="text-xl font-bold text-green-500">
                                        {report.stats.reviews?.count || 0}
                                      </p>
                                      <p className="text-xs text-swave-text-muted">Reviews</p>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </motion.div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12 text-swave-text-muted">
                      <Sparkles className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p className="font-medium">No reports available yet</p>
                      <p className="text-sm mt-1">Your first AI summary will appear after your first month of activity</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* AI Growth Plan */}
              <Card className="bg-gradient-to-br from-purple-500/10 via-swave-surface to-blue-500/10 border-purple-500/30">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="font-outfit flex items-center gap-2">
                        <Target className="w-5 h-5 text-purple-500" />
                        Your Growth Strategy
                      </CardTitle>
                      <CardDescription>
                        AI-powered monthly roadmap created just for your business
                      </CardDescription>
                    </div>
                    {growthPlan && (
                      <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30">
                        {growthPlan.month}
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {growthPlan ? (
                    <div className="space-y-6">
                      {/* Plan Header */}
                      <div className="flex items-center gap-4 p-4 bg-swave-bg rounded-xl">
                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
                          <Zap className="w-7 h-7 text-white" />
                        </div>
                        <div>
                          <h3 className="font-outfit text-lg font-bold">
                            Growth Plan: {growthPlan.month}
                          </h3>
                          <p className="text-sm text-swave-text-muted">
                            Generated {new Date(growthPlan.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>

                      {/* Plan Content - Formatted */}
                      <div className="prose prose-sm prose-invert max-w-none">
                        <div className="space-y-4">
                          {growthPlan.content?.split('\n\n').map((section, idx) => {
                            // Check if this is a header section
                            const isHeader = section.startsWith('**') || section.startsWith('#');
                            const headerMatch = section.match(/^\*\*(.+?)\*\*|^#+\s*(.+)/);
                            
                            if (headerMatch) {
                              const headerText = headerMatch[1] || headerMatch[2];
                              const content = section.replace(/^\*\*(.+?)\*\*|^#+\s*(.+)/, '').trim();
                              
                              return (
                                <div key={idx} className="bg-swave-bg/50 rounded-xl p-4">
                                  <h4 className="text-purple-400 font-semibold text-sm uppercase tracking-wide mb-2 flex items-center gap-2">
                                    {headerText.includes('Summary') && <FileText className="w-4 h-4" />}
                                    {headerText.includes('Metrics') && <BarChart3 className="w-4 h-4" />}
                                    {headerText.includes('Strategy') && <Target className="w-4 h-4" />}
                                    {headerText.includes('Tactics') && <Zap className="w-4 h-4" />}
                                    {headerText.includes('Goals') && <CheckCircle2 className="w-4 h-4" />}
                                    {headerText.includes('Risk') && <AlertCircle className="w-4 h-4" />}
                                    {headerText}
                                  </h4>
                                  <p className="text-swave-text-muted text-sm leading-relaxed whitespace-pre-line">
                                    {content}
                                  </p>
                                </div>
                              );
                            }
                            
                            return (
                              <p key={idx} className="text-swave-text-muted text-sm leading-relaxed whitespace-pre-line">
                                {section}
                              </p>
                            );
                          })}
                        </div>
                      </div>

                      {/* Context Data */}
                      {growthPlan.context_data && (
                        <div className="grid sm:grid-cols-3 gap-4 pt-4 border-t border-swave-border">
                          <div className="text-center p-3 bg-swave-bg rounded-lg">
                            <p className="text-2xl font-bold text-purple-400">
                              {growthPlan.context_data.health_score || 0}
                            </p>
                            <p className="text-xs text-swave-text-muted">Health Score</p>
                          </div>
                          <div className="text-center p-3 bg-swave-bg rounded-lg">
                            <p className="text-2xl font-bold text-blue-400">
                              {growthPlan.context_data.recent_posts || 0}
                            </p>
                            <p className="text-xs text-swave-text-muted">Posts (30 days)</p>
                          </div>
                          <div className="text-center p-3 bg-swave-bg rounded-lg">
                            <p className="text-2xl font-bold text-green-400">
                              {growthPlan.context_data.avg_engagement || 0}
                            </p>
                            <p className="text-xs text-swave-text-muted">Avg Engagement</p>
                          </div>
                        </div>
                      )}

                      {/* View All Plans Button */}
                      <Button 
                        variant="outline" 
                        className="w-full border-purple-500/30 text-purple-400 hover:bg-purple-500/10"
                        onClick={() => {
                          loadAllGrowthPlans();
                          setSelectedPlan(growthPlan);
                        }}
                      >
                        View All Growth Plans
                        <ChevronRight className="w-4 h-4 ml-2" />
                      </Button>
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <div className="w-16 h-16 rounded-full bg-purple-500/10 flex items-center justify-center mx-auto mb-4">
                        <Target className="w-8 h-8 text-purple-500 opacity-50" />
                      </div>
                      <p className="font-medium text-swave-text-muted">Your Growth Plan is Coming</p>
                      <p className="text-sm text-swave-text-muted mt-2 max-w-sm mx-auto">
                        Your dedicated SWAVE strategist is crafting a personalized growth roadmap for your business
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
          
          {/* ============== BILLING ============== */}
          {activeTab === 'billing' && (
            <div className="space-y-6">
              {/* Plan Overview */}
              <Card className={`bg-gradient-to-r ${tier.gradient} bg-opacity-10 border-2 ${tier.border}`}>
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                      <p className="text-sm text-swave-text-muted mb-1">Current Plan</p>
                      <h2 className={`font-outfit text-3xl font-bold ${tier.color}`}>{tier.name}</h2>
                      <p className="text-swave-text-muted mt-1">
                        EC${tierUsage?.monthly_cost || 0}/month
                      </p>
                    </div>
                    <Button className="bg-swave-secondary hover:bg-swave-secondary-glow">
                      Upgrade Plan
                    </Button>
                  </div>
                </CardContent>
              </Card>
              
              {/* Pending Invoices */}
              {pendingInvoices.length > 0 && (
                <Card className="bg-gradient-to-r from-orange-500/10 to-red-500/10 border-orange-500/30">
                  <CardHeader>
                    <CardTitle className="font-outfit flex items-center gap-2">
                      <AlertCircle className="w-5 h-5 text-orange-500" />
                      Outstanding Invoices
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {pendingInvoices.map((invoice) => (
                        <div key={invoice.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-swave-surface rounded-xl">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{invoice.description || 'Monthly Service'}</p>
                            <p className="text-sm text-swave-text-muted">
                              Due: {new Date(invoice.due_date).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="flex items-center gap-3 sm:gap-4">
                            <div className="text-right">
                              <p className="font-bold text-lg">EC${invoice.amount}</p>
                              <Badge className={invoice.status === 'overdue' ? 'bg-red-500/10 text-red-400' : 'bg-yellow-500/10 text-yellow-400'}>
                                {invoice.status === 'overdue' ? 'Overdue' : 'Pending'}
                              </Badge>
                            </div>
                            <Button
                              onClick={() => handlePayInvoice(invoice)}
                              disabled={payingInvoiceId === invoice.id}
                              className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-semibold px-4 py-2 shadow-lg hover:shadow-green-500/25 transition-all"
                              data-testid={`pay-invoice-${invoice.id}`}
                            >
                              {payingInvoiceId === invoice.id ? (
                                <>
                                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                  Processing...
                                </>
                              ) : (
                                <>
                                  <CreditCard className="w-4 h-4 mr-2" />
                                  Pay Now
                                </>
                              )}
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
              
              {/* Payment History */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit">Payment History</CardTitle>
                </CardHeader>
                <CardContent>
                  {invoices.filter(i => i.status === 'paid').length > 0 ? (
                    <div className="space-y-3">
                      {invoices.filter(i => i.status === 'paid').map((invoice) => (
                        <div key={invoice.id} className="flex items-center justify-between p-4 bg-swave-bg rounded-xl">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center">
                              <CheckCircle2 className="w-5 h-5 text-green-500" />
                            </div>
                            <div>
                              <p className="font-medium">{invoice.description || 'Monthly Service'}</p>
                              <p className="text-sm text-swave-text-muted">
                                {new Date(invoice.paid_at || invoice.created_at).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                          <p className="font-bold">EC${invoice.amount}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-swave-text-muted">
                      <CreditCard className="w-10 h-10 mx-auto mb-2 opacity-50" />
                      <p>No payment history yet</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
          
          {/* ============== SUPPORT ============== */}
          {activeTab === 'support' && (
            <div className="space-y-6">
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-purple-500" />
                    Contact Support
                  </CardTitle>
                  <CardDescription>We typically respond within 24 hours</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium mb-2 block">Subject</label>
                      <Input
                        value={supportForm.subject}
                        onChange={(e) => setSupportForm(prev => ({ ...prev, subject: e.target.value }))}
                        placeholder="What do you need help with?"
                        className="bg-swave-bg border-swave-border"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-2 block">Message</label>
                      <Textarea
                        value={supportForm.message}
                        onChange={(e) => setSupportForm(prev => ({ ...prev, message: e.target.value }))}
                        placeholder="Describe your question or issue..."
                        className="bg-swave-bg border-swave-border"
                        rows={6}
                      />
                    </div>
                    <Button
                      onClick={handleSendSupport}
                      disabled={sendingMessage}
                      className="w-full bg-swave-secondary hover:bg-swave-secondary-glow"
                    >
                      {sendingMessage ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Sending...
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4 mr-2" />
                          Send Message
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
              
              {/* Quick Links */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit">Quick Help</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {[
                      { icon: FileText, label: 'How approvals work', desc: 'Learn about content approval' },
                      { icon: CreditCard, label: 'Billing questions', desc: 'Payment and invoice help' },
                      { icon: Target, label: 'Understanding your plan', desc: 'Features and limits' },
                      { icon: Zap, label: 'Getting started', desc: 'Tips for new clients' }
                    ].map((item, i) => (
                      <button
                        key={i}
                        className="flex items-center gap-3 p-4 bg-swave-bg rounded-xl hover:bg-swave-bg/80 transition-colors text-left"
                      >
                        <div className="w-10 h-10 rounded-xl bg-swave-secondary/10 flex items-center justify-center">
                          <item.icon className="w-5 h-5 text-swave-secondary" />
                        </div>
                        <div>
                          <p className="font-medium text-sm">{item.label}</p>
                          <p className="text-xs text-swave-text-muted">{item.desc}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
