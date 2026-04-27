import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { 
  Loader2, MessageSquare, CheckCircle2, Users, CreditCard, Star, DollarSign 
} from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

// Hooks
import useWebSocket from '../hooks/useWebSocket';
import { useAuth } from '../context/AuthContext';

// Config
import { sidebarItems, TIER_CONFIG as tierConfig } from '../config/adminConfig';

// Layout Components
import { 
  DesktopSidebar, 
  MobileSidebar, 
  AdminHeader, 
  MediaPreviewModal 
} from '../components/admin/AdminLayout';

// Section Components
import { 
  ContentCalendar, 
  AnalyticsDashboard, 
  DripCampaignsPanel, 
  InvoicesSection, 
  ContentSection, 
  ApprovalsSection, 
  TeamSection, 
  SettingsSection, 
  RevenueSection, 
  CommunicationsSection, 
  ReviewsSection, 
  DashboardSection, 
  ClientsSection, 
  WhatsAppPanel,
  MasterDashboard,
  CampaignsSection,
  AutomationsSection,
  RequestsSection,
  ProposalsSection,
  LeadsSection
} from '../components/admin';
import SocialListeningSection from '../components/admin/SocialListeningSection';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

// Setup axios interceptor to always include auth token (only once)
if (!axios.defaults._swaveInterceptorAdded) {
  axios.interceptors.request.use(
    (config) => {
      const token = localStorage.getItem('swave_token');
      if (token && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
    (error) => Promise.reject(error)
  );
  axios.defaults._swaveInterceptorAdded = true;
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { user, token, logout, isAuthenticated, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // Scroll to top on tab change
  useEffect(() => { window.scrollTo(0, 0); }, [activeTab]);
  
  // WebSocket for real-time updates
  const { isConnected: wsConnected, lastMessage: wsMessage } = useWebSocket(token);
  
  // Data states
  const [stats, setStats] = useState(null);
  const [clients, setClients] = useState([]);
  const [leads, setLeads] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [messages, setMessages] = useState([]);
  const [content, setContent] = useState([]);
  const [quizResults, setQuizResults] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [team, setTeam] = useState([]);
  const [pendingInvites, setPendingInvites] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [templates, setTemplates] = useState([]);
  
  // UI states
  const [selectedClient, setSelectedClient] = useState(null);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [clientDetailTab, setClientDetailTab] = useState('overview');
  const [contentView, setContentView] = useState('list');
  const [contentFilter, setContentFilter] = useState('all');
  const [contentSort, setContentSort] = useState('newest'); // Add sorting state
  const [clientFilter, setClientFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showNotifications, setShowNotifications] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [calendarSelectedDate, setCalendarSelectedDate] = useState(null);
  const [showQuickScheduleModal, setShowQuickScheduleModal] = useState(false);
  const [mediaPreview, setMediaPreview] = useState(null);
  
  // AI Content Assistant state
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiOptimizeFor, setAiOptimizeFor] = useState('engagement');
  const [aiTone, setAiTone] = useState('professional');
  const [aiTopic, setAiTopic] = useState('');
  
  // Client Health state
  const [healthSummary, setHealthSummary] = useState(null);
  const [loadingHealth, setLoadingHealth] = useState(false);
  
  // Revenue Intelligence state
  const [revenueData, setRevenueData] = useState(null);
  const [upsellOpportunities, setUpsellOpportunities] = useState(null);
  const [loadingRevenue, setLoadingRevenue] = useState(false);
  
  // Billing Intelligence state
  const [generatingInvoices, setGeneratingInvoices] = useState(false);
  const [autoInvoiceResults, setAutoInvoiceResults] = useState(null);
  const [reconciliationData, setReconciliationData] = useState(null);
  const [loadingReconciliation, setLoadingReconciliation] = useState(false);
  const [underBilledData, setUnderBilledData] = useState(null);
  const [loadingUnderBilled, setLoadingUnderBilled] = useState(false);
  const [scheduleStatus, setScheduleStatus] = useState(null);
  const [loadingSchedule, setLoadingSchedule] = useState(false);
  const [savingSchedule, setSavingSchedule] = useState(false);
  
  // Refs for click-outside handling
  const notificationsRef = useRef(null);
  
  // Forms
  const [newPost, setNewPost] = useState({ 
    client_id: '', title: '', content: '', platforms: ['instagram'], 
    status: 'draft', scheduled_date: '', media_urls: [], hashtags: '', cta: '', content_type: 'image', campaign_id: null, canva_preview_link: ''
  });
  const [replyText, setReplyText] = useState('');
  const [newInvoice, setNewInvoice] = useState({
    client_id: '', amount: '', description: '', type: 'monthly', due_date: '', notes: '', line_items: [], contract_start_date: '', contract_duration_months: '', contract_end_date: ''
  });
  const [newTeamInvite, setNewTeamInvite] = useState({
    email: '', name: '', role: 'content_manager'
  });
  const [newReview, setNewReview] = useState({
    author_name: '', business_name: '', rating: 5, review_text: '', author_image_url: '', tier: ''
  });
  const [newTemplate, setNewTemplate] = useState({
    name: '', category: 'welcome', content: ''
  });
  const [editingReview, setEditingReview] = useState(null);
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [viewingInvoice, setViewingInvoice] = useState(null);
  const [editingPost, setEditingPost] = useState(null);
  
  // Settings state
  const [adminSettings, setAdminSettings] = useState(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsTab, setSettingsTab] = useState('rate-card');

  // Auth check
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login');
      return;
    }
    // Allow admin role, is_admin flag, or team member roles
    const teamRoles = ['admin', 'content_manager', 'account_manager', 'viewer'];
    const isTeamMember = user?.is_team_member || teamRoles.includes(user?.role) || user?.is_admin;
    
    if (user && !isTeamMember) {
      toast.error('Admin access required');
      navigate('/dashboard');
      return;
    }
  }, [isAuthenticated, authLoading, user, navigate]);

  // Load data
  useEffect(() => {
    // Allow all team members to load data
    const teamRoles = ['admin', 'content_manager', 'account_manager', 'viewer'];
    const isTeamMember = user?.is_team_member || teamRoles.includes(user?.role) || user?.is_admin;
    
    if (isAuthenticated && isTeamMember) {
      loadAllData();
    }
  }, [isAuthenticated, user]);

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

  // Generate actionable notifications from data
  const generateNotifications = useCallback((data) => {
    const newNotifications = [];
    const now = new Date();
    
    // Pending approvals
    const pendingContent = data.content?.filter(c => c.status === 'pending_approval') || [];
    if (pendingContent.length > 0) {
      newNotifications.push({
        id: 'pending-approvals',
        type: 'warning',
        icon: CheckCircle2,
        title: `${pendingContent.length} Post${pendingContent.length > 1 ? 's' : ''} Awaiting Approval`,
        message: pendingContent[0]?.title || 'Content needs your review',
        time: 'Action needed',
        action: { tab: 'approvals', label: 'Review now' }
      });
    }
    
    // Unread messages
    const unreadMessages = data.messages?.filter(m => !m.read && m.direction === 'inbound') || [];
    if (unreadMessages.length > 0) {
      newNotifications.push({
        id: 'unread-messages',
        type: 'info',
        icon: MessageSquare,
        title: `${unreadMessages.length} Unread Message${unreadMessages.length > 1 ? 's' : ''}`,
        message: unreadMessages[0]?.preview || 'You have messages to respond to',
        time: 'Waiting',
        action: { tab: 'communications', label: 'View messages' }
      });
    }
    
    // Pending invoices
    const overdueInvoices = data.invoices?.filter(i => 
      i.status === 'pending' && new Date(i.due_date) < now
    ) || [];
    if (overdueInvoices.length > 0) {
      newNotifications.push({
        id: 'overdue-invoices',
        type: 'error',
        icon: CreditCard,
        title: `${overdueInvoices.length} Overdue Invoice${overdueInvoices.length > 1 ? 's' : ''}`,
        message: `Total: $${overdueInvoices.reduce((sum, i) => sum + (i.amount || 0), 0).toFixed(2)}`,
        time: 'Overdue',
        action: { tab: 'invoices', label: 'View invoices' }
      });
    }
    
    // New leads (last 24 hours, exclude already converted)
    const yesterday = new Date(now - 24 * 60 * 60 * 1000);
    const newLeads = data.leads?.filter(l => new Date(l.created_at) > yesterday && l.status !== 'converted') || [];
    if (newLeads.length > 0) {
      newNotifications.push({
        id: 'new-leads',
        type: 'success',
        icon: Users,
        title: `${newLeads.length} New Lead${newLeads.length > 1 ? 's' : ''} Today`,
        message: newLeads[0]?.business_name || 'Potential new clients',
        time: 'Today',
        action: { tab: 'leads', label: 'View leads' }
      });
    }
    
    // Pending reviews
    const pendingReviews = data.reviews?.filter(r => r.status === 'pending') || [];
    if (pendingReviews.length > 0) {
      newNotifications.push({
        id: 'pending-reviews',
        type: 'info',
        icon: Star,
        title: `${pendingReviews.length} Review${pendingReviews.length > 1 ? 's' : ''} to Moderate`,
        message: 'Client reviews awaiting approval',
        time: 'Pending',
        action: { tab: 'reviews', label: 'Moderate reviews' }
      });
    }
    
    // New bookings (last 24 hours)
    const newBookings = data.bookings?.filter(b => {
      const bookingDate = new Date(b.created_at);
      return bookingDate > yesterday && b.status === 'scheduled';
    }) || [];
    if (newBookings.length > 0) {
      newNotifications.push({
        id: 'new-bookings',
        type: 'success',
        icon: Users,
        title: `${newBookings.length} New Consultation${newBookings.length > 1 ? 's' : ''} Booked`,
        message: newBookings[0]?.name ? `${newBookings[0].name} - ${newBookings[0].date}` : 'New consultation scheduled',
        time: 'Today',
        action: { tab: 'dashboard', label: 'View bookings' }
      });
    }
    
    // Pending upgrade/service requests
    const pendingUpgrades = data.upgradeRequests?.filter(r => r.status === 'pending') || [];
    const pendingServices = data.serviceRequests?.filter(r => r.status === 'pending') || [];
    const totalPendingRequests = pendingUpgrades.length + pendingServices.length;
    if (totalPendingRequests > 0) {
      newNotifications.push({
        id: 'pending-requests',
        type: 'warning',
        icon: Users,
        title: `${totalPendingRequests} Pending Request${totalPendingRequests > 1 ? 's' : ''}`,
        message: `${pendingUpgrades.length} upgrades, ${pendingServices.length} services`,
        time: 'Action needed',
        action: { tab: 'requests', label: 'Review requests' }
      });
    }
    
    return newNotifications;
  }, []);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('swave_token');
      const headers = { Authorization: `Bearer ${token}` };
      
      const [statsRes, clientsRes, leadsRes, bookingsRes, messagesRes, contentRes, quizRes, notifsRes, teamRes, invoicesRes, settingsRes, reviewsRes, upgradeReqRes, serviceReqRes] = await Promise.all([
        axios.get(`${API_URL}/admin/stats`, { headers }).catch(e => { console.error('Stats fetch error:', e); return { data: {} }; }),
        axios.get(`${API_URL}/admin/clients?include_archived=true`, { headers }).catch(e => { console.error('Clients fetch error:', e); return { data: { clients: [] } }; }),
        axios.get(`${API_URL}/admin/leads`, { headers }).catch(e => { console.error('Leads fetch error:', e); return { data: { leads: [] } }; }),
        axios.get(`${API_URL}/admin/bookings`, { headers }).catch(e => { console.error('Bookings fetch error:', e); return { data: { bookings: [] } }; }),
        axios.get(`${API_URL}/admin/messages`, { headers }).catch(e => { console.error('Messages fetch error:', e); return { data: { messages: [] } }; }),
        axios.get(`${API_URL}/admin/content`, { headers }).catch(e => { console.error('Content fetch error:', e); return { data: { posts: [] } }; }),
        axios.get(`${API_URL}/admin/quiz-results`, { headers }).catch(e => { console.error('Quiz fetch error:', e); return { data: { results: [] } }; }),
        axios.get(`${API_URL}/admin/notifications`, { headers }).catch(e => { console.error('Notifications fetch error:', e); return { data: { notifications: [] } }; }),
        axios.get(`${API_URL}/admin/team`, { headers }).catch(e => { console.error('Team fetch error:', e); return { data: { team: [], pending_invites: [] } }; }),
        axios.get(`${API_URL}/admin/invoices`, { headers }).catch(e => { console.error('Invoices fetch error:', e); return { data: { invoices: [] } }; }),
        axios.get(`${API_URL}/admin/settings`, { headers }).catch(e => { console.error('Settings fetch error:', e); return { data: null }; }),
        axios.get(`${API_URL}/admin/reviews`, { headers }).catch(e => { console.error('Reviews fetch error:', e); return { data: { reviews: [] } }; }),
        axios.get(`${API_URL}/admin/upgrade-requests`, { headers }).catch(e => { console.error('Upgrade requests fetch error:', e); return { data: { requests: [] } }; }),
        axios.get(`${API_URL}/admin/service-requests`, { headers }).catch(e => { console.error('Service requests fetch error:', e); return { data: { requests: [] } }; }),
      ]);
      
      setStats(statsRes.data);
      setClients(clientsRes.data.clients || []);
      setLeads(leadsRes.data.leads || []);
      setBookings(bookingsRes.data.bookings || []);
      setMessages(messagesRes.data.messages || []);
      setContent(contentRes.data.posts || []);
      setQuizResults(quizRes.data.results || []);
      setTeam(teamRes.data.team || []);
      setPendingInvites(teamRes.data.pending_invites || []);
      setInvoices(invoicesRes.data.invoices || []);
      setAdminSettings(settingsRes.data);
      setReviews(reviewsRes.data.reviews || []);
      
      // Load templates separately
      try {
        const templatesRes = await axios.get(`${API_URL}/admin/templates`, { headers });
        setTemplates(templatesRes.data.templates || []);
      } catch (e) {
        console.log('Templates not loaded:', e);
      }
      
      // Load client health summary
      try {
        const healthRes = await axios.get(`${API_URL}/intelligence/at-risk-clients`);
        setHealthSummary(healthRes.data);
      } catch (e) {
        console.log('Health data not loaded:', e);
      }
      
      // Generate actionable notifications from loaded data
      const actionableNotifs = generateNotifications({
        content: contentRes.data.posts || [],
        messages: messagesRes.data.messages || [],
        invoices: invoicesRes.data.invoices || [],
        leads: leadsRes.data.leads || [],
        reviews: reviewsRes.data.reviews || [],
        bookings: bookingsRes.data.bookings || [],
        upgradeRequests: upgradeReqRes.data.requests || [],
        serviceRequests: serviceReqRes.data.requests || []
      });
      setNotifications(actionableNotifs);
      
    } catch (error) {
      console.error('Error loading admin data:', error);
      if (error.response?.status === 403) {
        toast.error('Admin access required');
        navigate('/dashboard');
      }
    } finally {
      setLoading(false);
    }
  };

  const refreshData = async () => {
    setRefreshing(true);
    await loadAllData();
    setRefreshing(false);
    toast.success('Data refreshed');
  };

  // Load revenue data when Revenue tab is selected
  useEffect(() => {
    if (activeTab === 'revenue' && !revenueData) {
      loadRevenueData();
      loadScheduleStatus();
    }
  }, [activeTab]);

  const loadRevenueData = async () => {
    setLoadingRevenue(true);
    try {
      const [revenueRes, upsellRes] = await Promise.all([
        axios.get(`${API_URL}/intelligence/revenue/summary`),
        axios.get(`${API_URL}/intelligence/upsell-opportunities`)
      ]);
      setRevenueData(revenueRes.data);
      setUpsellOpportunities(upsellRes.data);
    } catch (error) {
      console.log('Revenue data not loaded:', error);
    } finally {
      setLoadingRevenue(false);
    }
  };

  // Billing Intelligence handlers
  const handleAutoInvoice = async () => {
    setGeneratingInvoices(true);
    try {
      const response = await axios.post(`${API_URL}/intelligence/billing/auto-invoice`);
      setAutoInvoiceResults(response.data);
      toast.success(`Generated ${response.data.summary?.invoices_generated || 0} invoices`);
      loadRevenueData();
    } catch (error) {
      toast.error('Failed to generate invoices');
      console.error(error);
    } finally {
      setGeneratingInvoices(false);
    }
  };

  const loadReconciliation = async () => {
    setLoadingReconciliation(true);
    try {
      const response = await axios.get(`${API_URL}/intelligence/billing/reconciliation`);
      setReconciliationData(response.data);
    } catch (error) {
      toast.error('Failed to load reconciliation data');
      console.error(error);
    } finally {
      setLoadingReconciliation(false);
    }
  };

  const loadUnderBilled = async () => {
    setLoadingUnderBilled(true);
    try {
      const response = await axios.get(`${API_URL}/intelligence/billing/under-billed`);
      setUnderBilledData(response.data);
    } catch (error) {
      toast.error('Failed to load under-billed data');
      console.error(error);
    } finally {
      setLoadingUnderBilled(false);
    }
  };

  const handleInvoiceClient = async (clientId) => {
    try {
      const response = await axios.post(`${API_URL}/intelligence/billing/invoice-client/${clientId}`);
      toast.success(`Invoice ${response.data.invoice_number} created`);
      loadUnderBilled();
      loadRevenueData();
    } catch (error) {
      toast.error('Failed to create invoice');
      console.error(error);
    }
  };

  // Schedule management handlers
  const loadScheduleStatus = async () => {
    setLoadingSchedule(true);
    try {
      const response = await axios.get(`${API_URL}/intelligence/billing/schedule/status`);
      setScheduleStatus(response.data);
    } catch (error) {
      console.error('Failed to load schedule status:', error);
    } finally {
      setLoadingSchedule(false);
    }
  };

  const handleToggleSchedule = async (enabled) => {
    setSavingSchedule(true);
    try {
      const response = await axios.post(`${API_URL}/intelligence/billing/schedule/configure`, null, {
        params: { 
          enabled, 
          invoice_day: scheduleStatus?.invoice_day || 1 
        }
      });
      toast.success(response.data.message);
      loadScheduleStatus();
    } catch (error) {
      toast.error('Failed to update schedule');
      console.error(error);
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleUpdateInvoiceDay = async (day) => {
    setSavingSchedule(true);
    try {
      const response = await axios.post(`${API_URL}/intelligence/billing/schedule/configure`, null, {
        params: { 
          enabled: scheduleStatus?.enabled ?? true, 
          invoice_day: day 
        }
      });
      toast.success(response.data.message);
      loadScheduleStatus();
    } catch (error) {
      toast.error('Failed to update invoice day');
      console.error(error);
    } finally {
      setSavingSchedule(false);
    }
  };

  // Handle WebSocket messages for real-time updates
  useEffect(() => {
    if (!wsMessage) return;
    
    switch (wsMessage.type) {
      case 'connected':
        console.log('WebSocket connected:', wsMessage.message);
        break;
        
      case 'new_message':
        setNotifications(prev => [{
          id: Date.now(),
          type: 'info',
          icon: MessageSquare,
          title: 'New Message',
          message: wsMessage.data?.preview || 'You have a new message',
          time: 'Just now',
          action: { tab: 'communications', label: 'View message' }
        }, ...prev]);
        toast.info('New message received');
        loadAllData();
        break;
        
      case 'approval_request':
        setNotifications(prev => [{
          id: Date.now(),
          type: 'warning',
          icon: CheckCircle2,
          title: 'Approval Needed',
          message: wsMessage.data?.title || 'New content needs approval',
          time: 'Just now',
          action: { tab: 'approvals', label: 'Review content' }
        }, ...prev]);
        toast.info('New content awaiting approval');
        loadAllData();
        break;
        
      case 'payment_received':
        setNotifications(prev => [{
          id: Date.now(),
          type: 'success',
          icon: DollarSign,
          title: 'Payment Received',
          message: `$${wsMessage.data?.amount || '0'} from ${wsMessage.data?.client || 'client'}`,
          time: 'Just now',
          action: { tab: 'invoices', label: 'View payment' }
        }, ...prev]);
        toast.success('New payment received!');
        loadAllData();
        break;
        
      case 'client_activity':
        setNotifications(prev => [{
          id: Date.now(),
          type: 'info',
          icon: Users,
          title: 'Client Activity',
          message: wsMessage.data?.message || 'A client performed an action',
          time: 'Just now',
          action: wsMessage.data?.client_id ? {
            tab: 'clients',
            clientId: wsMessage.data.client_id,
            label: 'View client'
          } : { tab: 'clients', label: 'View clients' }
        }, ...prev]);
        loadAllData();
        break;
        
      case 'notification':
        setNotifications(prev => [{
          id: Date.now(),
          type: wsMessage.data?.type || 'info',
          title: wsMessage.data?.title || 'Notification',
          message: wsMessage.data?.message || '',
          time: 'Just now',
          action: wsMessage.data?.action || null
        }, ...prev]);
        break;
        
      default:
        console.log('Unknown WebSocket message type:', wsMessage.type);
    }
  }, [wsMessage]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // Client actions
  const updateClientStatus = async (clientId, status) => {
    try {
      const token = localStorage.getItem('swave_token');
      await axios.put(`${API_URL}/admin/clients/${clientId}/status?status=${status}`, null, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Status updated');
      loadAllData();
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const loadClientDetails = async (clientId) => {
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.get(`${API_URL}/admin/clients/${clientId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSelectedClient(res.data);
    } catch (error) {
      toast.error('Failed to load client details');
    }
  };

  const handleLeadConverted = async (clientId) => {
    await loadAllData();
    setActiveTab('clients');
    setClientDetailTab('overview');
    await loadClientDetails(clientId);
    toast.success('Lead converted — client profile is ready.');
  };

  // Content actions
  const [postValidation, setPostValidation] = useState({ client_id: false, title: false, content: false, platforms: false });
  
  const validatePostForm = () => {
    const errors = {
      client_id: !newPost.client_id,
      title: !newPost.title?.trim(),
      content: !newPost.content?.trim(),
      platforms: !newPost.platforms || newPost.platforms.length === 0
    };
    setPostValidation(errors);
    return !Object.values(errors).some(Boolean);
  };
  
  const createPost = async () => {
    if (!validatePostForm()) {
      const missing = [];
      if (!newPost.client_id) missing.push('Client');
      if (!newPost.title?.trim()) missing.push('Title');
      if (!newPost.content?.trim()) missing.push('Caption');
      if (!newPost.platforms?.length) missing.push('Platform');
      toast.error(`Please fill required fields: ${missing.join(', ')}`);
      return false; // Return false to keep modal open
    }
    try {
      const token = localStorage.getItem('swave_token');
      const headers = { Authorization: `Bearer ${token}` };
      
      // Extract just the URLs from media_urls (which may be objects or strings)
      const mediaUrls = newPost.media_urls.map(m => typeof m === 'string' ? m : m.url).filter(Boolean);
      
      const createdPosts = [];
      for (const platform of newPost.platforms) {
        const response = await axios.post(`${API_URL}/admin/content`, {
          ...newPost,
          platform: platform,
          media_urls: mediaUrls
        }, { headers });
        if (response.data) {
          createdPosts.push(response.data);
        }
      }
      
      toast.success(`Post created for ${newPost.platforms.length} platform(s)`);
      
      // Reset form
      setNewPost({ client_id: '', title: '', content: '', platforms: ['instagram'], status: 'draft', scheduled_date: '', media_urls: [], hashtags: '', cta: '', content_type: 'image', campaign_id: null, canva_preview_link: '' });
      setPostValidation({ client_id: false, title: false, content: false, platforms: false });
      
      // Refresh data to show new posts
      await loadAllData();
      
      return true; // Return true to close modal
    } catch (error) {
      console.error('Create post error:', error.response?.data || error.message);
      toast.error(error.response?.data?.detail || 'Failed to create post');
      return false; // Return false to keep modal open
    }
  };

  const updatePostStatus = async (postId, status) => {
    try {
      const token = localStorage.getItem('swave_token');
      await axios.put(`${API_URL}/admin/content/${postId}`, { status }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Post updated');
      loadAllData();
    } catch (error) {
      toast.error('Failed to update post');
    }
  };

  const deletePost = async (postId) => {
    if (!window.confirm('Delete this post?')) return;
    try {
      const token = localStorage.getItem('swave_token');
      await axios.delete(`${API_URL}/admin/content/${postId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Post deleted');
      // Update local state immediately for instant feedback
      setContent(prev => prev.filter(p => p.id !== postId));
      // Then refresh from server
      await loadAllData();
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Failed to delete post');
    }
  };

  // Message actions
  const replyToMessage = async (messageId, replyContent) => {
    const text = replyContent || replyText;
    if (!text?.trim()) return;
    try {
      const token = localStorage.getItem('swave_token');
      await axios.put(`${API_URL}/admin/messages/${messageId}/reply`, 
        { reply: text },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Reply sent');
      setReplyText('');
      setSelectedMessage(null);
      loadAllData();
    } catch (error) {
      console.error('Reply error:', error);
      toast.error('Failed to send reply');
    }
  };

  // File upload
  const handleFileUpload = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    setUploadingMedia(true);
    const uploadedMedia = [...newPost.media_urls];
    const token = localStorage.getItem('swave_token');
    
    for (const file of files) {
      try {
        const formData = new FormData();
        formData.append('file', file);
        
        const res = await axios.post(`${API_URL}/upload/media`, formData, {
          headers: { 
            'Content-Type': 'multipart/form-data',
            'Authorization': `Bearer ${token}`
          }
        });
        
        uploadedMedia.push({
          url: res.data.url,
          is_video: res.data.is_video || false
        });
        toast.success(`Uploaded: ${file.name}`);
      } catch (error) {
        toast.error(`Failed to upload: ${file.name}`);
      }
    }
    
    setNewPost(prev => ({ ...prev, media_urls: uploadedMedia }));
    setUploadingMedia(false);
    e.target.value = '';
  };

  const removeMedia = (index) => {
    setNewPost(prev => ({
      ...prev,
      media_urls: prev.media_urls.filter((_, i) => i !== index)
    }));
  };

  // AI Content Assistant functions
  const generateAIContent = async () => {
    if (!newPost.client_id) {
      toast.error('Please select a client first');
      return;
    }
    if (!newPost.platforms || newPost.platforms.length === 0) {
      toast.error('Please select at least one platform');
      return;
    }
    
    setAiGenerating(true);
    try {
      const token = localStorage.getItem('swave_token');
      const platform = newPost.platforms[0];
      const res = await axios.post(`${API_URL}/ai/generate-content`, {
        client_id: newPost.client_id,
        platform: platform,
        optimization_goal: aiOptimizeFor,
        content_type: newPost.content_type || 'image',
        topic: aiTopic || null,
        tone: aiTone
      }, { headers: { Authorization: `Bearer ${token}` } });
      
      if (res.data.success && res.data.data) {
        const generated = res.data.data;
        setNewPost(prev => ({
          ...prev,
          title: generated.caption?.split('\n')[0]?.substring(0, 50) || prev.title,
          content: generated.caption || prev.content,
          hashtags: generated.hashtags?.join(' ') || prev.hashtags,
          cta: generated.cta || prev.cta,
          content_type: generated.content_type || prev.content_type
        }));
        
        if (generated.tips?.length > 0) {
          toast.success(`AI Tips: ${generated.tips[0]}`);
        } else {
          toast.success('Content generated! Review and customize as needed.');
        }
      }
    } catch (error) {
      toast.error('Failed to generate content');
      console.error('AI generation error:', error);
    } finally {
      setAiGenerating(false);
    }
  };

  const generateHashtags = async () => {
    if (!newPost.content) {
      toast.error('Please add a caption first');
      return;
    }
    
    setAiGenerating(true);
    try {
      const token = localStorage.getItem('swave_token');
      const client = clients.find(c => c.id === newPost.client_id);
      const res = await axios.post(`${API_URL}/ai/generate-hashtags`, {
        caption: newPost.content,
        platform: newPost.platforms?.[0] || 'instagram',
        industry: client?.industry || 'general',
        count: 15
      }, { headers: { Authorization: `Bearer ${token}` } });
      
      if (res.data.hashtags) {
        setNewPost(prev => ({
          ...prev,
          hashtags: res.data.hashtags.map(h => `#${h}`).join(' ')
        }));
        toast.success(`Generated ${res.data.hashtags.length} hashtags`);
      }
    } catch (error) {
      toast.error('Failed to generate hashtags');
    } finally {
      setAiGenerating(false);
    }
  };

  const suggestBestTime = async () => {
    try {
      const token = localStorage.getItem('swave_token');
      const client = clients.find(c => c.id === newPost.client_id);
      const res = await axios.post(`${API_URL}/ai/suggest-best-time`, {
        platform: newPost.platforms?.[0] || 'instagram',
        industry: client?.industry || 'general',
        goal: aiOptimizeFor
      }, { headers: { Authorization: `Bearer ${token}` } });
      
      if (res.data.best_time) {
        toast.success(`Best time for ${aiOptimizeFor}: ${res.data.best_time}`, {
          duration: 5000,
          description: res.data.tip
        });
      }
    } catch (error) {
      toast.error('Failed to get suggestion');
    }
  };

  // Notification actions
  const dismissNotification = async (notifId) => {
    try {
      const token = localStorage.getItem('swave_token');
      await axios.delete(`${API_URL}/admin/notifications/${notifId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(prev => prev.filter(n => n.id !== notifId));
    } catch (error) {
      // Ignore - some notifications are system-generated
    }
  };

  // Team actions
  const inviteTeamMember = async () => {
    if (!newTeamInvite.email) {
      toast.error('Please enter an email address');
      return;
    }
    try {
      const token = localStorage.getItem('swave_token');
      const headers = { Authorization: `Bearer ${token}` };
      const res = await axios.post(`${API_URL}/admin/team/invite`, newTeamInvite, { headers });
      toast.success(`Invitation sent! Link: ${res.data.invite_link}`);
      navigator.clipboard.writeText(res.data.invite_link).catch(() => {
        toast.info(`Invite link: ${res.data.invite_link}`);
      });
      setNewTeamInvite({ email: '', name: '', role: 'content_manager' });
      loadAllData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to send invitation');
    }
  };

  const cancelInvite = async (inviteId) => {
    try {
      const token = localStorage.getItem('swave_token');
      await axios.delete(`${API_URL}/admin/team/invite/${inviteId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Invitation cancelled');
      loadAllData();
    } catch (error) {
      toast.error('Failed to cancel invitation');
    }
  };

  const removeTeamMember = async (userId) => {
    if (!window.confirm('Remove this team member?')) return;
    try {
      const token = localStorage.getItem('swave_token');
      await axios.delete(`${API_URL}/admin/team/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Team member removed');
      loadAllData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to remove team member');
    }
  };

  // Invoice actions
  const createInvoice = async (invoicePayload = null) => {
    const payload = invoicePayload || newInvoice;
    if (!payload.client_id || !payload.amount || !payload.description) {
      toast.error('Please fill all required fields');
      return;
    }
    try {
      const token = localStorage.getItem('swave_token');
      const normalizedPayload = {
        ...payload,
        amount: parseFloat(payload.amount),
        line_items: payload.line_items || payload.items || [],
        contract_start_date: payload.contract_start_date || null,
        contract_duration_months: payload.contract_duration_months ? parseInt(payload.contract_duration_months, 10) : null,
        contract_end_date: payload.contract_end_date || null,
      };
      await axios.post(`${API_URL}/admin/invoices`, {
        ...normalizedPayload
      }, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Invoice created and sent to client');
      setNewInvoice({ client_id: '', amount: '', description: '', type: 'monthly', due_date: '', notes: '', line_items: [], contract_start_date: '', contract_duration_months: '', contract_end_date: '' });
      loadAllData();
    } catch (error) {
      toast.error('Failed to create invoice');
    }
  };

  const updateInvoiceStatus = async (invoiceId, status) => {
    try {
      const token = localStorage.getItem('swave_token');
      await axios.put(`${API_URL}/admin/invoices/${invoiceId}/status?status=${status}`, null, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Invoice updated');
      loadAllData();
    } catch (error) {
      toast.error('Failed to update invoice');
    }
  };

  const deleteInvoice = async (invoiceId) => {
    if (!window.confirm('Delete this invoice?')) return;
    try {
      const token = localStorage.getItem('swave_token');
      await axios.delete(`${API_URL}/admin/invoices/${invoiceId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Invoice deleted');
      loadAllData();
    } catch (error) {
      toast.error('Failed to delete invoice');
    }
  };

  const openInvoiceFromProposal = async (invoiceOrId) => {
    try {
      const invoiceId = typeof invoiceOrId === 'string' ? invoiceOrId : invoiceOrId?.id;
      if (!invoiceId) {
        toast.error('Invoice not found');
        return;
      }

      const existingInvoice = typeof invoiceOrId === 'object'
        ? invoiceOrId
        : invoices.find((invoice) => invoice.id === invoiceId);

      let invoiceToView = existingInvoice;

      if (!invoiceToView) {
        const token = localStorage.getItem('swave_token');
        const response = await axios.get(`${API_URL}/admin/invoices/${invoiceId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        invoiceToView = response.data;
      }

      setActiveTab('billing');
      setViewingInvoice(invoiceToView);
    } catch (error) {
      console.error('Failed to open invoice:', error);
      toast.error(error.response?.data?.detail || 'Failed to open invoice');
    }
  };

  const updateInvoice = async () => {
    if (!editingInvoice) return;
    try {
      const token = localStorage.getItem('swave_token');
      await axios.put(`${API_URL}/admin/invoices/${editingInvoice.id}`, {
        amount: parseFloat(editingInvoice.amount) || 0,
        subtotal: parseFloat(editingInvoice.subtotal) || parseFloat(editingInvoice.amount) || 0,
        description: editingInvoice.description,
        type: editingInvoice.type,
        due_date: editingInvoice.due_date,
        status: editingInvoice.status,
        discount_amount: parseFloat(editingInvoice.discount_amount) || 0,
        discount_percent: parseFloat(editingInvoice.discount_percent) || 0,
        discount_reason: editingInvoice.discount_reason || '',
        notes: editingInvoice.notes || '',
        contract_start_date: editingInvoice.contract_start_date || null,
        contract_duration_months: editingInvoice.contract_duration_months ? parseInt(editingInvoice.contract_duration_months, 10) : null,
        contract_end_date: editingInvoice.contract_end_date || null
      }, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Invoice updated');
      setEditingInvoice(null);
      loadAllData();
    } catch (error) {
      console.error('Invoice update error:', error);
      toast.error('Failed to update invoice');
    }
  };

  // Settings actions
  const updateSettings = async (section, data) => {
    setSavingSettings(true);
    try {
      const token = localStorage.getItem('swave_token');
      await axios.put(`${API_URL}/admin/settings/${section}`, data, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Settings saved');
      setAdminSettings(prev => ({
        ...prev,
        [section]: data
      }));
    } catch (error) {
      toast.error('Failed to save settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const resetSettings = async () => {
    if (!window.confirm('Reset all settings to defaults? This cannot be undone.')) return;
    setSavingSettings(true);
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.post(`${API_URL}/admin/settings/reset`, null, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAdminSettings(res.data.settings);
      toast.success('Settings reset to defaults');
    } catch (error) {
      toast.error('Failed to reset settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const updatePostingLimits = (tier, field, value) => {
    setAdminSettings(prev => ({
      ...prev,
      posting_limits: {
        ...prev.posting_limits,
        [tier]: {
          ...prev.posting_limits[tier],
          [field]: value
        }
      }
    }));
  };

  const updateSystemRule = (field, value) => {
    setAdminSettings(prev => ({
      ...prev,
      system_rules: {
        ...prev.system_rules,
        [field]: value
      }
    }));
  };

  const updateBusinessInfo = (field, value) => {
    setAdminSettings(prev => ({
      ...prev,
      business_info: {
        ...prev.business_info,
        [field]: value
      }
    }));
  };

  const updateNotificationSettings = (field, value) => {
    setAdminSettings(prev => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        [field]: value
      }
    }));
  };

  const updatePaymentSettings = (field, value) => {
    setAdminSettings(prev => ({
      ...prev,
      payment_settings: {
        ...prev.payment_settings,
        [field]: value
      }
    }));
  };

  const updateBrandingSettings = (field, value) => {
    setAdminSettings(prev => ({
      ...prev,
      branding: {
        ...prev.branding,
        [field]: value
      }
    }));
  };

  // Review management functions
  const createReview = async () => {
    if (!newReview.author_name || !newReview.review_text) {
      toast.error('Author name and review text are required');
      return;
    }
    try {
      const res = await axios.post(`${API_URL}/admin/reviews`, newReview);
      setReviews(prev => [res.data.review, ...prev]);
      setNewReview({ author_name: '', business_name: '', rating: 5, review_text: '', author_image_url: '', tier: '' });
      toast.success('Review created');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create review');
    }
  };

  const updateReview = async (reviewId, updates) => {
    try {
      await axios.put(`${API_URL}/admin/reviews/${reviewId}`, updates);
      setReviews(prev => prev.map(r => r.id === reviewId ? { ...r, ...updates } : r));
      toast.success('Review updated');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update review');
    }
  };

  const toggleFeatured = async (reviewId, currentFeatured) => {
    const featuredCount = reviews.filter(r => r.featured && r.id !== reviewId).length;
    if (!currentFeatured && featuredCount >= 5) {
      toast.error('Maximum 5 reviews can be featured. Unfeature another review first.');
      return;
    }
    try {
      await axios.put(`${API_URL}/admin/reviews/${reviewId}`, { featured: !currentFeatured });
      setReviews(prev => prev.map(r => r.id === reviewId ? { ...r, featured: !currentFeatured } : r));
      toast.success(currentFeatured ? 'Review hidden from homepage' : 'Review now showing on homepage');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update review');
    }
  };

  const deleteReview = async (reviewId) => {
    if (!window.confirm('Delete this review? This cannot be undone.')) return;
    try {
      await axios.delete(`${API_URL}/admin/reviews/${reviewId}`);
      setReviews(prev => prev.filter(r => r.id !== reviewId));
      toast.success('Review deleted');
    } catch (error) {
      toast.error('Failed to delete review');
    }
  };

  const featuredReviewsCount = useMemo(() => 
    reviews.filter(r => r.featured).length, [reviews]
  );

  // Computed values
  const pendingApprovals = useMemo(() => 
    content.filter(p => p.status === 'pending_review'), [content]
  );
  
  const scheduledPosts = useMemo(() => 
    content.filter(p => p.status === 'scheduled'), [content]
  );

  const thisWeekPosts = useMemo(() => {
    const now = new Date();
    const weekEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    return content.filter(p => {
      if (!p.scheduled_date) return false;
      const postDate = new Date(p.scheduled_date);
      return postDate >= now && postDate <= weekEnd;
    });
  }, [content]);

  const outstandingInvoices = useMemo(() => 
    (stats?.invoices || []).filter(i => i.status === 'pending' || i.status === 'overdue'), 
    [stats]
  );

  // Filter functions
  const filteredClients = useMemo(() => {
    let result = clients;
    if (searchTerm) {
      result = result.filter(c => 
        c.business_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.email?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (filterStatus === 'archived') {
      result = result.filter(c => c.status === 'archived');
    } else if (filterStatus !== 'all') {
      result = result.filter(c => c.status === filterStatus);
    } else {
      // "all" means all active (non-archived)
      result = result.filter(c => c.status !== 'archived');
    }
    return result;
  }, [clients, searchTerm, filterStatus]);

  const filteredContent = useMemo(() => {
    let result = [...content]; // Clone to avoid mutation
    
    // Filter by client
    if (clientFilter && clientFilter !== 'all') {
      result = result.filter(p => p.client_id === clientFilter);
    }
    // Filter by search term
    if (searchTerm) {
      result = result.filter(p => 
        p.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.content?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    // Filter by status (for content filter in ContentSection)
    if (contentFilter !== 'all') {
      result = result.filter(p => p.status === contentFilter);
    }
    
    // Sort results
    result.sort((a, b) => {
      const dateA = new Date(a.created_at || a.scheduled_time || 0);
      const dateB = new Date(b.created_at || b.scheduled_time || 0);
      if (contentSort === 'newest') {
        return dateB - dateA;
      } else if (contentSort === 'oldest') {
        return dateA - dateB;
      } else if (contentSort === 'scheduled') {
        const schedA = new Date(a.scheduled_time || '9999-12-31');
        const schedB = new Date(b.scheduled_time || '9999-12-31');
        return schedA - schedB;
      }
      return 0;
    });
    
    return result;
  }, [content, clientFilter, searchTerm, contentFilter, contentSort]);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-swave-bg flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-swave-secondary mx-auto mb-4" />
          <p className="text-swave-text-muted">Loading admin panel...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-swave-bg to-swave-bg-deep flex" data-testid="admin-dashboard">
      {/* Desktop Sidebar */}
      <DesktopSidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={user}
        handleLogout={handleLogout}
        pendingApprovals={pendingApprovals}
        messages={messages}
        scheduledPosts={scheduledPosts}
        setSearchTerm={setSearchTerm}
        setFilterStatus={setFilterStatus}
      />

      {/* Mobile Sidebar */}
      <MobileSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        setSearchTerm={setSearchTerm}
        setFilterStatus={setFilterStatus}
        user={user}
        handleLogout={handleLogout}
      />

      {/* Main Content */}
      <main className="flex-1 lg:ml-56">
        {/* Top Bar */}
        <AdminHeader
          activeTab={activeTab}
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          wsConnected={wsConnected}
          refreshData={refreshData}
          refreshing={refreshing}
          notifications={notifications}
          setNotifications={setNotifications}
          showNotifications={showNotifications}
          setShowNotifications={setShowNotifications}
          notificationsRef={notificationsRef}
          dismissNotification={dismissNotification}
          setActiveTab={setActiveTab}
          loadClientDetails={loadClientDetails}
          user={user}
          clients={clients}
          content={content}
          pendingApprovals={pendingApprovals}
          handleLogout={handleLogout}
        />

        <div className="p-3 lg:p-4">
          {/* Dashboard Tab - New Master Dashboard */}
          {activeTab === 'dashboard' && (
            <MasterDashboard
              setActiveTab={setActiveTab}
              setSelectedClient={setSelectedClient}
              loadClientDetails={loadClientDetails}
            />
          )}

          {/* Leads Tab */}
          {activeTab === 'leads' && <LeadsSection onLeadConverted={handleLeadConverted} />}

          {/* Clients Tab */}
          {activeTab === 'clients' && (
            <ClientsSection
              clients={clients}
              filteredClients={filteredClients}
              selectedClient={selectedClient}
              setSelectedClient={setSelectedClient}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              filterStatus={filterStatus}
              setFilterStatus={setFilterStatus}
              healthSummary={healthSummary}
              loadClientDetails={loadClientDetails}
              updateClientStatus={updateClientStatus}
              clientDetailTab={clientDetailTab}
              setClientDetailTab={setClientDetailTab}
              loadAllData={loadAllData}
            />
          )}

          {/* Content Tab */}
          {activeTab === 'content' && (
            <ContentSection
              clients={clients}
              content={content}
              newPost={newPost}
              setNewPost={setNewPost}
              postValidation={postValidation}
              setPostValidation={setPostValidation}
              createPost={createPost}
              updatePostStatus={updatePostStatus}
              deletePost={deletePost}
              editingPost={editingPost}
              setEditingPost={setEditingPost}
              contentView={contentView}
              setContentView={setContentView}
              contentFilter={contentFilter}
              setContentFilter={setContentFilter}
              contentSort={contentSort}
              setContentSort={setContentSort}
              clientFilter={clientFilter}
              setClientFilter={setClientFilter}
              filteredContent={filteredContent}
              loadAllData={loadAllData}
              aiOptimizeFor={aiOptimizeFor}
              setAiOptimizeFor={setAiOptimizeFor}
              aiTone={aiTone}
              setAiTone={setAiTone}
              aiTopic={aiTopic}
              setAiTopic={setAiTopic}
              aiGenerating={aiGenerating}
              generateAIContent={generateAIContent}
              generateHashtags={generateHashtags}
              suggestBestTime={suggestBestTime}
              handleMediaUpload={handleFileUpload}
              uploadingMedia={uploadingMedia}
            />
          )}

          {/* Approvals Tab */}
          {activeTab === 'approvals' && (
            <ApprovalsSection
              pendingApprovals={pendingApprovals}
              clients={clients}
              updatePostStatus={updatePostStatus}
            />
          )}

          {/* Communications Tab */}
          {activeTab === 'communications' && (
            <CommunicationsSection
              messages={messages}
              clients={clients}
              replyToMessage={replyToMessage}
              templates={templates}
              setTemplates={setTemplates}
              clientDetailTab={clientDetailTab}
              setClientDetailTab={setClientDetailTab}
              filterStatus={filterStatus}
              setFilterStatus={setFilterStatus}
              editingTemplate={editingTemplate}
              setEditingTemplate={setEditingTemplate}
              newTemplate={newTemplate}
              setNewTemplate={setNewTemplate}
              showTemplateModal={showTemplateModal}
              setShowTemplateModal={setShowTemplateModal}
              WhatsAppPanel={WhatsAppPanel}
              loadAllData={loadAllData}
            />
          )}

          {/* Reviews Tab */}
          {activeTab === 'reviews' && (
            <ReviewsSection
              reviews={reviews}
              newReview={newReview}
              setNewReview={setNewReview}
              createReview={createReview}
              toggleFeatured={toggleFeatured}
              deleteReview={deleteReview}
              featuredReviewsCount={featuredReviewsCount}
            />
          )}

          {/* Social Listening Tab → Platform Insights */}
          {/* Analytics Tab */}
          {activeTab === 'analytics' && (
            <div className="space-y-6">
              <SocialListeningSection clients={clients} />
              <AnalyticsDashboard 
                leads={leads} 
                quizResults={quizResults} 
                clients={clients}
                stats={stats}
                tierConfig={tierConfig}
              />
            </div>
          )}

          {/* Revenue Tab */}
          {activeTab === 'revenue' && (
            <RevenueSection
              revenueData={revenueData}
              loadingRevenue={loadingRevenue}
              loadRevenueData={loadRevenueData}
              upsellOpportunities={upsellOpportunities}
              setActiveTab={setActiveTab}
              handleAutoInvoice={handleAutoInvoice}
              generatingInvoices={generatingInvoices}
              autoInvoiceResults={autoInvoiceResults}
              loadReconciliation={loadReconciliation}
              loadingReconciliation={loadingReconciliation}
              reconciliationData={reconciliationData}
              loadUnderBilled={loadUnderBilled}
              loadingUnderBilled={loadingUnderBilled}
              underBilledData={underBilledData}
              handleInvoiceClient={handleInvoiceClient}
              loadScheduleStatus={loadScheduleStatus}
              loadingSchedule={loadingSchedule}
              scheduleStatus={scheduleStatus}
              handleToggleSchedule={handleToggleSchedule}
              handleUpdateInvoiceDay={handleUpdateInvoiceDay}
              savingSchedule={savingSchedule}
            />
          )}

          {/* Billing Tab (was invoices) */}
          {(activeTab === 'invoices' || activeTab === 'billing') && (
            <InvoicesSection
              clients={clients}
              invoices={invoices}
              newInvoice={newInvoice}
              setNewInvoice={setNewInvoice}
              createInvoice={createInvoice}
              updateInvoiceStatus={updateInvoiceStatus}
              deleteInvoice={deleteInvoice}
              editingInvoice={editingInvoice}
              setEditingInvoice={setEditingInvoice}
              updateInvoice={updateInvoice}
              viewingInvoice={viewingInvoice}
              setViewingInvoice={setViewingInvoice}
            />
          )}

          {/* Campaigns Tab */}
          {activeTab === 'campaigns' && (
            <CampaignsSection clients={clients} />
          )}

          {/* Automations Tab */}
          {activeTab === 'automations' && (
            <AutomationsSection />
          )}

          {/* Requests Tab */}
          {activeTab === 'requests' && (
            <RequestsSection />
          )}

          {/* Proposals Tab */}
          {activeTab === 'proposals' && (
            <ProposalsSection 
              clients={clients}
              loadAllData={loadAllData}
              onOpenInvoice={openInvoiceFromProposal}
            />
          )}

          {/* Team Tab */}
          {activeTab === 'team' && (
            <TeamSection
              user={user}
              team={team}
              pendingInvites={pendingInvites}
              newTeamInvite={newTeamInvite}
              setNewTeamInvite={setNewTeamInvite}
              inviteTeamMember={inviteTeamMember}
              removeTeamMember={removeTeamMember}
              cancelInvite={cancelInvite}
              loadAllData={loadAllData}
            />
          )}

          {/* Settings Tab */}
          {activeTab === 'settings' && (
            <SettingsSection
              settingsTab={settingsTab}
              setSettingsTab={setSettingsTab}
              adminSettings={adminSettings}
              updateSettings={updateSettings}
              savingSettings={savingSettings}
              resetSettings={resetSettings}
              updatePostingLimits={updatePostingLimits}
              updateSystemRule={updateSystemRule}
              updateBusinessInfo={updateBusinessInfo}
              updateNotificationSettings={updateNotificationSettings}
              updatePaymentSettings={updatePaymentSettings}
              updateBrandingSettings={updateBrandingSettings}
            />
          )}
        </div>
      </main>
      
      {/* Media Preview Modal */}
      <MediaPreviewModal 
        mediaPreview={mediaPreview} 
        onClose={() => setMediaPreview(null)} 
      />
    </div>
  );
}
