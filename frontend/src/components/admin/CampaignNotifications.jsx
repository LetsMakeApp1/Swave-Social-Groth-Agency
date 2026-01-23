// CampaignNotifications.jsx - Campaign performance notifications panel
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell, BellRing, Check, X, Trophy, AlertTriangle, Lightbulb,
  Target, TrendingUp, Clock, ChevronRight, Loader2, RefreshCw,
  Megaphone, CheckCircle, Sparkles
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { ScrollArea } from '../ui/scroll-area';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { toast } from 'sonner';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

// Notification type configs
const NOTIFICATION_TYPE_CONFIG = {
  milestone: {
    icon: Target,
    color: 'text-blue-400',
    bg: 'bg-blue-500/20',
    border: 'border-blue-500/30'
  },
  achievement: {
    icon: Trophy,
    color: 'text-yellow-400',
    bg: 'bg-yellow-500/20',
    border: 'border-yellow-500/30'
  },
  warning: {
    icon: AlertTriangle,
    color: 'text-orange-400',
    bg: 'bg-orange-500/20',
    border: 'border-orange-500/30'
  },
  suggestion: {
    icon: Lightbulb,
    color: 'text-purple-400',
    bg: 'bg-purple-500/20',
    border: 'border-purple-500/30'
  },
  info: {
    icon: Bell,
    color: 'text-gray-400',
    bg: 'bg-gray-500/20',
    border: 'border-gray-500/30'
  }
};

// API endpoints for campaign notifications
const NOTIF_ENDPOINTS = {
  list: `${API_URL}/campaign-notifications`,
  read: (id) => `${API_URL}/campaign-notifications/${id}/read`,
  dismiss: (id) => `${API_URL}/campaign-notifications/${id}/dismiss`,
  readAll: `${API_URL}/campaign-notifications/read-all`,
  checkPerformance: `${API_URL}/campaign-notifications/check-performance`
};

// Single Notification Item
const NotificationItem = ({ notification, onMarkRead, onDismiss }) => {
  const config = NOTIFICATION_TYPE_CONFIG[notification.type] || NOTIFICATION_TYPE_CONFIG.info;
  const Icon = config.icon;
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className={`p-3 rounded-lg border ${config.border} ${notification.read ? 'bg-swave-bg/50' : config.bg}`}
    >
      <div className="flex items-start gap-3">
        <div className={`w-8 h-8 rounded-lg ${config.bg} flex items-center justify-center flex-shrink-0`}>
          <Icon className={`w-4 h-4 ${config.color}`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h4 className={`text-sm font-medium ${notification.read ? 'text-swave-text-muted' : ''}`}>
              {notification.title}
            </h4>
            {!notification.read && (
              <span className="w-2 h-2 rounded-full bg-swave-primary flex-shrink-0 mt-1.5" />
            )}
          </div>
          <p className={`text-xs mt-1 ${notification.read ? 'text-swave-text-muted/70' : 'text-swave-text-muted'}`}>
            {notification.message}
          </p>
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-swave-text-muted">
              {new Date(notification.created_at).toLocaleDateString()}
            </span>
            <div className="flex items-center gap-1">
              {!notification.read && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0"
                  onClick={() => onMarkRead(notification.id)}
                >
                  <Check className="w-3.5 h-3.5 text-swave-text-muted hover:text-green-400" />
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0"
                onClick={() => onDismiss(notification.id)}
              >
                <X className="w-3.5 h-3.5 text-swave-text-muted hover:text-red-400" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

// Notification Bell Button with Popover
export const CampaignNotificationBell = () => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const fetchNotifications = async () => {
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.get(`${API_URL}/campaigns/notifications?limit=20`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unread_count || 0);
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    }
  };

  useEffect(() => {
    fetchNotifications();
    // Poll for new notifications every 60 seconds
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleMarkRead = async (notificationId) => {
    try {
      const token = localStorage.getItem('swave_token');
      await axios.post(`${API_URL}/campaigns/notifications/${notificationId}/read`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(notifications.map(n => 
        n.id === notificationId ? { ...n, read: true } : n
      ));
      setUnreadCount(Math.max(0, unreadCount - 1));
    } catch (error) {
      console.error('Failed to mark read:', error);
    }
  };

  const handleDismiss = async (notificationId) => {
    try {
      const token = localStorage.getItem('swave_token');
      await axios.post(`${API_URL}/campaigns/notifications/${notificationId}/dismiss`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const notif = notifications.find(n => n.id === notificationId);
      setNotifications(notifications.filter(n => n.id !== notificationId));
      if (!notif?.read) {
        setUnreadCount(Math.max(0, unreadCount - 1));
      }
    } catch (error) {
      console.error('Failed to dismiss:', error);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const token = localStorage.getItem('swave_token');
      await axios.post(`${API_URL}/campaigns/notifications/read-all`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(notifications.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Failed to mark all read:', error);
    }
  };

  const handleCheckPerformance = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.post(`${API_URL}/campaigns/check-performance`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`Checked ${res.data.campaigns_checked} campaigns, ${res.data.notifications_created} new alerts`);
      fetchNotifications();
    } catch (error) {
      toast.error('Failed to check performance');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="relative"
          data-testid="campaign-notification-bell"
        >
          {unreadCount > 0 ? (
            <BellRing className="w-5 h-5 text-swave-primary" />
          ) : (
            <Bell className="w-5 h-5" />
          )}
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-swave-primary text-white text-xs rounded-full flex items-center justify-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-96 p-0 bg-swave-surface border-swave-border" align="end">
        <div className="p-3 border-b border-swave-border flex items-center justify-between">
          <h3 className="font-medium flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-swave-primary" />
            Campaign Alerts
          </h3>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCheckPerformance}
              disabled={loading}
              className="h-7 px-2"
            >
              {loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
            </Button>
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
          </div>
        </div>

        <ScrollArea className="h-80">
          <div className="p-3 space-y-2">
            <AnimatePresence mode="popLayout">
              {notifications.length > 0 ? (
                notifications.map(notification => (
                  <NotificationItem
                    key={notification.id}
                    notification={notification}
                    onMarkRead={handleMarkRead}
                    onDismiss={handleDismiss}
                  />
                ))
              ) : (
                <div className="text-center py-8">
                  <CheckCircle className="w-10 h-10 text-green-400/30 mx-auto mb-3" />
                  <p className="text-sm text-swave-text-muted">All caught up!</p>
                  <p className="text-xs text-swave-text-muted mt-1">
                    Performance alerts will appear here
                  </p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
};

// Full Notifications Panel (for settings or dedicated page)
export const CampaignNotificationsPanel = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.get(`${API_URL}/campaigns/notifications?limit=50`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(res.data.notifications || []);
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleCheckPerformance = async () => {
    setChecking(true);
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.post(`${API_URL}/campaigns/check-performance`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`Analyzed ${res.data.campaigns_checked} campaigns, created ${res.data.notifications_created} alerts`);
      fetchNotifications();
    } catch (error) {
      toast.error('Failed to check performance');
    } finally {
      setChecking(false);
    }
  };

  const handleMarkRead = async (notificationId) => {
    try {
      const token = localStorage.getItem('swave_token');
      await axios.post(`${API_URL}/campaigns/notifications/${notificationId}/read`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(notifications.map(n =>
        n.id === notificationId ? { ...n, read: true } : n
      ));
    } catch (error) {
      console.error('Failed to mark read:', error);
    }
  };

  const handleDismiss = async (notificationId) => {
    try {
      const token = localStorage.getItem('swave_token');
      await axios.post(`${API_URL}/campaigns/notifications/${notificationId}/dismiss`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(notifications.filter(n => n.id !== notificationId));
    } catch (error) {
      console.error('Failed to dismiss:', error);
    }
  };

  // Group notifications by type
  const groupedNotifications = {
    unread: notifications.filter(n => !n.read),
    read: notifications.filter(n => n.read)
  };

  return (
    <Card className="bg-swave-surface border-swave-border" data-testid="campaign-notifications-panel">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-swave-primary" />
            Campaign Performance Alerts
          </CardTitle>
          <Button
            onClick={handleCheckPerformance}
            disabled={checking}
            className="bg-swave-primary hover:bg-swave-primary-glow"
          >
            {checking ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Analyzing...</>
            ) : (
              <><RefreshCw className="w-4 h-4 mr-2" /> Check Now</>
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-swave-primary" />
          </div>
        ) : (
          <>
            {/* Unread Notifications */}
            {groupedNotifications.unread.length > 0 && (
              <div>
                <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                  <Badge className="bg-swave-primary/20 text-swave-primary">
                    {groupedNotifications.unread.length} New
                  </Badge>
                </h4>
                <div className="space-y-2">
                  <AnimatePresence mode="popLayout">
                    {groupedNotifications.unread.map(notification => (
                      <NotificationItem
                        key={notification.id}
                        notification={notification}
                        onMarkRead={handleMarkRead}
                        onDismiss={handleDismiss}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            )}

            {/* Read Notifications */}
            {groupedNotifications.read.length > 0 && (
              <div>
                <h4 className="text-sm font-medium mb-3 text-swave-text-muted">
                  Earlier Alerts
                </h4>
                <div className="space-y-2">
                  <AnimatePresence mode="popLayout">
                    {groupedNotifications.read.map(notification => (
                      <NotificationItem
                        key={notification.id}
                        notification={notification}
                        onMarkRead={handleMarkRead}
                        onDismiss={handleDismiss}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            )}

            {notifications.length === 0 && (
              <div className="text-center py-12">
                <CheckCircle className="w-16 h-16 text-green-400/20 mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">All Caught Up!</h3>
                <p className="text-swave-text-muted text-sm mb-4">
                  Campaign performance alerts will appear here when milestones are reached or issues are detected.
                </p>
                <Button
                  variant="outline"
                  onClick={handleCheckPerformance}
                  className="border-swave-border"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Run Performance Check
                </Button>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default CampaignNotificationBell;
