import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  LayoutDashboard, 
  Layers,
  ClipboardCheck,
  BarChart3, 
  CreditCard,
  FileText,
  MessageSquare,
  Settings,
  LogOut,
  Menu,
  X,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  Loader2,
  Globe,
  Smartphone,
  Share2,
  PieChart,
  CheckCircle2,
  Clock,
  AlertCircle,
  ChevronRight,
  Send,
  Upload,
  ExternalLink,
  Camera,
  Video,
  Image as ImageIcon,
  Trash2,
  Bell,
  ToggleLeft,
  ToggleRight,
  Zap,
  Instagram,
  Facebook,
  Twitter,
  Linkedin,
  Music,
  Plus,
  Link as LinkIcon
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Progress } from '../components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';
const SWAVE_LOGO = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg";

const sidebarItems = [
  { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { id: 'system', icon: Layers, label: 'My System' },
  { id: 'content', icon: FileText, label: 'Content' },
  { id: 'social', icon: Share2, label: 'Social Accounts' },
  { id: 'onboarding', icon: ClipboardCheck, label: 'Onboarding' },
  { id: 'analytics', icon: BarChart3, label: 'Analytics' },
  { id: 'payments', icon: CreditCard, label: 'Payments' },
  { id: 'reports', icon: FileText, label: 'Reports' },
  { id: 'support', icon: MessageSquare, label: 'Support' },
];

const statusColors = {
  onboarding: { bg: 'bg-yellow-500/10', text: 'text-yellow-500', label: 'Onboarding' },
  building: { bg: 'bg-blue-500/10', text: 'text-blue-500', label: 'Building' },
  live: { bg: 'bg-swave-success/10', text: 'text-swave-success', label: 'Live & Optimizing' },
  pending: { bg: 'bg-gray-500/10', text: 'text-gray-400', label: 'Pending' },
  active: { bg: 'bg-swave-success/10', text: 'text-swave-success', label: 'Active' },
  // Content statuses
  draft: { bg: 'bg-gray-500/10', text: 'text-gray-400', label: 'Draft' },
  pending_review: { bg: 'bg-yellow-500/10', text: 'text-yellow-500', label: 'Pending Your Approval' },
  approved: { bg: 'bg-green-500/10', text: 'text-green-500', label: 'Approved' },
  scheduled: { bg: 'bg-blue-500/10', text: 'text-blue-500', label: 'Scheduled' },
  published: { bg: 'bg-emerald-500/10', text: 'text-emerald-500', label: 'Published' },
};

const platformIcons = {
  instagram: { name: 'Instagram', color: 'text-pink-500', bg: 'bg-pink-500/10' },
  facebook: { name: 'Facebook', color: 'text-blue-500', bg: 'bg-blue-500/10' },
  tiktok: { name: 'TikTok', color: 'text-white', bg: 'bg-black' },
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user, logout, isAuthenticated, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // Data states
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [profile, setProfile] = useState(null);
  const [invoices, setInvoices] = useState(null);
  const [report, setReport] = useState(null);
  const [messages, setMessages] = useState([]);
  const [contentPosts, setContentPosts] = useState([]);
  const [tierUsage, setTierUsage] = useState(null); // Tier limits and usage
  
  // Support form
  const [supportForm, setSupportForm] = useState({ subject: '', message: '', category: 'general' });
  const [sendingMessage, setSendingMessage] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [selectedPost, setSelectedPost] = useState(null);
  const [clientAssets, setClientAssets] = useState([]);
  const [uploadingAsset, setUploadingAsset] = useState(false);
  const [autoPay, setAutoPay] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  
  // Refs for click-outside handling
  const notificationsRef = useRef(null);
  
  // Reports state
  const [historicalData, setHistoricalData] = useState(null);
  const [reportDateRange, setReportDateRange] = useState({ start: '', end: '' });
  const [exportingPdf, setExportingPdf] = useState(false);
  const [aiReports, setAiReports] = useState([]);
  const [selectedAiReport, setSelectedAiReport] = useState(null);
  
  // Social accounts state
  const [socialAccounts, setSocialAccounts] = useState([]);
  const [linkingSocial, setLinkingSocial] = useState(false);
  const [newSocialAccount, setNewSocialAccount] = useState({ platform: '', username: '' });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login');
      return;
    }
    // Redirect admins to the admin panel - they shouldn't see client dashboard
    if (!authLoading && isAuthenticated && user?.role === 'admin') {
      navigate('/admin');
      return;
    }
  }, [isAuthenticated, authLoading, navigate, user]);

  useEffect(() => {
    if (isAuthenticated) {
      loadAllData();
    }
  }, [isAuthenticated]);

  // Click outside to close notifications
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    
    if (showNotifications) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showNotifications]);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [statsRes, analyticsRes, profileRes, invoicesRes, reportRes, messagesRes, contentRes, assetsRes, notifsRes, usageRes] = await Promise.all([
        axios.get(`${API_URL}/dashboard/stats`),
        axios.get(`${API_URL}/dashboard/analytics`),
        axios.get(`${API_URL}/client/profile`),
        axios.get(`${API_URL}/client/invoices`),
        axios.get(`${API_URL}/reports/monthly`),
        axios.get(`${API_URL}/support/messages`),
        axios.get(`${API_URL}/client/content`).catch(() => ({ data: { posts: [] } })),
        axios.get(`${API_URL}/client/assets`).catch(() => ({ data: { assets: [] } })),
        axios.get(`${API_URL}/client/notifications`).catch(() => ({ data: { notifications: [] } })),
        axios.get(`${API_URL}/client/usage`).catch(() => ({ data: null }))
      ]);
      
      setStats(statsRes.data);
      setAnalytics(analyticsRes.data);
      setProfile(profileRes.data);
      setInvoices(invoicesRes.data);
      setReport(reportRes.data);
      setMessages(messagesRes.data.messages || []);
      setContentPosts(contentRes.data.posts || []);
      setClientAssets(assetsRes.data.assets || []);
      setNotifications(notifsRes.data.notifications || []);
      setTierUsage(usageRes.data);
      setAutoPay(profileRes.data?.auto_pay !== false); // Default to true
      
      // Load social accounts
      try {
        const socialRes = await axios.get(`${API_URL}/social-accounts`);
        setSocialAccounts(socialRes.data.accounts || []);
      } catch (e) {
        console.log('Social accounts not loaded');
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // Content approval functions
  const approvePost = async (postId) => {
    try {
      await axios.post(`${API_URL}/client/content/${postId}/approve`);
      toast.success('Post approved! It will be scheduled for posting.');
      loadAllData();
    } catch (error) {
      toast.error('Failed to approve post');
    }
  };

  const requestChanges = async (postId) => {
    if (!feedbackText.trim()) {
      toast.error('Please provide feedback');
      return;
    }
    try {
      await axios.post(`${API_URL}/client/content/${postId}/feedback`, { feedback: feedbackText });
      toast.success('Feedback sent to the SWAVE team.');
      setFeedbackText('');
      setSelectedPost(null);
      loadAllData();
    } catch (error) {
      toast.error('Failed to send feedback');
    }
  };

  const pendingApprovals = contentPosts.filter(p => p.status === 'pending_review');

  const updateOnboardingItem = async (itemId, status) => {
    try {
      await axios.post(`${API_URL}/client/onboarding/${itemId}?status=${status}`);
      toast.success('Progress updated!');
      // Refresh profile
      const res = await axios.get(`${API_URL}/client/profile`);
      setProfile(res.data);
    } catch (error) {
      toast.error('Failed to update');
    }
  };

  // Asset upload functions
  const handleAssetUpload = async (e, assetType) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setUploadingAsset(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('asset_type', assetType);
      
      const res = await axios.post(`${API_URL}/client/assets/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      toast.success(`${assetType} uploaded successfully!`);
      setClientAssets(prev => [res.data, ...prev]);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to upload');
    } finally {
      setUploadingAsset(false);
      e.target.value = '';
    }
  };

  const deleteAsset = async (assetId) => {
    if (!window.confirm('Delete this asset?')) return;
    try {
      await axios.delete(`${API_URL}/client/assets/${assetId}`);
      toast.success('Asset deleted');
      setClientAssets(prev => prev.filter(a => a.id !== assetId));
    } catch (error) {
      toast.error('Failed to delete');
    }
  };

  // Historical reports and PDF export
  const loadHistoricalReports = async (startDate, endDate) => {
    try {
      let url = `${API_URL}/reports/historical`;
      const params = new URLSearchParams();
      if (startDate) params.append('start_date', startDate);
      if (endDate) params.append('end_date', endDate);
      if (params.toString()) url += `?${params.toString()}`;
      
      const res = await axios.get(url);
      setHistoricalData(res.data);
    } catch (error) {
      console.error('Failed to load historical data:', error);
    }
  };

  const exportPdfReport = async () => {
    setExportingPdf(true);
    try {
      let url = `${API_URL}/reports/export?format=pdf`;
      if (reportDateRange.start) url += `&start_date=${reportDateRange.start}`;
      if (reportDateRange.end) url += `&end_date=${reportDateRange.end}`;
      
      const response = await axios.get(url, { responseType: 'blob' });
      
      // Create download link
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `swave_report_${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
      
      toast.success('PDF report downloaded!');
    } catch (error) {
      toast.error('Failed to export PDF');
      console.error('PDF export error:', error);
    } finally {
      setExportingPdf(false);
    }
  };

  // Load historical data when Reports tab is active
  useEffect(() => {
    if (activeTab === 'reports' && !historicalData) {
      loadHistoricalReports();
    }
    if (activeTab === 'reports' && aiReports.length === 0) {
      loadAiReports();
    }
  }, [activeTab]);

  const loadAiReports = async () => {
    try {
      const res = await axios.get(`${API_URL}/client/monthly-reports`);
      setAiReports(res.data.reports || []);
    } catch (error) {
      console.log('AI reports not available:', error);
    }
  };

  // Auto-pay toggle
  const toggleAutoPay = async () => {
    try {
      const newValue = !autoPay;
      await axios.put(`${API_URL}/client/settings/auto-pay?enabled=${newValue}`);
      setAutoPay(newValue);
      toast.success(`Auto-pay ${newValue ? 'enabled' : 'disabled'}`);
    } catch (error) {
      toast.error('Failed to update auto-pay setting');
    }
  };

  // Upgrade plan
  const handleUpgradePlan = async (tier) => {
    try {
      // Create a checkout session for the upgrade
      const res = await axios.post(`${API_URL}/payments/upgrade`, { tier });
      if (res.data.checkout_url) {
        window.location.href = res.data.checkout_url;
      } else {
        toast.success('Upgrade request submitted!');
        setShowUpgradeModal(false);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to process upgrade');
    }
  };

  // Open upgrade modal
  const upgradePlan = () => {
    setShowUpgradeModal(true);
  };

  // Dismiss notification
  const dismissNotification = async (notifId) => {
    try {
      await axios.delete(`${API_URL}/client/notifications/${notifId}`);
      setNotifications(prev => prev.filter(n => n.id !== notifId));
    } catch (error) {
      // Ignore - some are system-generated
    }
  };

  // Get asset URL with backend prefix
  const getAssetUrl = (asset) => {
    if (asset.url?.startsWith('http')) return asset.url;
    const backendUrl = process.env.REACT_APP_BACKEND_URL || '';
    return `${backendUrl}${asset.url}`;
  };

  const sendSupportMessage = async () => {
    if (!supportForm.subject || !supportForm.message) {
      toast.error('Please fill in all fields');
      return;
    }
    
    setSendingMessage(true);
    try {
      await axios.post(`${API_URL}/support/message`, supportForm);
      toast.success('Message sent!');
      setSupportForm({ subject: '', message: '', category: 'general' });
      // Refresh messages
      const res = await axios.get(`${API_URL}/support/messages`);
      setMessages(res.data.messages || []);
    } catch (error) {
      toast.error('Failed to send message');
    } finally {
      setSendingMessage(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-swave-bg flex items-center justify-center">
        <Loader2 className="w-12 h-12 animate-spin text-swave-primary" />
      </div>
    );
  }

  const clientStatus = statusColors[profile?.status] || statusColors.onboarding;

  return (
    <div className="min-h-screen bg-swave-bg flex">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex flex-col w-64 fixed h-screen bg-swave-surface/50 backdrop-blur-xl border-r border-swave-border">
        <div className="p-6">
          <Link to="/" className="flex items-center gap-3">
            <img src={SWAVE_LOGO} alt="SWAVE" className="h-10 w-10 object-contain" />
            <span className="font-outfit font-bold text-xl text-white">SWAVE</span>
          </Link>
        </div>

        <nav className="flex-1 px-4 py-6 overflow-y-auto">
          <ul className="space-y-2">
            {sidebarItems.map((item) => (
              <li key={item.id}>
                <button
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    activeTab === item.id 
                      ? 'bg-swave-primary/10 text-swave-primary' 
                      : 'text-swave-text-muted hover:bg-swave-surface hover:text-white'
                  }`}
                  data-testid={`sidebar-${item.id}`}
                >
                  <item.icon className="w-5 h-5" strokeWidth={1.5} />
                  <span className="font-medium">{item.label}</span>
                  {item.id === 'content' && pendingApprovals.length > 0 && (
                    <span className="ml-auto bg-yellow-500 text-black text-xs font-bold px-1.5 py-0.5 rounded-full">
                      {pendingApprovals.length}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="p-4 border-t border-swave-border">
          <Button
            variant="ghost"
            onClick={handleLogout}
            className="w-full justify-start text-swave-text-muted hover:text-white"
            data-testid="logout-btn"
          >
            <LogOut className="w-5 h-5 mr-3" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-64 bg-swave-surface border-r border-swave-border overflow-y-auto">
            <div className="p-6 flex items-center justify-between">
              <Link to="/" className="flex items-center gap-3">
                <img src={SWAVE_LOGO} alt="SWAVE" className="h-8 w-8 object-contain" />
                <span className="font-outfit font-bold text-lg text-white">SWAVE</span>
              </Link>
              <button onClick={() => setSidebarOpen(false)} className="text-swave-text-muted">
                <X className="w-6 h-6" />
              </button>
            </div>
            <nav className="px-4 py-6">
              <ul className="space-y-2">
                {sidebarItems.map((item) => (
                  <li key={item.id}>
                    <button
                      onClick={() => { setActiveTab(item.id); setSidebarOpen(false); }}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                        activeTab === item.id 
                          ? 'bg-swave-primary/10 text-swave-primary' 
                          : 'text-swave-text-muted hover:bg-swave-surface hover:text-white'
                      }`}
                    >
                      <item.icon className="w-5 h-5" strokeWidth={1.5} />
                      <span className="font-medium">{item.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 lg:ml-64">
        {/* Top Bar */}
        <header className="sticky top-0 z-40 bg-swave-bg/70 backdrop-blur-md border-b border-swave-border">
          <div className="px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button 
                className="lg:hidden text-swave-text-muted"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu className="w-6 h-6" />
              </button>
              <div>
                <h1 className="font-outfit text-2xl font-bold" data-testid="dashboard-title">
                  {sidebarItems.find(i => i.id === activeTab)?.label || 'Dashboard'}
                </h1>
                <p className="text-sm text-swave-text-muted">
                  {profile?.user?.business_name}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              {/* Notification Bell */}
              <div className="relative" ref={notificationsRef}>
                <button 
                  className="p-2 rounded-lg hover:bg-swave-surface text-swave-text-muted hover:text-white transition-colors"
                  onClick={() => setShowNotifications(!showNotifications)}
                  data-testid="notification-bell"
                >
                  <Bell className="w-5 h-5" />
                  {notifications.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                      {notifications.length}
                    </span>
                  )}
                </button>
                
                {/* Notifications Dropdown */}
                <AnimatePresence>
                  {showNotifications && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute right-0 top-full mt-2 w-80 bg-swave-surface border border-swave-border rounded-lg shadow-xl z-50"
                      data-testid="notifications-dropdown"
                    >
                      <div className="p-3 border-b border-swave-border flex items-center justify-between">
                        <h4 className="font-semibold text-sm">Notifications</h4>
                        <button 
                          onClick={() => setShowNotifications(false)}
                          className="text-swave-text-muted hover:text-white"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="max-h-80 overflow-y-auto">
                        {notifications.length > 0 ? (
                          notifications.map((notif) => (
                            <div 
                              key={notif.id}
                              className="p-3 border-b border-swave-border/50 last:border-0 hover:bg-swave-bg/50"
                            >
                              <div className="flex items-start gap-2">
                                <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                                  notif.type === 'approval' ? 'bg-yellow-500' :
                                  notif.type === 'payment' ? 'bg-green-500' :
                                  notif.type === 'system' ? 'bg-blue-500' : 'bg-swave-primary'
                                }`} />
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium">{notif.title}</p>
                                  <p className="text-xs text-swave-text-muted">{notif.message}</p>
                                </div>
                                <button 
                                  onClick={() => dismissNotification(notif.id)}
                                  className="text-swave-text-muted hover:text-white"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="p-4 text-center text-swave-text-muted text-sm">
                            No new notifications
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              
              <div className={`px-3 py-1 rounded-full text-sm font-medium ${clientStatus.bg} ${clientStatus.text}`}>
                {clientStatus.label}
              </div>
              <Link 
                to="/profile" 
                className="w-10 h-10 rounded-full bg-swave-primary/20 flex items-center justify-center hover:ring-2 hover:ring-swave-primary transition-all cursor-pointer"
                title="Edit Profile"
                data-testid="profile-link"
              >
                {profile?.avatar_url ? (
                  <img 
                    src={profile.avatar_url} 
                    alt="Avatar" 
                    className="w-10 h-10 rounded-full object-cover"
                  />
                ) : (
                  <span className="font-semibold text-swave-primary">
                    {user?.business_name?.charAt(0) || 'S'}
                  </span>
                )}
              </Link>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="p-6">
          {/* DASHBOARD TAB */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Welcome Banner with Quick Stats */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-gradient-to-r from-swave-primary/20 via-swave-secondary/10 to-swave-primary/20 rounded-2xl p-6 border border-swave-primary/20"
              >
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div>
                    <h2 className="font-outfit text-2xl font-bold mb-2" data-testid="welcome-message">
                      Welcome back, {user?.business_name}! 👋
                    </h2>
                    <p className="text-swave-text-muted">
                      Your {profile?.user?.tier?.toUpperCase() || 'GROWTH'} system is {profile?.status || 'in progress'}.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Button 
                      onClick={() => setActiveTab('content')}
                      variant="outline"
                      className="border-swave-border hover:border-swave-primary"
                      data-testid="view-content-btn"
                    >
                      <FileText className="w-4 h-4 mr-2" />
                      View Content
                    </Button>
                    <Button 
                      onClick={() => setActiveTab('onboarding')}
                      className="bg-swave-secondary hover:bg-swave-secondary-glow rounded-full shadow-glow-orange"
                      data-testid="next-action-btn"
                    >
                      Next Action
                      <ChevronRight className="ml-1 w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </motion.div>

              {/* Priority Actions - NEW */}
              {(pendingApprovals.length > 0 || (invoices?.invoices || []).filter(i => i.status === 'pending' || i.status === 'overdue').length > 0) && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-gradient-to-r from-yellow-500/10 to-orange-500/10 rounded-xl p-4 border border-yellow-500/20"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-full bg-yellow-500/20 flex items-center justify-center">
                      <AlertCircle className="w-5 h-5 text-yellow-500" />
                    </div>
                    <div>
                      <h3 className="font-outfit font-semibold">Action Required</h3>
                      <p className="text-sm text-swave-text-muted">These items need your attention</p>
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {pendingApprovals.length > 0 && (
                      <button 
                        onClick={() => setActiveTab('content')}
                        className="flex items-center gap-3 p-3 bg-swave-surface/50 rounded-lg border border-yellow-500/30 hover:border-yellow-500 transition-colors text-left"
                        data-testid="action-pending-approvals"
                      >
                        <Clock className="w-5 h-5 text-yellow-500 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm">{pendingApprovals.length} Content Awaiting Approval</p>
                          <p className="text-xs text-swave-text-muted">Review and approve your content</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-yellow-500" />
                      </button>
                    )}
                    {(invoices?.invoices || []).filter(i => i.status === 'pending' || i.status === 'overdue').length > 0 && (
                      <button 
                        onClick={() => setActiveTab('payments')}
                        className="flex items-center gap-3 p-3 bg-swave-surface/50 rounded-lg border border-orange-500/30 hover:border-orange-500 transition-colors text-left"
                        data-testid="action-pending-invoices"
                      >
                        <CreditCard className="w-5 h-5 text-orange-500 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm">{(invoices?.invoices || []).filter(i => i.status === 'pending' || i.status === 'overdue').length} Invoice{(invoices?.invoices || []).filter(i => i.status === 'pending' || i.status === 'overdue').length > 1 ? 's' : ''} Due</p>
                          <p className="text-xs text-swave-text-muted">View and pay your invoices</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-orange-500" />
                      </button>
                    )}
                  </div>
                </motion.div>
              )}

              {/* Plan & Usage Card - NEW */}
              {tierUsage && (
                <Card className="bg-swave-surface border-swave-border overflow-hidden">
                  <CardContent className="p-0">
                    <div className="grid md:grid-cols-2">
                      {/* Plan Info */}
                      <div className="p-6 border-b md:border-b-0 md:border-r border-swave-border">
                        <div className="flex items-center justify-between mb-4">
                          <div>
                            <span className="text-xs text-swave-text-muted uppercase tracking-wide">Your Plan</span>
                            <h3 className="font-outfit text-xl font-bold text-swave-primary">{tierUsage.tier_name}</h3>
                          </div>
                          <Badge className={`${
                            tierUsage.tier === 'scale' ? 'bg-purple-500/20 text-purple-400' :
                            tierUsage.tier === 'growth' ? 'bg-green-500/20 text-green-400' :
                            'bg-blue-500/20 text-blue-400'
                          } border-none`}>
                            {tierUsage.tier?.toUpperCase()}
                          </Badge>
                        </div>
                        <div className="space-y-3">
                          <div className="flex items-center gap-2 text-sm">
                            <span className="text-swave-text-muted">Monthly Cost:</span>
                            <span className="font-semibold">{tierUsage.currency}{tierUsage.monthly_cost}/month</span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {tierUsage.features?.reels_enabled && (
                              <span className="text-xs px-2 py-1 rounded-full bg-green-500/10 text-green-400">Reels</span>
                            )}
                            {tierUsage.features?.carousels_enabled && (
                              <span className="text-xs px-2 py-1 rounded-full bg-green-500/10 text-green-400">Carousels</span>
                            )}
                            {tierUsage.features?.funnels_enabled && (
                              <span className="text-xs px-2 py-1 rounded-full bg-green-500/10 text-green-400">Funnels</span>
                            )}
                            {!tierUsage.features?.reels_enabled && (
                              <span className="text-xs px-2 py-1 rounded-full bg-swave-bg text-swave-text-muted">Reels Locked</span>
                            )}
                          </div>
                        </div>
                        {tierUsage.upgrade_available && (
                          <Button 
                            onClick={() => setShowUpgradeModal(true)}
                            className="w-full mt-4 bg-gradient-to-r from-swave-primary to-swave-secondary hover:opacity-90"
                            size="sm"
                          >
                            <TrendingUp className="w-4 h-4 mr-2" />
                            Upgrade Plan
                          </Button>
                        )}
                      </div>
                      
                      {/* Usage Stats */}
                      <div className="p-6">
                        <span className="text-xs text-swave-text-muted uppercase tracking-wide">This Month&apos;s Usage</span>
                        <div className="mt-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm">Posts Created</span>
                            <span className="font-semibold">
                              {tierUsage.usage?.posts_used} / {tierUsage.usage?.posts_limit}
                            </span>
                          </div>
                          <div className="w-full h-3 bg-swave-bg rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full transition-all ${
                                tierUsage.usage?.posts_percentage > 90 ? 'bg-red-500' :
                                tierUsage.usage?.posts_percentage > 70 ? 'bg-yellow-500' :
                                'bg-swave-primary'
                              }`}
                              style={{ width: `${Math.min(tierUsage.usage?.posts_percentage || 0, 100)}%` }}
                            />
                          </div>
                          <p className="text-xs text-swave-text-muted mt-2">
                            {tierUsage.usage?.posts_remaining === 'Unlimited' 
                              ? 'Unlimited posts available' 
                              : `${tierUsage.usage?.posts_remaining} posts remaining`
                            }
                          </p>
                        </div>
                        {tierUsage.usage?.posts_percentage >= 80 && tierUsage.upgrade_available && (
                          <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                            <p className="text-xs text-yellow-400">
                              <AlertCircle className="w-3 h-3 inline mr-1" />
                              Running low on posts! Upgrade for more content capacity.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* System at a Glance - Enhanced with Click Actions */}
              <div>
                <h3 className="font-outfit text-lg font-semibold mb-4 flex items-center gap-2">
                  <Layers className="w-5 h-5 text-swave-primary" />
                  Your System at a Glance
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { icon: Globe, title: 'Website', status: profile?.system?.website?.status || 'pending', tab: 'system' },
                    { icon: Smartphone, title: 'App', status: profile?.system?.app?.status || 'pending', included: profile?.system?.app?.included, tab: 'system' },
                    { icon: Share2, title: 'Social Media', status: profile?.system?.social?.status || 'pending', included: profile?.system?.social?.included, tab: 'content' },
                    { icon: PieChart, title: 'Analytics', status: profile?.system?.analytics?.status || 'active', tab: 'analytics' }
                  ].map((item, i) => {
                    const statusInfo = statusColors[item.status] || statusColors.pending;
                    return (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                      >
                        <Card 
                          className="bg-swave-surface border-swave-border cursor-pointer hover:border-swave-primary/50 transition-all"
                          onClick={() => setActiveTab(item.tab)}
                        >
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between mb-3">
                              <div className="w-10 h-10 rounded-lg bg-swave-primary/10 flex items-center justify-center">
                                <item.icon className="w-5 h-5 text-swave-primary" />
                              </div>
                              <span className={`px-2 py-1 rounded text-xs font-medium ${statusInfo.bg} ${statusInfo.text}`}>
                                {statusInfo.label}
                              </span>
                            </div>
                            <h4 className="font-semibold">{item.title}</h4>
                            {item.included === false && (
                              <p className="text-xs text-swave-text-muted mt-1">Upgrade to unlock</p>
                            )}
                          </CardContent>
                        </Card>
                      </motion.div>
                    );
                  })}
                </div>
              </div>

              {/* Quick Actions - NEW */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader className="pb-2">
                  <CardTitle className="font-outfit text-base flex items-center gap-2">
                    <Zap className="w-5 h-5 text-swave-secondary" />
                    Quick Actions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <Button 
                      variant="outline" 
                      className="h-auto py-4 flex-col gap-2 border-swave-border hover:bg-swave-primary/10 hover:border-swave-primary/50 group"
                      onClick={() => setActiveTab('content')}
                      data-testid="quick-review-content"
                    >
                      <div className="w-10 h-10 rounded-full bg-swave-primary/10 flex items-center justify-center group-hover:bg-swave-primary/20 transition-colors">
                        <FileText className="w-5 h-5 text-swave-primary" />
                      </div>
                      <span className="text-xs font-medium">Review Content</span>
                    </Button>
                    <Button 
                      variant="outline" 
                      className="h-auto py-4 flex-col gap-2 border-swave-border hover:bg-blue-500/10 hover:border-blue-500/50 group"
                      onClick={() => setActiveTab('analytics')}
                      data-testid="quick-analytics"
                    >
                      <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center group-hover:bg-blue-500/20 transition-colors">
                        <BarChart3 className="w-5 h-5 text-blue-500" />
                      </div>
                      <span className="text-xs font-medium">View Analytics</span>
                    </Button>
                    <Button 
                      variant="outline" 
                      className="h-auto py-4 flex-col gap-2 border-swave-border hover:bg-green-500/10 hover:border-green-500/50 group"
                      onClick={() => setActiveTab('support')}
                      data-testid="quick-support"
                    >
                      <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center group-hover:bg-green-500/20 transition-colors">
                        <MessageSquare className="w-5 h-5 text-green-500" />
                      </div>
                      <span className="text-xs font-medium">Get Support</span>
                    </Button>
                    <Link to="/profile">
                      <Button 
                        variant="outline" 
                        className="w-full h-auto py-4 flex-col gap-2 border-swave-border hover:bg-purple-500/10 hover:border-purple-500/50 group"
                        data-testid="quick-profile"
                      >
                        <div className="w-10 h-10 rounded-full bg-purple-500/10 flex items-center justify-center group-hover:bg-purple-500/20 transition-colors">
                          <Settings className="w-5 h-5 text-purple-500" />
                        </div>
                        <span className="text-xs font-medium">Edit Profile</span>
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>

              {/* Stats Grid - Enhanced */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Leads', value: stats?.total_leads || 0, trend: 12, icon: TrendingUp, color: 'text-green-500', bg: 'bg-green-500/10' },
                  { label: 'Total Bookings', value: stats?.total_bookings || 0, trend: 8, icon: TrendingUp, color: 'text-blue-500', bg: 'bg-blue-500/10' },
                  { label: 'Quiz Completions', value: stats?.total_quiz_completions || 0, trend: 15, icon: TrendingUp, color: 'text-purple-500', bg: 'bg-purple-500/10' },
                  { label: 'Conversion Rate', value: `${stats?.conversion_rate || 0}%`, trend: null, icon: ArrowUpRight, color: 'text-swave-secondary', bg: 'bg-swave-secondary/10' }
                ].map((stat, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                  >
                    <Card 
                      className="bg-swave-surface border-swave-border cursor-pointer hover:border-swave-primary/50 transition-all"
                      onClick={() => setActiveTab('analytics')}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-sm text-swave-text-muted">{stat.label}</p>
                          <div className={`w-8 h-8 rounded-lg ${stat.bg} flex items-center justify-center`}>
                            <stat.icon className={`w-4 h-4 ${stat.color}`} />
                          </div>
                        </div>
                        <div className="flex items-end justify-between">
                          <p className="font-outfit text-3xl font-bold">{stat.value}</p>
                          {stat.trend && (
                            <div className="flex items-center text-swave-success text-sm">
                              <TrendingUp className="w-4 h-4 mr-1" />
                              +{stat.trend}%
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>

              {/* Charts Row */}
              <div className="grid lg:grid-cols-2 gap-6">
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="font-outfit text-lg">Weekly Leads</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-48 flex items-end gap-3">
                      {(stats?.daily_leads || Array(7).fill({ day: '-', value: 0 })).map((d, i) => (
                        <div key={i} className="flex-1 flex flex-col items-center gap-2">
                          <div 
                            className="w-full bg-gradient-to-t from-swave-primary to-swave-primary/50 rounded-t transition-all"
                            style={{ height: `${Math.max(d.value * 20, 8)}%` }}
                          />
                          <span className="text-xs text-swave-text-muted">{d.day}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="font-outfit text-lg">Weekly Bookings</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-48 flex items-end gap-3">
                      {(stats?.daily_bookings || Array(7).fill({ day: '-', value: 0 })).map((d, i) => (
                        <div key={i} className="flex-1 flex flex-col items-center gap-2">
                          <div 
                            className="w-full bg-gradient-to-t from-swave-secondary to-swave-secondary/50 rounded-t transition-all"
                            style={{ height: `${Math.max(d.value * 20, 8)}%` }}
                          />
                          <span className="text-xs text-swave-text-muted">{d.day}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Quick Actions */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit text-lg">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="grid md:grid-cols-3 gap-4">
                  <Button 
                    variant="outline"
                    className="justify-start border-swave-border hover:bg-swave-surface-highlight"
                    onClick={() => setActiveTab('onboarding')}
                  >
                    <ClipboardCheck className="w-5 h-5 mr-3 text-swave-primary" />
                    Complete Onboarding
                  </Button>
                  <Button 
                    variant="outline"
                    className="justify-start border-swave-border hover:bg-swave-surface-highlight"
                    onClick={() => setActiveTab('analytics')}
                  >
                    <BarChart3 className="w-5 h-5 mr-3 text-swave-secondary" />
                    View Analytics
                  </Button>
                  <Button 
                    variant="outline"
                    className="justify-start border-swave-border hover:bg-swave-surface-highlight"
                    onClick={() => setActiveTab('support')}
                  >
                    <MessageSquare className="w-5 h-5 mr-3 text-swave-success" />
                    Contact Support
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}

          {/* MY SYSTEM TAB */}
          {activeTab === 'system' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <p className="text-swave-text-muted">Everything SWAVE manages for your business.</p>
                <div className="text-sm">
                  <span className="text-swave-text-muted">Your Tier: </span>
                  <span className={`font-semibold ${
                    profile?.tier === 'scale' ? 'text-swave-secondary' :
                    profile?.tier === 'growth' ? 'text-swave-primary' : 'text-blue-500'
                  }`}>
                    {profile?.tier?.charAt(0).toUpperCase() + profile?.tier?.slice(1) || 'Starter'}
                  </span>
                </div>
              </div>
              
              <div className="grid md:grid-cols-2 gap-6">
                {[
                  {
                    icon: Globe,
                    title: 'Website',
                    status: profile?.system?.website?.status || 'building',
                    included: true,
                    features: ['Professional design', 'Mobile optimized', 'SEO basics', 'Booking integration'],
                    description: 'Your online storefront that converts visitors to customers.',
                    metrics: { visitors: 1247, leads: 89, conversion: '7.1%' },
                    lastUpdated: '2 days ago'
                  },
                  {
                    icon: Smartphone,
                    title: 'Custom App',
                    status: profile?.system?.app?.status || (profile?.tier === 'scale' ? 'building' : 'pending'),
                    included: profile?.tier === 'scale' || profile?.system?.app?.included,
                    features: ['Customer bookings', 'Push notifications', 'Loyalty tracking', 'In-app payments'],
                    description: 'A dedicated app for your customers to book and engage.',
                    upgrade: profile?.tier !== 'scale' && !profile?.system?.app?.included,
                    metrics: profile?.tier === 'scale' ? { downloads: 156, activeUsers: 89, bookings: 34 } : null
                  },
                  {
                    icon: Share2,
                    title: 'Social Media',
                    status: profile?.system?.social?.status || 'live',
                    included: profile?.tier !== 'starter' || profile?.system?.social?.included,
                    features: ['Content calendar', 'Post scheduling', 'Story templates', 'Monthly strategy'],
                    description: 'Consistent social presence that builds your brand.',
                    upgrade: profile?.tier === 'starter' && !profile?.system?.social?.included,
                    metrics: { posts: 24, reach: '12.5K', engagement: '4.2%' },
                    platforms: ['instagram', 'facebook', 'tiktok']
                  },
                  {
                    icon: PieChart,
                    title: 'Analytics & Insights',
                    status: 'live',
                    included: true,
                    features: ['Lead tracking', 'Booking analytics', 'Growth reports', 'Performance insights'],
                    description: "Understand what's working and where to improve.",
                    metrics: { dataPoints: '2.4K', reports: 4, alerts: 2 }
                  }
                ].map((system, i) => {
                  const statusInfo = statusColors[system.status] || statusColors.pending;
                  return (
                    <Card key={i} className={`bg-swave-surface border-swave-border ${system.upgrade ? 'opacity-60' : ''}`}>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`w-12 h-12 rounded-xl ${system.included ? 'bg-swave-primary/10' : 'bg-gray-500/10'} flex items-center justify-center`}>
                              <system.icon className={`w-6 h-6 ${system.included ? 'text-swave-primary' : 'text-gray-500'}`} />
                            </div>
                            <div>
                              <CardTitle className="font-outfit">{system.title}</CardTitle>
                              <span className={`text-xs px-2 py-0.5 rounded ${statusInfo.bg} ${statusInfo.text}`}>
                                {statusInfo.label}
                              </span>
                            </div>
                          </div>
                          {system.upgrade && (
                            <Button size="sm" variant="outline" className="border-swave-secondary text-swave-secondary" onClick={upgradePlan}>
                              Upgrade
                            </Button>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <p className="text-swave-text-muted text-sm">{system.description}</p>
                        
                        {/* Metrics Row */}
                        {system.metrics && system.included && (
                          <div className="grid grid-cols-3 gap-2 py-3 border-y border-swave-border">
                            {Object.entries(system.metrics).map(([key, value]) => (
                              <div key={key} className="text-center">
                                <p className="text-lg font-bold text-white">{value}</p>
                                <p className="text-xs text-swave-text-muted capitalize">{key.replace(/([A-Z])/g, ' $1')}</p>
                              </div>
                            ))}
                          </div>
                        )}
                        
                        {/* Features */}
                        <div>
                          <p className="text-xs font-medium text-swave-text-muted mb-2">Included Features:</p>
                          <ul className="space-y-1.5">
                            {system.features.map((f, j) => (
                              <li key={j} className="flex items-center gap-2 text-sm">
                                <CheckCircle2 className={`w-4 h-4 flex-shrink-0 ${system.included ? 'text-swave-success' : 'text-gray-500'}`} />
                                <span className={system.included ? '' : 'text-gray-500'}>{f}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        
                        {/* Platforms for Social */}
                        {system.platforms && system.included && (
                          <div className="flex items-center gap-2 pt-2">
                            <span className="text-xs text-swave-text-muted">Connected:</span>
                            {system.platforms.map(p => {
                              const pInfo = platformIcons[p];
                              return (
                                <span key={p} className={`text-xs px-2 py-0.5 rounded ${pInfo?.bg} ${pInfo?.color}`}>
                                  {pInfo?.name || p}
                                </span>
                              );
                            })}
                          </div>
                        )}
                        
                        {/* Last Updated */}
                        {system.lastUpdated && system.included && (
                          <p className="text-xs text-swave-text-muted pt-2 border-t border-swave-border">
                            Last updated: {system.lastUpdated}
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
              
              {/* Quick Stats Summary */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit text-base">System Health Overview</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center p-4 bg-swave-bg rounded-lg">
                      <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-2">
                        <CheckCircle2 className="w-5 h-5 text-green-500" />
                      </div>
                      <p className="text-2xl font-bold text-green-500">3</p>
                      <p className="text-xs text-swave-text-muted">Systems Active</p>
                    </div>
                    <div className="text-center p-4 bg-swave-bg rounded-lg">
                      <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center mx-auto mb-2">
                        <TrendingUp className="w-5 h-5 text-blue-500" />
                      </div>
                      <p className="text-2xl font-bold text-blue-500">99.9%</p>
                      <p className="text-xs text-swave-text-muted">Uptime</p>
                    </div>
                    <div className="text-center p-4 bg-swave-bg rounded-lg">
                      <div className="w-10 h-10 rounded-full bg-swave-primary/10 flex items-center justify-center mx-auto mb-2">
                        <Clock className="w-5 h-5 text-swave-primary" />
                      </div>
                      <p className="text-2xl font-bold text-swave-primary">24/7</p>
                      <p className="text-xs text-swave-text-muted">Monitoring</p>
                    </div>
                    <div className="text-center p-4 bg-swave-bg rounded-lg">
                      <div className="w-10 h-10 rounded-full bg-swave-secondary/10 flex items-center justify-center mx-auto mb-2">
                        <AlertCircle className="w-5 h-5 text-swave-secondary" />
                      </div>
                      <p className="text-2xl font-bold text-swave-secondary">0</p>
                      <p className="text-xs text-swave-text-muted">Issues</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* CONTENT TAB - Client Approval System */}
          {activeTab === 'content' && (
            <div className="space-y-6">
              {/* Header with summary */}
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-outfit text-xl font-bold">Content Approvals</h2>
                  <p className="text-sm text-swave-text-muted">Review and approve content before it goes live</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-yellow-500">{pendingApprovals.length}</p>
                    <p className="text-xs text-swave-text-muted">Pending</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-green-500">{contentPosts.filter(p => p.status === 'approved' || p.status === 'scheduled').length}</p>
                    <p className="text-xs text-swave-text-muted">Approved</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-emerald-500">{contentPosts.filter(p => p.status === 'published').length}</p>
                    <p className="text-xs text-swave-text-muted">Published</p>
                  </div>
                </div>
              </div>

              {/* Pending Approvals Alert */}
              {pendingApprovals.length > 0 && (
                <Card className="bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border-yellow-500/30">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-yellow-500/20 flex items-center justify-center">
                        <Clock className="w-5 h-5 text-yellow-500" />
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-yellow-400">{pendingApprovals.length} post{pendingApprovals.length > 1 ? 's' : ''} waiting for your approval</p>
                        <p className="text-sm text-swave-text-muted">Review below to approve or request changes</p>
                      </div>
                      <Button 
                        size="sm"
                        variant="outline"
                        className="border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/10"
                        onClick={() => {
                          const el = document.getElementById('pending-approvals');
                          el?.scrollIntoView({ behavior: 'smooth' });
                        }}
                      >
                        Review Now
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
              
              {/* Pending Approval Posts - Social Media Style Preview */}
              {pendingApprovals.length > 0 && (
                <div className="space-y-4" id="pending-approvals">
                  <h3 className="font-outfit font-semibold text-lg flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse"></span>
                    Needs Your Approval
                  </h3>
                  <div className="grid md:grid-cols-2 gap-6">
                    {pendingApprovals.map((post) => {
                      const platform = platformIcons[post.platform] || platformIcons.instagram;
                      const mediaUrl = post.media_urls?.[0]?.url || post.media_urls?.[0];
                      const isVideo = post.media_urls?.[0]?.is_video || mediaUrl?.match(/\.(mp4|mov|webm)$/i);
                      
                      return (
                        <Card key={post.id} className="bg-swave-surface border-swave-border overflow-hidden">
                          {/* Social Media Style Header */}
                          <div className="p-3 border-b border-swave-border flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-full ${platform.bg} flex items-center justify-center`}>
                              {post.platform === 'instagram' && <Instagram className={`w-5 h-5 ${platform.color}`} />}
                              {post.platform === 'facebook' && <Facebook className={`w-5 h-5 ${platform.color}`} />}
                              {post.platform === 'tiktok' && <Music className={`w-5 h-5 ${platform.color}`} />}
                              {!['instagram', 'facebook', 'tiktok'].includes(post.platform) && (
                                <span className={`text-sm font-bold ${platform.color}`}>{platform.name?.charAt(0)}</span>
                              )}
                            </div>
                            <div className="flex-1">
                              <p className="font-semibold text-sm">{profile?.business_name || 'Your Business'}</p>
                              <p className="text-xs text-swave-text-muted">{platform.name}</p>
                            </div>
                            <span className="text-xs px-2 py-1 rounded-full bg-yellow-500/20 text-yellow-400 font-medium">
                              Pending Approval
                            </span>
                          </div>
                          
                          {/* Media Preview */}
                          {mediaUrl && (
                            <div className="aspect-square bg-swave-bg relative overflow-hidden">
                              {isVideo ? (
                                <div className="w-full h-full flex items-center justify-center">
                                  <video 
                                    src={mediaUrl} 
                                    className="max-w-full max-h-full object-contain"
                                    controls
                                  />
                                </div>
                              ) : (
                                <img 
                                  src={mediaUrl} 
                                  alt="Post preview" 
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    e.target.style.display = 'none';
                                  }}
                                />
                              )}
                            </div>
                          )}
                          
                          {/* Caption Preview */}
                          <div className="p-4 space-y-3">
                            <div className="text-sm">
                              <span className="font-semibold mr-2">{profile?.business_name?.toLowerCase().replace(/\s/g, '') || 'yourbusiness'}</span>
                              <span className="whitespace-pre-wrap">{post.content?.substring(0, 200)}{post.content?.length > 200 ? '...' : ''}</span>
                            </div>
                            {post.hashtags && (
                              <p className="text-sm text-swave-primary">{post.hashtags}</p>
                            )}
                            {post.cta && (
                              <p className="text-xs text-swave-secondary bg-swave-secondary/10 px-2 py-1 rounded inline-block">
                                CTA: {post.cta}
                              </p>
                            )}
                            <p className="text-xs text-swave-text-muted">
                              {post.scheduled_date 
                                ? `Scheduled: ${new Date(post.scheduled_date).toLocaleDateString()} at ${new Date(post.scheduled_date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`
                                : 'Schedule pending your approval'
                              }
                            </p>
                          </div>
                          
                          {/* Action Buttons */}
                          <div className="p-4 pt-0 space-y-3">
                            <div className="flex gap-2">
                              <Button 
                                onClick={() => approvePost(post.id)}
                                className="bg-green-600 hover:bg-green-700 flex-1"
                              >
                                <CheckCircle2 className="w-4 h-4 mr-2" />
                                Approve
                              </Button>
                              <Button 
                                variant="outline"
                                className="border-swave-border flex-1"
                                onClick={() => setSelectedPost(selectedPost === post.id ? null : post.id)}
                              >
                                Request Changes
                              </Button>
                            </div>
                            
                            {/* Feedback Form */}
                            <AnimatePresence>
                              {selectedPost === post.id && (
                                <motion.div
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  className="space-y-2 overflow-hidden"
                                >
                                  <Textarea 
                                    value={feedbackText}
                                    onChange={(e) => setFeedbackText(e.target.value)}
                                    placeholder="What changes would you like? Be specific so we can make it perfect."
                                    className="input-swave min-h-[80px]"
                                  />
                                  <div className="flex gap-2">
                                    <Button 
                                      onClick={() => requestChanges(post.id)}
                                      className="bg-swave-secondary hover:bg-swave-secondary/80 flex-1"
                                      disabled={!feedbackText.trim()}
                                    >
                                      <Send className="w-4 h-4 mr-2" />
                                      Send Feedback
                                    </Button>
                                    <Button 
                                      variant="ghost"
                                      onClick={() => { setSelectedPost(null); setFeedbackText(''); }}
                                    >
                                      Cancel
                                    </Button>
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* All Content Grid */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-outfit font-semibold text-lg">All Content</h3>
                  <div className="flex gap-2">
                    {['all', 'approved', 'scheduled', 'published'].map((filter) => (
                      <button
                        key={filter}
                        className={`text-xs px-3 py-1 rounded-full transition-colors ${
                          filter === 'all' 
                            ? 'bg-swave-primary text-white' 
                            : 'bg-swave-bg text-swave-text-muted hover:bg-swave-surface'
                        }`}
                      >
                        {filter.charAt(0).toUpperCase() + filter.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
                
                {contentPosts.length > 0 ? (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {contentPosts.filter(p => p.status !== 'pending_review' && p.status !== 'pending_approval').map((post) => {
                      const platform = platformIcons[post.platform] || platformIcons.instagram;
                      const status = statusColors[post.status] || statusColors.draft;
                      const mediaUrl = post.media_urls?.[0]?.url || post.media_urls?.[0];
                      
                      return (
                        <Card key={post.id} className="bg-swave-surface border-swave-border overflow-hidden group hover:border-swave-primary/50 transition-colors">
                          {/* Thumbnail */}
                          <div className="aspect-video bg-swave-bg relative overflow-hidden">
                            {mediaUrl ? (
                              <img 
                                src={mediaUrl} 
                                alt={post.title}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                }}
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <FileText className="w-8 h-8 text-swave-text-muted" />
                              </div>
                            )}
                            <div className="absolute top-2 right-2">
                              <span className={`text-[10px] px-2 py-0.5 rounded ${status.bg} ${status.text} font-medium`}>
                                {status.label}
                              </span>
                            </div>
                            <div className="absolute bottom-2 left-2">
                              <div className={`w-6 h-6 rounded ${platform.bg} flex items-center justify-center`}>
                                <span className={`text-[10px] font-bold ${platform.color}`}>{platform.name?.charAt(0)}</span>
                              </div>
                            </div>
                          </div>
                          
                          {/* Info */}
                          <CardContent className="p-3">
                            <p className="font-medium text-sm truncate">{post.title}</p>
                            <p className="text-xs text-swave-text-muted mt-1">
                              {post.scheduled_date 
                                ? new Date(post.scheduled_date).toLocaleDateString()
                                : 'Not scheduled'
                              }
                            </p>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                ) : (
                  <Card className="bg-swave-surface border-swave-border">
                    <CardContent className="p-12 text-center">
                      <FileText className="w-16 h-16 text-swave-text-muted mx-auto mb-4 opacity-50" />
                      <h3 className="font-semibold mb-2">No Content Yet</h3>
                      <p className="text-swave-text-muted">The SWAVE team will create posts for you soon!</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          )}

          {/* ONBOARDING TAB */}
          {activeTab === 'onboarding' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <p className="text-swave-text-muted">Complete these steps to launch your system.</p>
                <span className="font-semibold text-swave-primary">{profile?.onboarding?.progress || 0}% Complete</span>
              </div>
              
              <Progress value={profile?.onboarding?.progress || 0} className="h-3" />
              
              <div className="space-y-4">
                {(profile?.onboarding?.checklist || []).map((item, i) => {
                  const isCompleted = item.status === 'approved';
                  const isSubmitted = item.status === 'submitted';
                  
                  return (
                    <Card key={i} className={`bg-swave-surface border-swave-border ${isCompleted ? 'border-swave-success/50' : ''}`}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                              isCompleted ? 'bg-swave-success/10' : isSubmitted ? 'bg-yellow-500/10' : 'bg-swave-bg'
                            }`}>
                              {isCompleted ? (
                                <CheckCircle2 className="w-5 h-5 text-swave-success" />
                              ) : isSubmitted ? (
                                <Clock className="w-5 h-5 text-yellow-500" />
                              ) : (
                                <AlertCircle className="w-5 h-5 text-swave-text-muted" />
                              )}
                            </div>
                            <div>
                              <h4 className="font-semibold">{item.title}</h4>
                              <p className="text-sm text-swave-text-muted">{item.description}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`text-xs px-2 py-1 rounded ${
                              isCompleted ? 'bg-swave-success/10 text-swave-success' :
                              isSubmitted ? 'bg-yellow-500/10 text-yellow-500' :
                              'bg-gray-500/10 text-gray-400'
                            }`}>
                              {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                            </span>
                            {!isCompleted && (
                              <Button 
                                size="sm" 
                                onClick={() => updateOnboardingItem(item.id, isSubmitted ? 'approved' : 'submitted')}
                                className={isSubmitted ? 'bg-swave-success hover:bg-swave-success/80' : 'bg-swave-primary hover:bg-swave-primary-glow'}
                              >
                                {isSubmitted ? 'Approve' : 'Submit'}
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
              
              <Card className="bg-swave-primary/5 border-swave-primary/20">
                <CardContent className="p-4">
                  <p className="text-sm text-swave-text-muted">
                    <strong className="text-white">Note:</strong> Build work starts once checklist is 80% complete. 
                    This ensures we have everything needed to deliver your system on time.
                  </p>
                </CardContent>
              </Card>

              {/* Brand Assets Upload */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit text-base flex items-center gap-2">
                    <Upload className="w-5 h-5 text-swave-primary" />
                    Brand Assets
                  </CardTitle>
                  <CardDescription>Upload your logo, photos, and other brand materials</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid sm:grid-cols-3 gap-4">
                    {/* Logo Upload */}
                    <div className="p-4 border-2 border-dashed border-swave-border rounded-lg text-center hover:border-swave-primary/50 transition-colors">
                      <input
                        type="file"
                        id="logo-upload"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleAssetUpload(e, 'logo')}
                        disabled={uploadingAsset}
                      />
                      <label htmlFor="logo-upload" className="cursor-pointer">
                        <div className="w-12 h-12 mx-auto mb-2 rounded-lg bg-swave-primary/10 flex items-center justify-center">
                          <ImageIcon className="w-6 h-6 text-swave-primary" />
                        </div>
                        <p className="text-sm font-medium">Logo</p>
                        <p className="text-xs text-swave-text-muted">PNG, SVG, or JPEG</p>
                      </label>
                    </div>

                    {/* Photos Upload */}
                    <div className="p-4 border-2 border-dashed border-swave-border rounded-lg text-center hover:border-swave-secondary/50 transition-colors">
                      <input
                        type="file"
                        id="photo-upload"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleAssetUpload(e, 'photo')}
                        disabled={uploadingAsset}
                      />
                      <label htmlFor="photo-upload" className="cursor-pointer">
                        <div className="w-12 h-12 mx-auto mb-2 rounded-lg bg-swave-secondary/10 flex items-center justify-center">
                          <Camera className="w-6 h-6 text-swave-secondary" />
                        </div>
                        <p className="text-sm font-medium">Photos</p>
                        <p className="text-xs text-swave-text-muted">Product, team, location</p>
                      </label>
                    </div>

                    {/* Video Upload */}
                    <div className="p-4 border-2 border-dashed border-swave-border rounded-lg text-center hover:border-blue-500/50 transition-colors">
                      <input
                        type="file"
                        id="video-upload"
                        accept="video/*"
                        className="hidden"
                        onChange={(e) => handleAssetUpload(e, 'video')}
                        disabled={uploadingAsset}
                      />
                      <label htmlFor="video-upload" className="cursor-pointer">
                        <div className="w-12 h-12 mx-auto mb-2 rounded-lg bg-blue-500/10 flex items-center justify-center">
                          <Video className="w-6 h-6 text-blue-500" />
                        </div>
                        <p className="text-sm font-medium">Videos</p>
                        <p className="text-xs text-swave-text-muted">Up to 2GB</p>
                      </label>
                    </div>
                  </div>

                  {uploadingAsset && (
                    <div className="flex items-center justify-center py-4">
                      <Loader2 className="w-6 h-6 animate-spin text-swave-primary mr-2" />
                      <span className="text-sm text-swave-text-muted">Uploading...</span>
                    </div>
                  )}

                  {/* Uploaded Assets */}
                  {clientAssets.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium mb-3">Uploaded Assets ({clientAssets.length})</h4>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {clientAssets.map((asset) => (
                          <div key={asset.id} className="relative group">
                            {asset.content_type?.startsWith('image/') ? (
                              <img 
                                src={getAssetUrl(asset)} 
                                alt={asset.original_name}
                                className="w-full h-20 object-cover rounded-lg border border-swave-border"
                                onError={(e) => {
                                  e.target.onerror = null;
                                  e.target.style.display = 'none';
                                  // Create fallback element safely
                                  const fallback = document.createElement('div');
                                  fallback.className = 'w-full h-20 rounded-lg border border-swave-border bg-swave-bg flex items-center justify-center';
                                  fallback.innerHTML = '<span class="text-xs text-swave-text-muted">Image</span>';
                                  if (e.target.parentElement) {
                                    e.target.parentElement.insertBefore(fallback, e.target);
                                  }
                                }}
                              />
                            ) : (
                              <div className="w-full h-20 rounded-lg border border-swave-border bg-swave-bg flex items-center justify-center">
                                <Video className="w-8 h-8 text-swave-text-muted" />
                              </div>
                            )}
                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                              <button 
                                onClick={() => deleteAsset(asset.id)}
                                className="p-2 bg-red-500 rounded-full hover:bg-red-600"
                              >
                                <Trash2 className="w-4 h-4 text-white" />
                              </button>
                            </div>
                            <p className="text-xs text-swave-text-muted mt-1 truncate">{asset.original_name}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* ANALYTICS TAB */}
          {activeTab === 'analytics' && (
            <div className="space-y-6">
              <p className="text-swave-text-muted">Your business performance at a glance.</p>
              
              {/* Summary Cards */}
              <div className="grid md:grid-cols-4 gap-4">
                {[
                  { label: 'Leads This Month', value: analytics?.monthly_summary?.leads || 0 },
                  { label: 'Bookings This Month', value: analytics?.monthly_summary?.bookings || 0 },
                  { label: 'Quiz Completions', value: analytics?.monthly_summary?.quiz_completions || 0 },
                  { label: 'Conversion Rate', value: `${analytics?.monthly_summary?.conversion_rate || 0}%` }
                ].map((stat, i) => (
                  <Card key={i} className="bg-swave-surface border-swave-border">
                    <CardContent className="p-4 text-center">
                      <p className="text-sm text-swave-text-muted mb-1">{stat.label}</p>
                      <p className="font-outfit text-3xl font-bold text-swave-primary">{stat.value}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Tier Distribution */}
              <div className="grid lg:grid-cols-2 gap-6">
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="font-outfit">Quiz Results by Tier</CardTitle>
                    <CardDescription>How visitors are being scored</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {(analytics?.tier_distribution || []).map((tier, i) => {
                        const total = (analytics?.tier_distribution || []).reduce((sum, t) => sum + t.count, 0) || 1;
                        const percent = Math.round((tier.count / total) * 100);
                        const colors = { starter: 'bg-blue-500', growth: 'bg-swave-primary', scale: 'bg-swave-secondary' };
                        
                        return (
                          <div key={i}>
                            <div className="flex justify-between text-sm mb-1">
                              <span className="capitalize">{tier.tier}</span>
                              <span className="text-swave-text-muted">{tier.count} ({percent}%)</span>
                            </div>
                            <div className="h-2 bg-swave-bg rounded-full overflow-hidden">
                              <div 
                                className={`h-full ${colors[tier.tier] || 'bg-swave-primary'} rounded-full`}
                                style={{ width: `${percent}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="font-outfit">Lead Sources</CardTitle>
                    <CardDescription>Where your leads come from</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {(analytics?.source_distribution || []).map((source, i) => {
                        const total = (analytics?.source_distribution || []).reduce((sum, s) => sum + s.count, 0) || 1;
                        const percent = Math.round((source.count / total) * 100);
                        
                        return (
                          <div key={i}>
                            <div className="flex justify-between text-sm mb-1">
                              <span className="capitalize">{source.source.replace('_', ' ')}</span>
                              <span className="text-swave-text-muted">{source.count} ({percent}%)</span>
                            </div>
                            <div className="h-2 bg-swave-bg rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-swave-secondary rounded-full"
                                style={{ width: `${percent}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* What This Means */}
              <Card className="bg-swave-primary/5 border-swave-primary/20">
                <CardHeader>
                  <CardTitle className="font-outfit text-swave-primary">What This Means</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-swave-text-muted">
                    Your system is capturing leads effectively. {analytics?.monthly_summary?.leads > 0 ? 
                      `With ${analytics?.monthly_summary?.leads} leads this month and a ${analytics?.monthly_summary?.conversion_rate}% conversion rate, 
                      your funnel is performing well.` : 
                      'As more visitors complete the quiz, you\'ll see detailed analytics here.'}
                  </p>
                </CardContent>
              </Card>
            </div>
          )}

          {/* PAYMENTS TAB */}
          {activeTab === 'payments' && (
            <div className="space-y-6">
              <p className="text-swave-text-muted">Your payments and subscription details.</p>
              
              {/* Current Plan */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit">Current Plan</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-2xl font-bold capitalize">{invoices?.plan?.name || 'Growth'}</p>
                      <p className="text-swave-text-muted">EC${invoices?.plan?.monthly_cost || 250}/month</p>
                    </div>
                    <Button 
                      variant="outline" 
                      className="border-swave-secondary text-swave-secondary hover:bg-swave-secondary/10"
                      onClick={() => setShowUpgradeModal(true)}
                    >
                      Upgrade Plan
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Upcoming Charge with Auto-pay Toggle */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit">Upcoming Charge</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="text-xl font-semibold">EC${invoices?.upcoming?.monthly_charge || 250}</p>
                      <p className="text-sm text-swave-text-muted">
                        Next charge: {invoices?.upcoming?.next_charge_date ? 
                          new Date(invoices.upcoming.next_charge_date).toLocaleDateString() : 
                          'Not scheduled'}
                      </p>
                    </div>
                    <button 
                      onClick={toggleAutoPay}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                        autoPay 
                          ? 'bg-swave-success/10 text-swave-success' 
                          : 'bg-swave-surface text-swave-text-muted border border-swave-border'
                      }`}
                    >
                      {autoPay ? (
                        <ToggleRight className="w-5 h-5" />
                      ) : (
                        <ToggleLeft className="w-5 h-5" />
                      )}
                      <span className="text-sm font-medium">
                        Auto-pay {autoPay ? 'On' : 'Off'}
                      </span>
                    </button>
                  </div>
                  {!autoPay && (
                    <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                      <p className="text-sm text-yellow-500">
                        Auto-pay is disabled. You will receive invoice reminders before each payment is due.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Payment History */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit">Payment History</CardTitle>
                </CardHeader>
                <CardContent>
                  {(invoices?.payments || []).length > 0 ? (
                    <div className="space-y-3">
                      {(invoices?.payments || []).map((payment, i) => (
                        <div key={i} className="flex items-center justify-between py-3 border-b border-swave-border last:border-0">
                          <div>
                            <p className="font-medium capitalize">{payment.type?.replace('_', ' ') || 'Payment'}</p>
                            <p className="text-sm text-swave-text-muted">
                              {new Date(payment.created_at).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold">EC${payment.amount}</p>
                            <span className={`text-xs px-2 py-0.5 rounded ${
                              payment.payment_status === 'paid' ? 'bg-swave-success/10 text-swave-success' :
                              'bg-yellow-500/10 text-yellow-500'
                            }`}>
                              {payment.payment_status || 'pending'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-swave-text-muted text-center py-8">No payments yet</p>
                  )}
                </CardContent>
              </Card>

              {/* Upgrade Modal */}
              <AnimatePresence>
                {showUpgradeModal && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
                    onClick={() => setShowUpgradeModal(false)}
                  >
                    <motion.div
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.9, opacity: 0 }}
                      className="bg-swave-surface border border-swave-border rounded-xl p-6 max-w-lg w-full"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <h3 className="font-outfit text-xl font-bold mb-4">Upgrade Your Plan</h3>
                      <p className="text-swave-text-muted mb-6">Choose a plan that fits your growing business needs.</p>
                      
                      <div className="space-y-3">
                        {[
                          { tier: 'growth', name: 'Growth', price: 250, features: ['15-30 posts/month', 'Reels + static', 'Priority support'] },
                          { tier: 'scale', name: 'Scale', price: 350, features: ['30+ posts/month', 'All content types', 'Dedicated manager'] }
                        ].map((plan) => (
                          <div 
                            key={plan.tier}
                            className="p-4 border border-swave-border rounded-lg hover:border-swave-primary/50 transition-colors"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <div>
                                <h4 className="font-semibold">{plan.name}</h4>
                                <p className="text-sm text-swave-text-muted">EC${plan.price}/month</p>
                              </div>
                              <Button 
                                size="sm"
                                className="bg-swave-primary hover:bg-swave-primary-glow"
                                onClick={() => handleUpgradePlan(plan.tier)}
                              >
                                Upgrade
                              </Button>
                            </div>
                            <ul className="text-xs text-swave-text-muted space-y-1">
                              {plan.features.map((f, i) => (
                                <li key={i} className="flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3 text-swave-success" />
                                  {f}
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                      
                      <Button 
                        variant="ghost" 
                        className="w-full mt-4"
                        onClick={() => setShowUpgradeModal(false)}
                      >
                        Cancel
                      </Button>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* REPORTS TAB */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              {/* Header with Date Range and Export */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <p className="text-swave-text-muted">Growth reports with historical data and trends.</p>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <Input
                      type="date"
                      value={reportDateRange.start}
                      onChange={(e) => setReportDateRange(prev => ({ ...prev, start: e.target.value }))}
                      className="input-swave w-36 text-sm"
                    />
                    <span className="text-swave-text-muted">to</span>
                    <Input
                      type="date"
                      value={reportDateRange.end}
                      onChange={(e) => setReportDateRange(prev => ({ ...prev, end: e.target.value }))}
                      className="input-swave w-36 text-sm"
                    />
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => loadHistoricalReports(reportDateRange.start, reportDateRange.end)}
                      className="border-swave-border"
                    >
                      Apply
                    </Button>
                  </div>
                  <Button 
                    onClick={exportPdfReport}
                    disabled={exportingPdf}
                    className="bg-swave-primary hover:bg-swave-primary/90"
                  >
                    {exportingPdf ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <FileText className="w-4 h-4 mr-2" />
                    )}
                    Export PDF
                  </Button>
                </div>
              </div>
              
              {/* Current Month Summary Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card className="bg-swave-surface border-swave-border">
                  <CardContent className="p-4 text-center">
                    <TrendingUp className="w-8 h-8 text-swave-success mx-auto mb-2" />
                    <p className="text-2xl font-bold">{report?.results?.leads?.current || 0}</p>
                    <p className="text-xs text-swave-text-muted">New Leads</p>
                    <p className={`text-xs mt-1 ${(report?.results?.leads?.growth || 0) >= 0 ? 'text-swave-success' : 'text-red-500'}`}>
                      {(report?.results?.leads?.growth || 0) >= 0 ? '+' : ''}{report?.results?.leads?.growth || 0}%
                    </p>
                  </CardContent>
                </Card>
                <Card className="bg-swave-surface border-swave-border">
                  <CardContent className="p-4 text-center">
                    <CheckCircle2 className="w-8 h-8 text-swave-primary mx-auto mb-2" />
                    <p className="text-2xl font-bold">{report?.results?.bookings?.current || 0}</p>
                    <p className="text-xs text-swave-text-muted">Bookings</p>
                    <p className={`text-xs mt-1 ${(report?.results?.bookings?.growth || 0) >= 0 ? 'text-swave-primary' : 'text-red-500'}`}>
                      {(report?.results?.bookings?.growth || 0) >= 0 ? '+' : ''}{report?.results?.bookings?.growth || 0}%
                    </p>
                  </CardContent>
                </Card>
                <Card className="bg-swave-surface border-swave-border">
                  <CardContent className="p-4 text-center">
                    <PieChart className="w-8 h-8 text-swave-secondary mx-auto mb-2" />
                    <p className="text-2xl font-bold">{report?.results?.conversion_rate || 0}%</p>
                    <p className="text-xs text-swave-text-muted">Conversion</p>
                    <p className="text-xs text-swave-secondary mt-1">This month</p>
                  </CardContent>
                </Card>
                <Card className="bg-swave-surface border-swave-border">
                  <CardContent className="p-4 text-center">
                    <FileText className="w-8 h-8 text-amber-500 mx-auto mb-2" />
                    <p className="text-2xl font-bold">{historicalData?.totals?.content_posts || 0}</p>
                    <p className="text-xs text-swave-text-muted">Content Posts</p>
                    <p className="text-xs text-amber-500 mt-1">Total</p>
                  </CardContent>
                </Card>
              </div>

              {/* Historical Chart */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-swave-primary" />
                    Historical Performance
                  </CardTitle>
                  <CardDescription>
                    {historicalData?.period?.months || 3} month overview
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {historicalData?.chart_data ? (
                    <div className="space-y-4">
                      {/* Legend */}
                      <div className="flex items-center gap-6 text-sm">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full bg-swave-primary"></div>
                          <span className="text-swave-text-muted">Leads</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full bg-swave-secondary"></div>
                          <span className="text-swave-text-muted">Bookings</span>
                        </div>
                      </div>
                      
                      {/* Bar Chart */}
                      <div className="flex items-end justify-between gap-2 h-48 pt-4">
                        {historicalData.chart_data.labels.map((label, idx) => {
                          const leads = historicalData.chart_data.leads[idx] || 0;
                          const bookings = historicalData.chart_data.bookings[idx] || 0;
                          const maxVal = Math.max(...historicalData.chart_data.leads, ...historicalData.chart_data.bookings, 1);
                          const leadsHeight = (leads / maxVal) * 100;
                          const bookingsHeight = (bookings / maxVal) * 100;
                          
                          return (
                            <div key={label} className="flex-1 flex flex-col items-center gap-1">
                              <div className="w-full flex items-end justify-center gap-1 h-40">
                                <div 
                                  className="w-5 bg-swave-primary rounded-t transition-all duration-500"
                                  style={{ height: `${Math.max(leadsHeight, 5)}%` }}
                                  title={`${leads} leads`}
                                />
                                <div 
                                  className="w-5 bg-swave-secondary rounded-t transition-all duration-500"
                                  style={{ height: `${Math.max(bookingsHeight, 5)}%` }}
                                  title={`${bookings} bookings`}
                                />
                              </div>
                              <span className="text-xs text-swave-text-muted">{label}</span>
                            </div>
                          );
                        })}
                      </div>

                      {/* Totals Row */}
                      <div className="grid grid-cols-3 gap-4 pt-4 border-t border-swave-border">
                        <div className="text-center">
                          <p className="text-lg font-bold text-swave-primary">{historicalData.totals?.leads || 0}</p>
                          <p className="text-xs text-swave-text-muted">Total Leads</p>
                        </div>
                        <div className="text-center">
                          <p className="text-lg font-bold text-swave-secondary">{historicalData.totals?.bookings || 0}</p>
                          <p className="text-xs text-swave-text-muted">Total Bookings</p>
                        </div>
                        <div className="text-center">
                          <p className="text-lg font-bold text-swave-success">{historicalData.totals?.average_conversion || 0}%</p>
                          <p className="text-xs text-swave-text-muted">Avg Conversion</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center h-48 text-swave-text-muted">
                      <Loader2 className="w-6 h-6 animate-spin mr-2" />
                      Loading historical data...
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Monthly Breakdown Table */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit">Monthly Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  {historicalData?.monthly_data?.length > 0 ? (
                    <div className="space-y-2">
                      {historicalData.monthly_data.map((month, idx) => (
                        <div 
                          key={idx}
                          className="flex items-center justify-between p-3 rounded-lg bg-swave-bg border border-swave-border"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-swave-primary/10 flex items-center justify-center">
                              <BarChart3 className="w-5 h-5 text-swave-primary" />
                            </div>
                            <div>
                              <p className="font-medium text-sm">{month.month}</p>
                              <p className="text-xs text-swave-text-muted">
                                {month.leads} leads • {month.bookings} bookings • {month.content_posts} posts
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className={`text-sm font-medium ${month.conversion_rate > 0 ? 'text-swave-success' : 'text-swave-text-muted'}`}>
                              {month.conversion_rate}% conversion
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-swave-text-muted py-8">No historical data available</p>
                  )}
                </CardContent>
              </Card>

              {/* Insights */}
              {report?.insights && (
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="font-outfit">Insights & Recommendations</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {report.insights.map((insight, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-swave-text-muted">
                          <CheckCircle2 className="w-4 h-4 text-swave-primary mt-0.5 flex-shrink-0" />
                          {insight}
                        </li>
                      ))}
                    </ul>
                    {report?.next_focus && (
                      <div className="mt-4 pt-4 border-t border-swave-border">
                        <p className="text-sm font-medium mb-2">Focus Areas:</p>
                        <ul className="space-y-1">
                          {report.next_focus.map((focus, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-sm text-swave-text-muted">
                              <ArrowUpRight className="w-4 h-4 text-swave-secondary mt-0.5 flex-shrink-0" />
                              {focus}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* AI Monthly Reports Section */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="font-outfit flex items-center gap-2">
                        <Zap className="w-5 h-5 text-swave-secondary" />
                        AI Monthly Summaries
                      </CardTitle>
                      <CardDescription>AI-generated performance reports written just for you</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {aiReports.length > 0 ? (
                    <div className="space-y-4">
                      {aiReports.map((aiReport) => (
                        <div 
                          key={aiReport.id} 
                          className={`p-4 rounded-lg border cursor-pointer transition-all ${
                            selectedAiReport?.id === aiReport.id 
                              ? 'border-swave-secondary bg-swave-secondary/5' 
                              : 'border-swave-border hover:border-swave-primary/30'
                          }`}
                          onClick={() => setSelectedAiReport(selectedAiReport?.id === aiReport.id ? null : aiReport)}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <FileText className="w-4 h-4 text-swave-secondary" />
                              <span className="font-medium">{aiReport.period_name}</span>
                            </div>
                            <span className="text-xs text-swave-text-muted">
                              {new Date(aiReport.created_at).toLocaleDateString()}
                            </span>
                          </div>
                          
                          {selectedAiReport?.id === aiReport.id && (
                            <div className="mt-4 pt-4 border-t border-swave-border">
                              <div className="prose prose-sm prose-invert max-w-none">
                                <div className="whitespace-pre-wrap text-sm text-swave-text-muted leading-relaxed">
                                  {aiReport.report_text}
                                </div>
                              </div>
                              
                              {/* Quick Stats from Report */}
                              {aiReport.stats && (
                                <div className="mt-4 pt-4 border-t border-swave-border">
                                  <p className="text-xs font-medium mb-2">Quick Stats</p>
                                  <div className="grid grid-cols-3 gap-2 text-center">
                                    <div className="p-2 rounded bg-swave-bg">
                                      <p className="text-lg font-bold text-swave-primary">
                                        {aiReport.stats.content?.total_posts || 0}
                                      </p>
                                      <p className="text-xs text-swave-text-muted">Posts</p>
                                    </div>
                                    <div className="p-2 rounded bg-swave-bg">
                                      <p className="text-lg font-bold text-swave-secondary">
                                        {aiReport.stats.engagement?.total || 0}
                                      </p>
                                      <p className="text-xs text-swave-text-muted">Engagement</p>
                                    </div>
                                    <div className="p-2 rounded bg-swave-bg">
                                      <p className="text-lg font-bold text-swave-success">
                                        {aiReport.stats.reviews?.count || 0}
                                      </p>
                                      <p className="text-xs text-swave-text-muted">Reviews</p>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-swave-text-muted">
                      <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>No monthly reports available yet.</p>
                      <p className="text-sm mt-1">Your first AI summary will appear after your first month of activity.</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* SOCIAL ACCOUNTS TAB */}
          {activeTab === 'social' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-outfit text-xl font-bold">Social Media Accounts</h2>
                  <p className="text-swave-text-muted">Link your social profiles for better content management</p>
                </div>
              </div>

              {/* Linked Accounts Grid */}
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { platform: 'instagram', icon: Instagram, color: 'text-pink-500', bg: 'bg-pink-500/10', hoverBg: 'hover:bg-pink-500/20', placeholder: '@yourbusiness' },
                  { platform: 'facebook', icon: Facebook, color: 'text-blue-500', bg: 'bg-blue-500/10', hoverBg: 'hover:bg-blue-500/20', placeholder: 'yourbusiness' },
                  { platform: 'tiktok', icon: Music, color: 'text-white', bg: 'bg-black/50', hoverBg: 'hover:bg-black/70', placeholder: '@yourbusiness' },
                  { platform: 'twitter', icon: Twitter, color: 'text-sky-400', bg: 'bg-sky-400/10', hoverBg: 'hover:bg-sky-400/20', placeholder: '@yourbusiness' },
                  { platform: 'linkedin', icon: Linkedin, color: 'text-blue-600', bg: 'bg-blue-600/10', hoverBg: 'hover:bg-blue-600/20', placeholder: 'company/yourbusiness' },
                ].map(({ platform, icon: Icon, color, bg, hoverBg, placeholder }) => {
                  const account = socialAccounts.find(a => a.platform === platform);
                  const isConnected = !!account;
                  const isEditing = newSocialAccount.platform === platform;
                  
                  return (
                    <Card 
                      key={platform} 
                      className={`bg-swave-surface border-swave-border transition-all ${isConnected ? 'border-l-4 border-l-green-500' : ''}`}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <div className={`w-10 h-10 rounded-lg ${bg} flex items-center justify-center`}>
                              <Icon className={`w-5 h-5 ${color}`} />
                            </div>
                            <div>
                              <p className="font-medium capitalize">{platform === 'twitter' ? 'X (Twitter)' : platform}</p>
                              {isConnected && (
                                <p className="text-xs text-green-500">Connected</p>
                              )}
                            </div>
                          </div>
                          {isConnected && (
                            <CheckCircle2 className="w-5 h-5 text-green-500" />
                          )}
                        </div>
                        
                        {isConnected ? (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between p-2 bg-swave-bg rounded">
                              <span className="text-sm truncate">{account.username}</span>
                              <a 
                                href={account.profile_url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-swave-primary hover:underline"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </a>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              className="w-full border-red-500/30 text-red-500 hover:bg-red-500/10"
                              onClick={async () => {
                                if (window.confirm(`Unlink ${platform} account?`)) {
                                  try {
                                    await axios.delete(`${API_URL}/social-accounts/${platform}`);
                                    setSocialAccounts(prev => prev.filter(a => a.platform !== platform));
                                    toast.success(`${platform} account unlinked`);
                                  } catch (e) {
                                    toast.error('Failed to unlink account');
                                  }
                                }
                              }}
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              Unlink
                            </Button>
                          </div>
                        ) : isEditing ? (
                          <div className="space-y-2">
                            <Input
                              value={newSocialAccount.username}
                              onChange={(e) => setNewSocialAccount(prev => ({ ...prev, username: e.target.value }))}
                              className="input-swave"
                              placeholder={placeholder}
                              data-testid={`social-${platform}-input`}
                            />
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="flex-1"
                                onClick={() => setNewSocialAccount({ platform: '', username: '' })}
                              >
                                Cancel
                              </Button>
                              <Button
                                size="sm"
                                className="flex-1 bg-swave-primary hover:bg-swave-primary-glow"
                                disabled={linkingSocial || !newSocialAccount.username}
                                onClick={async () => {
                                  setLinkingSocial(true);
                                  try {
                                    const res = await axios.post(`${API_URL}/social-accounts`, {
                                      platform,
                                      username: newSocialAccount.username
                                    });
                                    setSocialAccounts(prev => [...prev.filter(a => a.platform !== platform), {
                                      platform,
                                      username: newSocialAccount.username,
                                      profile_url: res.data.profile_url || `https://${platform}.com/${newSocialAccount.username.replace('@', '')}`
                                    }]);
                                    setNewSocialAccount({ platform: '', username: '' });
                                    toast.success(`${platform} account linked!`);
                                  } catch (e) {
                                    toast.error('Failed to link account');
                                  } finally {
                                    setLinkingSocial(false);
                                  }
                                }}
                              >
                                {linkingSocial ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save'}
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            className={`w-full border-swave-border ${hoverBg}`}
                            onClick={() => setNewSocialAccount({ platform, username: '' })}
                            data-testid={`link-${platform}-btn`}
                          >
                            <LinkIcon className="w-4 h-4 mr-2" />
                            Link Account
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              {/* Info Card */}
              <Card className="bg-blue-500/5 border-blue-500/20">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <Share2 className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-blue-400">Why Link Your Accounts?</p>
                      <p className="text-sm text-swave-text-muted mt-1">
                        Linking your social media accounts helps your SWAVE team create targeted content 
                        and track your social presence. Your login credentials are never stored - only your 
                        profile username and link.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* SUPPORT TAB */}
          {activeTab === 'support' && (
            <div className="space-y-6">
              <p className="text-swave-text-muted">Get help or send us a message.</p>
              
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Send Message */}
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="font-outfit">Send a Message</CardTitle>
                    <CardDescription>We typically respond within 24 hours</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label>Subject</Label>
                      <Input
                        value={supportForm.subject}
                        onChange={(e) => setSupportForm(prev => ({ ...prev, subject: e.target.value }))}
                        className="input-swave mt-1"
                        placeholder="What do you need help with?"
                      />
                    </div>
                    <div>
                      <Label>Message</Label>
                      <Textarea
                        value={supportForm.message}
                        onChange={(e) => setSupportForm(prev => ({ ...prev, message: e.target.value }))}
                        className="input-swave mt-1 min-h-[120px]"
                        placeholder="Describe your question or issue..."
                      />
                    </div>
                    <Button 
                      onClick={sendSupportMessage}
                      disabled={sendingMessage}
                      className="w-full bg-swave-primary hover:bg-swave-primary-glow"
                    >
                      {sendingMessage ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4 mr-2" />
                      )}
                      Send Message
                    </Button>
                  </CardContent>
                </Card>

                {/* Message History */}
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="font-outfit">Your Messages</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {messages.length > 0 ? (
                      <div className="space-y-4 max-h-[400px] overflow-y-auto">
                        {messages.map((msg, i) => (
                          <div key={i} className="border-b border-swave-border pb-4 last:border-0">
                            <div className="flex items-center justify-between mb-2">
                              <p className="font-medium">{msg.subject}</p>
                              <span className={`text-xs px-2 py-0.5 rounded ${
                                msg.status === 'open' ? 'bg-yellow-500/10 text-yellow-500' : 'bg-swave-success/10 text-swave-success'
                              }`}>
                                {msg.status}
                              </span>
                            </div>
                            <p className="text-sm text-swave-text-muted line-clamp-2">{msg.message}</p>
                            <p className="text-xs text-swave-text-muted mt-2">
                              {new Date(msg.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-swave-text-muted text-center py-8">No messages yet</p>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
