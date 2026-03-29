// NotificationCenter.jsx - Client notification bell and panel
import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell, BellRing, Check, X, Trophy, Zap, Clock, DollarSign,
  MessageCircle, Rocket, AlertTriangle, Gift, Crown, Heart,
  ChevronRight, Loader2, CheckCircle, Trash2
} from 'lucide-react';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { ScrollArea } from '../ui/scroll-area';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

// Notification type icons and colors
const NOTIFICATION_CONFIG = {
  achievement_unlocked: { icon: Trophy, color: 'text-yellow-400', bg: 'bg-yellow-500/20' },
  milestone_reached: { icon: Zap, color: 'text-purple-400', bg: 'bg-purple-500/20' },
  streak_updated: { icon: Zap, color: 'text-orange-400', bg: 'bg-orange-500/20' },
  content_ready: { icon: Rocket, color: 'text-pink-400', bg: 'bg-pink-500/20' },
  content_approved: { icon: CheckCircle, color: 'text-green-400', bg: 'bg-green-500/20' },
  content_published: { icon: Rocket, color: 'text-blue-400', bg: 'bg-blue-500/20' },
  approval_reminder: { icon: Clock, color: 'text-yellow-400', bg: 'bg-yellow-500/20' },
  invoice_created: { icon: DollarSign, color: 'text-blue-400', bg: 'bg-blue-500/20' },
  payment_received: { icon: DollarSign, color: 'text-green-400', bg: 'bg-green-500/20' },
  payment_overdue: { icon: AlertTriangle, color: 'text-red-400', bg: 'bg-red-500/20' },
  upgrade_suggestion: { icon: Crown, color: 'text-purple-400', bg: 'bg-purple-500/20' },
  feature_unlocked: { icon: Gift, color: 'text-green-400', bg: 'bg-green-500/20' },
  churn_warning: { icon: Heart, color: 'text-red-400', bg: 'bg-red-500/20' },
  welcome: { icon: Rocket, color: 'text-primary', bg: 'bg-primary/20' },
  system_alert: { icon: Bell, color: 'text-gray-400', bg: 'bg-gray-500/20' },
  new_message: { icon: MessageCircle, color: 'text-blue-400', bg: 'bg-blue-500/20' },
  project_update: { icon: Rocket, color: 'text-blue-400', bg: 'bg-blue-500/20' },
  project_feedback_required: { icon: Clock, color: 'text-orange-400', bg: 'bg-orange-500/20' },
  project_completed: { icon: Trophy, color: 'text-green-400', bg: 'bg-green-500/20' },
};

// Single notification item
const NotificationItem = ({ notification, onMarkRead, onDismiss, onClick }) => {
  const config = NOTIFICATION_CONFIG[notification.type] || NOTIFICATION_CONFIG.system_alert;
  const Icon = config.icon;
  
  const handleClick = () => {
    if (!notification.read) {
      onMarkRead(notification.id);
    }
    if (onClick) onClick(notification);
  };
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className={`p-3 rounded-lg border transition-all cursor-pointer hover:bg-swave-bg/50 ${
        notification.read 
          ? 'bg-swave-bg/30 border-swave-border' 
          : `${config.bg} border-${config.color.replace('text-', '')}/30`
      }`}
      onClick={handleClick}
    >
      <div className="flex items-start gap-3">
        <div className={`w-9 h-9 rounded-lg ${config.bg} flex items-center justify-center flex-shrink-0`}>
          {notification.icon ? (
            <span className="text-lg">{notification.icon}</span>
          ) : (
            <Icon className={`w-4 h-4 ${config.color}`} />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h4 className={`text-sm font-medium line-clamp-1 ${notification.read ? 'text-swave-text-muted' : ''}`}>
              {notification.title}
            </h4>
            {!notification.read && (
              <span className="w-2 h-2 rounded-full bg-swave-primary flex-shrink-0 mt-1.5" />
            )}
          </div>
          <p className={`text-xs mt-0.5 line-clamp-2 ${notification.read ? 'text-swave-text-muted/60' : 'text-swave-text-muted'}`}>
            {notification.message}
          </p>
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-swave-text-muted">
              {formatTimeAgo(notification.created_at)}
            </span>
            <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
              {!notification.read && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0"
                  onClick={() => onMarkRead(notification.id)}
                >
                  <Check className="w-3 h-3 text-swave-text-muted hover:text-green-400" />
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0"
                onClick={() => onDismiss(notification.id)}
              >
                <X className="w-3 h-3 text-swave-text-muted hover:text-red-400" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

// Format time ago
const formatTimeAgo = (dateString) => {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now - date) / 1000);
  
  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return date.toLocaleDateString();
};

// Main NotificationCenter Component
export default function NotificationCenter({ onNavigate }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  
  const fetchNotifications = useCallback(async () => {
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.get(`${API_URL}/notifications?limit=20`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unread_count || 0);
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    }
  }, []);
  
  // Initial fetch and polling
  useEffect(() => {
    fetchNotifications();
    
    // Poll for new notifications every 30 seconds
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);
  
  // WebSocket connection for real-time updates
  useEffect(() => {
    const token = localStorage.getItem('swave_token');
    if (!token) return;
    
    // Decode user ID from token (simple extraction)
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const userId = payload.sub || payload.user_id;
      
      if (userId) {
        const wsUrl = API_URL.replace('http', 'ws').replace('/api', '') + `/api/ws/notifications/${userId}`;
        const ws = new WebSocket(wsUrl);
        
        ws.onmessage = (event) => {
          const data = JSON.parse(event.data);
          if (data.type === 'new_notification') {
            setNotifications(prev => [data.notification, ...prev]);
            setUnreadCount(prev => prev + 1);
          }
        };
        
        ws.onerror = (error) => {
          console.log('WebSocket connection not available');
        };
        
        return () => ws.close();
      }
    } catch (e) {
      console.log('Could not establish WebSocket connection');
    }
  }, []);
  
  const handleMarkRead = async (notificationId) => {
    try {
      const token = localStorage.getItem('swave_token');
      await axios.post(`${API_URL}/notifications/${notificationId}/read`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(prev => prev.map(n => 
        n.id === notificationId ? { ...n, read: true } : n
      ));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };
  
  const handleDismiss = async (notificationId) => {
    try {
      const token = localStorage.getItem('swave_token');
      await axios.post(`${API_URL}/notifications/${notificationId}/dismiss`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const notif = notifications.find(n => n.id === notificationId);
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
      if (notif && !notif.read) {
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Failed to dismiss notification:', error);
    }
  };
  
  const handleMarkAllRead = async () => {
    try {
      const token = localStorage.getItem('swave_token');
      await axios.post(`${API_URL}/notifications/read-all`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Failed to mark all as read:', error);
    }
  };
  
  const handleClearAll = async () => {
    try {
      const token = localStorage.getItem('swave_token');
      await axios.delete(`${API_URL}/notifications/clear-all`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications([]);
      setUnreadCount(0);
    } catch (error) {
      console.error('Failed to clear notifications:', error);
    }
  };
  
  const handleNotificationClick = (notification) => {
    // Navigate based on action
    if (onNavigate && notification.action) {
      const actionMap = {
        'view_achievements': 'hub',
        'view_progress': 'hub',
        'view_hub': 'hub',
        'view_content': 'content',
        'view_billing': 'billing',
        'view_support': 'support',
        'view_upgrade': 'billing',
        'view_projects': 'services',
      };
      const tab = notification.data?.dashboard_tab || actionMap[notification.action];
      if (tab) onNavigate(tab);
    }
    setIsOpen(false);
  };
  
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="relative"
          data-testid="notification-bell"
        >
          {unreadCount > 0 ? (
            <BellRing className="w-5 h-5 text-swave-primary animate-pulse" />
          ) : (
            <Bell className="w-5 h-5" />
          )}
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-swave-primary text-white text-xs rounded-full flex items-center justify-center font-medium">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent 
        className="w-96 p-0 bg-swave-surface border-swave-border" 
        align="end"
        data-testid="notification-popover"
      >
        {/* Header */}
        <div className="p-3 border-b border-swave-border flex items-center justify-between">
          <h3 className="font-semibold flex items-center gap-2">
            <Bell className="w-4 h-4 text-swave-primary" />
            Notifications
            {unreadCount > 0 && (
              <Badge className="bg-swave-primary/20 text-swave-primary">
                {unreadCount} new
              </Badge>
            )}
          </h3>
          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleMarkAllRead}
                className="h-7 px-2 text-xs"
              >
                Mark all read
              </Button>
            )}
            {notifications.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearAll}
                className="h-7 px-2 text-xs text-red-400 hover:text-red-300"
              >
                <Trash2 className="w-3 h-3" />
              </Button>
            )}
          </div>
        </div>
        
        {/* Notifications List */}
        <ScrollArea className="h-96">
          <div className="p-3 space-y-2">
            <AnimatePresence mode="popLayout">
              {notifications.length > 0 ? (
                notifications.map(notification => (
                  <NotificationItem
                    key={notification.id}
                    notification={notification}
                    onMarkRead={handleMarkRead}
                    onDismiss={handleDismiss}
                    onClick={handleNotificationClick}
                  />
                ))
              ) : (
                <div className="text-center py-12">
                  <CheckCircle className="w-12 h-12 text-green-400/30 mx-auto mb-3" />
                  <p className="text-sm text-swave-text-muted">All caught up!</p>
                  <p className="text-xs text-swave-text-muted mt-1">
                    New notifications will appear here
                  </p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
