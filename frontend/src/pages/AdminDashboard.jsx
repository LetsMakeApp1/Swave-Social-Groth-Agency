import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import useWebSocket from '../hooks/useWebSocket';
import { 
  LayoutDashboard, Users, Calendar, FileText, MessageSquare, LogOut, Menu, X, 
  TrendingUp, Loader2, Clock, Mail, ChevronRight, ChevronLeft, Plus, Eye, Edit, Trash2, 
  Send, Instagram, Facebook, Settings, CreditCard, BarChart3, Zap, Share2,
  AlertTriangle, CheckCircle2, CheckCircle, XCircle, Bell, Search, Filter, Download,
  PlayCircle, PauseCircle, MoreVertical, ArrowUpRight, ArrowDownRight,
  DollarSign, Image, Video, Hash, CalendarDays, RefreshCw, UserCheck, Check,
  ChevronDown, ExternalLink, Copy, Globe, Star, Quote, GripVertical, MessageCircle,
  Phone, Smartphone, Twitter, Linkedin, Music, Inbox, Target, PieChart, ThumbsUp, Lightbulb, Sparkles,
  Hexagon
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Badge } from '../components/ui/badge';
import { Progress } from '../components/ui/progress';
import { DatePicker } from '../components/ui/date-picker';
import { ContentCalendar } from '../components/admin/ContentCalendar';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';
const SWAVE_LOGO = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg";

// Page transition variants
const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 }
};

const pageTransition = {
  type: "tween",
  ease: "easeInOut",
  duration: 0.3
};

// Soft Hexagon Icon Container
const HexIcon = ({ icon: Icon, size = 'md', variant = 'primary', className = '', glow = false }) => {
  const sizes = {
    sm: 'w-10 h-10',
    md: 'w-14 h-14',
    lg: 'w-20 h-20',
  };
  
  const variants = {
    primary: 'bg-gradient-to-br from-swave-primary/20 to-swave-primary-blue/20',
    cta: 'bg-gradient-to-br from-swave-cta/20 to-swave-cta-pink/20',
    secondary: 'bg-gradient-to-br from-swave-secondary/20 to-swave-secondary-purple/20',
    success: 'bg-gradient-to-br from-swave-success/20 to-swave-success/10',
  };
  
  const iconColors = {
    primary: 'text-swave-primary',
    cta: 'text-swave-cta',
    secondary: 'text-swave-secondary',
    success: 'text-swave-success',
  };
  
  return (
    <div className={`hex-soft ${sizes[size]} ${variants[variant]} flex items-center justify-center transition-all duration-300 hover:scale-110 ${glow ? 'glow-purple' : ''} ${className}`}>
      <Icon className={`${size === 'sm' ? 'w-4 h-4' : size === 'md' ? 'w-6 h-6' : 'w-8 h-8'} ${iconColors[variant]}`} />
    </div>
  );
};

// Glass Card Component
const GlassCard = ({ children, className = '', hover = true, gradient = false }) => (
  <div className={`glass-card ${hover ? 'hover:border-swave-primary/30' : ''} ${gradient ? 'card-gradient-border' : ''} ${className}`}>
    {children}
  </div>
);

// Stat Card with Large Number
const StatCard = ({ label, value, change, icon: Icon, trend = 'up', variant = 'primary' }) => {
  const variants = {
    primary: { gradient: 'from-swave-primary/10 to-swave-primary-blue/5', border: 'border-swave-primary/20', icon: 'text-swave-primary' },
    cta: { gradient: 'from-swave-cta/10 to-swave-cta-pink/5', border: 'border-swave-cta/20', icon: 'text-swave-cta' },
    secondary: { gradient: 'from-swave-secondary/10 to-swave-secondary-purple/5', border: 'border-swave-secondary/20', icon: 'text-swave-secondary' },
    success: { gradient: 'from-swave-success/10 to-swave-success/5', border: 'border-swave-success/20', icon: 'text-swave-success' },
  };
  
  const v = variants[variant];
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <Card className={`bg-gradient-to-br ${v.gradient} border ${v.border} hover:shadow-glow-purple transition-all duration-300 group overflow-hidden`}>
        <CardContent className="p-6 relative">
          <div className="absolute top-4 right-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <Icon className="w-16 h-16" />
          </div>
          <p className="text-xs uppercase tracking-widest text-swave-text-muted mb-2">{label}</p>
          <p className="stat-number-gradient text-4xl font-bold mb-2">{value}</p>
          {change && (
            <div className={`flex items-center gap-1 text-sm ${trend === 'up' ? 'text-swave-success' : 'text-swave-error'}`}>
              {trend === 'up' ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
              {change}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
};

// Content Calendar Component
// Smart Content Calendar Component with AI-powered features
const ContentCalendar = ({ content, clients, onDateClick, onPostClick }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);
  const [holidays, setHolidays] = useState([]);
  const [optimalTimes, setOptimalTimes] = useState(null);
  const [showOptimalTimes, setShowOptimalTimes] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState('instagram');
  const [loadingHolidays, setLoadingHolidays] = useState(false);
  
  const platformIcons = {
    instagram: { name: 'IG', color: 'bg-pink-500', textColor: 'text-pink-500' },
    facebook: { name: 'FB', color: 'bg-blue-500', textColor: 'text-blue-500' },
    tiktok: { name: 'TT', color: 'bg-black', textColor: 'text-white' },
    twitter: { name: 'X', color: 'bg-sky-500', textColor: 'text-sky-500' },
    linkedin: { name: 'LI', color: 'bg-blue-600', textColor: 'text-blue-600' },
  };
  
  const statusColors = {
    draft: 'border-gray-500',
    pending_review: 'border-yellow-500',
    approved: 'border-green-500',
    scheduled: 'border-blue-500',
    published: 'border-emerald-500',
    failed: 'border-red-500',
  };

  const holidayTypeColors = {
    holiday: 'bg-red-500/20 text-red-400 border-red-500/30',
    marketing: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    regional: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    awareness: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  };

  // Fetch holidays and optimal times
  useEffect(() => {
    const fetchCalendarData = async () => {
      setLoadingHolidays(true);
      try {
        const year = currentDate.getFullYear();
        const [holidaysRes, timesRes] = await Promise.all([
          axios.get(`${API_URL}/admin/calendar/holidays?year=${year}`).catch(() => ({ data: { events: [] } })),
          axios.get(`${API_URL}/admin/calendar/optimal-times`).catch(() => ({ data: { platforms: {} } }))
        ]);
        setHolidays(holidaysRes.data.events || []);
        setOptimalTimes(timesRes.data.platforms || timesRes.data);
      } catch (error) {
        console.log('Calendar data not loaded:', error);
      } finally {
        setLoadingHolidays(false);
      }
    };
    fetchCalendarData();
  }, [currentDate]);
  
  // Get days in current month
  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days = [];
    
    const startPadding = firstDay.getDay();
    for (let i = startPadding - 1; i >= 0; i--) {
      const d = new Date(year, month, -i);
      days.push({ date: d, isCurrentMonth: false });
    }
    
    for (let i = 1; i <= lastDay.getDate(); i++) {
      days.push({ date: new Date(year, month, i), isCurrentMonth: true });
    }
    
    const endPadding = 42 - days.length;
    for (let i = 1; i <= endPadding; i++) {
      days.push({ date: new Date(year, month + 1, i), isCurrentMonth: false });
    }
    
    return days;
  };
  
  // Get posts for a specific date
  const getPostsForDate = (date) => {
    return content.filter(post => {
      if (!post.scheduled_date) return false;
      const postDate = new Date(post.scheduled_date);
      return postDate.toDateString() === date.toDateString();
    });
  };

  // Get holiday for a specific date
  const getHolidayForDate = (date) => {
    const dateStr = date.toISOString().split('T')[0];
    return holidays.find(h => h.date === dateStr);
  };

  // Check if day is optimal for posting
  const isOptimalDay = (date) => {
    if (!optimalTimes || !optimalTimes[selectedPlatform]) return false;
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayName = dayNames[date.getDay()];
    return optimalTimes[selectedPlatform]?.best_days?.includes(dayName);
  };
  
  const days = getDaysInMonth(currentDate);
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                      'July', 'August', 'September', 'October', 'November', 'December'];
  
  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };
  
  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };
  
  const today = new Date();

  const handleDateClick = (day) => {
    if (!day.isCurrentMonth) return;
    setSelectedDate(day.date);
    if (onDateClick) {
      onDateClick(day.date);
    }
  };

  const handlePostClick = (e, post) => {
    e.stopPropagation();
    if (onPostClick) {
      onPostClick(post);
    }
  };

  // Get current platform's optimal times
  const currentOptimalTimes = optimalTimes?.[selectedPlatform] || optimalTimes?.instagram;
  
  return (
    <div className="space-y-4">
      {/* Main Calendar Card */}
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle className="font-outfit text-base flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-blue-500" />
              Smart Content Calendar
              {loadingHolidays && <Loader2 className="w-4 h-4 animate-spin text-swave-primary" />}
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={goToToday} className="text-xs text-swave-primary">
                Today
              </Button>
              <Button variant="ghost" size="sm" onClick={prevMonth}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="font-semibold min-w-[140px] text-center">
                {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
              </span>
              <Button variant="ghost" size="sm" onClick={nextMonth}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
          
          {/* Platform selector and optimal times toggle */}
          <div className="flex items-center gap-3 mt-3 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-xs text-swave-text-muted">Platform:</span>
              <div className="flex gap-1">
                {Object.entries(platformIcons).map(([key, platform]) => (
                  <button
                    key={key}
                    onClick={() => setSelectedPlatform(key)}
                    className={`w-7 h-7 rounded flex items-center justify-center text-[10px] font-bold transition-all ${
                      selectedPlatform === key 
                        ? `${platform.color} text-white ring-2 ring-offset-1 ring-offset-swave-surface ring-swave-primary` 
                        : 'bg-swave-bg text-swave-text-muted hover:bg-swave-bg/80'
                    }`}
                    title={key.charAt(0).toUpperCase() + key.slice(1)}
                  >
                    {platform.name[0]}
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={() => setShowOptimalTimes(!showOptimalTimes)}
              className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors ${
                showOptimalTimes 
                  ? 'bg-swave-primary/20 text-swave-primary' 
                  : 'bg-swave-bg text-swave-text-muted hover:bg-swave-bg/80'
              }`}
            >
              <Zap className="w-3 h-3" />
              AI Optimal Days
            </button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Day headers */}
          <div className="grid grid-cols-7 mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <div key={day} className="text-center text-xs font-medium text-swave-text-muted py-2">
                {day}
              </div>
            ))}
          </div>
          
          {/* Calendar grid */}
          <div className="grid grid-cols-7 gap-1">
            {days.map((day, index) => {
              const posts = getPostsForDate(day.date);
              const holiday = getHolidayForDate(day.date);
              const isToday = day.date.toDateString() === today.toDateString();
              const isSelected = selectedDate && day.date.toDateString() === selectedDate.toDateString();
              const isPast = day.date < new Date(today.getFullYear(), today.getMonth(), today.getDate());
              const isOptimal = showOptimalTimes && isOptimalDay(day.date) && !isPast && day.isCurrentMonth;
              
              return (
                <div 
                  key={index}
                  onClick={() => handleDateClick(day)}
                  data-testid={`calendar-day-${day.date.getDate()}`}
                  className={`min-h-[85px] p-1 rounded-lg border transition-all cursor-pointer group relative ${
                    day.isCurrentMonth 
                      ? 'bg-swave-bg border-swave-border hover:border-swave-primary/50' 
                      : 'bg-swave-bg/30 border-transparent cursor-default'
                  } ${isToday ? 'ring-2 ring-swave-primary' : ''} ${isSelected ? 'border-swave-secondary ring-1 ring-swave-secondary' : ''} ${isPast && day.isCurrentMonth ? 'opacity-60' : ''} ${isOptimal ? 'bg-swave-primary/5 border-swave-primary/30' : ''}`}
                >
                  {/* Optimal day indicator */}
                  {isOptimal && (
                    <div className="absolute top-0 right-0 w-2 h-2 bg-swave-primary rounded-bl rounded-tr-lg" title="AI recommended posting day" />
                  )}
                  
                  <div className="flex items-center justify-between">
                    <div className={`text-xs ${
                      day.isCurrentMonth ? 'text-white' : 'text-swave-text-muted/50'
                    } ${isToday ? 'font-bold text-swave-primary' : ''}`}>
                      {day.date.getDate()}
                    </div>
                    {day.isCurrentMonth && !isPast && (
                      <Plus className="w-3 h-3 text-swave-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                    )}
                  </div>
                  
                  {/* Holiday indicator */}
                  {holiday && day.isCurrentMonth && (
                    <div 
                      className={`text-[9px] px-1 py-0.5 rounded border truncate mb-0.5 ${holidayTypeColors[holiday.type] || holidayTypeColors.holiday}`}
                      title={`${holiday.name}: ${holiday.content_tip}`}
                    >
                      {holiday.name.slice(0, 10)}{holiday.name.length > 10 ? '...' : ''}
                    </div>
                  )}
                  
                  <div className="space-y-0.5">
                    {posts.slice(0, holiday ? 2 : 3).map((post, i) => {
                      const platform = platformIcons[post.platform] || platformIcons.instagram;
                      const client = clients.find(c => c.id === post.client_id);
                      return (
                        <div 
                          key={i}
                          onClick={(e) => handlePostClick(e, post)}
                          className={`text-[10px] px-1 py-0.5 rounded border-l-2 ${statusColors[post.status]} bg-swave-surface truncate hover:bg-swave-surface/80 cursor-pointer`}
                          title={`${post.title} - ${client?.business_name || 'Unknown'} (Click to edit)`}
                        >
                          <span className={`inline-block w-3 h-3 rounded text-[8px] text-white text-center leading-3 mr-0.5 ${platform.color}`}>
                            {platform.name[0]}
                          </span>
                          {post.title?.slice(0, 10)}
                        </div>
                      );
                    })}
                    {posts.length > (holiday ? 2 : 3) && (
                      <div className="text-[10px] text-swave-text-muted text-center">
                        +{posts.length - (holiday ? 2 : 3)} more
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          
          {/* Legend */}
          <div className="mt-4 pt-4 border-t border-swave-border flex flex-wrap gap-3 text-xs">
            <span className="text-swave-text-muted">Status:</span>
            {Object.entries(statusColors).map(([status, color]) => (
              <div key={status} className="flex items-center gap-1">
                <div className={`w-2 h-2 border-l-2 ${color}`} />
                <span className="capitalize text-swave-text-muted">{status.replace('_', ' ')}</span>
              </div>
            ))}
          </div>

          {/* Tips and Info */}
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-swave-text-muted">
            <div className="flex items-center gap-2">
              <Plus className="w-3 h-3" />
              Click on any future date to schedule content
            </div>
            {showOptimalTimes && (
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-swave-primary rounded" />
                AI recommended posting day for {selectedPlatform}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Optimal Posting Times Panel */}
      {showOptimalTimes && currentOptimalTimes && (
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader className="pb-2">
            <CardTitle className="font-outfit text-sm flex items-center gap-2">
              <Zap className="w-4 h-4 text-swave-primary" />
              Optimal Posting Times for {selectedPlatform.charAt(0).toUpperCase() + selectedPlatform.slice(1)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-swave-bg rounded-lg p-3">
                <div className="text-xs text-swave-text-muted mb-1">Best Days</div>
                <div className="flex flex-wrap gap-1">
                  {currentOptimalTimes.best_days?.map((day, i) => (
                    <span key={i} className="px-2 py-0.5 bg-swave-primary/20 text-swave-primary rounded text-xs">
                      {day}
                    </span>
                  ))}
                </div>
              </div>
              <div className="bg-swave-bg rounded-lg p-3">
                <div className="text-xs text-swave-text-muted mb-1">Best Times</div>
                <div className="flex flex-wrap gap-1">
                  {currentOptimalTimes.best_times?.map((time, i) => (
                    <span key={i} className="px-2 py-0.5 bg-blue-500/20 text-blue-400 rounded text-xs">
                      {time}
                    </span>
                  ))}
                </div>
              </div>
              <div className="bg-swave-bg rounded-lg p-3">
                <div className="text-xs text-swave-text-muted mb-1">Peak Engagement</div>
                <div className="text-sm font-medium text-swave-secondary">
                  {currentOptimalTimes.peak_engagement || 'N/A'}
                </div>
              </div>
              <div className="bg-swave-bg rounded-lg p-3">
                <div className="text-xs text-swave-text-muted mb-1">Avoid</div>
                <div className="text-xs text-red-400">
                  {currentOptimalTimes.avoid?.join(', ') || 'N/A'}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Upcoming Holidays & Marketing Events */}
      {holidays.length > 0 && (
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader className="pb-2">
            <CardTitle className="font-outfit text-sm flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-500" />
              Upcoming Holidays & Marketing Events
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {holidays
                .filter(h => new Date(h.date) >= today)
                .slice(0, 6)
                .map((holiday, i) => (
                  <div 
                    key={i}
                    className={`p-2 rounded-lg border ${holidayTypeColors[holiday.type] || holidayTypeColors.holiday}`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-xs">{holiday.name}</span>
                      <span className="text-[10px] opacity-70">
                        {new Date(holiday.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </span>
                    </div>
                    <div className="text-[10px] opacity-80">
                      Content tip: {holiday.content_tip}
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

// ============== ANALYTICS DASHBOARD COMPONENT ==============
const AnalyticsDashboard = ({ leads, quizResults, clients, stats, tierConfig }) => {
  const [analyticsTab, setAnalyticsTab] = useState('overview');
  const [selectedClient, setSelectedClient] = useState(null);
  const [competitors, setCompetitors] = useState([]);
  const [competitorAnalysis, setCompetitorAnalysis] = useState(null);
  const [roiData, setRoiData] = useState(null);
  const [attributionData, setAttributionData] = useState(null);
  const [dashboardSummary, setDashboardSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [newCompetitor, setNewCompetitor] = useState({ platform: 'instagram', username: '', display_name: '' });
  const [addingCompetitor, setAddingCompetitor] = useState(false);
  const [exportingReport, setExportingReport] = useState(false);
  const [exportSettings, setExportSettings] = useState({ includeWatermark: true, format: 'pdf' });

  const analyticsTabOptions = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'competitive', label: 'Competitive Analysis', icon: Target },
    { id: 'client-analytics', label: 'Client Analytics', icon: PieChart },
    { id: 'export', label: 'Export Reports', icon: Download },
  ];

  // Load dashboard summary on mount
  useEffect(() => {
    const loadSummary = async () => {
      try {
        const res = await axios.get(`${API_URL}/intelligence/analytics/dashboard-summary`);
        setDashboardSummary(res.data);
      } catch (err) {
        console.log('Could not load dashboard summary');
      }
    };
    loadSummary();
  }, []);

  // Load competitors when client is selected
  useEffect(() => {
    if (selectedClient && analyticsTab === 'competitive') {
      loadCompetitors();
      loadCompetitorAnalysis();
    }
  }, [selectedClient, analyticsTab]);

  // Load client analytics when selected
  useEffect(() => {
    if (selectedClient && analyticsTab === 'client-analytics') {
      loadClientAnalytics();
    }
  }, [selectedClient, analyticsTab]);

  const loadCompetitors = async () => {
    try {
      const res = await axios.get(`${API_URL}/intelligence/competitors/${selectedClient}`);
      setCompetitors(res.data.competitors || []);
    } catch (err) {
      console.log('Could not load competitors');
    }
  };

  const loadCompetitorAnalysis = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/intelligence/competitors/analysis/${selectedClient}`);
      setCompetitorAnalysis(res.data);
    } catch (err) {
      console.log('Could not load analysis');
    } finally {
      setLoading(false);
    }
  };

  const loadClientAnalytics = async () => {
    setLoading(true);
    try {
      const [roiRes, attrRes] = await Promise.all([
        axios.get(`${API_URL}/intelligence/analytics/roi/${selectedClient}`),
        axios.get(`${API_URL}/intelligence/analytics/attribution/${selectedClient}`)
      ]);
      setRoiData(roiRes.data);
      setAttributionData(attrRes.data);
    } catch (err) {
      console.log('Could not load client analytics');
    } finally {
      setLoading(false);
    }
  };

  const addCompetitor = async () => {
    if (!newCompetitor.username || !selectedClient) return;
    setAddingCompetitor(true);
    try {
      await axios.post(`${API_URL}/intelligence/competitors/add/${selectedClient}`, newCompetitor);
      setNewCompetitor({ platform: 'instagram', username: '', display_name: '' });
      loadCompetitors();
      loadCompetitorAnalysis();
    } catch (err) {
      console.error('Failed to add competitor');
    } finally {
      setAddingCompetitor(false);
    }
  };

  const removeCompetitor = async (competitorId) => {
    try {
      await axios.delete(`${API_URL}/intelligence/competitors/${competitorId}`);
      loadCompetitors();
      loadCompetitorAnalysis();
    } catch (err) {
      console.error('Failed to remove competitor');
    }
  };

  const exportReport = async () => {
    setExportingReport(true);
    // Simulate export - in production this would generate a PDF
    await new Promise(r => setTimeout(r, 2000));
    setExportingReport(false);
    // Show toast or download file
  };

  const priorityColors = {
    high: 'bg-red-500/20 text-red-400 border-red-500/30',
    medium: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    low: 'bg-green-500/20 text-green-400 border-green-500/30',
  };

  return (
    <div className="space-y-6">
      {/* Analytics Tab Navigation */}
      <div className="flex gap-2 flex-wrap">
        {analyticsTabOptions.map(tab => (
          <Button
            key={tab.id}
            variant={analyticsTab === tab.id ? 'default' : 'outline'}
            size="sm"
            onClick={() => setAnalyticsTab(tab.id)}
            className={analyticsTab === tab.id ? 'bg-swave-primary' : 'border-swave-border'}
            data-testid={`analytics-tab-${tab.id}`}
          >
            <tab.icon className="w-4 h-4 mr-2" />
            {tab.label}
          </Button>
        ))}
      </div>

      {/* Overview Tab */}
      {analyticsTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Leads', value: leads?.length || 0, change: '+12%', up: true, icon: Users, color: 'text-blue-500' },
              { label: 'Conversion Rate', value: `${stats?.conversion_rate || 0}%`, change: '+5%', up: true, icon: TrendingUp, color: 'text-green-500' },
              { label: 'Avg. Response Time', value: '2.4h', change: '-18%', up: true, icon: Clock, color: 'text-purple-500' },
              { label: 'Client Satisfaction', value: '94%', change: '+2%', up: true, icon: ThumbsUp, color: 'text-amber-500' },
            ].map((stat, i) => (
              <Card key={i} className="bg-swave-surface border-swave-border">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs text-swave-text-muted">{stat.label}</p>
                    <stat.icon className={`w-4 h-4 ${stat.color}`} />
                  </div>
                  <div className="flex items-end justify-between">
                    <p className="text-2xl font-bold">{stat.value}</p>
                    <span className={`text-xs flex items-center ${stat.up ? 'text-green-500' : 'text-red-500'}`}>
                      {stat.up ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                      {stat.change}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <Card className="bg-swave-surface border-swave-border">
              <CardHeader>
                <CardTitle className="font-outfit text-base">Quiz Results Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {['starter', 'growth', 'scale'].map((tier) => {
                    const count = quizResults?.filter(r => r.tier === tier).length || 0;
                    const total = quizResults?.length || 1;
                    const percent = Math.round((count / total) * 100);
                    const config = tierConfig[tier];
                    return (
                      <div key={tier}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className={config?.color}>{config?.label}</span>
                          <span className="text-swave-text-muted">{count} ({percent}%)</span>
                        </div>
                        <div className="h-2 bg-swave-bg rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all ${tier === 'starter' ? 'bg-blue-500' : tier === 'growth' ? 'bg-swave-primary' : 'bg-swave-secondary'}`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {dashboardSummary && (
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit text-base">Content Performance Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center p-3 bg-swave-bg rounded-lg">
                      <span className="text-sm text-swave-text-muted">Total Posts (30d)</span>
                      <span className="font-bold">{dashboardSummary.total_posts || 0}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-swave-bg rounded-lg">
                      <span className="text-sm text-swave-text-muted">Published</span>
                      <span className="font-bold text-green-500">{dashboardSummary.published_posts || 0}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-swave-bg rounded-lg">
                      <span className="text-sm text-swave-text-muted">Pending Approvals</span>
                      <span className="font-bold text-yellow-500">{dashboardSummary.pending_approvals || 0}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* Competitive Analysis Tab */}
      {analyticsTab === 'competitive' && (
        <div className="space-y-6">
          {/* Client Selector */}
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle className="font-outfit text-base flex items-center gap-2">
                <Target className="w-5 h-5 text-red-500" />
                Competitive Analysis
              </CardTitle>
              <CardDescription>Track and analyze your competitors' social media performance</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-4 items-end">
                <div className="flex-1 min-w-[200px]">
                  <Label className="text-xs">Select Client</Label>
                  <select
                    value={selectedClient || ''}
                    onChange={(e) => setSelectedClient(e.target.value)}
                    className="w-full mt-1 bg-swave-bg border border-swave-border rounded-lg p-2 text-sm"
                    data-testid="competitive-client-select"
                  >
                    <option value="">Choose a client...</option>
                    {clients?.filter(c => c.role !== 'admin').map(client => (
                      <option key={client.id} value={client.id}>
                        {client.business_name || client.email}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          {selectedClient && (
            <>
              {/* Add Competitor Form */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit text-sm">Add Competitor</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-3 items-end">
                    <div className="w-32">
                      <Label className="text-xs">Platform</Label>
                      <select
                        value={newCompetitor.platform}
                        onChange={(e) => setNewCompetitor({...newCompetitor, platform: e.target.value})}
                        className="w-full mt-1 bg-swave-bg border border-swave-border rounded-lg p-2 text-sm"
                      >
                        <option value="instagram">Instagram</option>
                        <option value="facebook">Facebook</option>
                        <option value="tiktok">TikTok</option>
                        <option value="twitter">Twitter/X</option>
                        <option value="linkedin">LinkedIn</option>
                      </select>
                    </div>
                    <div className="flex-1 min-w-[150px]">
                      <Label className="text-xs">Username/Handle</Label>
                      <Input
                        value={newCompetitor.username}
                        onChange={(e) => setNewCompetitor({...newCompetitor, username: e.target.value})}
                        placeholder="@competitor"
                        className="bg-swave-bg border-swave-border mt-1"
                        data-testid="competitor-username-input"
                      />
                    </div>
                    <div className="flex-1 min-w-[150px]">
                      <Label className="text-xs">Display Name (optional)</Label>
                      <Input
                        value={newCompetitor.display_name}
                        onChange={(e) => setNewCompetitor({...newCompetitor, display_name: e.target.value})}
                        placeholder="Competitor Name"
                        className="bg-swave-bg border-swave-border mt-1"
                      />
                    </div>
                    <Button 
                      onClick={addCompetitor}
                      disabled={addingCompetitor || !newCompetitor.username}
                      className="bg-swave-primary hover:bg-swave-primary-glow"
                      data-testid="add-competitor-btn"
                    >
                      {addingCompetitor ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4 mr-1" />}
                      Add
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Tracked Competitors */}
              {competitors.length > 0 && (
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="font-outfit text-sm">Tracked Competitors ({competitors.length})</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {competitors.map(comp => (
                        <div 
                          key={comp.id}
                          className="p-3 bg-swave-bg rounded-lg border border-swave-border flex items-center justify-between"
                        >
                          <div className="flex items-center gap-2">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                              comp.platform === 'instagram' ? 'bg-pink-500/20 text-pink-500' :
                              comp.platform === 'facebook' ? 'bg-blue-500/20 text-blue-500' :
                              comp.platform === 'tiktok' ? 'bg-gray-800 text-white' :
                              comp.platform === 'twitter' ? 'bg-sky-500/20 text-sky-500' :
                              'bg-blue-600/20 text-blue-600'
                            }`}>
                              {comp.platform[0].toUpperCase()}
                            </div>
                            <div>
                              <div className="text-sm font-medium">{comp.display_name}</div>
                              <div className="text-xs text-swave-text-muted">@{comp.username}</div>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeCompetitor(comp.id)}
                            className="text-red-500 hover:text-red-400 hover:bg-red-500/10"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Competitive Analysis Results */}
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-swave-primary" />
                </div>
              ) : competitorAnalysis && (
                <div className="space-y-6">
                  {/* Client vs Competitors Overview */}
                  <div className="grid lg:grid-cols-2 gap-6">
                    <Card className="bg-gradient-to-br from-swave-primary/20 to-swave-primary/5 border-swave-primary/30">
                      <CardHeader>
                        <CardTitle className="font-outfit text-sm text-swave-primary">Your Client</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          <div className="text-lg font-bold">{competitorAnalysis.client?.name || 'Client'}</div>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="p-2 bg-swave-bg rounded">
                              <div className="text-xs text-swave-text-muted">Posts (30d)</div>
                              <div className="text-xl font-bold">{competitorAnalysis.client?.posts_30_days || 0}</div>
                            </div>
                            <div className="p-2 bg-swave-bg rounded">
                              <div className="text-xs text-swave-text-muted">Avg Engagement</div>
                              <div className="text-xl font-bold">{competitorAnalysis.client?.avg_engagement || 0}</div>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {competitorAnalysis.client?.platforms?.map((p, i) => (
                              <span key={i} className="px-2 py-0.5 bg-swave-primary/20 text-swave-primary rounded text-xs capitalize">
                                {p}
                              </span>
                            ))}
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="bg-swave-surface border-swave-border">
                      <CardHeader>
                        <CardTitle className="font-outfit text-sm">Competitor Comparison</CardTitle>
                      </CardHeader>
                      <CardContent>
                        {competitorAnalysis.competitors?.length > 0 ? (
                          <div className="space-y-3">
                            {competitorAnalysis.competitors.map((comp, i) => (
                              <div key={i} className="p-3 bg-swave-bg rounded-lg">
                                <div className="flex justify-between items-center mb-2">
                                  <span className="font-medium text-sm">{comp.name}</span>
                                  <span className="text-xs text-swave-text-muted capitalize">{comp.platform}</span>
                                </div>
                                <div className="grid grid-cols-3 gap-2 text-xs">
                                  <div>
                                    <div className="text-swave-text-muted">Posts</div>
                                    <div className="font-bold">{comp.posts_30_days}</div>
                                  </div>
                                  <div>
                                    <div className="text-swave-text-muted">Engagement</div>
                                    <div className="font-bold">{comp.avg_engagement}</div>
                                  </div>
                                  <div>
                                    <div className="text-swave-text-muted">Frequency</div>
                                    <div className="font-bold">{comp.posting_frequency}</div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center text-swave-text-muted py-6">
                            <Target className="w-8 h-8 mx-auto mb-2 opacity-50" />
                            <p>Add competitors to see comparison</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>

                  {/* Insights & Recommendations */}
                  <div className="grid lg:grid-cols-3 gap-6">
                    {/* Insights */}
                    <Card className="bg-swave-surface border-swave-border">
                      <CardHeader>
                        <CardTitle className="font-outfit text-sm flex items-center gap-2">
                          <Lightbulb className="w-4 h-4 text-yellow-500" />
                          Insights
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          {competitorAnalysis.insights?.length > 0 ? competitorAnalysis.insights.map((insight, i) => (
                            <div 
                              key={i} 
                              className={`p-3 rounded-lg border ${priorityColors[insight.priority] || priorityColors.medium}`}
                            >
                              <div className="text-xs font-medium uppercase mb-1">{insight.type?.replace('_', ' ')}</div>
                              <div className="text-sm">{insight.message}</div>
                            </div>
                          )) : (
                            <p className="text-swave-text-muted text-sm">No insights yet</p>
                          )}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Content Gaps */}
                    <Card className="bg-swave-surface border-swave-border">
                      <CardHeader>
                        <CardTitle className="font-outfit text-sm flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-orange-500" />
                          Content Gaps
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          {competitorAnalysis.content_gaps?.length > 0 ? competitorAnalysis.content_gaps.map((gap, i) => (
                            <div key={i} className="p-3 bg-orange-500/10 rounded-lg border border-orange-500/30">
                              <div className="text-sm mb-1">{gap.message}</div>
                              <div className="text-xs text-orange-400">
                                Potential: {gap.potential_impact}
                              </div>
                            </div>
                          )) : (
                            <p className="text-swave-text-muted text-sm">No gaps identified</p>
                          )}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Opportunities */}
                    <Card className="bg-swave-surface border-swave-border">
                      <CardHeader>
                        <CardTitle className="font-outfit text-sm flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-swave-primary" />
                          Opportunities
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          {competitorAnalysis.opportunities?.map((opp, i) => (
                            <div key={i} className="p-3 bg-swave-primary/10 rounded-lg border border-swave-primary/30">
                              <div className="text-sm font-medium text-swave-primary mb-1">{opp.title}</div>
                              <div className="text-xs text-swave-text-muted">{opp.description}</div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              )}
            </>
          )}

          {!selectedClient && (
            <Card className="bg-swave-surface border-swave-border">
              <CardContent className="py-12 text-center">
                <Target className="w-12 h-12 mx-auto mb-4 text-swave-text-muted opacity-50" />
                <h3 className="text-lg font-medium mb-2">Select a Client</h3>
                <p className="text-swave-text-muted">Choose a client above to view and manage their competitive analysis</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Client Analytics Tab */}
      {analyticsTab === 'client-analytics' && (
        <div className="space-y-6">
          {/* Client Selector */}
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle className="font-outfit text-base flex items-center gap-2">
                <PieChart className="w-5 h-5 text-purple-500" />
                Advanced Client Analytics
              </CardTitle>
              <CardDescription>Deep-dive into ROI, attribution, and performance metrics</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-4 items-end">
                <div className="flex-1 min-w-[200px]">
                  <Label className="text-xs">Select Client</Label>
                  <select
                    value={selectedClient || ''}
                    onChange={(e) => setSelectedClient(e.target.value)}
                    className="w-full mt-1 bg-swave-bg border border-swave-border rounded-lg p-2 text-sm"
                    data-testid="analytics-client-select"
                  >
                    <option value="">Choose a client...</option>
                    {clients?.filter(c => c.role !== 'admin').map(client => (
                      <option key={client.id} value={client.id}>
                        {client.business_name || client.email}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          {selectedClient && loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-swave-primary" />
            </div>
          ) : selectedClient && roiData && attributionData ? (
            <>
              {/* ROI Overview */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="bg-gradient-to-br from-green-500/20 to-emerald-500/10 border-green-500/30">
                  <CardContent className="p-4">
                    <div className="text-xs text-swave-text-muted mb-1">Monthly Investment</div>
                    <div className="text-2xl font-bold">EC${roiData.investment?.monthly_cost}</div>
                    <div className="text-xs text-green-400 mt-1">{roiData.period}</div>
                  </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-blue-500/20 to-cyan-500/10 border-blue-500/30">
                  <CardContent className="p-4">
                    <div className="text-xs text-swave-text-muted mb-1">Total Reach</div>
                    <div className="text-2xl font-bold">{roiData.performance?.total_reach?.toLocaleString()}</div>
                    <div className="text-xs text-blue-400 mt-1">{roiData.performance?.total_posts} posts</div>
                  </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-purple-500/20 to-pink-500/10 border-purple-500/30">
                  <CardContent className="p-4">
                    <div className="text-xs text-swave-text-muted mb-1">Total Engagement</div>
                    <div className="text-2xl font-bold">{roiData.performance?.total_engagement?.toLocaleString()}</div>
                    <div className="text-xs text-purple-400 mt-1">{roiData.performance?.avg_engagement_per_post} avg/post</div>
                  </CardContent>
                </Card>
                <Card className={`bg-gradient-to-br ${roiData.roi?.roi_percentage >= 0 ? 'from-emerald-500/20 to-green-500/10 border-emerald-500/30' : 'from-red-500/20 to-orange-500/10 border-red-500/30'}`}>
                  <CardContent className="p-4">
                    <div className="text-xs text-swave-text-muted mb-1">ROI</div>
                    <div className="text-2xl font-bold">{roiData.roi?.roi_percentage}%</div>
                    <div className={`text-xs mt-1 ${roiData.roi?.roi_percentage >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {roiData.roi?.assessment}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Efficiency Metrics & Platform Attribution */}
              <div className="grid lg:grid-cols-2 gap-6">
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="font-outfit text-sm">Cost Efficiency</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center p-3 bg-swave-bg rounded-lg">
                        <span className="text-sm">Cost per Post</span>
                        <span className="font-bold text-lg">EC${roiData.efficiency?.cost_per_post}</span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-swave-bg rounded-lg">
                        <span className="text-sm">Cost per Engagement</span>
                        <span className="font-bold text-lg">EC${roiData.efficiency?.cost_per_engagement}</span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-swave-bg rounded-lg">
                        <span className="text-sm">CPM (Cost per 1K Reach)</span>
                        <span className="font-bold text-lg">EC${roiData.efficiency?.cpm}</span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-green-500/10 rounded-lg border border-green-500/30">
                        <span className="text-sm">Estimated Value Generated</span>
                        <span className="font-bold text-lg text-green-500">EC${roiData.roi?.estimated_value}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="font-outfit text-sm">Platform Attribution</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {Object.entries(attributionData.platform_attribution || {}).map(([platform, data]) => {
                        const platformColor = platform === 'instagram' ? 'bg-pink-500' : 
                                              platform === 'facebook' ? 'bg-blue-500' : 
                                              platform === 'tiktok' ? 'bg-gray-800' : 
                                              platform === 'twitter' ? 'bg-sky-500' : 'bg-purple-500';
                        return (
                          <div key={platform}>
                            <div className="flex justify-between text-sm mb-1">
                              <span className="capitalize">{platform}</span>
                              <span className="text-swave-text-muted">{data.attribution}% of engagement</span>
                            </div>
                            <div className="h-2 bg-swave-bg rounded-full overflow-hidden">
                              <div 
                                className={`h-full rounded-full ${platformColor}`}
                                style={{ width: `${data.attribution}%` }}
                              />
                            </div>
                            <div className="flex justify-between text-xs text-swave-text-muted mt-1">
                              <span>{data.posts} posts</span>
                              <span>{data.engagement_rate}% eng. rate</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Funnel & Recommendations */}
              <div className="grid lg:grid-cols-2 gap-6">
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="font-outfit text-sm">Conversion Funnel</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {[
                        { stage: 'Awareness (Reach)', value: attributionData.funnel?.awareness, color: 'bg-blue-500' },
                        { stage: 'Engagement', value: attributionData.funnel?.engagement, color: 'bg-purple-500' },
                        { stage: 'Conversion (Est.)', value: attributionData.funnel?.conversion_estimate, color: 'bg-green-500' },
                      ].map((item, i) => (
                        <div key={i} className="relative">
                          <div className="flex justify-between text-sm mb-1">
                            <span>{item.stage}</span>
                            <span className="font-medium">{item.value?.toLocaleString()}</span>
                          </div>
                          <div 
                            className={`h-8 ${item.color} rounded-lg flex items-center justify-center text-white text-xs font-medium`}
                            style={{ 
                              width: `${Math.max(20, (item.value / (attributionData.funnel?.awareness || 1)) * 100)}%`,
                              minWidth: '60px'
                            }}
                          >
                            {i === 0 ? '100%' : `${((item.value / (attributionData.funnel?.awareness || 1)) * 100).toFixed(1)}%`}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="font-outfit text-sm flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-swave-primary" />
                      AI Recommendations
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {attributionData.recommendations?.map((rec, i) => (
                        <div key={i} className="p-3 bg-swave-primary/10 rounded-lg border border-swave-primary/30">
                          <div className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-swave-primary mt-0.5 flex-shrink-0" />
                            <span className="text-sm">{rec}</span>
                          </div>
                        </div>
                      ))}
                      <div className="p-3 bg-swave-bg rounded-lg">
                        <div className="text-xs text-swave-text-muted mb-1">Best Performing</div>
                        <div className="flex gap-3">
                          <span className="px-2 py-1 bg-swave-primary/20 text-swave-primary rounded text-xs capitalize">
                            {attributionData.top_performers?.best_platform || 'N/A'}
                          </span>
                          <span className="px-2 py-1 bg-purple-500/20 text-purple-400 rounded text-xs capitalize">
                            {attributionData.top_performers?.best_content_type || 'N/A'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </>
          ) : !selectedClient && (
            <Card className="bg-swave-surface border-swave-border">
              <CardContent className="py-12 text-center">
                <PieChart className="w-12 h-12 mx-auto mb-4 text-swave-text-muted opacity-50" />
                <h3 className="text-lg font-medium mb-2">Select a Client</h3>
                <p className="text-swave-text-muted">Choose a client above to view their advanced analytics</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Export Reports Tab */}
      {analyticsTab === 'export' && (
        <div className="space-y-6">
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle className="font-outfit text-base flex items-center gap-2">
                <Download className="w-5 h-5 text-cyan-500" />
                Export Reports
              </CardTitle>
              <CardDescription>Generate branded reports for clients with watermark options</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Client Selector */}
                <div className="flex-1 min-w-[200px]">
                  <Label className="text-xs">Select Client</Label>
                  <select
                    value={selectedClient || ''}
                    onChange={(e) => setSelectedClient(e.target.value)}
                    className="w-full mt-1 bg-swave-bg border border-swave-border rounded-lg p-2 text-sm"
                  >
                    <option value="">Choose a client...</option>
                    {clients?.filter(c => c.role !== 'admin').map(client => (
                      <option key={client.id} value={client.id}>
                        {client.business_name || client.email}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Report Types */}
                <div>
                  <Label className="text-xs mb-2 block">Report Type</Label>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {[
                      { id: 'performance', label: 'Performance Report', icon: BarChart3, desc: 'Monthly content performance' },
                      { id: 'roi', label: 'ROI Analysis', icon: DollarSign, desc: 'Return on investment metrics' },
                      { id: 'competitive', label: 'Competitive Intel', icon: Target, desc: 'Competitor comparison' },
                      { id: 'growth', label: 'Growth Plan', icon: TrendingUp, desc: 'AI-generated strategy' },
                    ].map(report => (
                      <div 
                        key={report.id}
                        className="p-4 bg-swave-bg rounded-lg border border-swave-border hover:border-swave-primary/50 cursor-pointer transition-all"
                      >
                        <report.icon className="w-6 h-6 text-swave-primary mb-2" />
                        <div className="font-medium text-sm">{report.label}</div>
                        <div className="text-xs text-swave-text-muted">{report.desc}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Watermark Settings */}
                <div className="p-4 bg-swave-bg rounded-lg border border-swave-border">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <Label className="text-sm font-medium">Include "Powered by Swave" Watermark</Label>
                      <p className="text-xs text-swave-text-muted mt-1">
                        Add subtle branding to exported reports
                      </p>
                    </div>
                    <button
                      onClick={() => setExportSettings({...exportSettings, includeWatermark: !exportSettings.includeWatermark})}
                      className={`relative w-12 h-6 rounded-full transition-colors ${
                        exportSettings.includeWatermark ? 'bg-swave-primary' : 'bg-swave-border'
                      }`}
                      data-testid="watermark-toggle"
                    >
                      <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                        exportSettings.includeWatermark ? 'translate-x-7' : 'translate-x-1'
                      }`} />
                    </button>
                  </div>

                  {/* Watermark Preview */}
                  {exportSettings.includeWatermark && (
                    <div className="mt-4 p-4 bg-white rounded-lg">
                      <div className="text-gray-800 text-sm mb-8">
                        <div className="font-bold text-lg mb-2">Monthly Performance Report</div>
                        <div className="text-gray-600">Client: Sample Business</div>
                        <div className="text-gray-600">Period: January 2026</div>
                        <div className="h-20 bg-gray-100 rounded mt-4 flex items-center justify-center text-gray-400">
                          [Report Content Preview]
                        </div>
                      </div>
                      <div className="text-center text-[10px] text-gray-400 border-t border-gray-200 pt-3">
                        Powered by <span className="text-teal-500 font-medium">Swave</span> • Growth Operating System
                      </div>
                    </div>
                  )}
                </div>

                {/* Export Format */}
                <div>
                  <Label className="text-xs mb-2 block">Export Format</Label>
                  <div className="flex gap-3">
                    {[
                      { id: 'pdf', label: 'PDF Document' },
                      { id: 'png', label: 'PNG Image' },
                      { id: 'csv', label: 'CSV Data' },
                    ].map(format => (
                      <button
                        key={format.id}
                        onClick={() => setExportSettings({...exportSettings, format: format.id})}
                        className={`px-4 py-2 rounded-lg text-sm transition-all ${
                          exportSettings.format === format.id 
                            ? 'bg-swave-primary text-white' 
                            : 'bg-swave-bg border border-swave-border hover:border-swave-primary/50'
                        }`}
                      >
                        {format.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Export Button */}
                <Button 
                  onClick={exportReport}
                  disabled={!selectedClient || exportingReport}
                  className="w-full bg-swave-primary hover:bg-swave-primary-glow"
                  data-testid="export-report-btn"
                >
                  {exportingReport ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Generating Report...
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4 mr-2" />
                      Export Report
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Strategic Watermark Placement Info */}
          <Card className="bg-gradient-to-br from-swave-primary/10 to-swave-secondary/10 border-swave-primary/30">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-swave-primary flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-medium text-sm mb-1">Strategic Watermark Placement</div>
                  <div className="text-xs text-swave-text-muted">
                    The "Powered by Swave" watermark appears subtly in exported reports, helping clients' 
                    teams and stakeholders discover your platform. Great for word-of-mouth growth when 
                    reports are shared internally or with investors.
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

// Drip Campaigns Panel Component
const DripCampaignsPanel = () => {
  const [campaigns, setCampaigns] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCampaigns();
  }, []);

  const loadCampaigns = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/intelligence/drip-campaigns`);
      setCampaigns(res.data.campaigns || []);
      setStats(res.data.stats || {});
    } catch (err) {
      console.log('Could not load drip campaigns');
    } finally {
      setLoading(false);
    }
  };

  const statusColors = {
    active: 'bg-green-500/20 text-green-400 border-green-500/30',
    completed: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    stopped: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
  };

  const emailTemplates = [
    { day: 1, title: 'Content Hub Introduction', icon: FileText, color: 'text-pink-500' },
    { day: 2, title: 'Performance Tracking', icon: BarChart3, color: 'text-green-500' },
    { day: 3, title: 'AI Growth Strategist', icon: Sparkles, color: 'text-purple-500' },
    { day: 4, title: 'Billing Made Easy', icon: CreditCard, color: 'text-cyan-500' },
    { day: 5, title: 'Dashboard Customization', icon: Eye, color: 'text-orange-500' },
    { day: 6, title: 'Support Team Intro', icon: MessageCircle, color: 'text-purple-400' },
    { day: 7, title: 'Final Welcome & Recap', icon: CheckCircle2, color: 'text-emerald-500' },
  ];

  return (
    <div className="space-y-6">
      {/* Campaign Stats */}
      <div className="grid sm:grid-cols-4 gap-4">
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-4">
            <div className="text-xs text-swave-text-muted mb-1">Total Campaigns</div>
            <div className="text-2xl font-bold">{stats?.total || 0}</div>
          </CardContent>
        </Card>
        <Card className="bg-green-500/10 border-green-500/30">
          <CardContent className="p-4">
            <div className="text-xs text-green-400 mb-1">Active</div>
            <div className="text-2xl font-bold text-green-500">{stats?.active || 0}</div>
          </CardContent>
        </Card>
        <Card className="bg-blue-500/10 border-blue-500/30">
          <CardContent className="p-4">
            <div className="text-xs text-blue-400 mb-1">Completed</div>
            <div className="text-2xl font-bold text-blue-500">{stats?.completed || 0}</div>
          </CardContent>
        </Card>
        <Card className="bg-gray-500/10 border-gray-500/30">
          <CardContent className="p-4">
            <div className="text-xs text-gray-400 mb-1">Stopped</div>
            <div className="text-2xl font-bold text-gray-500">{stats?.stopped || 0}</div>
          </CardContent>
        </Card>
      </div>

      {/* Email Sequence Preview */}
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader>
          <CardTitle className="font-outfit text-base flex items-center gap-2">
            <Mail className="w-5 h-5 text-swave-primary" />
            7-Day Email Sequence
          </CardTitle>
          <CardDescription>Automated onboarding emails for clients who skip the wizard</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {emailTemplates.map((email) => (
              <div key={email.day} className="p-3 bg-swave-bg rounded-lg border border-swave-border">
                <div className="flex items-center gap-2 mb-2">
                  <div className={`w-6 h-6 rounded flex items-center justify-center bg-swave-surface ${email.color}`}>
                    <email.icon className="w-3 h-3" />
                  </div>
                  <span className="text-xs text-swave-text-muted">Day {email.day}</span>
                </div>
                <div className="text-sm font-medium">{email.title}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Active Campaigns */}
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="font-outfit text-base">Campaign History</CardTitle>
              <CardDescription>Track all drip campaigns</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={loadCampaigns} className="border-swave-border">
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-swave-primary" />
            </div>
          ) : campaigns.length > 0 ? (
            <div className="space-y-3">
              {campaigns.map((campaign) => (
                <div key={campaign.id} className="p-4 bg-swave-bg rounded-lg border border-swave-border">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-swave-primary/20 flex items-center justify-center">
                        <Mail className="w-5 h-5 text-swave-primary" />
                      </div>
                      <div>
                        <div className="font-medium text-sm">{campaign.client_name}</div>
                        <div className="text-xs text-swave-text-muted">{campaign.client_email}</div>
                      </div>
                    </div>
                    <span className={`px-2 py-1 text-xs rounded border ${statusColors[campaign.status] || statusColors.active}`}>
                      {campaign.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-swave-text-muted">
                    <span>Day {campaign.current_day || 0}/7</span>
                    <span>•</span>
                    <span>{campaign.emails_sent?.length || 0} emails sent</span>
                    <span>•</span>
                    <span>Started {new Date(campaign.started_at).toLocaleDateString()}</span>
                  </div>
                  {/* Progress bar */}
                  <div className="mt-2 h-1.5 bg-swave-surface rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-swave-primary rounded-full transition-all"
                      style={{ width: `${((campaign.current_day || 0) / 7) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-swave-text-muted">
              <Mail className="w-10 h-10 mx-auto mb-3 opacity-50" />
              <p>No drip campaigns yet</p>
              <p className="text-xs mt-1">Campaigns start when clients skip the onboarding wizard</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

// Navigation Structure - All 10 Sections
const sidebarItems = [
  { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard', color: 'text-swave-secondary' },
  { id: 'clients', icon: Users, label: 'Clients', color: 'text-swave-primary' },
  { id: 'content', icon: FileText, label: 'Content', color: 'text-pink-500' },
  { id: 'approvals', icon: CheckCircle2, label: 'Approvals', color: 'text-yellow-500' },
  { id: 'communications', icon: MessageCircle, label: 'Communications', color: 'text-green-500' },
  { id: 'reviews', icon: Star, label: 'Reviews', color: 'text-amber-500' },
  { id: 'analytics', icon: BarChart3, label: 'Analytics', color: 'text-green-500' },
  { id: 'revenue', icon: DollarSign, label: 'Revenue', color: 'text-emerald-500' },
  { id: 'invoices', icon: CreditCard, label: 'Invoices & Payments', color: 'text-cyan-500' },
  { id: 'team', icon: UserCheck, label: 'Team', color: 'text-indigo-500' },
  { id: 'settings', icon: Settings, label: 'Settings', color: 'text-gray-400' },
];

// Status Configuration
const statusConfig = {
  // Client statuses
  onboarding: { bg: 'bg-yellow-500/10', text: 'text-yellow-500', label: 'Onboarding', dot: 'bg-yellow-500' },
  building: { bg: 'bg-blue-500/10', text: 'text-blue-500', label: 'Building', dot: 'bg-blue-500' },
  live: { bg: 'bg-green-500/10', text: 'text-green-500', label: 'Live', dot: 'bg-green-500' },
  new: { bg: 'bg-gray-500/10', text: 'text-gray-400', label: 'New', dot: 'bg-gray-400' },
  // Content statuses
  draft: { bg: 'bg-gray-500/10', text: 'text-gray-400', label: 'Draft', dot: 'bg-gray-400' },
  pending_review: { bg: 'bg-yellow-500/10', text: 'text-yellow-500', label: 'Pending Review', dot: 'bg-yellow-500' },
  approved: { bg: 'bg-green-500/10', text: 'text-green-500', label: 'Approved', dot: 'bg-green-500' },
  scheduled: { bg: 'bg-blue-500/10', text: 'text-blue-500', label: 'Scheduled', dot: 'bg-blue-500' },
  published: { bg: 'bg-emerald-500/10', text: 'text-emerald-500', label: 'Published', dot: 'bg-emerald-500' },
  failed: { bg: 'bg-red-500/10', text: 'text-red-500', label: 'Failed', dot: 'bg-red-500' },
  // Message statuses
  open: { bg: 'bg-yellow-500/10', text: 'text-yellow-500', label: 'Open', dot: 'bg-yellow-500' },
  replied: { bg: 'bg-green-500/10', text: 'text-green-500', label: 'Replied', dot: 'bg-green-500' },
  // Payment statuses
  paid: { bg: 'bg-green-500/10', text: 'text-green-500', label: 'Paid', dot: 'bg-green-500' },
  pending: { bg: 'bg-yellow-500/10', text: 'text-yellow-500', label: 'Pending', dot: 'bg-yellow-500' },
  overdue: { bg: 'bg-red-500/10', text: 'text-red-500', label: 'Overdue', dot: 'bg-red-500' },
};

// Tier Configuration
const tierConfig = {
  starter: { label: 'Starter', color: 'text-blue-400', bg: 'bg-blue-500/10', posts: '8-12/mo' },
  growth: { label: 'Growth', color: 'text-swave-primary', bg: 'bg-swave-primary/10', posts: '15-30/mo' },
  scale: { label: 'Scale', color: 'text-swave-secondary', bg: 'bg-swave-secondary/10', posts: '30+/mo' },
};

// Platform icons
const platformIcons = {
  instagram: { icon: Instagram, color: 'text-pink-500', bg: 'bg-pink-500/10', label: 'Instagram' },
  facebook: { icon: Facebook, color: 'text-blue-500', bg: 'bg-blue-500/10', label: 'Facebook' },
  tiktok: { icon: PlayCircle, color: 'text-white', bg: 'bg-black', label: 'TikTok' },
  linkedin: { icon: Globe, color: 'text-blue-600', bg: 'bg-blue-600/10', label: 'LinkedIn' },
  twitter: { icon: Hash, color: 'text-sky-500', bg: 'bg-sky-500/10', label: 'X (Twitter)' },
  snapchat: { icon: Eye, color: 'text-yellow-400', bg: 'bg-yellow-400/10', label: 'Snapchat' },
  pinterest: { icon: Image, color: 'text-red-500', bg: 'bg-red-500/10', label: 'Pinterest' },
  twitch: { icon: Video, color: 'text-purple-500', bg: 'bg-purple-500/10', label: 'Twitch' },
  threads: { icon: MessageSquare, color: 'text-white', bg: 'bg-gray-800', label: 'Threads' },
};

// WhatsApp Admin Panel Component
const WhatsAppPanel = () => {
  const [whatsappStatus, setWhatsappStatus] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sendForm, setSendForm] = useState({ phone: '', message: '', template: '' });
  const [sending, setSending] = useState(false);
  const [clients, setClients] = useState([]);
  const [selectedClient, setSelectedClient] = useState('');
  const [notificationType, setNotificationType] = useState('welcome');

  useEffect(() => {
    loadWhatsAppData();
  }, []);

  const loadWhatsAppData = async () => {
    try {
      setLoading(true);
      const [statusRes, templatesRes, logsRes, clientsRes] = await Promise.all([
        axios.get(`${API_URL}/whatsapp/status`),
        axios.get(`${API_URL}/whatsapp/templates`),
        axios.get(`${API_URL}/whatsapp/logs?limit=20`),
        axios.get(`${API_URL}/admin/clients`)
      ]);
      
      setWhatsappStatus(statusRes.data);
      setTemplates(templatesRes.data.templates || []);
      setLogs(logsRes.data.logs || []);
      setClients(clientsRes.data.clients || []);
    } catch (error) {
      console.error('Failed to load WhatsApp data:', error);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!sendForm.phone || !sendForm.message) {
      toast.error('Please enter phone number and message');
      return;
    }
    
    setSending(true);
    try {
      const res = await axios.post(`${API_URL}/whatsapp/send`, {
        to_phone: sendForm.phone,
        message: sendForm.message
      });
      
      if (res.data.success) {
        toast.success('Message sent successfully!');
        setSendForm({ phone: '', message: '', template: '' });
        loadWhatsAppData(); // Refresh logs
      } else if (res.data.mocked) {
        toast.info('Message logged (WhatsApp not configured)');
        setSendForm({ phone: '', message: '', template: '' });
      } else {
        toast.error(res.data.error || 'Failed to send');
      }
    } catch (error) {
      toast.error('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const sendNotification = async () => {
    if (!selectedClient) {
      toast.error('Please select a client');
      return;
    }
    
    setSending(true);
    try {
      const res = await axios.post(`${API_URL}/whatsapp/notify`, {
        client_id: selectedClient,
        notification_type: notificationType
      });
      
      if (res.data.success) {
        toast.success('Notification sent!');
        setSelectedClient('');
        loadWhatsAppData();
      } else if (res.data.mocked) {
        toast.info('Notification logged (WhatsApp not configured)');
      } else {
        toast.error(res.data.error || 'Failed to send');
      }
    } catch (error) {
      toast.error('Failed to send notification');
    } finally {
      setSending(false);
    }
  };

  const applyTemplate = (templateName) => {
    const template = templates.find(t => t.name === templateName);
    if (template) {
      setSendForm(prev => ({ ...prev, template: templateName, message: template.preview }));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-swave-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Status Banner */}
      <Card className={`border ${whatsappStatus?.configured ? 'bg-green-500/5 border-green-500/20' : 'bg-yellow-500/5 border-yellow-500/20'}`}>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${whatsappStatus?.configured ? 'bg-green-500/20' : 'bg-yellow-500/20'}`}>
                <MessageCircle className={`w-5 h-5 ${whatsappStatus?.configured ? 'text-green-500' : 'text-yellow-500'}`} />
              </div>
              <div>
                <p className={`font-medium ${whatsappStatus?.configured ? 'text-green-500' : 'text-yellow-500'}`}>
                  {whatsappStatus?.configured ? 'WhatsApp Connected' : 'WhatsApp Not Configured'}
                </p>
                <p className="text-sm text-swave-text-muted">
                  {whatsappStatus?.configured 
                    ? `Using ${whatsappStatus.whatsapp_number}` 
                    : 'Add Twilio credentials to activate'}
                </p>
              </div>
            </div>
            {!whatsappStatus?.configured && (
              <Badge variant="outline" className="border-yellow-500/50 text-yellow-500">
                Messages will be logged only
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Send Message Form */}
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader>
            <CardTitle className="font-outfit text-base flex items-center gap-2">
              <Send className="w-4 h-4 text-swave-primary" />
              Send Message
            </CardTitle>
            <CardDescription>Send a direct WhatsApp message</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Phone Number</Label>
              <Input
                value={sendForm.phone}
                onChange={(e) => setSendForm(prev => ({ ...prev, phone: e.target.value }))}
                placeholder="+1758XXXXXXX"
                className="input-swave mt-1"
              />
              <p className="text-xs text-swave-text-muted mt-1">Include country code (St. Lucia: +1758)</p>
            </div>
            
            <div>
              <Label>Template (Optional)</Label>
              <Select value={sendForm.template} onValueChange={applyTemplate}>
                <SelectTrigger className="input-swave mt-1">
                  <SelectValue placeholder="Select a template..." />
                </SelectTrigger>
                <SelectContent>
                  {templates.map((t) => (
                    <SelectItem key={t.name} value={t.name}>
                      {t.name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>Message</Label>
              <Textarea
                value={sendForm.message}
                onChange={(e) => setSendForm(prev => ({ ...prev, message: e.target.value }))}
                placeholder="Type your message..."
                className="input-swave mt-1 min-h-[120px]"
              />
            </div>
            
            <Button 
              onClick={sendMessage}
              disabled={sending || !sendForm.phone || !sendForm.message}
              className="w-full bg-green-600 hover:bg-green-700"
            >
              {sending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
              Send WhatsApp Message
            </Button>
          </CardContent>
        </Card>

        {/* Send Notification to Client */}
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader>
            <CardTitle className="font-outfit text-base flex items-center gap-2">
              <Bell className="w-4 h-4 text-swave-secondary" />
              Send Client Notification
            </CardTitle>
            <CardDescription>Send templated notification to a client</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Select Client</Label>
              <Select value={selectedClient} onValueChange={setSelectedClient}>
                <SelectTrigger className="input-swave mt-1">
                  <SelectValue placeholder="Choose a client..." />
                </SelectTrigger>
                <SelectContent>
                  {clients.filter(c => c.phone).map((client) => (
                    <SelectItem key={client.id} value={client.id}>
                      {client.business_name || client.email} ({client.phone})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {clients.filter(c => c.phone).length === 0 && (
                <p className="text-xs text-yellow-500 mt-1">No clients with phone numbers found</p>
              )}
            </div>
            
            <div>
              <Label>Notification Type</Label>
              <Select value={notificationType} onValueChange={setNotificationType}>
                <SelectTrigger className="input-swave mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="welcome">Welcome Message</SelectItem>
                  <SelectItem value="booking_confirmation">Booking Confirmation</SelectItem>
                  <SelectItem value="payment_reminder">Payment Reminder</SelectItem>
                  <SelectItem value="content_approval">Content Ready for Approval</SelectItem>
                  <SelectItem value="system_live">System is Live</SelectItem>
                  <SelectItem value="monthly_report">Monthly Report</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <Button 
              onClick={sendNotification}
              disabled={sending || !selectedClient}
              className="w-full bg-swave-secondary hover:bg-swave-secondary/90"
            >
              {sending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Bell className="w-4 h-4 mr-2" />}
              Send Notification
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Message Templates */}
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader>
          <CardTitle className="font-outfit text-base">Available Templates</CardTitle>
          <CardDescription>{templates.length} pre-built message templates</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
            {templates.map((template) => (
              <div 
                key={template.name}
                className="p-3 rounded-lg bg-swave-bg border border-swave-border hover:border-swave-primary/50 transition-colors cursor-pointer"
                onClick={() => applyTemplate(template.name)}
              >
                <div className="flex items-center gap-2 mb-2">
                  <MessageCircle className="w-4 h-4 text-green-500" />
                  <span className="font-medium text-sm">
                    {template.name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </span>
                </div>
                <p className="text-xs text-swave-text-muted line-clamp-2">{template.preview}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Message Logs */}
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="font-outfit text-base">Message Logs</CardTitle>
              <CardDescription>Recent WhatsApp messages</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={loadWhatsAppData} className="border-swave-border">
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {logs.length > 0 ? (
            <div className="space-y-2">
              {logs.map((log) => (
                <div 
                  key={log.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-swave-bg border border-swave-border"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      log.status === 'sent' ? 'bg-green-500/20' :
                      log.status === 'failed' ? 'bg-red-500/20' :
                      'bg-yellow-500/20'
                    }`}>
                      {log.status === 'sent' ? (
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                      ) : log.status === 'failed' ? (
                        <XCircle className="w-4 h-4 text-red-500" />
                      ) : (
                        <Clock className="w-4 h-4 text-yellow-500" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-sm">{log.to_phone}</p>
                      <p className="text-xs text-swave-text-muted line-clamp-1">{log.message}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant="outline" className={`text-xs ${
                      log.status === 'sent' ? 'border-green-500/50 text-green-500' :
                      log.status === 'failed' ? 'border-red-500/50 text-red-500' :
                      'border-yellow-500/50 text-yellow-500'
                    }`}>
                      {log.status}
                    </Badge>
                    <p className="text-xs text-swave-text-muted mt-1">
                      {new Date(log.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-swave-text-muted">
              <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No messages sent yet</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Setup Instructions if not configured */}
      {!whatsappStatus?.configured && (
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader>
            <CardTitle className="font-outfit text-base flex items-center gap-2">
              <Settings className="w-4 h-4" />
              Setup Instructions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              <p className="text-swave-text-muted">To enable WhatsApp messaging, add these to your backend <code className="bg-swave-bg px-1.5 py-0.5 rounded">.env</code> file:</p>
              <div className="bg-swave-bg p-4 rounded-lg font-mono text-xs space-y-1">
                <p><span className="text-swave-primary">TWILIO_ACCOUNT_SID</span>=your_account_sid</p>
                <p><span className="text-swave-primary">TWILIO_AUTH_TOKEN</span>=your_auth_token</p>
                <p><span className="text-swave-primary">TWILIO_WHATSAPP_NUMBER</span>=whatsapp:+14155238886</p>
              </div>
              <p className="text-swave-text-muted">Get credentials from <a href="https://www.twilio.com/console" target="_blank" rel="noopener noreferrer" className="text-swave-primary hover:underline">Twilio Console</a></p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { user, token, logout, isAuthenticated, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // WebSocket for real-time updates
  const { isConnected: wsConnected, lastMessage: wsMessage, connectionStatus } = useWebSocket(token);
  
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
  const [contentView, setContentView] = useState('list'); // list, calendar
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showNotifications, setShowNotifications] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [calendarSelectedDate, setCalendarSelectedDate] = useState(null);
  const [showQuickScheduleModal, setShowQuickScheduleModal] = useState(false);
  const [mediaPreview, setMediaPreview] = useState(null); // For media preview modal
  
  // AI Content Assistant state
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiOptimizeFor, setAiOptimizeFor] = useState('engagement'); // engagement, leads, bookings
  const [aiTone, setAiTone] = useState('professional'); // professional, casual, playful, urgent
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
    status: 'draft', scheduled_date: '', media_urls: [], hashtags: '', cta: '', content_type: 'image'
  });
  const [replyText, setReplyText] = useState('');
  const [newInvoice, setNewInvoice] = useState({
    client_id: '', amount: '', description: '', type: 'monthly', due_date: ''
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
  const [viewingInvoice, setViewingInvoice] = useState(null); // View-only invoice modal
  const [editingPost, setEditingPost] = useState(null); // Edit post modal for clickable content
  
  // Settings state
  const [adminSettings, setAdminSettings] = useState(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsTab, setSettingsTab] = useState('posting');

  // Auth check
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login');
      return;
    }
    if (user && user.role !== 'admin') {
      toast.error('Admin access required');
      navigate('/dashboard');
      return;
    }
  }, [isAuthenticated, authLoading, user, navigate]);

  // Load data
  useEffect(() => {
    if (isAuthenticated && user?.role === 'admin') {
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

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [statsRes, clientsRes, leadsRes, bookingsRes, messagesRes, contentRes, quizRes, notifsRes, teamRes, invoicesRes, settingsRes, reviewsRes] = await Promise.all([
        axios.get(`${API_URL}/admin/stats`).catch(() => ({ data: {} })),
        axios.get(`${API_URL}/admin/clients`).catch(() => ({ data: { clients: [] } })),
        axios.get(`${API_URL}/admin/leads`).catch(() => ({ data: { leads: [] } })),
        axios.get(`${API_URL}/admin/bookings`).catch(() => ({ data: { bookings: [] } })),
        axios.get(`${API_URL}/admin/messages`).catch(() => ({ data: { messages: [] } })),
        axios.get(`${API_URL}/admin/content`).catch(() => ({ data: { posts: [] } })),
        axios.get(`${API_URL}/admin/quiz-results`).catch(() => ({ data: { results: [] } })),
        axios.get(`${API_URL}/admin/notifications`).catch(() => ({ data: { notifications: [] } })),
        axios.get(`${API_URL}/admin/team`).catch(() => ({ data: { team: [], pending_invites: [] } })),
        axios.get(`${API_URL}/admin/invoices`).catch(() => ({ data: { invoices: [] } })),
        axios.get(`${API_URL}/admin/settings`).catch(() => ({ data: null })),
        axios.get(`${API_URL}/admin/reviews`).catch(() => ({ data: { reviews: [] } })),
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
      
      // Load templates separately to not break if endpoint doesn't exist
      try {
        const templatesRes = await axios.get(`${API_URL}/admin/templates`);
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
        reviews: reviewsRes.data.reviews || []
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
    
    // New leads (last 24 hours)
    const yesterday = new Date(now - 24 * 60 * 60 * 1000);
    const newLeads = data.leads?.filter(l => new Date(l.created_at) > yesterday) || [];
    if (newLeads.length > 0) {
      newNotifications.push({
        id: 'new-leads',
        type: 'success',
        icon: Users,
        title: `${newLeads.length} New Lead${newLeads.length > 1 ? 's' : ''} Today`,
        message: newLeads[0]?.business_name || 'Potential new clients',
        time: 'Today',
        action: { tab: 'clients', label: 'View leads' }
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
    
    return newNotifications;
  }, []);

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
        // Add actionable notification for new message
        setNotifications(prev => [{
          id: Date.now(),
          type: 'info',
          icon: MessageSquare,
          title: 'New Message',
          message: wsMessage.data?.preview || 'You have a new message',
          time: 'Just now',
          action: {
            tab: 'communications',
            label: 'View message'
          }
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
          action: {
            tab: 'approvals',
            label: 'Review content'
          }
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
          action: {
            tab: 'invoices',
            label: 'View payment'
          }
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
      await axios.put(`${API_URL}/admin/clients/${clientId}/status?status=${status}`);
      toast.success('Status updated');
      loadAllData();
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const loadClientDetails = async (clientId) => {
    try {
      const res = await axios.get(`${API_URL}/admin/clients/${clientId}`);
      setSelectedClient(res.data);
    } catch (error) {
      toast.error('Failed to load client details');
    }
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
      return;
    }
    try {
      // Create a post for each selected platform
      for (const platform of newPost.platforms) {
        await axios.post(`${API_URL}/admin/content`, {
          ...newPost,
          platform: platform
        });
      }
      toast.success(`Post created for ${newPost.platforms.length} platform(s)`);
      setNewPost({ client_id: '', title: '', content: '', platforms: ['instagram'], status: 'draft', scheduled_date: '', media_urls: [], hashtags: '', cta: '' });
      setPostValidation({ client_id: false, title: false, content: false, platforms: false });
      loadAllData();
    } catch (error) {
      toast.error('Failed to create post');
    }
  };

  const updatePostStatus = async (postId, status) => {
    try {
      await axios.put(`${API_URL}/admin/content/${postId}`, { status });
      toast.success('Post updated');
      loadAllData();
    } catch (error) {
      toast.error('Failed to update post');
    }
  };

  const deletePost = async (postId) => {
    if (!window.confirm('Delete this post?')) return;
    try {
      await axios.delete(`${API_URL}/admin/content/${postId}`);
      toast.success('Post deleted');
      loadAllData();
    } catch (error) {
      toast.error('Failed to delete post');
    }
  };

  // Message actions
  const replyToMessage = async (messageId, replyContent) => {
    const text = replyContent || replyText;
    if (!text?.trim()) return;
    try {
      await axios.put(`${API_URL}/admin/messages/${messageId}/reply?reply=${encodeURIComponent(text)}`);
      toast.success('Reply sent');
      setReplyText('');
      setSelectedMessage(null);
      loadAllData();
    } catch (error) {
      toast.error('Failed to send reply');
    }
  };

  // File upload
  const handleFileUpload = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    setUploadingMedia(true);
    const uploadedMedia = [...newPost.media_urls];
    
    for (const file of files) {
      try {
        const formData = new FormData();
        formData.append('file', file);
        
        const res = await axios.post(`${API_URL}/upload/media`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        
        // Store both URL and video flag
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
    e.target.value = ''; // Reset input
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
      const platform = newPost.platforms[0]; // Use first selected platform
      const res = await axios.post(`${API_URL}/ai/generate-content`, {
        client_id: newPost.client_id,
        platform: platform,
        optimization_goal: aiOptimizeFor,
        content_type: newPost.content_type || 'image',
        topic: aiTopic || null,
        tone: aiTone
      });
      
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
        
        // Show tips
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
      const client = clients.find(c => c.id === newPost.client_id);
      const res = await axios.post(`${API_URL}/ai/generate-hashtags`, {
        caption: newPost.content,
        platform: newPost.platforms?.[0] || 'instagram',
        industry: client?.industry || 'general',
        count: 15
      });
      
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
      const client = clients.find(c => c.id === newPost.client_id);
      const res = await axios.post(`${API_URL}/ai/suggest-best-time`, {
        platform: newPost.platforms?.[0] || 'instagram',
        industry: client?.industry || 'general',
        goal: aiOptimizeFor
      });
      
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
      await axios.delete(`${API_URL}/admin/notifications/${notifId}`);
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
      const res = await axios.post(`${API_URL}/admin/team/invite`, newTeamInvite);
      toast.success(`Invitation sent! Link: ${res.data.invite_link}`);
      navigator.clipboard.writeText(res.data.invite_link);
      toast.info('Invite link copied to clipboard');
      setNewTeamInvite({ email: '', name: '', role: 'content_manager' });
      loadAllData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to send invitation');
    }
  };

  const cancelInvite = async (inviteId) => {
    try {
      await axios.delete(`${API_URL}/admin/team/invite/${inviteId}`);
      toast.success('Invitation cancelled');
      loadAllData();
    } catch (error) {
      toast.error('Failed to cancel invitation');
    }
  };

  const removeTeamMember = async (userId) => {
    if (!window.confirm('Remove this team member?')) return;
    try {
      await axios.delete(`${API_URL}/admin/team/${userId}`);
      toast.success('Team member removed');
      loadAllData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to remove team member');
    }
  };

  // Invoice actions
  const createInvoice = async () => {
    if (!newInvoice.client_id || !newInvoice.amount || !newInvoice.description) {
      toast.error('Please fill all required fields');
      return;
    }
    try {
      await axios.post(`${API_URL}/admin/invoices`, {
        ...newInvoice,
        amount: parseFloat(newInvoice.amount)
      });
      toast.success('Invoice created and sent to client');
      setNewInvoice({ client_id: '', amount: '', description: '', type: 'monthly', due_date: '' });
      loadAllData();
    } catch (error) {
      toast.error('Failed to create invoice');
    }
  };

  const updateInvoiceStatus = async (invoiceId, status) => {
    try {
      await axios.put(`${API_URL}/admin/invoices/${invoiceId}/status?status=${status}`);
      toast.success('Invoice updated');
      loadAllData();
    } catch (error) {
      toast.error('Failed to update invoice');
    }
  };

  const deleteInvoice = async (invoiceId) => {
    if (!window.confirm('Delete this invoice?')) return;
    try {
      await axios.delete(`${API_URL}/admin/invoices/${invoiceId}`);
      toast.success('Invoice deleted');
      loadAllData();
    } catch (error) {
      toast.error('Failed to delete invoice');
    }
  };

  const updateInvoice = async () => {
    if (!editingInvoice) return;
    try {
      await axios.put(`${API_URL}/admin/invoices/${editingInvoice.id}`, {
        amount: parseFloat(editingInvoice.amount),
        description: editingInvoice.description,
        type: editingInvoice.type,
        due_date: editingInvoice.due_date
      });
      toast.success('Invoice updated');
      setEditingInvoice(null);
      loadAllData();
    } catch (error) {
      toast.error('Failed to update invoice');
    }
  };

  // Settings actions
  const updateSettings = async (section, data) => {
    setSavingSettings(true);
    try {
      await axios.put(`${API_URL}/admin/settings/${section}`, data);
      toast.success('Settings saved');
      // Update local state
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
      const res = await axios.post(`${API_URL}/admin/settings/reset`);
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
    if (filterStatus !== 'all') {
      result = result.filter(c => c.status === filterStatus);
    }
    return result;
  }, [clients, searchTerm, filterStatus]);

  const filteredContent = useMemo(() => {
    let result = content;
    if (searchTerm) {
      result = result.filter(p => 
        p.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.content?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (filterStatus !== 'all') {
      result = result.filter(p => p.status === filterStatus);
    }
    return result;
  }, [content, searchTerm, filterStatus]);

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
      {/* Sidebar - Desktop - Glassmorphism */}
      <aside className="hidden lg:flex flex-col w-64 fixed h-screen glass-card rounded-none border-r border-swave-border/50 z-50">
        <div className="p-5 border-b border-swave-border/50">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="relative">
              <div className="hex-soft w-12 h-12 bg-gradient-to-br from-swave-primary to-swave-primary-blue flex items-center justify-center transition-all group-hover:shadow-glow-purple group-hover:scale-105">
                <img src={SWAVE_LOGO} alt="SWAVE" className="h-7 w-7 object-contain rounded" />
              </div>
            </div>
            <div>
              <span className="font-outfit font-bold text-xl gradient-text-primary">SWAVE</span>
              <p className="text-xs text-swave-text-muted font-medium">Growth OS</p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 px-3 py-4 overflow-y-auto">
          <ul className="space-y-1">
            {sidebarItems.map((item) => (
              <li key={item.id}>
                <button
                  onClick={() => { setActiveTab(item.id); setSearchTerm(''); setFilterStatus('all'); }}
                  data-testid={`admin-nav-${item.id}`}
                  className={`sidebar-nav-item w-full ${activeTab === item.id ? 'active' : ''}`}
                >
                  <item.icon className={`w-5 h-5 transition-colors ${activeTab === item.id ? 'text-swave-primary' : ''}`} strokeWidth={1.5} />
                  <span className="font-medium text-sm">{item.label}</span>
                  {item.id === 'approvals' && pendingApprovals.length > 0 && (
                    <span className="ml-auto badge-gradient">
                      {pendingApprovals.length}
                    </span>
                  )}
                  {item.id === 'communications' && messages.filter(m => m.status === 'open').length > 0 && (
                    <span className="ml-auto bg-swave-success/20 text-swave-success text-xs font-bold px-2 py-0.5 rounded-full border border-swave-success/30">
                      {messages.filter(m => m.status === 'open').length}
                    </span>
                  )}
                  {item.id === 'content' && scheduledPosts.length > 0 && (
                    <span className="ml-auto badge-primary">
                      {scheduledPosts.length}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="p-3 border-t border-swave-border/50">
          <div className="px-3 py-2 mb-2 rounded-xl bg-swave-surface/50">
            <p className="text-xs text-swave-text-muted truncate">{user?.email}</p>
            <p className="text-xs font-semibold gradient-text-primary">Administrator</p>
          </div>
          <Button
            variant="ghost"
            onClick={handleLogout}
            className="w-full justify-start text-swave-text-muted hover:text-swave-error hover:bg-swave-error/10 rounded-xl transition-all"
            data-testid="admin-logout-btn"
          >
            <LogOut className="w-4 h-4 mr-3" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="lg:hidden fixed inset-0 z-50"
          >
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
            <motion.aside 
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              className="absolute left-0 top-0 bottom-0 w-72 bg-swave-surface border-r border-swave-border overflow-y-auto"
            >
              <div className="p-4 flex items-center justify-between border-b border-swave-border">
                <div className="flex items-center gap-2">
                  <img src={SWAVE_LOGO} alt="SWAVE" className="h-8 w-8 object-contain rounded" />
                  <span className="font-outfit font-bold text-swave-secondary">Admin</span>
                </div>
                <button onClick={() => setSidebarOpen(false)} className="p-2 hover:bg-swave-bg rounded-lg">
                  <X className="w-5 h-5 text-swave-text-muted" />
                </button>
              </div>
              <nav className="px-3 py-4">
                <ul className="space-y-1">
                  {sidebarItems.map((item) => (
                    <li key={item.id}>
                      <button
                        onClick={() => { setActiveTab(item.id); setSidebarOpen(false); setSearchTerm(''); setFilterStatus('all'); }}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg ${
                          activeTab === item.id ? 'bg-swave-secondary/10 text-swave-secondary' : 'text-swave-text-muted'
                        }`}
                      >
                        <item.icon className={`w-5 h-5 ${item.color}`} />
                        <span className="text-sm">{item.label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </nav>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 lg:ml-64">
        {/* Top Bar */}
        <header className="sticky top-0 z-40 bg-swave-bg/80 backdrop-blur-md border-b border-swave-border">
          <div className="px-4 lg:px-6 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button className="lg:hidden p-2 hover:bg-swave-surface rounded-lg" onClick={() => setSidebarOpen(true)}>
                <Menu className="w-5 h-5 text-white" />
              </button>
              <div>
                <h1 className="font-outfit text-lg lg:text-xl font-bold flex items-center gap-2">
                  {sidebarItems.find(i => i.id === activeTab)?.label || 'Admin'}
                </h1>
                <p className="text-xs text-swave-text-muted hidden sm:block">
                  {activeTab === 'dashboard' && "What needs your attention today?"}
                  {activeTab === 'clients' && `${clients.length} total clients`}
                  {activeTab === 'content' && `${content.length} posts total`}
                  {activeTab === 'approvals' && `${pendingApprovals.length} pending approval`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {/* WebSocket Connection Status */}
              <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-swave-surface border border-swave-border">
                <div className={`w-2 h-2 rounded-full ${
                  wsConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'
                }`} />
                <span className="text-xs text-swave-text-muted hidden sm:inline">
                  {wsConnected ? 'Live' : 'Offline'}
                </span>
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={refreshData}
                disabled={refreshing}
                className="text-swave-text-muted hover:text-white"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              </Button>
              <div className="relative" ref={notificationsRef}>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="relative text-swave-text-muted hover:text-white"
                  onClick={() => setShowNotifications(!showNotifications)}
                  data-testid="notifications-btn"
                >
                  <Bell className="w-4 h-4" />
                  {notifications.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                      {notifications.length}
                    </span>
                  )}
                </Button>
                
                {/* Notifications Dropdown */}
                <AnimatePresence>
                  {showNotifications && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute right-0 top-full mt-2 w-96 bg-swave-surface border border-swave-border rounded-lg shadow-xl z-50"
                      data-testid="notifications-dropdown"
                    >
                      <div className="p-3 border-b border-swave-border flex items-center justify-between">
                        <h4 className="font-semibold text-sm">Notifications</h4>
                        <div className="flex items-center gap-2">
                          {notifications.length > 0 && (
                            <button 
                              onClick={() => setNotifications([])}
                              className="text-xs text-swave-text-muted hover:text-white"
                            >
                              Clear all
                            </button>
                          )}
                          <button 
                            onClick={() => setShowNotifications(false)}
                            className="text-swave-text-muted hover:text-white"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="max-h-96 overflow-y-auto">
                        {notifications.length > 0 ? (
                          notifications.map((notif) => (
                            <div 
                              key={notif.id}
                              className="p-3 border-b border-swave-border/50 last:border-0 hover:bg-swave-bg/50 cursor-pointer transition-colors group"
                              onClick={() => {
                                // Navigate to the relevant section based on notification type
                                if (notif.action) {
                                  if (notif.action.tab) setActiveTab(notif.action.tab);
                                  if (notif.action.clientId) {
                                    setActiveTab('clients');
                                    // Load client details after tab switch
                                    setTimeout(() => loadClientDetails(notif.action.clientId), 100);
                                  }
                                }
                                dismissNotification(notif.id);
                                setShowNotifications(false);
                              }}
                            >
                              <div className="flex items-start gap-3">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                                  notif.type === 'error' ? 'bg-red-500/10' :
                                  notif.type === 'warning' ? 'bg-yellow-500/10' :
                                  notif.type === 'success' ? 'bg-green-500/10' : 'bg-blue-500/10'
                                }`}>
                                  {notif.type === 'error' ? <XCircle className="w-4 h-4 text-red-500" /> :
                                   notif.type === 'warning' ? <AlertTriangle className="w-4 h-4 text-yellow-500" /> :
                                   notif.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-green-500" /> :
                                   notif.icon ? <notif.icon className="w-4 h-4 text-blue-500" /> :
                                   <Bell className="w-4 h-4 text-blue-500" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between">
                                    <p className="text-sm font-medium">{notif.title}</p>
                                    <span className="text-[10px] text-swave-text-muted">
                                      {notif.time || 'Just now'}
                                    </span>
                                  </div>
                                  <p className="text-xs text-swave-text-muted mt-0.5">{notif.message}</p>
                                  {notif.action && (
                                    <div className="flex items-center gap-1 mt-1.5 text-xs text-swave-primary group-hover:underline">
                                      <span>{notif.action.label || 'View details'}</span>
                                      <ChevronRight className="w-3 h-3" />
                                    </div>
                                  )}
                                </div>
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    dismissNotification(notif.id);
                                  }}
                                  className="text-swave-text-muted hover:text-white opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="p-8 text-center">
                            <Bell className="w-8 h-8 mx-auto mb-2 text-swave-text-muted opacity-50" />
                            <p className="text-sm text-swave-text-muted">No new notifications</p>
                            <p className="text-xs text-swave-text-muted mt-1">You&apos;re all caught up!</p>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              
              {/* Admin Profile Avatar */}
              <div className="flex items-center gap-2 ml-2 pl-2 border-l border-swave-border">
                <div className="w-8 h-8 rounded-full bg-swave-primary/20 flex items-center justify-center">
                  <span className="text-sm font-semibold text-swave-primary">
                    {user?.email?.charAt(0).toUpperCase() || 'A'}
                  </span>
                </div>
                <div className="hidden sm:block">
                  <p className="text-sm font-medium leading-none">{user?.email?.split('@')[0] || 'Admin'}</p>
                  <p className="text-xs text-swave-text-muted">Administrator</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <div className="p-4 lg:p-6">
          {/* ============== DASHBOARD TAB ============== */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Top Metrics - Now Clickable */}
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 lg:gap-4">
                {[
                  { label: 'Active Clients', value: stats?.totals?.clients || clients.length, icon: Users, color: 'text-swave-primary', bg: 'bg-swave-primary/10', tab: 'clients' },
                  { label: 'Posts This Week', value: thisWeekPosts.length, icon: Calendar, color: 'text-blue-500', bg: 'bg-blue-500/10', tab: 'content' },
                  { label: 'Pending Approvals', value: pendingApprovals.length, icon: Clock, color: 'text-yellow-500', bg: 'bg-yellow-500/10', alert: pendingApprovals.length > 0, tab: 'approvals' },
                  { label: 'Outstanding Invoices', value: outstandingInvoices.length, icon: CreditCard, color: 'text-orange-500', bg: 'bg-orange-500/10', tab: 'invoices' },
                  { label: 'Revenue (Month)', value: `EC$${stats?.monthly_revenue || 0}`, icon: DollarSign, color: 'text-green-500', bg: 'bg-green-500/10', tab: 'analytics' },
                ].map((stat, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <Card 
                      className={`bg-swave-surface border-swave-border cursor-pointer transition-all hover:border-swave-primary/50 hover:shadow-lg ${stat.alert ? 'border-yellow-500/50 animate-pulse' : ''}`}
                      onClick={() => setActiveTab(stat.tab)}
                      data-testid={`stat-${stat.label.toLowerCase().replace(/\s+/g, '-')}`}
                    >
                      <CardContent className="p-3 lg:p-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-lg ${stat.bg} flex items-center justify-center flex-shrink-0`}>
                            <stat.icon className={`w-5 h-5 ${stat.color}`} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xl lg:text-2xl font-bold truncate">{stat.value}</p>
                            <p className="text-xs text-swave-text-muted truncate">{stat.label}</p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-swave-text-muted" />
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>

              {/* Priority Action Banner */}
              {(pendingApprovals.length > 0 || messages.filter(m => m.status === 'open').length > 0 || outstandingInvoices.length > 0) && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-gradient-to-r from-red-500/10 via-orange-500/10 to-yellow-500/10 rounded-xl p-4 border border-red-500/20"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
                      <AlertTriangle className="w-5 h-5 text-red-500" />
                    </div>
                    <div>
                      <h3 className="font-outfit font-semibold">Needs Your Attention</h3>
                      <p className="text-sm text-swave-text-muted">These items require action</p>
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {pendingApprovals.length > 0 && (
                      <button 
                        onClick={() => setActiveTab('approvals')}
                        className="flex items-center gap-3 p-3 bg-swave-surface/50 rounded-lg border border-yellow-500/30 hover:border-yellow-500 transition-colors text-left"
                        data-testid="alert-pending-approvals"
                      >
                        <Clock className="w-5 h-5 text-yellow-500 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm">{pendingApprovals.length} Pending Approval{pendingApprovals.length > 1 ? 's' : ''}</p>
                          <p className="text-xs text-swave-text-muted truncate">Content waiting for review</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-yellow-500" />
                      </button>
                    )}
                    {messages.filter(m => m.status === 'open').length > 0 && (
                      <button 
                        onClick={() => setActiveTab('messages')}
                        className="flex items-center gap-3 p-3 bg-swave-surface/50 rounded-lg border border-blue-500/30 hover:border-blue-500 transition-colors text-left"
                        data-testid="alert-unread-messages"
                      >
                        <MessageSquare className="w-5 h-5 text-blue-500 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm">{messages.filter(m => m.status === 'open').length} Unread Message{messages.filter(m => m.status === 'open').length > 1 ? 's' : ''}</p>
                          <p className="text-xs text-swave-text-muted truncate">Clients waiting for reply</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-blue-500" />
                      </button>
                    )}
                    {outstandingInvoices.length > 0 && (
                      <button 
                        onClick={() => setActiveTab('invoices')}
                        className="flex items-center gap-3 p-3 bg-swave-surface/50 rounded-lg border border-orange-500/30 hover:border-orange-500 transition-colors text-left"
                        data-testid="alert-outstanding-invoices"
                      >
                        <CreditCard className="w-5 h-5 text-orange-500 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm">{outstandingInvoices.length} Outstanding Invoice{outstandingInvoices.length > 1 ? 's' : ''}</p>
                          <p className="text-xs text-swave-text-muted truncate">Awaiting payment</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-orange-500" />
                      </button>
                    )}
                  </div>
                </motion.div>
              )}

              {/* Quick Actions - Enhanced */}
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
                      data-testid="quick-create-post"
                    >
                      <div className="w-10 h-10 rounded-full bg-swave-primary/10 flex items-center justify-center group-hover:bg-swave-primary/20 transition-colors">
                        <Plus className="w-5 h-5 text-swave-primary" />
                      </div>
                      <span className="text-xs font-medium">Create Post</span>
                    </Button>
                    <Button 
                      variant="outline" 
                      className="h-auto py-4 flex-col gap-2 border-swave-border hover:bg-blue-500/10 hover:border-blue-500/50 group"
                      onClick={() => setActiveTab('content')}
                      data-testid="quick-schedule"
                    >
                      <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center group-hover:bg-blue-500/20 transition-colors">
                        <Calendar className="w-5 h-5 text-blue-500" />
                      </div>
                      <span className="text-xs font-medium">Schedule Content</span>
                    </Button>
                    <Button 
                      variant="outline" 
                      className="h-auto py-4 flex-col gap-2 border-swave-border hover:bg-green-500/10 hover:border-green-500/50 group"
                      onClick={() => setActiveTab('invoices')}
                      data-testid="quick-invoice"
                    >
                      <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center group-hover:bg-green-500/20 transition-colors">
                        <CreditCard className="w-5 h-5 text-green-500" />
                      </div>
                      <span className="text-xs font-medium">Send Invoice</span>
                    </Button>
                    <Button 
                      variant="outline" 
                      className="h-auto py-4 flex-col gap-2 border-swave-border hover:bg-purple-500/10 hover:border-purple-500/50 group"
                      onClick={() => setActiveTab('whatsapp')}
                      data-testid="quick-whatsapp"
                    >
                      <div className="w-10 h-10 rounded-full bg-purple-500/10 flex items-center justify-center group-hover:bg-purple-500/20 transition-colors">
                        <MessageCircle className="w-5 h-5 text-purple-500" />
                      </div>
                      <span className="text-xs font-medium">Send WhatsApp</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Today's Schedule + Recent Clients */}
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Today's Schedule */}
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader className="pb-2">
                    <CardTitle className="font-outfit text-base flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <CalendarDays className="w-5 h-5 text-blue-500" />
                        Today&apos;s Schedule
                      </span>
                      <Button size="sm" variant="ghost" onClick={() => setActiveTab('content')} className="text-xs">
                        View All
                      </Button>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {thisWeekPosts.filter(p => {
                      const postDate = new Date(p.scheduled_date);
                      const today = new Date();
                      return postDate.toDateString() === today.toDateString();
                    }).length > 0 ? (
                      <div className="space-y-3">
                        {thisWeekPosts.filter(p => {
                          const postDate = new Date(p.scheduled_date);
                          const today = new Date();
                          return postDate.toDateString() === today.toDateString();
                        }).slice(0, 3).map((post) => (
                          <div key={post.id} className="flex items-center gap-3 p-3 bg-swave-bg rounded-lg">
                            <div className={`w-2 h-2 rounded-full ${
                              post.status === 'published' ? 'bg-green-500' :
                              post.status === 'scheduled' ? 'bg-blue-500' :
                              'bg-yellow-500'
                            }`} />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{post.caption?.substring(0, 40)}...</p>
                              <p className="text-xs text-swave-text-muted">{clients.find(c => c.id === post.client_id)?.business_name || 'Unknown'}</p>
                            </div>
                            <Badge variant="outline" className="text-xs capitalize">
                              {post.platform}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <CalendarDays className="w-10 h-10 mx-auto mb-3 text-swave-text-muted opacity-50" />
                        <p className="text-sm text-swave-text-muted">No posts scheduled for today</p>
                        <Button size="sm" variant="outline" className="mt-3" onClick={() => setActiveTab('content')}>
                          Schedule a Post
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Recent Clients */}
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader className="pb-2">
                    <CardTitle className="font-outfit text-base flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <Users className="w-5 h-5 text-swave-primary" />
                        Recent Clients
                      </span>
                      <Button size="sm" variant="ghost" onClick={() => setActiveTab('clients')} className="text-xs">
                        View All
                      </Button>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {clients.length > 0 ? (
                      <div className="space-y-3">
                        {clients.slice(0, 4).map((client) => {
                          const config = statusConfig[client.status] || statusConfig.onboarding;
                          return (
                            <button 
                              key={client.id}
                              onClick={() => {
                                setSelectedClient(client);
                                setActiveTab('clients');
                              }}
                              className="w-full flex items-center gap-3 p-3 bg-swave-bg rounded-lg hover:bg-swave-bg/80 transition-colors text-left"
                            >
                              <div className={`w-10 h-10 rounded-full ${config.bg} flex items-center justify-center flex-shrink-0`}>
                                <span className={`text-sm font-semibold ${config.text}`}>
                                  {client.business_name?.charAt(0) || 'C'}
                                </span>
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{client.business_name}</p>
                                <p className="text-xs text-swave-text-muted">{client.email}</p>
                              </div>
                              <Badge className={`${config.bg} ${config.text} border-none text-xs`}>
                                {config.label}
                              </Badge>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <Users className="w-10 h-10 mx-auto mb-3 text-swave-text-muted opacity-50" />
                        <p className="text-sm text-swave-text-muted">No clients yet</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Client Pipeline + Revenue Chart */}
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Client Pipeline */}
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader className="pb-2">
                    <CardTitle className="font-outfit text-base flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-green-500" />
                      Client Pipeline
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { status: 'onboarding', label: 'Onboarding', count: clients.filter(c => c.status === 'onboarding' || c.status === 'new').length },
                        { status: 'building', label: 'Building', count: clients.filter(c => c.status === 'building').length },
                        { status: 'live', label: 'Live', count: clients.filter(c => c.status === 'live').length },
                      ].map((stage) => {
                        const config = statusConfig[stage.status];
                        return (
                          <button 
                            key={stage.status}
                            onClick={() => { setActiveTab('clients'); setFilterStatus(stage.status); }}
                            className={`text-center p-4 ${config.bg} rounded-lg border border-transparent hover:border-current transition-all`}
                          >
                            <p className={`text-2xl lg:text-3xl font-bold ${config.text}`}>{stage.count}</p>
                            <p className="text-xs text-swave-text-muted">{stage.label}</p>
                          </button>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>

                {/* Recent Leads */}
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="font-outfit text-base">Recent Leads</CardTitle>
                    <Button variant="ghost" size="sm" className="text-xs" onClick={() => setActiveTab('clients')}>
                      View All
                    </Button>
                  </CardHeader>
                  <CardContent>
                    {leads.length > 0 ? (
                      <div className="space-y-2">
                        {leads.slice(0, 5).map((lead, i) => (
                          <div key={i} className="flex items-center justify-between py-2 border-b border-swave-border last:border-0">
                            <div className="min-w-0 flex-1">
                              <p className="font-medium text-sm truncate">{lead.business_name || lead.email}</p>
                              <p className="text-xs text-swave-text-muted">{lead.source}</p>
                            </div>
                            {lead.tier && (
                              <span className={`text-xs px-2 py-0.5 rounded ${tierConfig[lead.tier]?.bg} ${tierConfig[lead.tier]?.color}`}>
                                {tierConfig[lead.tier]?.label || lead.tier}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-swave-text-muted text-center py-4 text-sm">No leads yet</p>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Content Status Overview */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="font-outfit text-base">Content Overview</CardTitle>
                  <Button variant="ghost" size="sm" className="text-xs" onClick={() => setActiveTab('content')}>
                    Manage Content
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                    {[
                      { status: 'draft', count: content.filter(p => p.status === 'draft').length },
                      { status: 'pending_review', count: content.filter(p => p.status === 'pending_review').length },
                      { status: 'approved', count: content.filter(p => p.status === 'approved').length },
                      { status: 'scheduled', count: content.filter(p => p.status === 'scheduled').length },
                      { status: 'published', count: content.filter(p => p.status === 'published').length },
                    ].map((item) => {
                      const config = statusConfig[item.status];
                      return (
                        <div key={item.status} className={`p-3 rounded-lg ${config.bg} text-center`}>
                          <p className={`text-xl font-bold ${config.text}`}>{item.count}</p>
                          <p className="text-xs text-swave-text-muted">{config.label}</p>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* ============== CLIENTS TAB ============== */}
          {activeTab === 'clients' && !selectedClient && (
            <div className="space-y-4">
              {/* At-Risk Clients Alert */}
              {healthSummary && healthSummary.count > 0 && (
                <Card className="bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border-yellow-500/30">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg bg-yellow-500/20 flex items-center justify-center flex-shrink-0">
                        <AlertTriangle className="w-5 h-5 text-yellow-500" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-sm flex items-center gap-2">
                          {healthSummary.count} Client{healthSummary.count > 1 ? 's' : ''} Need Attention
                          <span className="text-xs font-normal text-swave-text-muted">Health Score &lt; 70</span>
                        </h4>
                        <div className="mt-2 space-y-1">
                          {healthSummary.at_risk_clients?.slice(0, 3).map((c, i) => (
                            <div key={i} className="flex items-center justify-between text-sm">
                              <span className="text-swave-text-muted">{c.client_name}</span>
                              <div className="flex items-center gap-2">
                                <span className={`text-xs px-1.5 py-0.5 rounded ${
                                  c.risk_level === 'critical' ? 'bg-red-500/20 text-red-400' : 'bg-yellow-500/20 text-yellow-400'
                                }`}>
                                  {c.health_score}/100
                                </span>
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  className="h-6 text-xs"
                                  onClick={() => loadClientDetails(c.client_id)}
                                >
                                  View
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Search & Filter Bar */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-swave-text-muted" />
                  <Input 
                    placeholder="Search clients..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-9 bg-swave-surface border-swave-border"
                  />
                </div>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-full sm:w-40 bg-swave-surface border-swave-border">
                    <Filter className="w-4 h-4 mr-2" />
                    <SelectValue placeholder="Filter" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="new">New</SelectItem>
                    <SelectItem value="onboarding">Onboarding</SelectItem>
                    <SelectItem value="building">Building</SelectItem>
                    <SelectItem value="live">Live</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Client List */}
              {filteredClients.length > 0 ? (
                <div className="grid gap-3">
                  {filteredClients.map((client) => {
                    const status = statusConfig[client.status] || statusConfig.new;
                    const tier = tierConfig[client.tier] || tierConfig.growth;
                    return (
                      <Card key={client.id} className="bg-swave-surface border-swave-border hover:border-swave-primary/30 transition-colors">
                        <CardContent className="p-4">
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                            <div className="flex items-start gap-3 flex-1 min-w-0">
                              <div className="w-10 h-10 rounded-lg bg-swave-primary/10 flex items-center justify-center flex-shrink-0">
                                <span className="font-bold text-swave-primary">
                                  {client.business_name?.charAt(0) || 'C'}
                                </span>
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 className="font-semibold truncate">{client.business_name}</h3>
                                  <span className={`text-xs px-2 py-0.5 rounded-full ${status.bg} ${status.text}`}>
                                    {status.label}
                                  </span>
                                  <span className={`text-xs px-2 py-0.5 rounded ${tier.bg} ${tier.color}`}>
                                    {tier.label}
                                  </span>
                                </div>
                                <p className="text-sm text-swave-text-muted truncate">{client.email}</p>
                                <div className="flex items-center gap-3 mt-1 text-xs text-swave-text-muted">
                                  <span>Source: {client.source || 'Direct'}</span>
                                  {client.onboarding_progress !== undefined && (
                                    <span>Progress: {client.onboarding_progress}%</span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <Select onValueChange={(value) => updateClientStatus(client.id, value)}>
                                <SelectTrigger className="w-28 h-8 bg-swave-bg border-swave-border text-xs">
                                  <SelectValue placeholder="Status" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="new">New</SelectItem>
                                  <SelectItem value="onboarding">Onboarding</SelectItem>
                                  <SelectItem value="building">Building</SelectItem>
                                  <SelectItem value="live">Live</SelectItem>
                                </SelectContent>
                              </Select>
                              <Button 
                                size="sm" 
                                variant="outline"
                                className="border-swave-border h-8"
                                onClick={() => loadClientDetails(client.id)}
                              >
                                <Eye className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <Card className="bg-swave-surface border-swave-border">
                  <CardContent className="p-8 text-center">
                    <Users className="w-12 h-12 text-swave-text-muted mx-auto mb-4" />
                    <p className="text-swave-text-muted">
                      {searchTerm || filterStatus !== 'all' ? 'No clients match your filters' : 'No clients yet'}
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Client Detail View */}
          {activeTab === 'clients' && selectedClient && (
            <div className="space-y-4">
              <Button variant="ghost" onClick={() => setSelectedClient(null)} className="mb-2">
                <ChevronRight className="w-4 h-4 mr-2 rotate-180" />
                Back to Clients
              </Button>
              
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="font-outfit text-xl">{selectedClient.client?.business_name}</CardTitle>
                      <CardDescription>{selectedClient.client?.email}</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      {selectedClient.client?.tier && (
                        <Badge className={`${tierConfig[selectedClient.client.tier]?.bg} ${tierConfig[selectedClient.client.tier]?.color}`}>
                          {tierConfig[selectedClient.client.tier]?.label}
                        </Badge>
                      )}
                      <Badge className={`${statusConfig[selectedClient.onboarding?.status]?.bg} ${statusConfig[selectedClient.onboarding?.status]?.text}`}>
                        {statusConfig[selectedClient.onboarding?.status]?.label || 'New'}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <Tabs value={clientDetailTab} onValueChange={setClientDetailTab}>
                    <TabsList className="bg-swave-bg mb-4">
                      <TabsTrigger value="overview">Overview</TabsTrigger>
                      <TabsTrigger value="social">Social</TabsTrigger>
                      <TabsTrigger value="content">Content</TabsTrigger>
                      <TabsTrigger value="analytics">Analytics</TabsTrigger>
                      <TabsTrigger value="invoices">Invoices</TabsTrigger>
                      <TabsTrigger value="notes">Notes</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="overview" className="space-y-4">
                      {/* Onboarding Progress */}
                      {selectedClient.onboarding && (
                        <div className="p-4 bg-swave-bg rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium">Onboarding Progress</span>
                            <span className="text-sm text-swave-primary">{selectedClient.onboarding.progress || 0}%</span>
                          </div>
                          <Progress value={selectedClient.onboarding.progress || 0} className="h-2" />
                        </div>
                      )}
                      
                      {/* Contact Info */}
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div className="p-4 bg-swave-bg rounded-lg">
                          <p className="text-xs text-swave-text-muted mb-1">Email</p>
                          <p className="font-medium">{selectedClient.client?.email}</p>
                        </div>
                        <div className="p-4 bg-swave-bg rounded-lg">
                          <p className="text-xs text-swave-text-muted mb-1">Phone</p>
                          <p className="font-medium">{selectedClient.client?.phone || 'Not provided'}</p>
                        </div>
                        <div className="p-4 bg-swave-bg rounded-lg">
                          <p className="text-xs text-swave-text-muted mb-1">Joined</p>
                          <p className="font-medium">{new Date(selectedClient.client?.created_at).toLocaleDateString()}</p>
                        </div>
                        <div className="p-4 bg-swave-bg rounded-lg">
                          <p className="text-xs text-swave-text-muted mb-1">Source</p>
                          <p className="font-medium capitalize">{selectedClient.lead_info?.source || 'Direct'}</p>
                        </div>
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="social" className="space-y-4">
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                        {[
                          { platform: 'instagram', icon: Instagram, color: 'text-pink-500', bg: 'bg-pink-500/10' },
                          { platform: 'facebook', icon: Facebook, color: 'text-blue-500', bg: 'bg-blue-500/10' },
                          { platform: 'tiktok', icon: Music, color: 'text-white', bg: 'bg-black/50' },
                          { platform: 'twitter', icon: Twitter, color: 'text-sky-400', bg: 'bg-sky-400/10' },
                          { platform: 'linkedin', icon: Linkedin, color: 'text-blue-600', bg: 'bg-blue-600/10' },
                        ].map(({ platform, icon: Icon, color, bg }) => {
                          const clientSocials = selectedClient.client?.social_accounts || [];
                          const account = clientSocials.find(a => a.platform === platform);
                          const isConnected = !!account;
                          
                          return (
                            <div 
                              key={platform}
                              className={`p-4 rounded-lg border transition-all ${
                                isConnected 
                                  ? `${bg} border-transparent` 
                                  : 'bg-swave-bg border-swave-border border-dashed'
                              }`}
                            >
                              <div className="flex items-center gap-2 mb-2">
                                <Icon className={`w-5 h-5 ${isConnected ? color : 'text-gray-500'}`} />
                                <span className={`text-sm font-medium capitalize ${isConnected ? color : 'text-gray-500'}`}>
                                  {platform === 'twitter' ? 'X' : platform}
                                </span>
                              </div>
                              {isConnected ? (
                                <div>
                                  <p className="text-sm font-medium truncate" title={account.username}>
                                    @{account.username}
                                  </p>
                                  {account.profile_url && (
                                    <a 
                                      href={account.profile_url} 
                                      target="_blank" 
                                      rel="noopener noreferrer"
                                      className="text-xs text-swave-primary hover:underline flex items-center gap-1 mt-1"
                                    >
                                      View Profile <ExternalLink className="w-3 h-3" />
                                    </a>
                                  )}
                                </div>
                              ) : (
                                <p className="text-xs text-gray-500">Not linked</p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      <div className="p-3 bg-blue-500/5 border border-blue-500/20 rounded-lg">
                        <p className="text-xs text-swave-text-muted">
                          <Share2 className="w-3 h-3 inline mr-1" />
                          Clients can link their social accounts from their dashboard
                        </p>
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="content">
                      {(selectedClient.posts || []).length > 0 ? (
                        <div className="space-y-3">
                          {selectedClient.posts.map((post, i) => (
                            <div key={i} className="p-3 bg-swave-bg rounded-lg flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                {platformIcons[post.platform] && (
                                  <div className={`w-8 h-8 rounded flex items-center justify-center ${platformIcons[post.platform].bg}`}>
                                    {(() => { const Icon = platformIcons[post.platform].icon; return <Icon className={`w-4 h-4 ${platformIcons[post.platform].color}`} />; })()}
                                  </div>
                                )}
                                <div>
                                  <p className="font-medium text-sm">{post.title}</p>
                                  <p className="text-xs text-swave-text-muted">{post.scheduled_date || 'Not scheduled'}</p>
                                </div>
                              </div>
                              <Badge className={`${statusConfig[post.status]?.bg} ${statusConfig[post.status]?.text}`}>
                                {statusConfig[post.status]?.label}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-swave-text-muted text-center py-8">No content created yet</p>
                      )}
                    </TabsContent>
                    
                    <TabsContent value="analytics">
                      <p className="text-swave-text-muted text-center py-8">Analytics coming soon</p>
                    </TabsContent>
                    
                    <TabsContent value="invoices">
                      {(selectedClient.payments || []).length > 0 ? (
                        <div className="space-y-3">
                          {selectedClient.payments.map((payment, i) => (
                            <div key={i} className="p-3 bg-swave-bg rounded-lg flex items-center justify-between">
                              <div>
                                <p className="font-medium text-sm capitalize">{payment.type?.replace('_', ' ')}</p>
                                <p className="text-xs text-swave-text-muted">{new Date(payment.created_at).toLocaleDateString()}</p>
                              </div>
                              <div className="text-right">
                                <p className="font-semibold">${payment.amount}</p>
                                <Badge className={`${statusConfig[payment.payment_status]?.bg} ${statusConfig[payment.payment_status]?.text}`}>
                                  {payment.payment_status}
                                </Badge>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-swave-text-muted text-center py-8">No payments yet</p>
                      )}
                    </TabsContent>
                    
                    <TabsContent value="notes">
                      <Textarea 
                        placeholder="Add notes about this client..."
                        className="min-h-[150px] bg-swave-bg border-swave-border"
                      />
                      <Button className="mt-3 bg-swave-primary hover:bg-swave-primary-glow">
                        Save Notes
                      </Button>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            </div>
          )}

          {/* ============== CONTENT TAB ============== */}
          {activeTab === 'content' && (
            <div className="space-y-6">
              {/* Create Post Form */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit text-base flex items-center gap-2">
                    <Plus className="w-5 h-5 text-swave-primary" />
                    Create Content Post
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <Label className={`text-xs ${postValidation.client_id ? 'text-red-400' : ''}`}>Client *</Label>
                      <Select onValueChange={(value) => { setNewPost({...newPost, client_id: value}); setPostValidation(v => ({...v, client_id: false})); }}>
                        <SelectTrigger className={`bg-swave-bg mt-1 ${postValidation.client_id ? 'border-red-500 ring-1 ring-red-500/50' : 'border-swave-border'}`}>
                          <SelectValue placeholder="Select client" />
                        </SelectTrigger>
                        <SelectContent>
                          {clients.map(c => (
                            <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {postValidation.client_id && <p className="text-[10px] text-red-400 mt-1">Required</p>}
                    </div>
                    <div className="sm:col-span-2">
                      <Label className={`text-xs mb-2 block ${postValidation.platforms ? 'text-red-400' : ''}`}>Platforms * (select multiple)</Label>
                      <div className={`flex flex-wrap gap-2 p-2 rounded-lg ${postValidation.platforms ? 'ring-1 ring-red-500/50 bg-red-500/5' : ''}`}>
                        {Object.entries(platformIcons).map(([key, platform]) => {
                          const Icon = platform.icon;
                          const isSelected = newPost.platforms?.includes(key);
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => {
                                const platforms = newPost.platforms || [];
                                if (isSelected) {
                                  setNewPost({...newPost, platforms: platforms.filter(p => p !== key)});
                                } else {
                                  setNewPost({...newPost, platforms: [...platforms, key]});
                                  setPostValidation(v => ({...v, platforms: false}));
                                }
                              }}
                              className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-all ${
                                isSelected 
                                  ? `${platform.bg} border-current ${platform.color}` 
                                  : 'border-swave-border bg-swave-bg text-swave-text-muted hover:border-swave-text-muted'
                              }`}
                            >
                              <Icon className="w-4 h-4" />
                              <span className="text-xs font-medium">{platform.label}</span>
                            </button>
                          );
                        })}
                      </div>
                      {postValidation.platforms && <p className="text-[10px] text-red-400 mt-1">Select at least one platform</p>}
                      {newPost.platforms?.length > 1 && (
                        <p className="text-xs text-swave-primary mt-2">
                          Will create {newPost.platforms.length} posts (one for each platform)
                        </p>
                      )}
                    </div>
                  </div>
                  
                  {/* AI Content Assistant Panel */}
                  <div className="p-4 bg-gradient-to-r from-purple-500/10 to-blue-500/10 rounded-xl border border-purple-500/20">
                    <div className="flex items-center gap-2 mb-3">
                      <Zap className="w-5 h-5 text-purple-400" />
                      <h4 className="font-semibold text-sm">AI Content Assistant</h4>
                      <Badge className="bg-purple-500/20 text-purple-300 border-none text-[10px]">GPT-5.2</Badge>
                    </div>
                    
                    <div className="grid sm:grid-cols-3 gap-3 mb-3">
                      <div>
                        <Label className="text-xs text-swave-text-muted">Optimize for</Label>
                        <Select value={aiOptimizeFor} onValueChange={setAiOptimizeFor}>
                          <SelectTrigger className="bg-swave-bg border-swave-border mt-1 h-9">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="engagement">🎯 Engagement</SelectItem>
                            <SelectItem value="leads">📩 Leads</SelectItem>
                            <SelectItem value="bookings">📅 Bookings</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-xs text-swave-text-muted">Tone</Label>
                        <Select value={aiTone} onValueChange={setAiTone}>
                          <SelectTrigger className="bg-swave-bg border-swave-border mt-1 h-9">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="professional">Professional</SelectItem>
                            <SelectItem value="casual">Casual</SelectItem>
                            <SelectItem value="playful">Playful</SelectItem>
                            <SelectItem value="urgent">Urgent</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-xs text-swave-text-muted">Topic (optional)</Label>
                        <Input 
                          value={aiTopic}
                          onChange={(e) => setAiTopic(e.target.value)}
                          placeholder="e.g., Summer sale"
                          className="bg-swave-bg border-swave-border mt-1 h-9"
                        />
                      </div>
                    </div>
                    
                    <div className="flex flex-wrap gap-2">
                      <Button
                        onClick={generateAIContent}
                        disabled={aiGenerating || !newPost.client_id}
                        className="bg-purple-600 hover:bg-purple-700 text-white"
                        size="sm"
                      >
                        {aiGenerating ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <Zap className="w-4 h-4 mr-2" />
                        )}
                        Generate Caption
                      </Button>
                      <Button
                        onClick={generateHashtags}
                        disabled={aiGenerating || !newPost.content}
                        variant="outline"
                        className="border-purple-500/30 text-purple-300 hover:bg-purple-500/10"
                        size="sm"
                      >
                        <Hash className="w-4 h-4 mr-2" />
                        Suggest Hashtags
                      </Button>
                      <Button
                        onClick={suggestBestTime}
                        disabled={!newPost.platforms?.length}
                        variant="outline"
                        className="border-purple-500/30 text-purple-300 hover:bg-purple-500/10"
                        size="sm"
                      >
                        <Clock className="w-4 h-4 mr-2" />
                        Best Time
                      </Button>
                    </div>
                  </div>
                  
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs">Post Type</Label>
                      <Select 
                        value={newPost.content_type || 'image'} 
                        onValueChange={(value) => setNewPost({...newPost, content_type: value})}
                      >
                        <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="image">Image</SelectItem>
                          <SelectItem value="carousel">Carousel</SelectItem>
                          <SelectItem value="reel">Reel</SelectItem>
                          <SelectItem value="story">Story</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">Schedule Date</Label>
                      <Input 
                        type="datetime-local"
                        value={newPost.scheduled_date}
                        onChange={(e) => setNewPost({...newPost, scheduled_date: e.target.value})}
                        className="bg-swave-bg border-swave-border mt-1"
                      />
                    </div>
                  </div>
                  <div>
                    <Label className={`text-xs ${postValidation.title ? 'text-red-400' : ''}`}>Title *</Label>
                    <Input 
                      value={newPost.title}
                      onChange={(e) => { setNewPost({...newPost, title: e.target.value}); setPostValidation(v => ({...v, title: false})); }}
                      className={`bg-swave-bg mt-1 ${postValidation.title ? 'border-red-500 ring-1 ring-red-500/50' : 'border-swave-border'}`}
                      placeholder="Post title or hook"
                    />
                    {postValidation.title && <p className="text-[10px] text-red-400 mt-1">Required</p>}
                  </div>
                  <div>
                    <Label className={`text-xs ${postValidation.content ? 'text-red-400' : ''}`}>Caption *</Label>
                    <Textarea 
                      value={newPost.content}
                      onChange={(e) => { setNewPost({...newPost, content: e.target.value}); setPostValidation(v => ({...v, content: false})); }}
                      className={`bg-swave-bg mt-1 min-h-[100px] ${postValidation.content ? 'border-red-500 ring-1 ring-red-500/50' : 'border-swave-border'}`}
                      placeholder="Write the caption..."
                    />
                    {postValidation.content && <p className="text-[10px] text-red-400 mt-1">Required</p>}
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs">Hashtags</Label>
                      <Input 
                        value={newPost.hashtags}
                        onChange={(e) => setNewPost({...newPost, hashtags: e.target.value})}
                        className="bg-swave-bg border-swave-border mt-1"
                        placeholder="#swave #stlucia #growth"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">CTA</Label>
                      <Input 
                        value={newPost.cta}
                        onChange={(e) => setNewPost({...newPost, cta: e.target.value})}
                        className="bg-swave-bg border-swave-border mt-1"
                        placeholder="Link in bio, Book now, etc."
                      />
                    </div>
                  </div>
                  
                  {/* Media Upload Section */}
                  <div>
                    <Label className="text-xs mb-2 block">Media</Label>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {newPost.media_urls.map((media, index) => {
                        // Handle both old format (string) and new format (object)
                        const url = typeof media === 'string' ? media : media.url;
                        const isVideo = typeof media === 'object' ? media.is_video : url?.match(/\.(mp4|mov|webm|avi|mkv)$/i);
                        
                        return (
                          <div key={index} className="relative group">
                            <div 
                              className="cursor-pointer"
                              onClick={() => setMediaPreview({ url, isVideo })}
                            >
                              {isVideo ? (
                                <div className="w-20 h-20 rounded-lg border border-swave-border bg-swave-bg overflow-hidden relative hover:border-swave-primary transition-colors">
                                  <video 
                                    src={url} 
                                    className="w-full h-full object-cover"
                                    preload="metadata"
                                    muted
                                    playsInline
                                    onLoadedMetadata={(e) => {
                                      // Seek to 1 second for thumbnail
                                      e.target.currentTime = 1;
                                    }}
                                  />
                                  <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                                    <Video className="w-6 h-6 text-white" />
                                  </div>
                                </div>
                              ) : (
                                <img 
                                  src={url} 
                                  alt={`Media ${index + 1}`} 
                                  className="w-20 h-20 object-cover rounded-lg border border-swave-border hover:border-swave-primary transition-colors"
                                  onError={(e) => {
                                    e.target.onerror = null;
                                    e.target.src = '';
                                    e.target.className = 'hidden';
                                  }}
                                />
                              )}
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                removeMedia(index);
                              }}
                              className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"
                            >
                              <X className="w-3 h-3 text-white" />
                            </button>
                            <div className="absolute bottom-1 right-1 bg-black/60 rounded px-1 py-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Eye className="w-3 h-3 text-white" />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <input
                      type="file"
                      id="media-upload"
                      accept="image/*,video/*"
                      multiple
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </div>
                  
                  <div className="flex gap-2">
                    <Button onClick={createPost} className="bg-swave-secondary hover:bg-swave-secondary-glow">
                      <Plus className="w-4 h-4 mr-2" />
                      Create Post
                    </Button>
                    <Button 
                      variant="outline" 
                      className="border-swave-border"
                      onClick={() => document.getElementById('media-upload').click()}
                      disabled={uploadingMedia}
                    >
                      {uploadingMedia ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Image className="w-4 h-4 mr-2" />
                      )}
                      {uploadingMedia ? 'Uploading...' : 'Add Media'}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Content List */}
              <div className="flex items-center justify-between">
                <h3 className="font-outfit font-semibold">All Content ({content.length})</h3>
                <div className="flex items-center gap-2">
                  <Button 
                    variant={contentView === 'list' ? 'secondary' : 'ghost'} 
                    size="sm"
                    onClick={() => setContentView('list')}
                  >
                    <FileText className="w-4 h-4" />
                  </Button>
                  <Button 
                    variant={contentView === 'calendar' ? 'secondary' : 'ghost'} 
                    size="sm"
                    onClick={() => setContentView('calendar')}
                  >
                    <CalendarDays className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Calendar View */}
              {contentView === 'calendar' && (
                <ContentCalendar 
                  content={content} 
                  clients={clients}
                  onDateClick={(date) => {
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    if (date >= today) {
                      setCalendarSelectedDate(date);
                      const formattedDate = date.toISOString().split('T')[0];
                      setNewPost(prev => ({ ...prev, scheduled_date: formattedDate }));
                      setShowQuickScheduleModal(true);
                    }
                  }}
                  onPostClick={(post) => {
                    // Find and scroll to post in list view, or open edit modal
                    setContentView('list');
                    setTimeout(() => {
                      const element = document.getElementById(`post-${post.id}`);
                      if (element) {
                        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        element.classList.add('ring-2', 'ring-swave-secondary');
                        setTimeout(() => element.classList.remove('ring-2', 'ring-swave-secondary'), 2000);
                      }
                    }, 100);
                  }}
                />
              )}

              {/* List View */}
              {contentView === 'list' && filteredContent.length > 0 && (
                <div className="grid gap-3">
                  {filteredContent.map((post) => {
                    const client = clients.find(c => c.id === post.client_id);
                    const status = statusConfig[post.status] || statusConfig.draft;
                    const platform = platformIcons[post.platform];
                    return (
                      <Card 
                        key={post.id} 
                        id={`post-${post.id}`}
                        className="bg-swave-surface border-swave-border cursor-pointer hover:border-swave-primary/50 transition-all"
                        onClick={() => setEditingPost(post)}
                        data-testid={`content-post-${post.id}`}
                      >
                        <CardContent className="p-4">
                          <div className="flex flex-col lg:flex-row lg:items-start gap-4">
                            <div className="flex items-start gap-3 flex-1">
                              {platform && (
                                <div className={`w-10 h-10 rounded-lg ${platform.bg} flex items-center justify-center flex-shrink-0`}>
                                  {(() => { const Icon = platform.icon; return <Icon className={`w-5 h-5 ${platform.color}`} />; })()}
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap mb-1">
                                  <h4 className="font-semibold text-sm">{post.title}</h4>
                                  <span className={`text-xs px-2 py-0.5 rounded-full ${status.bg} ${status.text}`}>
                                    {status.label}
                                  </span>
                                </div>
                                <p className="text-xs text-swave-text-muted mb-2">
                                  Client: {client?.business_name || 'Unknown'}
                                  {post.scheduled_date && ` • Scheduled: ${new Date(post.scheduled_date).toLocaleDateString()}`}
                                </p>
                                <p className="text-sm text-swave-text-muted line-clamp-2">{post.content}</p>
                                {post.client_feedback && (
                                  <div className="mt-2 p-2 bg-yellow-500/10 rounded text-xs border border-yellow-500/20">
                                    <span className="text-yellow-500 font-medium">Client Feedback:</span> {post.client_feedback}
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                              <Select onValueChange={(value) => updatePostStatus(post.id, value)}>
                                <SelectTrigger className="w-32 h-8 bg-swave-bg border-swave-border text-xs">
                                  <SelectValue placeholder="Update" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="draft">Draft</SelectItem>
                                  <SelectItem value="pending_review">Send for Review</SelectItem>
                                  <SelectItem value="approved">Approved</SelectItem>
                                  <SelectItem value="scheduled">Schedule</SelectItem>
                                  <SelectItem value="published">Published</SelectItem>
                                </SelectContent>
                              </Select>
                              <Button variant="ghost" size="sm" className="h-8" onClick={(e) => { e.stopPropagation(); setEditingPost(post); }}>
                                <Edit className="w-4 h-4 text-blue-500" />
                              </Button>
                              <Button variant="ghost" size="sm" className="h-8" onClick={(e) => { e.stopPropagation(); deletePost(post.id); }}>
                                <Trash2 className="w-4 h-4 text-red-500" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
              
              {/* Empty state for list view */}
              {contentView === 'list' && filteredContent.length === 0 && (
                <Card className="bg-swave-surface border-swave-border">
                  <CardContent className="p-8 text-center">
                    <FileText className="w-12 h-12 text-swave-text-muted mx-auto mb-4" />
                    <p className="text-swave-text-muted">No content posts yet. Create your first post above!</p>
                  </CardContent>
                </Card>
              )}

              {/* Edit Post Modal */}
              {editingPost && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setEditingPost(null)}>
                  <div className="bg-swave-surface border border-swave-border rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()} data-testid="edit-post-modal">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="font-outfit font-semibold text-lg">Edit Content Post</h3>
                      <Button variant="ghost" size="sm" onClick={() => setEditingPost(null)}>
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-xs">Client</Label>
                          <Select 
                            value={editingPost.client_id} 
                            onValueChange={(v) => setEditingPost({...editingPost, client_id: v})}
                          >
                            <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                              <SelectValue placeholder="Select client" />
                            </SelectTrigger>
                            <SelectContent>
                              {clients.map(c => (
                                <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label className="text-xs">Platform</Label>
                          <Select 
                            value={editingPost.platform} 
                            onValueChange={(v) => setEditingPost({...editingPost, platform: v})}
                          >
                            <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="instagram">Instagram</SelectItem>
                              <SelectItem value="facebook">Facebook</SelectItem>
                              <SelectItem value="tiktok">TikTok</SelectItem>
                              <SelectItem value="twitter">Twitter/X</SelectItem>
                              <SelectItem value="linkedin">LinkedIn</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      
                      <div>
                        <Label className="text-xs">Title</Label>
                        <Input 
                          value={editingPost.title || ''}
                          onChange={(e) => setEditingPost({...editingPost, title: e.target.value})}
                          className="bg-swave-bg border-swave-border mt-1"
                          placeholder="Post title"
                        />
                      </div>
                      
                      <div>
                        <Label className="text-xs">Content</Label>
                        <Textarea 
                          value={editingPost.content || ''}
                          onChange={(e) => setEditingPost({...editingPost, content: e.target.value})}
                          className="bg-swave-bg border-swave-border mt-1"
                          rows={5}
                          placeholder="Post content/caption"
                        />
                      </div>
                      
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-xs">Status</Label>
                          <Select 
                            value={editingPost.status} 
                            onValueChange={(v) => setEditingPost({...editingPost, status: v})}
                          >
                            <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="draft">Draft</SelectItem>
                              <SelectItem value="pending_review">Pending Review</SelectItem>
                              <SelectItem value="approved">Approved</SelectItem>
                              <SelectItem value="scheduled">Scheduled</SelectItem>
                              <SelectItem value="published">Published</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label className="text-xs">Scheduled Date</Label>
                          <div className="mt-1">
                            <DatePicker
                              date={editingPost.scheduled_date ? new Date(editingPost.scheduled_date) : undefined}
                              onDateChange={(date) => setEditingPost({...editingPost, scheduled_date: date ? date.toISOString().split('T')[0] : ''})}
                              placeholder="Select date"
                              minDate={new Date()}
                            />
                          </div>
                        </div>
                      </div>
                      
                      <div>
                        <Label className="text-xs">Hashtags</Label>
                        <Input 
                          value={editingPost.hashtags || ''}
                          onChange={(e) => setEditingPost({...editingPost, hashtags: e.target.value})}
                          className="bg-swave-bg border-swave-border mt-1"
                          placeholder="#hashtag1 #hashtag2"
                        />
                      </div>
                      
                      {editingPost.client_feedback && (
                        <div className="p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                          <p className="text-xs text-yellow-500 font-medium mb-1">Client Feedback:</p>
                          <p className="text-sm">{editingPost.client_feedback}</p>
                        </div>
                      )}
                      
                      {/* Media Preview */}
                      {editingPost.media_urls?.length > 0 && (
                        <div>
                          <Label className="text-xs mb-2 block">Media</Label>
                          <div className="flex gap-2 flex-wrap">
                            {editingPost.media_urls.map((url, idx) => (
                              <div key={idx} className="w-20 h-20 rounded-lg overflow-hidden bg-swave-bg">
                                <img src={url} alt="" className="w-full h-full object-cover" />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      <div className="flex gap-2 pt-4">
                        <Button 
                          onClick={async () => {
                            try {
                              await axios.put(`${API_URL}/admin/content/${editingPost.id}`, editingPost);
                              toast.success('Post updated!');
                              loadAllData();
                              setEditingPost(null);
                            } catch (err) {
                              toast.error('Failed to update post');
                            }
                          }} 
                          className="flex-1 bg-swave-primary hover:bg-swave-primary-glow"
                        >
                          Save Changes
                        </Button>
                        <Button variant="outline" onClick={() => setEditingPost(null)} className="border-swave-border">
                          Cancel
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ============== APPROVALS TAB ============== */}
          {activeTab === 'approvals' && (
            <div className="space-y-4">
              <p className="text-swave-text-muted text-sm">
                Posts waiting for client approval. Clients can approve directly from their dashboard.
              </p>
              
              {pendingApprovals.length > 0 ? (
                <div className="grid gap-4">
                  {pendingApprovals.map((post) => {
                    const client = clients.find(c => c.id === post.client_id);
                    const platform = platformIcons[post.platform];
                    return (
                      <Card key={post.id} className="bg-swave-surface border-yellow-500/20">
                        <CardContent className="p-4">
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                              {platform && (
                                <div className={`w-10 h-10 rounded-lg ${platform.bg} flex items-center justify-center`}>
                                  {(() => { const Icon = platform.icon; return <Icon className={`w-5 h-5 ${platform.color}`} />; })()}
                                </div>
                              )}
                              <div>
                                <h4 className="font-semibold">{post.title}</h4>
                                <p className="text-sm text-swave-text-muted">
                                  {client?.business_name} • {post.scheduled_date ? `Due: ${new Date(post.scheduled_date).toLocaleDateString()}` : 'Not scheduled'}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button size="sm" variant="outline" className="border-swave-border">
                                <Eye className="w-4 h-4 mr-1" />
                                Preview
                              </Button>
                              <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => updatePostStatus(post.id, 'approved')}>
                                <CheckCircle2 className="w-4 h-4 mr-1" />
                                Approve
                              </Button>
                            </div>
                          </div>
                          <div className="mt-3 p-3 bg-swave-bg rounded-lg">
                            <p className="text-sm">{post.content}</p>
                          </div>
                          {post.client_feedback && (
                            <div className="mt-2 p-2 bg-yellow-500/10 rounded border border-yellow-500/20">
                              <p className="text-xs text-yellow-500 font-medium mb-1">Client Requested Changes:</p>
                              <p className="text-sm">{post.client_feedback}</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <Card className="bg-swave-surface border-swave-border">
                  <CardContent className="p-8 text-center">
                    <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-4" />
                    <p className="text-swave-text-muted">All caught up! No pending approvals.</p>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* ============== MESSAGES TAB ============== */}
          {activeTab === 'communications' && (
            <div className="space-y-6">
              {/* Sub-tabs for Communications */}
              <div className="flex flex-wrap gap-2 border-b border-swave-border pb-4">
                {[
                  { id: 'inbox', label: 'Support Inbox', icon: Inbox, count: messages.filter(m => m.status === 'open').length },
                  { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle, count: 0 },
                  { id: 'templates', label: 'Templates', icon: Copy, count: templates.length },
                ].map((tab) => {
                  // Default to inbox if no valid sub-tab selected
                  const currentSubTab = ['inbox', 'whatsapp', 'templates'].includes(clientDetailTab) ? clientDetailTab : 'inbox';
                  return (
                    <Button
                      key={tab.id}
                      variant={currentSubTab === tab.id ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setClientDetailTab(tab.id)}
                      className={currentSubTab === tab.id ? 'bg-swave-primary' : 'border-swave-border'}
                    >
                      <tab.icon className="w-4 h-4 mr-2" />
                      {tab.label}
                      {tab.count > 0 && (
                        <span className="ml-2 bg-white/20 px-1.5 py-0.5 rounded text-xs">{tab.count}</span>
                      )}
                    </Button>
                  );
                })}
              </div>

              {/* Support Inbox Sub-tab - Show by default or when selected */}
              {(!['inbox', 'whatsapp', 'templates'].includes(clientDetailTab) || clientDetailTab === 'inbox') && (
                <div className="space-y-4">
                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-4">
                    <Card className="bg-swave-surface border-swave-border">
                      <CardContent className="p-4 text-center">
                        <p className="text-2xl font-bold text-blue-400">{messages.length}</p>
                        <p className="text-xs text-swave-text-muted">Total Messages</p>
                      </CardContent>
                    </Card>
                    <Card className="bg-swave-surface border-swave-border">
                      <CardContent className="p-4 text-center">
                        <p className="text-2xl font-bold text-yellow-500">{messages.filter(m => m.status === 'open').length}</p>
                        <p className="text-xs text-swave-text-muted">Awaiting Reply</p>
                      </CardContent>
                    </Card>
                    <Card className="bg-swave-surface border-swave-border">
                      <CardContent className="p-4 text-center">
                        <p className="text-2xl font-bold text-green-500">{messages.filter(m => m.status === 'replied').length}</p>
                        <p className="text-xs text-swave-text-muted">Replied</p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Messages List */}
                  <Card className="bg-swave-surface border-swave-border">
                    <CardHeader>
                      <CardTitle className="font-outfit text-base flex items-center gap-2">
                        <Inbox className="w-5 h-5 text-blue-400" />
                        Client Support Messages
                      </CardTitle>
                      <CardDescription>Support requests from your clients</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {messages.length > 0 ? (
                        <div className="space-y-4">
                          {messages.map((msg) => {
                            // Find client info for avatar
                            const client = clients.find(c => c.email === msg.user_email || c.id === msg.client_id);
                            const clientName = msg.business_name || client?.business_name || msg.user_email?.split('@')[0] || 'Client';
                            const avatarInitial = clientName.charAt(0).toUpperCase();
                            
                            return (
                              <div 
                                key={msg.id} 
                                className={`p-4 rounded-lg border ${msg.status === 'open' ? 'border-yellow-500/30 bg-yellow-500/5' : 'border-swave-border bg-swave-bg'}`}
                              >
                                <div className="flex items-start gap-3 mb-3">
                                  {/* Client Avatar */}
                                  <div className="w-10 h-10 rounded-full bg-swave-primary/20 flex items-center justify-center flex-shrink-0">
                                    <span className="text-sm font-semibold text-swave-primary">{avatarInitial}</span>
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between">
                                      <div>
                                        <p className="font-semibold">{clientName}</p>
                                        <p className="text-xs text-swave-text-muted">{msg.user_email}</p>
                                      </div>
                                      <Badge variant="outline" className={`${msg.status === 'open' ? 'border-yellow-500/50 text-yellow-500' : 'border-green-500/50 text-green-500'}`}>
                                        {msg.status === 'open' ? 'Awaiting Reply' : 'Replied'}
                                      </Badge>
                                    </div>
                                    <p className="text-sm font-medium text-swave-primary mt-1">{msg.subject}</p>
                                  </div>
                                </div>
                                
                                {/* Conversation Thread */}
                                <div className="ml-13 space-y-3">
                                  {/* Original Message */}
                                  <div className="bg-swave-surface rounded-lg p-3 border border-swave-border">
                                    <div className="flex items-center gap-2 mb-1">
                                      <div className="w-6 h-6 rounded-full bg-swave-primary/20 flex items-center justify-center">
                                        <span className="text-xs font-semibold text-swave-primary">{avatarInitial}</span>
                                      </div>
                                      <span className="text-xs font-medium">{clientName}</span>
                                      <span className="text-xs text-swave-text-muted">
                                        {new Date(msg.created_at).toLocaleString()}
                                      </span>
                                    </div>
                                    <p className="text-sm pl-8">{msg.message}</p>
                                  </div>
                                  
                                  {/* Admin Reply */}
                                  {msg.admin_reply && (
                                    <div className="bg-green-500/10 rounded-lg p-3 border border-green-500/30">
                                      <div className="flex items-center gap-2 mb-1">
                                        <div className="w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center">
                                          <span className="text-xs font-semibold text-green-500">A</span>
                                        </div>
                                        <span className="text-xs font-medium text-green-400">Admin (You)</span>
                                        <span className="text-xs text-swave-text-muted">
                                          {msg.replied_at ? new Date(msg.replied_at).toLocaleString() : 'Just now'}
                                        </span>
                                      </div>
                                      <p className="text-sm pl-8">{msg.admin_reply}</p>
                                    </div>
                                  )}
                                  
                                  {/* Reply Input */}
                                  {msg.status === 'open' && (
                                    <div className="flex gap-2">
                                      <Input
                                        placeholder="Type your reply..."
                                        className="input-swave flex-1"
                                        id={`reply-${msg.id}`}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter' && !e.shiftKey) {
                                            e.preventDefault();
                                            const input = document.getElementById(`reply-${msg.id}`);
                                            if (input && input.value) {
                                              replyToMessage(msg.id, input.value);
                                              input.value = '';
                                            }
                                          }
                                        }}
                                      />
                                      <Button
                                        size="sm"
                                        className="bg-swave-primary hover:bg-swave-primary-glow"
                                        onClick={async () => {
                                          const input = document.getElementById(`reply-${msg.id}`);
                                          if (input && input.value) {
                                            await replyToMessage(msg.id, input.value);
                                            input.value = '';
                                          }
                                        }}
                                      >
                                        <Send className="w-4 h-4" />
                                      </Button>
                                    </div>
                                  )}
                                </div>
                                
                                {/* Category & Date Footer */}
                                <div className="flex items-center justify-between text-xs text-swave-text-muted mt-3 pt-2 border-t border-swave-border/50">
                                  <span>{new Date(msg.created_at).toLocaleDateString()}</span>
                                  {msg.category && <Badge variant="outline" className="text-xs">{msg.category}</Badge>}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="text-center py-12">
                          <Inbox className="w-12 h-12 mx-auto mb-4 text-swave-text-muted opacity-50" />
                          <p className="text-swave-text-muted">No messages yet</p>
                          <p className="text-sm text-swave-text-muted mt-1">Client support requests will appear here</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* WhatsApp Sub-tab */}
              {clientDetailTab === 'whatsapp' && (
                <WhatsAppPanel />
              )}

              {/* Templates Sub-tab */}
              {clientDetailTab === 'templates' && (
                <div className="space-y-4">
                  {/* Header */}
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-outfit text-lg font-semibold">Message Templates</h3>
                      <p className="text-sm text-swave-text-muted">Reusable templates for WhatsApp and emails</p>
                    </div>
                    <Button 
                      onClick={() => {
                        setEditingTemplate(null);
                        setNewTemplate({ name: '', category: 'welcome', content: '' });
                        setShowTemplateModal(true);
                      }}
                      className="bg-swave-primary hover:bg-swave-primary-glow"
                      data-testid="create-template-btn"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Create Template
                    </Button>
                  </div>

                  {/* Category Filters */}
                  <div className="flex flex-wrap gap-2">
                    {['all', 'welcome', 'follow_up', 'reminder', 'promotion', 'custom'].map((cat) => (
                      <Button
                        key={cat}
                        variant={filterStatus === cat ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setFilterStatus(cat)}
                        className={filterStatus === cat ? 'bg-swave-primary' : 'border-swave-border'}
                      >
                        {cat === 'all' ? 'All' : cat.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </Button>
                    ))}
                  </div>

                  {/* Templates Grid */}
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {templates
                      .filter(t => filterStatus === 'all' || t.category === filterStatus)
                      .map((template) => (
                      <Card key={template.id} className="bg-swave-surface border-swave-border hover:border-swave-primary/50 transition-colors">
                        <CardHeader className="pb-2">
                          <div className="flex items-start justify-between">
                            <div>
                              <CardTitle className="font-outfit text-sm">{template.name}</CardTitle>
                              <Badge variant="outline" className="mt-1 text-xs capitalize">
                                {template.category.replace('_', ' ')}
                              </Badge>
                            </div>
                            <div className="flex gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setEditingTemplate(template);
                                  setNewTemplate({
                                    name: template.name,
                                    category: template.category,
                                    content: template.content
                                  });
                                  setShowTemplateModal(true);
                                }}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={async () => {
                                  if (window.confirm('Delete this template?')) {
                                    try {
                                      await axios.delete(`${API_URL}/admin/templates/${template.id}`);
                                      setTemplates(prev => prev.filter(t => t.id !== template.id));
                                      toast.success('Template deleted');
                                    } catch (e) {
                                      toast.error('Failed to delete template');
                                    }
                                  }
                                }}
                              >
                                <Trash2 className="w-4 h-4 text-red-500" />
                              </Button>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm text-swave-text-muted line-clamp-3 mb-3">
                            {template.content}
                          </p>
                          {template.variables?.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {template.variables.map((v, i) => (
                                <span key={i} className="text-xs bg-swave-primary/10 text-swave-primary px-2 py-0.5 rounded">
                                  {`{{${v}}}`}
                                </span>
                              ))}
                            </div>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full mt-3 border-swave-border"
                            onClick={() => {
                              navigator.clipboard.writeText(template.content);
                              toast.success('Template copied to clipboard');
                            }}
                          >
                            <Copy className="w-4 h-4 mr-2" />
                            Copy Template
                          </Button>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  {templates.length === 0 && (
                    <Card className="bg-swave-surface border-swave-border">
                      <CardContent className="py-12 text-center">
                        <Copy className="w-12 h-12 mx-auto mb-4 text-swave-text-muted opacity-50" />
                        <h3 className="font-semibold mb-2">No Templates Yet</h3>
                        <p className="text-sm text-swave-text-muted mb-4">Create reusable message templates for WhatsApp and emails</p>
                        <Button onClick={() => setShowTemplateModal(true)} className="bg-swave-primary">
                          <Plus className="w-4 h-4 mr-2" />
                          Create Your First Template
                        </Button>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ============== REVIEWS TAB ============== */}
          {activeTab === 'reviews' && (
            <div className="space-y-6">
              {/* Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <Card className="bg-swave-surface border-swave-border">
                  <CardContent className="p-4 text-center">
                    <p className="text-2xl font-bold text-amber-500">{reviews.length}</p>
                    <p className="text-xs text-swave-text-muted">Total Reviews</p>
                  </CardContent>
                </Card>
                <Card className="bg-swave-surface border-swave-border">
                  <CardContent className="p-4 text-center">
                    <p className="text-2xl font-bold text-green-500">{featuredReviewsCount}</p>
                    <p className="text-xs text-swave-text-muted">Featured (max 5)</p>
                  </CardContent>
                </Card>
                <Card className="bg-swave-surface border-swave-border">
                  <CardContent className="p-4 text-center">
                    <p className="text-2xl font-bold text-yellow-400">
                      {reviews.length > 0 ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1) : '0'}
                    </p>
                    <p className="text-xs text-swave-text-muted">Avg Rating</p>
                  </CardContent>
                </Card>
                <Card className="bg-swave-surface border-swave-border">
                  <CardContent className="p-4 text-center">
                    <p className="text-2xl font-bold text-swave-primary">{5 - featuredReviewsCount}</p>
                    <p className="text-xs text-swave-text-muted">Slots Available</p>
                  </CardContent>
                </Card>
              </div>

              {/* Add New Review */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit text-base flex items-center gap-2">
                    <Plus className="w-5 h-5 text-amber-500" />
                    Add New Review
                  </CardTitle>
                  <CardDescription>Create client testimonials to display on homepage</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs">Author Name *</Label>
                      <Input 
                        value={newReview.author_name}
                        onChange={(e) => setNewReview(prev => ({ ...prev, author_name: e.target.value }))}
                        placeholder="John Doe"
                        className="bg-swave-bg border-swave-border mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Business Name</Label>
                      <Input 
                        value={newReview.business_name}
                        onChange={(e) => setNewReview(prev => ({ ...prev, business_name: e.target.value }))}
                        placeholder="Ace Fitness Studio"
                        className="bg-swave-bg border-swave-border mt-1"
                      />
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-3 gap-4">
                    <div>
                      <Label className="text-xs">Rating</Label>
                      <div className="flex items-center gap-1 mt-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            onClick={() => setNewReview(prev => ({ ...prev, rating: star }))}
                            className="focus:outline-none"
                          >
                            <Star className={`w-6 h-6 ${star <= newReview.rating ? 'text-yellow-400 fill-yellow-400' : 'text-swave-border'}`} />
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <Label className="text-xs">Client Tier</Label>
                      <Select 
                        value={newReview.tier || 'none'}
                        onValueChange={(v) => setNewReview(prev => ({ ...prev, tier: v === 'none' ? '' : v }))}
                      >
                        <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                          <SelectValue placeholder="Select tier" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">None</SelectItem>
                          <SelectItem value="starter">Starter</SelectItem>
                          <SelectItem value="growth">Growth</SelectItem>
                          <SelectItem value="scale">Scale</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">Author Image URL</Label>
                      <Input 
                        value={newReview.author_image_url}
                        onChange={(e) => setNewReview(prev => ({ ...prev, author_image_url: e.target.value }))}
                        placeholder="https://..."
                        className="bg-swave-bg border-swave-border mt-1"
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs">Review Text *</Label>
                    <Textarea 
                      value={newReview.review_text}
                      onChange={(e) => setNewReview(prev => ({ ...prev, review_text: e.target.value }))}
                      placeholder="Share the client's experience with SWAVE..."
                      className="bg-swave-bg border-swave-border mt-1"
                      rows={3}
                    />
                  </div>
                  <Button onClick={createReview} className="bg-amber-600 hover:bg-amber-700">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Review
                  </Button>
                </CardContent>
              </Card>

              {/* Reviews List */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit text-base">All Reviews</CardTitle>
                  <CardDescription>Select which reviews appear on homepage (max 5)</CardDescription>
                </CardHeader>
                <CardContent>
                  {reviews.length > 0 ? (
                    <div className="space-y-4">
                      {/* Featured Reviews */}
                      {reviews.filter(r => r.featured).length > 0 && (
                        <div className="mb-6">
                          <p className="text-sm font-medium text-green-500 mb-3 flex items-center gap-2">
                            <Eye className="w-4 h-4" />
                            Showing on Homepage ({reviews.filter(r => r.featured).length}/5)
                          </p>
                          <div className="space-y-3">
                            {reviews.filter(r => r.featured).sort((a, b) => (a.display_order || 999) - (b.display_order || 999)).map((review) => (
                              <div key={review.id} className="p-4 bg-green-500/5 border border-green-500/20 rounded-lg">
                                <div className="flex items-start justify-between gap-4">
                                  <div className="flex items-start gap-3 flex-1">
                                    {review.author_image_url ? (
                                      <img src={review.author_image_url} alt={review.author_name} className="w-10 h-10 rounded-full object-cover" />
                                    ) : (
                                      <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center">
                                        <span className="font-bold text-amber-500">{review.author_name.charAt(0)}</span>
                                      </div>
                                    )}
                                    <div className="flex-1">
                                      <div className="flex items-center gap-2 mb-1">
                                        <span className="font-semibold text-sm">{review.author_name}</span>
                                        {review.business_name && <span className="text-xs text-swave-text-muted">• {review.business_name}</span>}
                                        {review.tier && (
                                          <span className={`text-xs px-2 py-0.5 rounded ${tierConfig[review.tier]?.bg} ${tierConfig[review.tier]?.color}`}>
                                            {tierConfig[review.tier]?.label}
                                          </span>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-0.5 mb-2">
                                        {[...Array(5)].map((_, i) => (
                                          <Star key={i} className={`w-3.5 h-3.5 ${i < review.rating ? 'text-yellow-400 fill-yellow-400' : 'text-swave-border'}`} />
                                        ))}
                                      </div>
                                      <p className="text-sm text-swave-text-muted line-clamp-2">&quot;{review.review_text}&quot;</p>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Button 
                                      variant="ghost" 
                                      size="sm" 
                                      onClick={() => toggleFeatured(review.id, review.featured)}
                                      className="text-green-500 hover:text-green-400"
                                    >
                                      <Eye className="w-4 h-4" />
                                    </Button>
                                    <Button variant="ghost" size="sm" onClick={() => deleteReview(review.id)} className="text-red-500 hover:text-red-400">
                                      <Trash2 className="w-4 h-4" />
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Hidden Reviews */}
                      {reviews.filter(r => !r.featured).length > 0 && (
                        <div>
                          <p className="text-sm font-medium text-swave-text-muted mb-3 flex items-center gap-2">
                            <XCircle className="w-4 h-4" />
                            Hidden ({reviews.filter(r => !r.featured).length})
                          </p>
                          <div className="space-y-3">
                            {reviews.filter(r => !r.featured).map((review) => (
                              <div key={review.id} className="p-4 bg-swave-bg rounded-lg opacity-70 hover:opacity-100 transition-opacity">
                                <div className="flex items-start justify-between gap-4">
                                  <div className="flex items-start gap-3 flex-1">
                                    {review.author_image_url ? (
                                      <img src={review.author_image_url} alt={review.author_name} className="w-10 h-10 rounded-full object-cover" />
                                    ) : (
                                      <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center">
                                        <span className="font-bold text-amber-500">{review.author_name.charAt(0)}</span>
                                      </div>
                                    )}
                                    <div className="flex-1">
                                      <div className="flex items-center gap-2 mb-1">
                                        <span className="font-semibold text-sm">{review.author_name}</span>
                                        {review.business_name && <span className="text-xs text-swave-text-muted">• {review.business_name}</span>}
                                        {review.tier && (
                                          <span className={`text-xs px-2 py-0.5 rounded ${tierConfig[review.tier]?.bg} ${tierConfig[review.tier]?.color}`}>
                                            {tierConfig[review.tier]?.label}
                                          </span>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-0.5 mb-2">
                                        {[...Array(5)].map((_, i) => (
                                          <Star key={i} className={`w-3.5 h-3.5 ${i < review.rating ? 'text-yellow-400 fill-yellow-400' : 'text-swave-border'}`} />
                                        ))}
                                      </div>
                                      <p className="text-sm text-swave-text-muted line-clamp-2">&quot;{review.review_text}&quot;</p>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Button 
                                      variant="ghost" 
                                      size="sm" 
                                      onClick={() => toggleFeatured(review.id, review.featured)}
                                      className="text-swave-text-muted hover:text-green-500"
                                      disabled={featuredReviewsCount >= 5}
                                    >
                                      <Eye className="w-4 h-4" />
                                    </Button>
                                    <Button variant="ghost" size="sm" onClick={() => deleteReview(review.id)} className="text-red-500 hover:text-red-400">
                                      <Trash2 className="w-4 h-4" />
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Star className="w-12 h-12 text-amber-500/30 mx-auto mb-3" />
                      <p className="text-swave-text-muted">No reviews yet. Add your first review above!</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* ============== ANALYTICS TAB ============== */}
          {activeTab === 'analytics' && (
            <AnalyticsDashboard 
              leads={leads} 
              quizResults={quizResults} 
              clients={clients}
              stats={stats}
              tierConfig={tierConfig}
            />
          )}

          {/* ============== REVENUE INTELLIGENCE TAB ============== */}
          {activeTab === 'revenue' && (
            <div className="space-y-6">
              {loadingRevenue ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-swave-secondary" />
                </div>
              ) : revenueData ? (
                <>
                  {/* Revenue Overview Cards */}
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <Card className="bg-gradient-to-br from-green-500/20 to-emerald-500/10 border-green-500/30">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm text-swave-text-muted">Monthly Revenue</span>
                          <DollarSign className="w-5 h-5 text-green-500" />
                        </div>
                        <p className="text-2xl font-bold">EC${revenueData.recurring_revenue?.mrr?.toLocaleString() || 0}</p>
                        <p className={`text-xs mt-1 ${revenueData.current_period?.growth_percent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                          {revenueData.current_period?.growth_percent >= 0 ? '↑' : '↓'} {Math.abs(revenueData.current_period?.growth_percent || 0)}% vs last month
                        </p>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-gradient-to-br from-blue-500/20 to-cyan-500/10 border-blue-500/30">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm text-swave-text-muted">Annual Revenue</span>
                          <TrendingUp className="w-5 h-5 text-blue-500" />
                        </div>
                        <p className="text-2xl font-bold">EC${revenueData.recurring_revenue?.arr?.toLocaleString() || 0}</p>
                        <p className="text-xs mt-1 text-swave-text-muted">Projected annual</p>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-gradient-to-br from-purple-500/20 to-pink-500/10 border-purple-500/30">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm text-swave-text-muted">Avg Per Client</span>
                          <Users className="w-5 h-5 text-purple-500" />
                        </div>
                        <p className="text-2xl font-bold">EC${revenueData.recurring_revenue?.arpc?.toLocaleString() || 0}</p>
                        <p className="text-xs mt-1 text-swave-text-muted">{revenueData.total_clients || 0} active clients</p>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-gradient-to-br from-yellow-500/20 to-orange-500/10 border-yellow-500/30">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm text-swave-text-muted">Outstanding</span>
                          <AlertTriangle className="w-5 h-5 text-yellow-500" />
                        </div>
                        <p className="text-2xl font-bold">EC${revenueData.outstanding?.total?.toLocaleString() || 0}</p>
                        <p className="text-xs mt-1 text-red-400">
                          EC${revenueData.outstanding?.overdue?.toLocaleString() || 0} overdue
                        </p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Revenue by Tier */}
                  <div className="grid lg:grid-cols-2 gap-6">
                    <Card className="bg-swave-surface border-swave-border">
                      <CardHeader>
                        <CardTitle className="font-outfit text-base flex items-center gap-2">
                          <BarChart3 className="w-5 h-5 text-swave-secondary" />
                          Revenue by Tier
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {Object.entries(revenueData.clients_by_tier || {}).map(([tier, data]) => {
                            const tc = tierConfig[tier] || { color: 'text-gray-400', bg: 'bg-gray-500/10', label: tier };
                            const totalMRR = revenueData.recurring_revenue?.mrr || 1;
                            const percent = ((data.monthly_revenue || 0) / totalMRR) * 100;
                            return (
                              <div key={tier} className="space-y-2">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <span className={`text-sm font-medium ${tc.color}`}>{tc.label}</span>
                                    <span className="text-xs text-swave-text-muted">({data.count} clients)</span>
                                  </div>
                                  <span className="font-medium">EC${data.monthly_revenue?.toLocaleString()}/mo</span>
                                </div>
                                <div className="h-2 bg-swave-bg rounded-full overflow-hidden">
                                  <div 
                                    className={`h-full rounded-full ${tier === 'starter' ? 'bg-blue-500' : tier === 'growth' ? 'bg-purple-500' : 'bg-orange-500'}`}
                                    style={{ width: `${Math.min(100, percent)}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Monthly Trend */}
                    <Card className="bg-swave-surface border-swave-border">
                      <CardHeader>
                        <CardTitle className="font-outfit text-base flex items-center gap-2">
                          <TrendingUp className="w-5 h-5 text-green-500" />
                          Revenue Trend
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-end justify-between h-40 gap-2">
                          {revenueData.monthly_trend?.map((month, i) => {
                            const maxRevenue = Math.max(...revenueData.monthly_trend.map(m => m.revenue || 0), 1);
                            const height = ((month.revenue || 0) / maxRevenue) * 100;
                            return (
                              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                                <div className="flex-1 w-full flex items-end">
                                  <div 
                                    className="w-full bg-gradient-to-t from-swave-secondary to-swave-primary rounded-t"
                                    style={{ height: `${Math.max(5, height)}%` }}
                                  />
                                </div>
                                <span className="text-xs text-swave-text-muted">{month.month_short}</span>
                                <span className="text-xs font-medium">EC${(month.revenue / 1000).toFixed(1)}k</span>
                              </div>
                            );
                          })}
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Risk & Opportunities */}
                  <div className="grid lg:grid-cols-2 gap-6">
                    {/* Churn Risk */}
                    <Card className="bg-swave-surface border-swave-border">
                      <CardHeader>
                        <CardTitle className="font-outfit text-base flex items-center gap-2">
                          <AlertTriangle className="w-5 h-5 text-red-500" />
                          Revenue at Risk
                        </CardTitle>
                        <CardDescription>Monthly revenue from at-risk clients</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center gap-4 p-4 bg-red-500/10 rounded-lg border border-red-500/20">
                          <div className="text-center flex-1">
                            <p className="text-3xl font-bold text-red-400">
                              EC${revenueData.risk_analysis?.at_risk_mrr?.toLocaleString() || 0}
                            </p>
                            <p className="text-sm text-swave-text-muted">At-risk MRR</p>
                          </div>
                          <div className="h-12 w-px bg-swave-border" />
                          <div className="text-center flex-1">
                            <p className="text-3xl font-bold text-red-400">
                              {revenueData.risk_analysis?.at_risk_percent || 0}%
                            </p>
                            <p className="text-sm text-swave-text-muted">of total MRR</p>
                          </div>
                        </div>
                        <Button 
                          variant="outline" 
                          className="w-full mt-4 border-swave-border"
                          onClick={() => setActiveTab('clients')}
                        >
                          View At-Risk Clients
                        </Button>
                      </CardContent>
                    </Card>

                    {/* Upsell Opportunities */}
                    <Card className="bg-swave-surface border-swave-border">
                      <CardHeader>
                        <CardTitle className="font-outfit text-base flex items-center gap-2">
                          <Zap className="w-5 h-5 text-swave-secondary" />
                          Upsell Opportunities
                        </CardTitle>
                        <CardDescription>Clients ready for tier upgrade</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center gap-4 p-4 bg-swave-secondary/10 rounded-lg border border-swave-secondary/20 mb-4">
                          <div className="text-center flex-1">
                            <p className="text-3xl font-bold text-swave-secondary">
                              {upsellOpportunities?.count || 0}
                            </p>
                            <p className="text-sm text-swave-text-muted">Ready clients</p>
                          </div>
                          <div className="h-12 w-px bg-swave-border" />
                          <div className="text-center flex-1">
                            <p className="text-3xl font-bold text-swave-secondary">
                              +EC${upsellOpportunities?.total_potential_monthly_increase?.toLocaleString() || 0}
                            </p>
                            <p className="text-sm text-swave-text-muted">Potential MRR</p>
                          </div>
                        </div>
                        
                        {upsellOpportunities?.opportunities?.slice(0, 3).map((opp, i) => (
                          <div key={i} className="flex items-center justify-between py-2 border-b border-swave-border last:border-0">
                            <div>
                              <p className="font-medium text-sm">{opp.client_name}</p>
                              <p className="text-xs text-swave-text-muted">
                                {opp.current_tier} → {opp.suggested_tier}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-medium text-green-400">+EC${opp.price_increase}/mo</p>
                              <p className="text-xs text-swave-text-muted">Score: {opp.upsell_score}</p>
                            </div>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  </div>

                  {/* Forecasts */}
                  <Card className="bg-gradient-to-r from-swave-secondary/10 to-orange-500/10 border-swave-secondary/30">
                    <CardHeader>
                      <CardTitle className="font-outfit text-base flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-swave-secondary" />
                        Revenue Forecast
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid sm:grid-cols-2 gap-6">
                        <div className="text-center p-4 bg-swave-bg rounded-lg">
                          <p className="text-sm text-swave-text-muted mb-1">Next Month Projected</p>
                          <p className="text-3xl font-bold">
                            EC${Math.round(revenueData.forecasts?.next_month_projected || 0).toLocaleString()}
                          </p>
                          <p className="text-xs text-green-400 mt-1">
                            Assumes 30% upsell conversion
                          </p>
                        </div>
                        <div className="text-center p-4 bg-swave-bg rounded-lg">
                          <p className="text-sm text-swave-text-muted mb-1">Next Quarter Projected</p>
                          <p className="text-3xl font-bold">
                            EC${Math.round(revenueData.forecasts?.next_quarter_projected || 0).toLocaleString()}
                          </p>
                          <p className="text-xs text-green-400 mt-1">
                            Assumes 50% upsell conversion
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Billing Intelligence Section */}
                  <div className="border-t border-swave-border pt-6">
                    <h3 className="font-outfit text-lg font-semibold mb-4 flex items-center gap-2">
                      <FileText className="w-5 h-5 text-swave-secondary" />
                      Billing Intelligence
                    </h3>
                    
                    <div className="grid md:grid-cols-3 gap-4 mb-6">
                      {/* Auto-Invoice Button */}
                      <Card className="bg-swave-surface border-swave-border">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-3 mb-3">
                            <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
                              <Zap className="w-5 h-5 text-green-500" />
                            </div>
                            <div>
                              <p className="font-medium text-sm">Auto-Invoice</p>
                              <p className="text-xs text-swave-text-muted">Generate monthly invoices</p>
                            </div>
                          </div>
                          <Button 
                            onClick={handleAutoInvoice}
                            disabled={generatingInvoices}
                            className="w-full bg-green-500 hover:bg-green-600"
                            size="sm"
                            data-testid="auto-invoice-btn"
                          >
                            {generatingInvoices ? (
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : (
                              <FileText className="w-4 h-4 mr-2" />
                            )}
                            {generatingInvoices ? 'Generating...' : 'Generate All Invoices'}
                          </Button>
                        </CardContent>
                      </Card>

                      {/* Reconciliation Button */}
                      <Card className="bg-swave-surface border-swave-border">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-3 mb-3">
                            <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                              <RefreshCw className="w-5 h-5 text-blue-500" />
                            </div>
                            <div>
                              <p className="font-medium text-sm">Reconciliation</p>
                              <p className="text-xs text-swave-text-muted">Expected vs actual billing</p>
                            </div>
                          </div>
                          <Button 
                            onClick={loadReconciliation}
                            disabled={loadingReconciliation}
                            variant="outline"
                            className="w-full border-blue-500/30 text-blue-400 hover:bg-blue-500/10"
                            size="sm"
                            data-testid="reconciliation-btn"
                          >
                            {loadingReconciliation ? (
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : (
                              <BarChart3 className="w-4 h-4 mr-2" />
                            )}
                            View Report
                          </Button>
                        </CardContent>
                      </Card>

                      {/* Under-billed Button */}
                      <Card className="bg-swave-surface border-swave-border">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-3 mb-3">
                            <div className="w-10 h-10 rounded-lg bg-orange-500/20 flex items-center justify-center">
                              <AlertTriangle className="w-5 h-5 text-orange-500" />
                            </div>
                            <div>
                              <p className="font-medium text-sm">Under-billed</p>
                              <p className="text-xs text-swave-text-muted">Missing invoice detection</p>
                            </div>
                          </div>
                          <Button 
                            onClick={loadUnderBilled}
                            disabled={loadingUnderBilled}
                            variant="outline"
                            className="w-full border-orange-500/30 text-orange-400 hover:bg-orange-500/10"
                            size="sm"
                            data-testid="under-billed-btn"
                          >
                            {loadingUnderBilled ? (
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : (
                              <Search className="w-4 h-4 mr-2" />
                            )}
                            Find Issues
                          </Button>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Auto-Invoice Results */}
                    {autoInvoiceResults && (
                      <Card className="bg-swave-surface border-green-500/30 mb-6">
                        <CardHeader className="pb-2">
                          <CardTitle className="font-outfit text-base flex items-center gap-2">
                            <CheckCircle className="w-5 h-5 text-green-500" />
                            Auto-Invoice Results
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="grid sm:grid-cols-4 gap-4 mb-4">
                            <div className="text-center p-3 bg-green-500/10 rounded-lg">
                              <p className="text-2xl font-bold text-green-400">{autoInvoiceResults.summary?.invoices_generated || 0}</p>
                              <p className="text-xs text-swave-text-muted">Invoices Created</p>
                            </div>
                            <div className="text-center p-3 bg-blue-500/10 rounded-lg">
                              <p className="text-2xl font-bold text-blue-400">EC${autoInvoiceResults.summary?.total_amount?.toLocaleString() || 0}</p>
                              <p className="text-xs text-swave-text-muted">Total Amount</p>
                            </div>
                            <div className="text-center p-3 bg-yellow-500/10 rounded-lg">
                              <p className="text-2xl font-bold text-yellow-400">{autoInvoiceResults.summary?.clients_skipped || 0}</p>
                              <p className="text-xs text-swave-text-muted">Already Invoiced</p>
                            </div>
                            <div className="text-center p-3 bg-red-500/10 rounded-lg">
                              <p className="text-2xl font-bold text-red-400">{autoInvoiceResults.summary?.errors || 0}</p>
                              <p className="text-xs text-swave-text-muted">Errors</p>
                            </div>
                          </div>
                          {autoInvoiceResults.generated?.length > 0 && (
                            <div className="space-y-2 max-h-48 overflow-y-auto">
                              {autoInvoiceResults.generated.map((inv, i) => (
                                <div key={i} className="flex items-center justify-between p-2 bg-swave-bg rounded-lg text-sm">
                                  <div>
                                    <p className="font-medium">{inv.client_name}</p>
                                    <p className="text-xs text-swave-text-muted">{inv.invoice_number}</p>
                                  </div>
                                  <p className="font-medium text-green-400">EC${inv.amount}</p>
                                </div>
                              ))}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    )}

                    {/* Reconciliation Report */}
                    {reconciliationData && (
                      <Card className="bg-swave-surface border-blue-500/30 mb-6">
                        <CardHeader className="pb-2">
                          <CardTitle className="font-outfit text-base flex items-center gap-2">
                            <RefreshCw className="w-5 h-5 text-blue-500" />
                            Reconciliation Report - {reconciliationData.period?.month}
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="grid sm:grid-cols-4 gap-4 mb-4">
                            <div className="text-center p-3 bg-swave-bg rounded-lg">
                              <p className="text-2xl font-bold">EC${reconciliationData.summary?.total_expected?.toLocaleString() || 0}</p>
                              <p className="text-xs text-swave-text-muted">Expected</p>
                            </div>
                            <div className="text-center p-3 bg-swave-bg rounded-lg">
                              <p className="text-2xl font-bold">EC${reconciliationData.summary?.total_invoiced?.toLocaleString() || 0}</p>
                              <p className="text-xs text-swave-text-muted">Invoiced</p>
                            </div>
                            <div className="text-center p-3 bg-swave-bg rounded-lg">
                              <p className="text-2xl font-bold text-green-400">EC${reconciliationData.summary?.total_paid?.toLocaleString() || 0}</p>
                              <p className="text-xs text-swave-text-muted">Paid</p>
                            </div>
                            <div className="text-center p-3 bg-swave-bg rounded-lg">
                              <p className={`text-2xl font-bold ${reconciliationData.summary?.net_discrepancy < 0 ? 'text-red-400' : 'text-green-400'}`}>
                                EC${Math.abs(reconciliationData.summary?.net_discrepancy || 0).toLocaleString()}
                              </p>
                              <p className="text-xs text-swave-text-muted">
                                {reconciliationData.summary?.net_discrepancy < 0 ? 'Under-billed' : 'Over-billed'}
                              </p>
                            </div>
                          </div>
                          {reconciliationData.summary?.under_billed_clients > 0 && (
                            <div className="p-3 bg-red-500/10 rounded-lg border border-red-500/20">
                              <p className="text-sm text-red-400">
                                ⚠️ {reconciliationData.summary.under_billed_clients} client(s) under-billed • 
                                Collection Rate: {reconciliationData.summary.collection_rate}%
                              </p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    )}

                    {/* Under-billed Report */}
                    {underBilledData && (
                      <Card className="bg-swave-surface border-orange-500/30">
                        <CardHeader className="pb-2">
                          <CardTitle className="font-outfit text-base flex items-center gap-2">
                            <AlertTriangle className="w-5 h-5 text-orange-500" />
                            Under-billed Services ({underBilledData.summary?.clients_affected || 0} clients)
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          {underBilledData.summary?.total_under_billed > 0 ? (
                            <>
                              <div className="p-4 bg-orange-500/10 rounded-lg border border-orange-500/20 mb-4">
                                <p className="text-3xl font-bold text-orange-400 text-center">
                                  EC${underBilledData.summary.total_under_billed.toLocaleString()}
                                </p>
                                <p className="text-sm text-swave-text-muted text-center">Total unbilled revenue</p>
                              </div>
                              <div className="space-y-3 max-h-64 overflow-y-auto">
                                {underBilledData.clients?.map((client, i) => (
                                  <div key={i} className="p-3 bg-swave-bg rounded-lg">
                                    <div className="flex items-center justify-between mb-2">
                                      <p className="font-medium">{client.client_name}</p>
                                      <p className="font-bold text-orange-400">EC${client.under_billed_amount}</p>
                                    </div>
                                    <div className="space-y-1">
                                      {client.issues?.map((issue, j) => (
                                        <div key={j} className="flex items-center gap-2 text-xs">
                                          <span className={`w-2 h-2 rounded-full ${
                                            issue.type === 'no_monthly_invoice' ? 'bg-red-500' :
                                            issue.type === 'unbilled_extra_content' ? 'bg-yellow-500' : 'bg-orange-500'
                                          }`} />
                                          <span className="text-swave-text-muted">{issue.description}</span>
                                        </div>
                                      ))}
                                    </div>
                                    <Button 
                                      size="sm" 
                                      className="mt-2 bg-orange-500 hover:bg-orange-600"
                                      onClick={() => handleInvoiceClient(client.client_id)}
                                    >
                                      <FileText className="w-3 h-3 mr-1" />
                                      Generate Invoice
                                    </Button>
                                  </div>
                                ))}
                              </div>
                            </>
                          ) : (
                            <div className="text-center py-8 text-swave-text-muted">
                              <CheckCircle className="w-12 h-12 mx-auto mb-2 text-green-500 opacity-50" />
                              <p>All services properly billed!</p>
                              <p className="text-sm">No under-billed clients detected</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    )}

                    {/* Scheduled Auto-Invoicing */}
                    <Card className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 border-purple-500/30">
                      <CardHeader className="pb-2">
                        <CardTitle className="font-outfit text-base flex items-center gap-2">
                          <Calendar className="w-5 h-5 text-purple-500" />
                          Scheduled Auto-Invoicing
                        </CardTitle>
                        <CardDescription>
                          Automatically generate monthly invoices on a specific day
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        {loadingSchedule ? (
                          <div className="flex items-center justify-center py-4">
                            <Loader2 className="w-6 h-6 animate-spin text-purple-500" />
                          </div>
                        ) : scheduleStatus ? (
                          <div className="space-y-4">
                            {/* Status Toggle */}
                            <div className="flex items-center justify-between p-4 bg-swave-bg rounded-lg">
                              <div className="flex items-center gap-3">
                                <div className={`w-3 h-3 rounded-full ${scheduleStatus.enabled ? 'bg-green-500 animate-pulse' : 'bg-gray-500'}`} />
                                <div>
                                  <p className="font-medium">
                                    {scheduleStatus.enabled ? 'Auto-Invoicing Active' : 'Auto-Invoicing Disabled'}
                                  </p>
                                  <p className="text-xs text-swave-text-muted">
                                    {scheduleStatus.enabled 
                                      ? `Runs on day ${scheduleStatus.invoice_day} of each month`
                                      : 'Enable to auto-generate monthly invoices'}
                                  </p>
                                </div>
                              </div>
                              <Button
                                onClick={() => handleToggleSchedule(!scheduleStatus.enabled)}
                                disabled={savingSchedule}
                                variant={scheduleStatus.enabled ? "outline" : "default"}
                                size="sm"
                                className={scheduleStatus.enabled ? "border-red-500/30 text-red-400 hover:bg-red-500/10" : "bg-green-500 hover:bg-green-600"}
                              >
                                {savingSchedule ? <Loader2 className="w-4 h-4 animate-spin" /> : scheduleStatus.enabled ? 'Disable' : 'Enable'}
                              </Button>
                            </div>

                            {/* Invoice Day Selector */}
                            <div className="flex items-center gap-4 p-4 bg-swave-bg rounded-lg">
                              <div className="flex-1">
                                <p className="font-medium text-sm">Invoice Day</p>
                                <p className="text-xs text-swave-text-muted">Day of month to generate invoices</p>
                              </div>
                              <Select 
                                value={String(scheduleStatus.invoice_day)} 
                                onValueChange={(val) => handleUpdateInvoiceDay(parseInt(val))}
                                disabled={savingSchedule}
                              >
                                <SelectTrigger className="w-24 bg-swave-surface border-swave-border">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {[1, 5, 10, 15, 20, 25, 28].map(d => (
                                    <SelectItem key={d} value={String(d)}>{d}{d === 1 ? 'st' : d === 2 ? 'nd' : d === 3 ? 'rd' : 'th'}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>

                            {/* Next Run Info */}
                            {scheduleStatus.enabled && (
                              <div className="p-3 bg-purple-500/10 rounded-lg border border-purple-500/20">
                                <p className="text-sm">
                                  <span className="text-purple-400">Next scheduled run:</span>{' '}
                                  <span className="font-medium">
                                    {new Date(scheduleStatus.next_scheduled_run).toLocaleDateString('en-US', {
                                      weekday: 'long',
                                      year: 'numeric',
                                      month: 'long',
                                      day: 'numeric'
                                    })}
                                  </span>
                                </p>
                              </div>
                            )}

                            {/* Recent Runs */}
                            {scheduleStatus.recent_runs?.length > 0 && (
                              <div className="space-y-2">
                                <p className="text-sm font-medium text-swave-text-muted">Recent Runs</p>
                                <div className="space-y-2 max-h-32 overflow-y-auto">
                                  {scheduleStatus.recent_runs.slice(0, 5).map((run, i) => (
                                    <div key={i} className="flex items-center justify-between p-2 bg-swave-bg rounded text-xs">
                                      <span>{new Date(run.run_date).toLocaleDateString()}</span>
                                      <span className="text-green-400">{run.invoices_generated} invoices • EC${run.total_amount}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="text-center py-4">
                            <Button onClick={loadScheduleStatus} variant="outline" size="sm">
                              Load Schedule Status
                            </Button>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                </>
              ) : (
                <div className="text-center py-12 text-swave-text-muted">
                  <BarChart3 className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>Unable to load revenue data</p>
                  <Button onClick={loadRevenueData} variant="outline" className="mt-4">
                    Retry
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* ============== INVOICES TAB ============== */}
          {activeTab === 'invoices' && (
            <div className="space-y-6">
              {/* Create Invoice */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit text-base flex items-center gap-2">
                    <Plus className="w-5 h-5 text-green-500" />
                    Create Invoice
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <Label className="text-xs">Client *</Label>
                      <Select onValueChange={(value) => setNewInvoice({...newInvoice, client_id: value})}>
                        <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                          <SelectValue placeholder="Select client" />
                        </SelectTrigger>
                        <SelectContent>
                          {clients.map(c => (
                            <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">Type</Label>
                      <Select onValueChange={(value) => setNewInvoice({...newInvoice, type: value})} defaultValue="monthly">
                        <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="onboarding">Onboarding Fee</SelectItem>
                          <SelectItem value="build_deposit">Build Deposit</SelectItem>
                          <SelectItem value="monthly">Monthly Plan</SelectItem>
                          <SelectItem value="addon">Add-on</SelectItem>
                          <SelectItem value="campaign">One-off Campaign</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">Amount (EC$) *</Label>
                      <Input 
                        type="number"
                        value={newInvoice.amount}
                        onChange={(e) => setNewInvoice({...newInvoice, amount: e.target.value})}
                        className="bg-swave-bg border-swave-border mt-1"
                        placeholder="0.00"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Due Date</Label>
                      <div className="mt-1">
                        <DatePicker
                          date={newInvoice.due_date ? new Date(newInvoice.due_date) : undefined}
                          onDateChange={(date) => setNewInvoice({...newInvoice, due_date: date ? date.toISOString().split('T')[0] : ''})}
                          placeholder="Select due date"
                          minDate={new Date()}
                        />
                      </div>
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs">Description</Label>
                    <Input 
                      value={newInvoice.description}
                      onChange={(e) => setNewInvoice({...newInvoice, description: e.target.value})}
                      className="bg-swave-bg border-swave-border mt-1"
                      placeholder="Invoice description"
                    />
                  </div>
                  <Button onClick={createInvoice} className="bg-green-600 hover:bg-green-700">
                    <Send className="w-4 h-4 mr-2" />
                    Create & Send Invoice
                  </Button>
                </CardContent>
              </Card>

              {/* Payment Methods Info */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit text-base">Payment Methods</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid sm:grid-cols-3 gap-4">
                    <div className="p-4 bg-swave-bg rounded-lg flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                        <CreditCard className="w-5 h-5 text-blue-500" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">Stripe</p>
                        <p className="text-xs text-green-500">Connected</p>
                      </div>
                    </div>
                    <div className="p-4 bg-swave-bg rounded-lg flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-blue-600/10 flex items-center justify-center">
                        <Globe className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">PayPal</p>
                        <p className="text-xs text-green-500">Connected</p>
                      </div>
                    </div>
                    <div className="p-4 bg-swave-bg rounded-lg flex items-center gap-3 opacity-50">
                      <div className="w-10 h-10 rounded-lg bg-gray-500/10 flex items-center justify-center">
                        <DollarSign className="w-5 h-5 text-gray-500" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">Bank Transfer</p>
                        <p className="text-xs text-swave-text-muted">Coming soon</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Invoice History */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit text-base">Recent Invoices</CardTitle>
                </CardHeader>
                <CardContent>
                  {invoices.length > 0 ? (
                    <div className="space-y-3">
                      {invoices.map((invoice) => {
                        const status = statusConfig[invoice.status] || statusConfig.pending;
                        return (
                          <div key={invoice.id} className="p-4 bg-swave-bg rounded-lg" data-testid={`invoice-${invoice.id}`}>
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="font-semibold">{invoice.invoice_number}</p>
                                  <span className={`text-xs px-2 py-0.5 rounded ${status.bg} ${status.text}`}>
                                    {status.label}
                                  </span>
                                </div>
                                <p className="text-sm text-swave-text-muted">{invoice.client_name}</p>
                                <p className="text-xs text-swave-text-muted">
                                  {invoice.description} • Due: {new Date(invoice.due_date).toLocaleDateString()}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <p className="font-bold text-lg">EC${invoice.amount}</p>
                                <Select onValueChange={(status) => updateInvoiceStatus(invoice.id, status)}>
                                  <SelectTrigger className="w-28 h-8 bg-swave-surface border-swave-border text-xs">
                                    <SelectValue placeholder="Update" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="pending">Pending</SelectItem>
                                    <SelectItem value="sent">Sent</SelectItem>
                                    <SelectItem value="paid">Mark Paid</SelectItem>
                                    <SelectItem value="overdue">Overdue</SelectItem>
                                    <SelectItem value="cancelled">Cancel</SelectItem>
                                  </SelectContent>
                                </Select>
                                <Button variant="ghost" size="sm" onClick={() => setViewingInvoice(invoice)} data-testid={`view-invoice-${invoice.id}`}>
                                  <Eye className="w-4 h-4 text-swave-primary" />
                                </Button>
                                <Button variant="ghost" size="sm" onClick={() => setEditingInvoice(invoice)} data-testid={`edit-invoice-${invoice.id}`}>
                                  <Edit className="w-4 h-4 text-blue-500" />
                                </Button>
                                <Button variant="ghost" size="sm" onClick={() => deleteInvoice(invoice.id)} data-testid={`delete-invoice-${invoice.id}`}>
                                  <Trash2 className="w-4 h-4 text-red-500" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-swave-text-muted text-center py-8">
                      No invoices yet. Create your first invoice above!
                    </p>
                  )}

                  {/* Edit Invoice Modal */}
                  {editingInvoice && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50" onClick={() => setEditingInvoice(null)}>
                      <div className="bg-swave-surface border border-swave-border rounded-xl p-6 w-full max-w-md m-4" onClick={(e) => e.stopPropagation()}>
                        <h3 className="font-outfit font-semibold text-lg mb-4">Edit Invoice</h3>
                        <div className="space-y-4">
                          <div>
                            <Label className="text-xs">Invoice Number</Label>
                            <Input 
                              value={editingInvoice.invoice_number}
                              disabled
                              className="bg-swave-bg border-swave-border mt-1 opacity-50"
                            />
                          </div>
                          <div>
                            <Label className="text-xs">Amount (EC$)</Label>
                            <Input 
                              type="number"
                              value={editingInvoice.amount}
                              onChange={(e) => setEditingInvoice({...editingInvoice, amount: e.target.value})}
                              className="bg-swave-bg border-swave-border mt-1"
                            />
                          </div>
                          <div>
                            <Label className="text-xs">Description</Label>
                            <Input 
                              value={editingInvoice.description}
                              onChange={(e) => setEditingInvoice({...editingInvoice, description: e.target.value})}
                              className="bg-swave-bg border-swave-border mt-1"
                            />
                          </div>
                          <div>
                            <Label className="text-xs">Type</Label>
                            <Select 
                              value={editingInvoice.type}
                              onValueChange={(v) => setEditingInvoice({...editingInvoice, type: v})}
                            >
                              <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="setup">Setup Fee</SelectItem>
                                <SelectItem value="monthly">Monthly Plan</SelectItem>
                                <SelectItem value="addon">Add-on</SelectItem>
                                <SelectItem value="custom">Custom</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-xs">Due Date</Label>
                            <div className="mt-1">
                              <DatePicker
                                date={editingInvoice.due_date ? new Date(editingInvoice.due_date) : undefined}
                                onDateChange={(date) => setEditingInvoice({...editingInvoice, due_date: date ? date.toISOString().split('T')[0] : ''})}
                                placeholder="Select due date"
                              />
                            </div>
                          </div>
                          <div className="flex gap-2 pt-2">
                            <Button onClick={updateInvoice} className="flex-1 bg-swave-primary hover:bg-swave-primary-glow">
                              Save Changes
                            </Button>
                            <Button variant="outline" onClick={() => setEditingInvoice(null)} className="border-swave-border">
                              Cancel
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* View Invoice Modal (Read-Only) */}
                  {viewingInvoice && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50" onClick={() => setViewingInvoice(null)}>
                      <div className="bg-swave-surface border border-swave-border rounded-xl p-6 w-full max-w-md m-4" onClick={(e) => e.stopPropagation()} data-testid="view-invoice-modal">
                        <div className="flex items-center justify-between mb-6">
                          <h3 className="font-outfit font-semibold text-lg">Invoice Details</h3>
                          <Button variant="ghost" size="sm" onClick={() => setViewingInvoice(null)}>
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                        
                        <div className="space-y-4">
                          {/* Invoice Header */}
                          <div className="p-4 bg-swave-bg rounded-lg">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-2xl font-bold">{viewingInvoice.invoice_number}</span>
                              <span className={`text-xs px-3 py-1 rounded-full ${
                                viewingInvoice.status === 'paid' ? 'bg-green-500/20 text-green-400' :
                                viewingInvoice.status === 'overdue' ? 'bg-red-500/20 text-red-400' :
                                viewingInvoice.status === 'sent' ? 'bg-blue-500/20 text-blue-400' :
                                'bg-yellow-500/20 text-yellow-400'
                              }`}>
                                {viewingInvoice.status?.toUpperCase()}
                              </span>
                            </div>
                            <p className="text-3xl font-bold text-swave-primary">EC${viewingInvoice.amount}</p>
                          </div>
                          
                          {/* Invoice Details */}
                          <div className="space-y-3">
                            <div className="flex justify-between py-2 border-b border-swave-border">
                              <span className="text-swave-text-muted">Client</span>
                              <span className="font-medium">{viewingInvoice.client_name}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b border-swave-border">
                              <span className="text-swave-text-muted">Description</span>
                              <span className="font-medium text-right max-w-[200px]">{viewingInvoice.description || 'N/A'}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b border-swave-border">
                              <span className="text-swave-text-muted">Type</span>
                              <span className="font-medium capitalize">{viewingInvoice.type || 'Custom'}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b border-swave-border">
                              <span className="text-swave-text-muted">Due Date</span>
                              <span className="font-medium">{new Date(viewingInvoice.due_date).toLocaleDateString()}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b border-swave-border">
                              <span className="text-swave-text-muted">Created</span>
                              <span className="font-medium">{new Date(viewingInvoice.created_at).toLocaleDateString()}</span>
                            </div>
                            {viewingInvoice.paid_at && (
                              <div className="flex justify-between py-2 border-b border-swave-border">
                                <span className="text-swave-text-muted">Paid On</span>
                                <span className="font-medium text-green-400">{new Date(viewingInvoice.paid_at).toLocaleDateString()}</span>
                              </div>
                            )}
                            {viewingInvoice.payment_method && (
                              <div className="flex justify-between py-2 border-b border-swave-border">
                                <span className="text-swave-text-muted">Payment Method</span>
                                <span className="font-medium capitalize">{viewingInvoice.payment_method}</span>
                              </div>
                            )}
                          </div>
                          
                          {/* Actions */}
                          <div className="flex gap-2 pt-4">
                            <Button 
                              variant="outline" 
                              className="flex-1 border-swave-border"
                              onClick={() => {
                                setEditingInvoice(viewingInvoice);
                                setViewingInvoice(null);
                              }}
                            >
                              <Edit className="w-4 h-4 mr-2" />
                              Edit Invoice
                            </Button>
                            <Button 
                              variant="outline" 
                              onClick={() => setViewingInvoice(null)} 
                              className="border-swave-border"
                            >
                              Close
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* ============== TEAM TAB ============== */}
          {activeTab === 'team' && (
            <div className="space-y-6">
              {/* Invite Team Member */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit text-base flex items-center gap-2">
                    <Plus className="w-5 h-5 text-indigo-500" />
                    Invite Team Member
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid sm:grid-cols-3 gap-4">
                    <div>
                      <Label className="text-xs">Email *</Label>
                      <Input 
                        type="email"
                        value={newTeamInvite.email}
                        onChange={(e) => setNewTeamInvite({...newTeamInvite, email: e.target.value})}
                        className="bg-swave-bg border-swave-border mt-1"
                        placeholder="teammate@example.com"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Name</Label>
                      <Input 
                        value={newTeamInvite.name}
                        onChange={(e) => setNewTeamInvite({...newTeamInvite, name: e.target.value})}
                        className="bg-swave-bg border-swave-border mt-1"
                        placeholder="John Doe"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Role</Label>
                      <Select onValueChange={(value) => setNewTeamInvite({...newTeamInvite, role: value})} defaultValue="content_manager">
                        <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="content_manager">Content Manager</SelectItem>
                          <SelectItem value="designer">Designer</SelectItem>
                          <SelectItem value="analyst">Analyst</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <Button onClick={inviteTeamMember} className="bg-indigo-600 hover:bg-indigo-700">
                    <Send className="w-4 h-4 mr-2" />
                    Send Invitation
                  </Button>
                </CardContent>
              </Card>

              {/* Current Team */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit text-base">Current Team</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {/* Current admin (you) */}
                  <div className="p-4 bg-swave-bg rounded-lg">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-swave-secondary/20 flex items-center justify-center">
                          <span className="font-bold text-swave-secondary">{user?.email?.charAt(0).toUpperCase()}</span>
                        </div>
                        <div>
                          <p className="font-medium">{user?.email}</p>
                          <p className="text-xs text-swave-secondary">Admin (Owner)</p>
                        </div>
                      </div>
                      <Badge className="bg-swave-secondary/10 text-swave-secondary">You</Badge>
                    </div>
                  </div>
                  
                  {/* Other team members */}
                  {team.filter(m => m.id !== user?.id).map((member) => (
                    <div key={member.id} className="p-4 bg-swave-bg rounded-lg">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center">
                            <span className="font-bold text-indigo-500">{member.email?.charAt(0).toUpperCase()}</span>
                          </div>
                          <div>
                            <p className="font-medium">{member.business_name || member.email}</p>
                            <p className="text-xs text-swave-text-muted capitalize">{member.role?.replace('_', ' ')}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Select onValueChange={(role) => axios.put(`${API_URL}/admin/team/${member.id}/role?role=${role}`).then(() => { toast.success('Role updated'); loadAllData(); })}>
                            <SelectTrigger className="w-32 h-8 bg-swave-surface border-swave-border text-xs">
                              <SelectValue placeholder="Change role" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="content_manager">Content Manager</SelectItem>
                              <SelectItem value="designer">Designer</SelectItem>
                              <SelectItem value="analyst">Analyst</SelectItem>
                              <SelectItem value="admin">Admin</SelectItem>
                            </SelectContent>
                          </Select>
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            className="text-red-500 hover:bg-red-500/10"
                            onClick={() => removeTeamMember(member.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {team.filter(m => m.id !== user?.id).length === 0 && (
                    <p className="text-swave-text-muted text-center py-4 text-sm">
                      No other team members yet. Invite your first team member above!
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Pending Invitations */}
              {pendingInvites.length > 0 && (
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="font-outfit text-base">Pending Invitations</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {pendingInvites.map((invite) => (
                      <div key={invite.id} className="p-4 bg-yellow-500/5 border border-yellow-500/20 rounded-lg">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-yellow-500/20 flex items-center justify-center">
                              <Mail className="w-4 h-4 text-yellow-500" />
                            </div>
                            <div>
                              <p className="font-medium">{invite.email}</p>
                              <p className="text-xs text-swave-text-muted">
                                {invite.role?.replace('_', ' ')} • Expires: {new Date(invite.expires_at).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="border-swave-border"
                              onClick={() => {
                                navigator.clipboard.writeText(`${window.location.origin}/join-team?token=${invite.token}`);
                                toast.success('Invite link copied!');
                              }}
                            >
                              <Copy className="w-3 h-3 mr-1" />
                              Copy Link
                            </Button>
                            <Button 
                              size="sm" 
                              variant="ghost" 
                              className="text-red-500 hover:bg-red-500/10"
                              onClick={() => cancelInvite(invite.id)}
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* ============== SETTINGS TAB ============== */}
          {activeTab === 'settings' && (
            <div className="space-y-6">
              {/* Settings Navigation */}
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'pricing', label: 'Pricing', icon: DollarSign },
                  { id: 'posting', label: 'Posting Limits', icon: FileText },
                  { id: 'system', label: 'System Rules', icon: Settings },
                  { id: 'business', label: 'Business Info', icon: Globe },
                  { id: 'notifications', label: 'Notifications', icon: Bell },
                  { id: 'payments', label: 'Payments', icon: CreditCard },
                  { id: 'branding', label: 'Branding', icon: Eye },
                  { id: 'automations', label: 'Automations', icon: Zap },
                  { id: 'drip', label: 'Drip Campaigns', icon: Mail },
                ].map((tab) => (
                  <Button
                    key={tab.id}
                    variant={settingsTab === tab.id ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSettingsTab(tab.id)}
                    className={settingsTab === tab.id ? 'bg-swave-primary hover:bg-swave-primary-glow' : 'border-swave-border'}
                  >
                    <tab.icon className="w-4 h-4 mr-2" />
                    {tab.label}
                  </Button>
                ))}
              </div>

              {/* Pricing Section */}
              {settingsTab === 'pricing' && (
                <div className="space-y-6">
                  {/* Tier Pricing */}
                  <Card className="bg-swave-surface border-swave-border">
                    <CardHeader>
                      <CardTitle className="font-outfit text-base flex items-center gap-2">
                        <DollarSign className="w-5 h-5 text-swave-secondary" />
                        Tier Pricing
                      </CardTitle>
                      <CardDescription>Configure monthly and setup costs for each tier</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {['starter', 'growth', 'scale'].map((tierKey) => {
                        const tc = tierConfig[tierKey];
                        const tierData = adminSettings?.pricing?.tiers?.[tierKey] || {};
                        return (
                          <div key={tierKey} className={`p-4 rounded-lg ${tc.bg} border border-swave-border`}>
                            <div className="flex items-center justify-between mb-4">
                              <span className={`font-semibold text-lg ${tc.color}`}>{tc.label}</span>
                            </div>
                            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                              <div>
                                <Label className="text-xs text-swave-text-muted">Monthly Cost (EC$)</Label>
                                <Input
                                  type="number"
                                  value={tierData.monthly_cost || 0}
                                  onChange={(e) => {
                                    const newPricing = { ...adminSettings.pricing };
                                    if (!newPricing.tiers) newPricing.tiers = {};
                                    if (!newPricing.tiers[tierKey]) newPricing.tiers[tierKey] = {};
                                    newPricing.tiers[tierKey].monthly_cost = parseInt(e.target.value) || 0;
                                    updateSettings({ pricing: newPricing });
                                  }}
                                  className="bg-swave-bg border-swave-border mt-1"
                                />
                              </div>
                              <div>
                                <Label className="text-xs text-swave-text-muted">Setup Min (EC$)</Label>
                                <Input
                                  type="number"
                                  value={tierData.setup_min || 0}
                                  onChange={(e) => {
                                    const newPricing = { ...adminSettings.pricing };
                                    if (!newPricing.tiers) newPricing.tiers = {};
                                    if (!newPricing.tiers[tierKey]) newPricing.tiers[tierKey] = {};
                                    newPricing.tiers[tierKey].setup_min = parseInt(e.target.value) || 0;
                                    updateSettings({ pricing: newPricing });
                                  }}
                                  className="bg-swave-bg border-swave-border mt-1"
                                />
                              </div>
                              <div>
                                <Label className="text-xs text-swave-text-muted">Setup Max (EC$)</Label>
                                <Input
                                  type="number"
                                  value={tierData.setup_max || 0}
                                  onChange={(e) => {
                                    const newPricing = { ...adminSettings.pricing };
                                    if (!newPricing.tiers) newPricing.tiers = {};
                                    if (!newPricing.tiers[tierKey]) newPricing.tiers[tierKey] = {};
                                    newPricing.tiers[tierKey].setup_max = parseInt(e.target.value) || 0;
                                    updateSettings({ pricing: newPricing });
                                  }}
                                  className="bg-swave-bg border-swave-border mt-1"
                                />
                              </div>
                              <div>
                                <Label className="text-xs text-swave-text-muted">Posts/Month</Label>
                                <Input
                                  type="number"
                                  value={tierData.limits?.posts_per_month || 0}
                                  onChange={(e) => {
                                    const newPricing = { ...adminSettings.pricing };
                                    if (!newPricing.tiers) newPricing.tiers = {};
                                    if (!newPricing.tiers[tierKey]) newPricing.tiers[tierKey] = {};
                                    if (!newPricing.tiers[tierKey].limits) newPricing.tiers[tierKey].limits = {};
                                    newPricing.tiers[tierKey].limits.posts_per_month = parseInt(e.target.value) || 0;
                                    updateSettings({ pricing: newPricing });
                                  }}
                                  className="bg-swave-bg border-swave-border mt-1"
                                  placeholder="-1 for unlimited"
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>

                  {/* Website Packages */}
                  <Card className="bg-swave-surface border-swave-border">
                    <CardHeader>
                      <CardTitle className="font-outfit text-base flex items-center gap-2">
                        <Globe className="w-5 h-5 text-blue-400" />
                        Website Packages
                      </CardTitle>
                      <CardDescription>Configure website build pricing tiers</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {[
                        { key: 'rapid_launch', label: 'Rapid Launch', color: 'text-blue-400', bg: 'bg-blue-500/10' },
                        { key: 'growth_site', label: 'Growth Site', color: 'text-purple-400', bg: 'bg-purple-500/10' },
                        { key: 'premium_platform', label: 'Premium Platform', color: 'text-orange-400', bg: 'bg-orange-500/10' }
                      ].map((pkg) => {
                        const pkgData = adminSettings?.pricing?.website_packages?.[pkg.key] || {};
                        return (
                          <div key={pkg.key} className={`p-4 rounded-lg ${pkg.bg} border border-swave-border`}>
                            <div className="flex items-center justify-between mb-4">
                              <span className={`font-semibold ${pkg.color}`}>{pkg.label}</span>
                            </div>
                            <div className="grid sm:grid-cols-3 gap-4">
                              <div>
                                <Label className="text-xs text-swave-text-muted">Setup Min (EC$)</Label>
                                <Input
                                  type="number"
                                  value={pkgData.setup_min || 0}
                                  onChange={(e) => {
                                    const newPricing = { ...adminSettings.pricing };
                                    if (!newPricing.website_packages) newPricing.website_packages = {};
                                    if (!newPricing.website_packages[pkg.key]) newPricing.website_packages[pkg.key] = {};
                                    newPricing.website_packages[pkg.key].setup_min = parseInt(e.target.value) || 0;
                                    updateSettings({ pricing: newPricing });
                                  }}
                                  className="bg-swave-bg border-swave-border mt-1"
                                />
                              </div>
                              <div>
                                <Label className="text-xs text-swave-text-muted">Setup Max (EC$)</Label>
                                <Input
                                  type="number"
                                  value={pkgData.setup_max || 0}
                                  onChange={(e) => {
                                    const newPricing = { ...adminSettings.pricing };
                                    if (!newPricing.website_packages) newPricing.website_packages = {};
                                    if (!newPricing.website_packages[pkg.key]) newPricing.website_packages[pkg.key] = {};
                                    newPricing.website_packages[pkg.key].setup_max = parseInt(e.target.value) || 0;
                                    updateSettings({ pricing: newPricing });
                                  }}
                                  className="bg-swave-bg border-swave-border mt-1"
                                />
                              </div>
                              <div>
                                <Label className="text-xs text-swave-text-muted">Monthly (EC$)</Label>
                                <Input
                                  type="number"
                                  value={pkgData.monthly || 0}
                                  onChange={(e) => {
                                    const newPricing = { ...adminSettings.pricing };
                                    if (!newPricing.website_packages) newPricing.website_packages = {};
                                    if (!newPricing.website_packages[pkg.key]) newPricing.website_packages[pkg.key] = {};
                                    newPricing.website_packages[pkg.key].monthly = parseInt(e.target.value) || 0;
                                    updateSettings({ pricing: newPricing });
                                  }}
                                  className="bg-swave-bg border-swave-border mt-1"
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>

                  {/* App Packages */}
                  <Card className="bg-swave-surface border-swave-border">
                    <CardHeader>
                      <CardTitle className="font-outfit text-base flex items-center gap-2">
                        <Smartphone className="w-5 h-5 text-green-400" />
                        App Packages
                      </CardTitle>
                      <CardDescription>Configure mobile app development pricing</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {[
                        { key: 'app_lite', label: 'App Lite', color: 'text-green-400', bg: 'bg-green-500/10' },
                        { key: 'app_growth', label: 'App Growth', color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
                        { key: 'app_premium', label: 'App Premium', color: 'text-pink-400', bg: 'bg-pink-500/10' }
                      ].map((pkg) => {
                        const pkgData = adminSettings?.pricing?.app_packages?.[pkg.key] || {};
                        return (
                          <div key={pkg.key} className={`p-4 rounded-lg ${pkg.bg} border border-swave-border`}>
                            <div className="flex items-center justify-between mb-4">
                              <span className={`font-semibold ${pkg.color}`}>{pkg.label}</span>
                            </div>
                            <div className="grid sm:grid-cols-3 gap-4">
                              <div>
                                <Label className="text-xs text-swave-text-muted">Setup Min (EC$)</Label>
                                <Input
                                  type="number"
                                  value={pkgData.setup_min || 0}
                                  onChange={(e) => {
                                    const newPricing = { ...adminSettings.pricing };
                                    if (!newPricing.app_packages) newPricing.app_packages = {};
                                    if (!newPricing.app_packages[pkg.key]) newPricing.app_packages[pkg.key] = {};
                                    newPricing.app_packages[pkg.key].setup_min = parseInt(e.target.value) || 0;
                                    updateSettings({ pricing: newPricing });
                                  }}
                                  className="bg-swave-bg border-swave-border mt-1"
                                />
                              </div>
                              <div>
                                <Label className="text-xs text-swave-text-muted">Setup Max (EC$)</Label>
                                <Input
                                  type="number"
                                  value={pkgData.setup_max || 0}
                                  onChange={(e) => {
                                    const newPricing = { ...adminSettings.pricing };
                                    if (!newPricing.app_packages) newPricing.app_packages = {};
                                    if (!newPricing.app_packages[pkg.key]) newPricing.app_packages[pkg.key] = {};
                                    newPricing.app_packages[pkg.key].setup_max = parseInt(e.target.value) || 0;
                                    updateSettings({ pricing: newPricing });
                                  }}
                                  className="bg-swave-bg border-swave-border mt-1"
                                />
                              </div>
                              <div>
                                <Label className="text-xs text-swave-text-muted">Monthly (EC$)</Label>
                                <Input
                                  type="number"
                                  value={pkgData.monthly || 0}
                                  onChange={(e) => {
                                    const newPricing = { ...adminSettings.pricing };
                                    if (!newPricing.app_packages) newPricing.app_packages = {};
                                    if (!newPricing.app_packages[pkg.key]) newPricing.app_packages[pkg.key] = {};
                                    newPricing.app_packages[pkg.key].monthly = parseInt(e.target.value) || 0;
                                    updateSettings({ pricing: newPricing });
                                  }}
                                  className="bg-swave-bg border-swave-border mt-1"
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>

                  {/* Save Button */}
                  <div className="flex justify-end">
                    <Button
                      onClick={() => updateSettings('pricing', adminSettings?.pricing)}
                      className="bg-swave-primary hover:bg-swave-primary-glow"
                    >
                      <Check className="w-4 h-4 mr-2" />
                      Save Pricing Changes
                    </Button>
                  </div>
                </div>
              )}

              {/* Posting Limits Section */}
              {settingsTab === 'posting' && adminSettings?.posting_limits && (
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="font-outfit text-base">Posting Limits by Tier</CardTitle>
                    <CardDescription>Configure content limits and rules for each client tier</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {['starter', 'growth', 'scale'].map((tier) => {
                      const tc = tierConfig[tier];
                      const limits = adminSettings.posting_limits[tier] || {};
                      return (
                        <div key={tier} className={`p-4 rounded-lg ${tc.bg} border border-swave-border`}>
                          <div className="flex items-center justify-between mb-4">
                            <span className={`font-semibold text-lg ${tc.color}`}>{tc.label}</span>
                          </div>
                          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div>
                              <Label className="text-xs text-swave-text-muted">Min Posts/Month</Label>
                              <Input
                                type="number"
                                value={limits.min_posts || 0}
                                onChange={(e) => updatePostingLimits(tier, 'min_posts', parseInt(e.target.value))}
                                className="bg-swave-bg border-swave-border mt-1"
                              />
                            </div>
                            <div>
                              <Label className="text-xs text-swave-text-muted">Max Posts/Month</Label>
                              <Input
                                type="number"
                                value={limits.max_posts || 0}
                                onChange={(e) => updatePostingLimits(tier, 'max_posts', parseInt(e.target.value))}
                                className="bg-swave-bg border-swave-border mt-1"
                              />
                            </div>
                            <div>
                              <Label className="text-xs text-swave-text-muted">Content Types</Label>
                              <Select 
                                value={limits.approval_mode || 'manual'}
                                onValueChange={(v) => updatePostingLimits(tier, 'approval_mode', v)}
                              >
                                <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="manual">Manual Approval</SelectItem>
                                  <SelectItem value="auto_fallback">Auto-Approve Fallback</SelectItem>
                                  <SelectItem value="priority">Priority Scheduling</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div>
                              <Label className="text-xs text-swave-text-muted">Allowed Types</Label>
                              <div className="flex flex-wrap gap-1 mt-2">
                                {['static', 'reels', 'stories', 'carousels'].map((type) => (
                                  <button
                                    key={type}
                                    onClick={() => {
                                      const types = limits.content_types || [];
                                      const newTypes = types.includes(type) 
                                        ? types.filter(t => t !== type)
                                        : [...types, type];
                                      updatePostingLimits(tier, 'content_types', newTypes);
                                    }}
                                    className={`px-2 py-1 text-xs rounded ${
                                      (limits.content_types || []).includes(type)
                                        ? 'bg-swave-primary text-white'
                                        : 'bg-swave-bg text-swave-text-muted'
                                    }`}
                                  >
                                    {type}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <Button 
                      onClick={() => updateSettings('posting_limits', adminSettings.posting_limits)}
                      disabled={savingSettings}
                      className="bg-swave-primary hover:bg-swave-primary-glow"
                    >
                      {savingSettings ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                      Save Posting Limits
                    </Button>
                  </CardContent>
                </Card>
              )}

              {/* System Rules Section */}
              {settingsTab === 'system' && adminSettings?.system_rules && (
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="font-outfit text-base">System Rules</CardTitle>
                    <CardDescription>Configure automation and workflow rules</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-swave-bg rounded-lg">
                      <div>
                        <p className="font-medium text-sm">Auto-approve after deadline</p>
                        <p className="text-xs text-swave-text-muted">Automatically approve posts if client doesn&apos;t review</p>
                      </div>
                      <button
                        onClick={() => updateSystemRule('auto_approve_enabled', !adminSettings.system_rules.auto_approve_enabled)}
                        className={`w-12 h-6 rounded-full transition-colors ${
                          adminSettings.system_rules.auto_approve_enabled ? 'bg-swave-primary' : 'bg-swave-border'
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-full bg-white transition-transform transform ${
                          adminSettings.system_rules.auto_approve_enabled ? 'translate-x-6' : 'translate-x-0.5'
                        }`} />
                      </button>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="p-4 bg-swave-bg rounded-lg">
                        <Label className="text-sm font-medium">Max Revision Rounds</Label>
                        <p className="text-xs text-swave-text-muted mb-2">Per post before additional charge</p>
                        <Input
                          type="number"
                          value={adminSettings.system_rules.max_revision_rounds || 2}
                          onChange={(e) => updateSystemRule('max_revision_rounds', parseInt(e.target.value))}
                          className="bg-swave-surface border-swave-border"
                        />
                      </div>
                      <div className="p-4 bg-swave-bg rounded-lg">
                        <Label className="text-sm font-medium">Approval Window (Hours)</Label>
                        <p className="text-xs text-swave-text-muted mb-2">Hours before scheduled post</p>
                        <Input
                          type="number"
                          value={adminSettings.system_rules.approval_window_hours || 24}
                          onChange={(e) => updateSystemRule('approval_window_hours', parseInt(e.target.value))}
                          className="bg-swave-surface border-swave-border"
                        />
                      </div>
                      <div className="p-4 bg-swave-bg rounded-lg">
                        <Label className="text-sm font-medium">Inactive Alert (Days)</Label>
                        <p className="text-xs text-swave-text-muted mb-2">Days before flagging inactive clients</p>
                        <Input
                          type="number"
                          value={adminSettings.system_rules.inactive_alert_days || 14}
                          onChange={(e) => updateSystemRule('inactive_alert_days', parseInt(e.target.value))}
                          className="bg-swave-surface border-swave-border"
                        />
                      </div>
                      <div className="p-4 bg-swave-bg rounded-lg">
                        <Label className="text-sm font-medium">Media Retention (Days)</Label>
                        <p className="text-xs text-swave-text-muted mb-2">Days before auto-deleting old media</p>
                        <Input
                          type="number"
                          value={adminSettings.system_rules.media_retention_days || 90}
                          onChange={(e) => updateSystemRule('media_retention_days', parseInt(e.target.value))}
                          className="bg-swave-surface border-swave-border"
                        />
                      </div>
                    </div>

                    <div className="p-4 bg-swave-bg rounded-lg">
                      <Label className="text-sm font-medium mb-2 block">Auto-Approve Tiers</Label>
                      <div className="flex gap-2">
                        {['starter', 'growth', 'scale'].map((tier) => (
                          <button
                            key={tier}
                            onClick={() => {
                              const tiers = adminSettings.system_rules.auto_approve_tiers || [];
                              const newTiers = tiers.includes(tier)
                                ? tiers.filter(t => t !== tier)
                                : [...tiers, tier];
                              updateSystemRule('auto_approve_tiers', newTiers);
                            }}
                            className={`px-3 py-1.5 text-sm rounded ${
                              (adminSettings.system_rules.auto_approve_tiers || []).includes(tier)
                                ? `${tierConfig[tier].bg} ${tierConfig[tier].color} border-2 border-current`
                                : 'bg-swave-surface text-swave-text-muted border border-swave-border'
                            }`}
                          >
                            {tierConfig[tier].label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <Button 
                      onClick={() => updateSettings('system_rules', adminSettings.system_rules)}
                      disabled={savingSettings}
                      className="bg-swave-primary hover:bg-swave-primary-glow"
                    >
                      {savingSettings ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                      Save System Rules
                    </Button>
                  </CardContent>
                </Card>
              )}

              {/* Business Info Section */}
              {settingsTab === 'business' && adminSettings?.business_info && (
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="font-outfit text-base">Business Information</CardTitle>
                    <CardDescription>Configure your company details</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <Label className="text-xs">Company Name</Label>
                        <Input
                          value={adminSettings.business_info.company_name || ''}
                          onChange={(e) => updateBusinessInfo('company_name', e.target.value)}
                          className="bg-swave-bg border-swave-border mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Tagline</Label>
                        <Input
                          value={adminSettings.business_info.tagline || ''}
                          onChange={(e) => updateBusinessInfo('tagline', e.target.value)}
                          className="bg-swave-bg border-swave-border mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Contact Email</Label>
                        <Input
                          type="email"
                          value={adminSettings.business_info.contact_email || ''}
                          onChange={(e) => updateBusinessInfo('contact_email', e.target.value)}
                          className="bg-swave-bg border-swave-border mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Contact Phone</Label>
                        <Input
                          value={adminSettings.business_info.contact_phone || ''}
                          onChange={(e) => updateBusinessInfo('contact_phone', e.target.value)}
                          className="bg-swave-bg border-swave-border mt-1"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <Label className="text-xs">Address</Label>
                        <Input
                          value={adminSettings.business_info.address || ''}
                          onChange={(e) => updateBusinessInfo('address', e.target.value)}
                          className="bg-swave-bg border-swave-border mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Timezone</Label>
                        <Select
                          value={adminSettings.business_info.timezone || 'America/St_Lucia'}
                          onValueChange={(v) => updateBusinessInfo('timezone', v)}
                        >
                          <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="America/St_Lucia">St. Lucia (AST)</SelectItem>
                            <SelectItem value="America/New_York">New York (EST)</SelectItem>
                            <SelectItem value="America/Los_Angeles">Los Angeles (PST)</SelectItem>
                            <SelectItem value="Europe/London">London (GMT)</SelectItem>
                            <SelectItem value="UTC">UTC</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <Button 
                      onClick={() => updateSettings('business_info', adminSettings.business_info)}
                      disabled={savingSettings}
                      className="bg-swave-primary hover:bg-swave-primary-glow"
                    >
                      {savingSettings ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                      Save Business Info
                    </Button>
                  </CardContent>
                </Card>
              )}

              {/* Notification Settings Section */}
              {settingsTab === 'notifications' && adminSettings?.notifications && (
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="font-outfit text-base">Notification Settings</CardTitle>
                    <CardDescription>Configure email and alert preferences</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-3">
                      {[
                        { key: 'email_on_new_lead', label: 'New Lead Alert', desc: 'Email when a new lead is captured' },
                        { key: 'email_on_quiz_complete', label: 'Quiz Completion', desc: 'Email when someone completes the quiz' },
                        { key: 'email_on_booking', label: 'New Booking', desc: 'Email when a call is booked' },
                        { key: 'email_on_payment', label: 'Payment Received', desc: 'Email when a payment is made' },
                        { key: 'email_on_approval_request', label: 'Approval Request', desc: 'Email when client requests changes' },
                      ].map((setting) => (
                        <div key={setting.key} className="flex items-center justify-between p-3 bg-swave-bg rounded-lg">
                          <div>
                            <p className="font-medium text-sm">{setting.label}</p>
                            <p className="text-xs text-swave-text-muted">{setting.desc}</p>
                          </div>
                          <button
                            onClick={() => updateNotificationSettings(setting.key, !adminSettings.notifications[setting.key])}
                            className={`w-12 h-6 rounded-full transition-colors ${
                              adminSettings.notifications[setting.key] ? 'bg-swave-primary' : 'bg-swave-border'
                            }`}
                          >
                            <div className={`w-5 h-5 rounded-full bg-white transition-transform transform ${
                              adminSettings.notifications[setting.key] ? 'translate-x-6' : 'translate-x-0.5'
                            }`} />
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="p-4 bg-swave-bg rounded-lg mt-4">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <p className="font-medium text-sm">Slack Integration</p>
                          <p className="text-xs text-swave-text-muted">Send alerts to Slack channel</p>
                        </div>
                        <button
                          onClick={() => updateNotificationSettings('slack_enabled', !adminSettings.notifications.slack_enabled)}
                          className={`w-12 h-6 rounded-full transition-colors ${
                            adminSettings.notifications.slack_enabled ? 'bg-swave-primary' : 'bg-swave-border'
                          }`}
                        >
                          <div className={`w-5 h-5 rounded-full bg-white transition-transform transform ${
                            adminSettings.notifications.slack_enabled ? 'translate-x-6' : 'translate-x-0.5'
                          }`} />
                        </button>
                      </div>
                      {adminSettings.notifications.slack_enabled && (
                        <div>
                          <Label className="text-xs">Slack Webhook URL</Label>
                          <Input
                            value={adminSettings.notifications.slack_webhook_url || ''}
                            onChange={(e) => updateNotificationSettings('slack_webhook_url', e.target.value)}
                            placeholder="https://hooks.slack.com/services/..."
                            className="bg-swave-surface border-swave-border mt-1"
                          />
                        </div>
                      )}
                    </div>

                    <Button 
                      onClick={() => updateSettings('notifications', adminSettings.notifications)}
                      disabled={savingSettings}
                      className="bg-swave-primary hover:bg-swave-primary-glow"
                    >
                      {savingSettings ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                      Save Notification Settings
                    </Button>
                  </CardContent>
                </Card>
              )}

              {/* Payment Settings Section */}
              {settingsTab === 'payments' && adminSettings?.payment_settings && (
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="font-outfit text-base">Payment Settings</CardTitle>
                    <CardDescription>Configure currencies and payment methods</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <Label className="text-xs">Default Currency</Label>
                        <Select
                          value={adminSettings.payment_settings.default_currency || 'EC$'}
                          onValueChange={(v) => updatePaymentSettings('default_currency', v)}
                        >
                          <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="EC$">EC$ (Eastern Caribbean Dollar)</SelectItem>
                            <SelectItem value="USD">USD (US Dollar)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-xs">EC$ to USD Rate</Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={adminSettings.payment_settings.ec_to_usd_rate || 2.7}
                          onChange={(e) => updatePaymentSettings('ec_to_usd_rate', parseFloat(e.target.value))}
                          className="bg-swave-bg border-swave-border mt-1"
                        />
                      </div>
                    </div>

                    <div className="space-y-3 mt-4">
                      <Label className="text-sm font-medium">Payment Methods</Label>
                      {[
                        { key: 'stripe_enabled', label: 'Stripe (Cards)', desc: 'Accept credit/debit cards via Stripe', status: 'Connected' },
                        { key: 'paypal_enabled', label: 'PayPal', desc: 'Accept PayPal payments', status: 'Connected' },
                        { key: 'bank_transfer_enabled', label: 'Bank Transfer', desc: 'Accept direct bank transfers', status: 'Coming Soon' },
                      ].map((method) => (
                        <div key={method.key} className="flex items-center justify-between p-3 bg-swave-bg rounded-lg">
                          <div className="flex items-center gap-3">
                            <div>
                              <p className="font-medium text-sm">{method.label}</p>
                              <p className="text-xs text-swave-text-muted">{method.desc}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`text-xs px-2 py-0.5 rounded ${
                              method.status === 'Connected' ? 'bg-green-500/10 text-green-500' : 'bg-yellow-500/10 text-yellow-500'
                            }`}>
                              {method.status}
                            </span>
                            <button
                              onClick={() => updatePaymentSettings(method.key, !adminSettings.payment_settings[method.key])}
                              disabled={method.status === 'Coming Soon'}
                              className={`w-12 h-6 rounded-full transition-colors ${
                                adminSettings.payment_settings[method.key] ? 'bg-swave-primary' : 'bg-swave-border'
                              } ${method.status === 'Coming Soon' ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                              <div className={`w-5 h-5 rounded-full bg-white transition-transform transform ${
                                adminSettings.payment_settings[method.key] ? 'translate-x-6' : 'translate-x-0.5'
                              }`} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between p-3 bg-swave-bg rounded-lg mt-4">
                      <div>
                        <p className="font-medium text-sm">Auto-Invoice on Onboarding</p>
                        <p className="text-xs text-swave-text-muted">Automatically create invoice when client completes onboarding</p>
                      </div>
                      <button
                        onClick={() => updatePaymentSettings('auto_invoice_on_onboarding', !adminSettings.payment_settings.auto_invoice_on_onboarding)}
                        className={`w-12 h-6 rounded-full transition-colors ${
                          adminSettings.payment_settings.auto_invoice_on_onboarding ? 'bg-swave-primary' : 'bg-swave-border'
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-full bg-white transition-transform transform ${
                          adminSettings.payment_settings.auto_invoice_on_onboarding ? 'translate-x-6' : 'translate-x-0.5'
                        }`} />
                      </button>
                    </div>

                    <Button 
                      onClick={() => updateSettings('payment_settings', adminSettings.payment_settings)}
                      disabled={savingSettings}
                      className="bg-swave-primary hover:bg-swave-primary-glow"
                    >
                      {savingSettings ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                      Save Payment Settings
                    </Button>
                  </CardContent>
                </Card>
              )}

              {/* Client Portal Branding Section */}
              {settingsTab === 'branding' && adminSettings?.branding && (
                <div className="space-y-6">
                  {/* Company Identity */}
                  <Card className="bg-swave-surface border-swave-border">
                    <CardHeader>
                      <CardTitle className="font-outfit text-base flex items-center gap-2">
                        <Globe className="w-5 h-5 text-swave-primary" />
                        Company Identity
                      </CardTitle>
                      <CardDescription>Customize your brand presence in the client portal</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-xs">Company Name</Label>
                          <Input
                            data-testid="branding-company-name"
                            value={adminSettings.branding.company_name || 'SWAVE'}
                            onChange={(e) => updateBrandingSettings('company_name', e.target.value)}
                            placeholder="Your Company Name"
                            className="bg-swave-bg border-swave-border mt-1"
                          />
                        </div>
                        <div>
                          <Label className="text-xs">Tagline</Label>
                          <Input
                            data-testid="branding-tagline"
                            value={adminSettings.branding.tagline || 'Growth Operating System'}
                            onChange={(e) => updateBrandingSettings('tagline', e.target.value)}
                            placeholder="Your company tagline"
                            className="bg-swave-bg border-swave-border mt-1"
                          />
                        </div>
                      </div>
                      
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-xs">Logo URL</Label>
                          <Input
                            data-testid="branding-logo-url"
                            value={adminSettings.branding.logo_url || ''}
                            onChange={(e) => updateBrandingSettings('logo_url', e.target.value)}
                            placeholder="https://example.com/logo.png"
                            className="bg-swave-bg border-swave-border mt-1"
                          />
                          {adminSettings.branding.logo_url && (
                            <div className="mt-2 p-2 bg-swave-bg rounded border border-swave-border">
                              <img 
                                src={adminSettings.branding.logo_url} 
                                alt="Logo preview" 
                                className="h-10 object-contain"
                                onError={(e) => e.target.style.display = 'none'}
                              />
                            </div>
                          )}
                        </div>
                        <div>
                          <Label className="text-xs">Favicon URL</Label>
                          <Input
                            data-testid="branding-favicon-url"
                            value={adminSettings.branding.favicon_url || ''}
                            onChange={(e) => updateBrandingSettings('favicon_url', e.target.value)}
                            placeholder="https://example.com/favicon.ico"
                            className="bg-swave-bg border-swave-border mt-1"
                          />
                        </div>
                      </div>
                      
                      {/* White Label Toggle */}
                      <div className="flex items-center justify-between p-4 bg-swave-bg rounded-lg border border-swave-border">
                        <div>
                          <Label className="text-sm font-medium">White Label Mode</Label>
                          <p className="text-xs text-swave-text-muted mt-1">
                            Hide "Powered by Swave" branding in client portal
                          </p>
                        </div>
                        <button
                          data-testid="branding-white-label-toggle"
                          onClick={() => updateBrandingSettings('white_label', !adminSettings.branding.white_label)}
                          className={`relative w-12 h-6 rounded-full transition-colors ${
                            adminSettings.branding.white_label ? 'bg-swave-primary' : 'bg-swave-border'
                          }`}
                        >
                          <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                            adminSettings.branding.white_label ? 'translate-x-7' : 'translate-x-1'
                          }`} />
                        </button>
                      </div>
                    </CardContent>
                  </Card>
                  
                  {/* Color Theme */}
                  <Card className="bg-swave-surface border-swave-border">
                    <CardHeader>
                      <CardTitle className="font-outfit text-base flex items-center gap-2">
                        <Eye className="w-5 h-5 text-purple-500" />
                        Color Theme
                      </CardTitle>
                      <CardDescription>Customize the visual appearance of your client portal</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid sm:grid-cols-3 gap-4">
                        <div>
                          <Label className="text-xs">Primary Color</Label>
                          <div className="flex items-center gap-2 mt-1">
                            <input
                              type="color"
                              data-testid="branding-primary-color"
                              value={adminSettings.branding.primary_color || '#00d4aa'}
                              onChange={(e) => updateBrandingSettings('primary_color', e.target.value)}
                              className="w-10 h-10 rounded cursor-pointer border-0"
                            />
                            <Input
                              value={adminSettings.branding.primary_color || '#00d4aa'}
                              onChange={(e) => updateBrandingSettings('primary_color', e.target.value)}
                              className="bg-swave-bg border-swave-border flex-1"
                            />
                          </div>
                        </div>
                        <div>
                          <Label className="text-xs">Secondary Color</Label>
                          <div className="flex items-center gap-2 mt-1">
                            <input
                              type="color"
                              data-testid="branding-secondary-color"
                              value={adminSettings.branding.secondary_color || '#9B59B6'}
                              onChange={(e) => updateBrandingSettings('secondary_color', e.target.value)}
                              className="w-10 h-10 rounded cursor-pointer border-0"
                            />
                            <Input
                              value={adminSettings.branding.secondary_color || '#9B59B6'}
                              onChange={(e) => updateBrandingSettings('secondary_color', e.target.value)}
                              className="bg-swave-bg border-swave-border flex-1"
                            />
                          </div>
                        </div>
                        <div>
                          <Label className="text-xs">Accent Color</Label>
                          <div className="flex items-center gap-2 mt-1">
                            <input
                              type="color"
                              data-testid="branding-accent-color"
                              value={adminSettings.branding.accent_color || '#ff6b6b'}
                              onChange={(e) => updateBrandingSettings('accent_color', e.target.value)}
                              className="w-10 h-10 rounded cursor-pointer border-0"
                            />
                            <Input
                              value={adminSettings.branding.accent_color || '#ff6b6b'}
                              onChange={(e) => updateBrandingSettings('accent_color', e.target.value)}
                              className="bg-swave-bg border-swave-border flex-1"
                            />
                          </div>
                        </div>
                      </div>
                      
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-xs">Background Color</Label>
                          <div className="flex items-center gap-2 mt-1">
                            <input
                              type="color"
                              data-testid="branding-background-color"
                              value={adminSettings.branding.background_color || '#0a0a0f'}
                              onChange={(e) => updateBrandingSettings('background_color', e.target.value)}
                              className="w-10 h-10 rounded cursor-pointer border-0"
                            />
                            <Input
                              value={adminSettings.branding.background_color || '#0a0a0f'}
                              onChange={(e) => updateBrandingSettings('background_color', e.target.value)}
                              className="bg-swave-bg border-swave-border flex-1"
                            />
                          </div>
                        </div>
                        <div>
                          <Label className="text-xs">Text Color</Label>
                          <div className="flex items-center gap-2 mt-1">
                            <input
                              type="color"
                              data-testid="branding-text-color"
                              value={adminSettings.branding.text_color || '#ffffff'}
                              onChange={(e) => updateBrandingSettings('text_color', e.target.value)}
                              className="w-10 h-10 rounded cursor-pointer border-0"
                            />
                            <Input
                              value={adminSettings.branding.text_color || '#ffffff'}
                              onChange={(e) => updateBrandingSettings('text_color', e.target.value)}
                              className="bg-swave-bg border-swave-border flex-1"
                            />
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  
                  {/* Live Preview */}
                  <Card className="bg-swave-surface border-swave-border">
                    <CardHeader>
                      <CardTitle className="font-outfit text-base flex items-center gap-2">
                        <Smartphone className="w-5 h-5 text-blue-500" />
                        Client Portal Preview
                      </CardTitle>
                      <CardDescription>See how your branding will look to clients</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div 
                        className="rounded-xl overflow-hidden border-2 border-swave-border"
                        style={{ backgroundColor: adminSettings.branding.background_color || '#0a0a0f' }}
                      >
                        {/* Mock Header */}
                        <div 
                          className="p-4 border-b flex items-center justify-between"
                          style={{ 
                            borderColor: adminSettings.branding.primary_color + '40',
                            backgroundColor: (adminSettings.branding.background_color || '#0a0a0f') + 'ee'
                          }}
                        >
                          <div className="flex items-center gap-3">
                            {adminSettings.branding.logo_url ? (
                              <img 
                                src={adminSettings.branding.logo_url} 
                                alt="Logo" 
                                className="h-8 object-contain"
                                onError={(e) => e.target.style.display = 'none'}
                              />
                            ) : (
                              <div 
                                className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-white"
                                style={{ backgroundColor: adminSettings.branding.primary_color }}
                              >
                                {(adminSettings.branding.company_name || 'S')[0]}
                              </div>
                            )}
                            <div>
                              <div 
                                className="font-bold text-sm"
                                style={{ color: adminSettings.branding.text_color || '#ffffff' }}
                              >
                                {adminSettings.branding.company_name || 'SWAVE'}
                              </div>
                              <div 
                                className="text-xs opacity-60"
                                style={{ color: adminSettings.branding.text_color || '#ffffff' }}
                              >
                                {adminSettings.branding.tagline || 'Growth Operating System'}
                              </div>
                            </div>
                          </div>
                          <div 
                            className="px-3 py-1.5 rounded-full text-xs font-medium"
                            style={{ 
                              backgroundColor: adminSettings.branding.primary_color + '20',
                              color: adminSettings.branding.primary_color
                            }}
                          >
                            Client Portal
                          </div>
                        </div>
                        
                        {/* Mock Content */}
                        <div className="p-6 space-y-4">
                          <div 
                            className="text-lg font-bold"
                            style={{ color: adminSettings.branding.text_color || '#ffffff' }}
                          >
                            Welcome back, Client!
                          </div>
                          <div className="grid grid-cols-3 gap-3">
                            {[
                              { label: 'Posts', value: '24', color: adminSettings.branding.primary_color },
                              { label: 'Engagement', value: '2.4K', color: adminSettings.branding.secondary_color },
                              { label: 'Growth', value: '+12%', color: adminSettings.branding.accent_color }
                            ].map((stat, i) => (
                              <div 
                                key={i}
                                className="p-3 rounded-lg"
                                style={{ backgroundColor: stat.color + '15' }}
                              >
                                <div 
                                  className="text-xl font-bold"
                                  style={{ color: stat.color }}
                                >
                                  {stat.value}
                                </div>
                                <div 
                                  className="text-xs opacity-60"
                                  style={{ color: adminSettings.branding.text_color || '#ffffff' }}
                                >
                                  {stat.label}
                                </div>
                              </div>
                            ))}
                          </div>
                          <button
                            className="w-full py-2.5 rounded-lg text-sm font-medium text-white"
                            style={{ backgroundColor: adminSettings.branding.primary_color }}
                          >
                            View Dashboard
                          </button>
                        </div>
                        
                        {/* Footer with "Powered by" */}
                        {!adminSettings.branding.white_label && (
                          <div 
                            className="p-3 border-t text-center text-xs opacity-50"
                            style={{ 
                              borderColor: adminSettings.branding.primary_color + '20',
                              color: adminSettings.branding.text_color || '#ffffff'
                            }}
                          >
                            Powered by <span style={{ color: adminSettings.branding.primary_color }}>Swave</span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                  
                  {/* Save Button */}
                  <div className="flex justify-end">
                    <Button 
                      data-testid="save-branding-btn"
                      onClick={() => updateSettings('branding', adminSettings.branding)}
                      disabled={savingSettings}
                      className="bg-swave-primary hover:bg-swave-primary-glow"
                    >
                      {savingSettings ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                      Save Branding Settings
                    </Button>
                  </div>
                </div>
              )}

              {/* Automations Section */}
              {settingsTab === 'automations' && (
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="font-outfit text-base flex items-center gap-2">
                      <Zap className="w-5 h-5 text-orange-500" />
                      Automations
                    </CardTitle>
                    <CardDescription>Configure automated workflows and notifications</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {[
                      { name: 'Quiz Completion Email', description: 'Send results email when quiz is completed', active: true },
                      { name: 'Invoice Auto-Send', description: 'Auto-send invoice when onboarding completes', active: false },
                      { name: 'Approval Reminders', description: 'Remind clients to approve pending posts', active: true },
                      { name: '30-Day Upsell', description: 'Recommend add-ons after 30 days', active: false },
                      { name: 'Inactive Client Alert', description: 'Flag clients with no activity in 14 days', active: true },
                    ].map((automation, i) => (
                      <div key={i} className="flex items-center justify-between p-4 bg-swave-bg rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className={`w-2 h-2 rounded-full ${automation.active ? 'bg-green-500' : 'bg-gray-500'}`} />
                          <div>
                            <p className="font-medium text-sm">{automation.name}</p>
                            <p className="text-xs text-swave-text-muted">{automation.description}</p>
                          </div>
                        </div>
                        <Button variant="ghost" size="sm">
                          {automation.active ? <PauseCircle className="w-4 h-4" /> : <PlayCircle className="w-4 h-4" />}
                        </Button>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              {/* Drip Campaigns Section */}
              {settingsTab === 'drip' && (
                <DripCampaignsPanel />
              )}

              {/* Danger Zone */}
              <Card className="bg-red-500/5 border-red-500/20">
                <CardHeader>
                  <CardTitle className="font-outfit text-base text-red-500">Danger Zone</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">Reset All Settings</p>
                      <p className="text-xs text-swave-text-muted">Reset all settings to their default values. This cannot be undone.</p>
                    </div>
                    <Button 
                      variant="outline" 
                      onClick={resetSettings}
                      disabled={savingSettings}
                      className="border-red-500/50 text-red-500 hover:bg-red-500/10"
                    >
                      {savingSettings ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <AlertTriangle className="w-4 h-4 mr-2" />}
                      Reset to Defaults
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

        </div>
      </main>
      
      {/* Media Preview Modal */}
      <AnimatePresence>
        {mediaPreview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
            onClick={() => setMediaPreview(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative max-w-5xl max-h-[90vh] w-full"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close button */}
              <button
                onClick={() => setMediaPreview(null)}
                className="absolute -top-10 right-0 text-white hover:text-swave-primary transition-colors"
              >
                <X className="w-8 h-8" />
              </button>
              
              {/* Media content */}
              <div className="bg-swave-surface rounded-xl overflow-hidden border border-swave-border">
                {mediaPreview.isVideo ? (
                  <video 
                    src={mediaPreview.url} 
                    controls 
                    autoPlay
                    className="w-full max-h-[80vh] object-contain"
                  >
                    Your browser does not support the video tag.
                  </video>
                ) : (
                  <img 
                    src={mediaPreview.url} 
                    alt="Media preview" 
                    className="w-full max-h-[80vh] object-contain"
                  />
                )}
                
                {/* Info bar */}
                <div className="p-4 border-t border-swave-border flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {mediaPreview.isVideo ? (
                      <Video className="w-5 h-5 text-swave-primary" />
                    ) : (
                      <Image className="w-5 h-5 text-swave-primary" />
                    )}
                    <span className="text-sm text-swave-text-muted">
                      {mediaPreview.isVideo ? 'Video Preview' : 'Image Preview'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <a 
                      href={mediaPreview.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-sm text-swave-primary hover:underline flex items-center gap-1"
                    >
                      Open in new tab <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
