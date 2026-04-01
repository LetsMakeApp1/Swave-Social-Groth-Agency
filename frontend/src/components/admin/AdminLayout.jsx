import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Menu, X, LogOut, Bell, RefreshCw, ChevronRight,
  AlertTriangle, CheckCircle2, XCircle, Sun, Moon 
} from 'lucide-react';
import { Button } from '../ui/button';
import { sidebarItems } from '../../config/adminConfig';
import AppLogo from '../AppLogo';
import { useTheme } from '../../context/ThemeContext';

// Desktop Sidebar Component
export const DesktopSidebar = ({ 
  activeTab, 
  setActiveTab, 
  user, 
  handleLogout,
  pendingApprovals = [],
  messages = [],
  scheduledPosts = [],
  setSearchTerm,
  setFilterStatus
}) => {
  return (
    <aside className="hidden lg:flex flex-col w-56 fixed h-screen glass-card rounded-none border-r border-swave-border/50 z-50">
      <div className="px-4 py-3 border-b border-swave-border/50">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 lg:w-10 lg:h-10 flex items-center justify-center flex-shrink-0 transition-all group-hover:scale-105">
            <AppLogo className="h-9 w-9 lg:h-10 lg:w-10 object-contain" />
          </div>
          <div>
            <span className="font-outfit font-bold text-lg gradient-text-primary leading-none">SWAVE</span>
            <p className="text-[10px] text-swave-text-muted font-medium leading-tight">Growth OS</p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-4 overflow-y-auto">
        <ul className="space-y-1">
          {sidebarItems.map((item) => (
            <li key={item.id}>
              <button
                onClick={() => { 
                  setActiveTab(item.id); 
                  setSearchTerm(''); 
                  setFilterStatus('all'); 
                }}
                data-testid={`admin-nav-${item.id}`}
                className={`sidebar-nav-item w-full ${activeTab === item.id ? 'active' : ''}`}
              >
                <item.icon className={`w-4 h-4 transition-colors ${activeTab === item.id ? 'text-swave-primary' : ''}`} strokeWidth={1.5} />
                <span className="font-medium text-[13px]">{item.label}</span>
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
  );
};

// Mobile Sidebar Component
export const MobileSidebar = ({ 
  isOpen, 
  onClose, 
  activeTab, 
  setActiveTab,
  setSearchTerm,
  setFilterStatus,
  user,
  handleLogout
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="lg:hidden fixed inset-0 z-50"
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
          <motion.aside 
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            className="absolute left-0 top-0 bottom-0 w-72 bg-swave-surface border-r border-swave-border flex flex-col"
          >
            <div className="p-4 flex items-center justify-between border-b border-swave-border flex-shrink-0">
              <div className="flex items-center gap-2">
                <AppLogo className="h-8 w-8 object-contain" />
                <span className="font-outfit font-bold text-swave-secondary">Admin</span>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-swave-bg rounded-lg">
                <X className="w-5 h-5 text-swave-text-muted" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 overflow-y-auto">
              <ul className="space-y-1">
                {sidebarItems.map((item) => (
                  <li key={item.id}>
                    <button
                      onClick={() => { 
                        setActiveTab(item.id); 
                        onClose(); 
                        setSearchTerm(''); 
                        setFilterStatus('all'); 
                      }}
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
            {/* User info + Sign Out */}
            <div className="p-3 border-t border-swave-border flex-shrink-0">
              {user && (
                <div className="px-3 py-2 mb-2 rounded-xl bg-swave-bg/60">
                  <p className="text-xs text-swave-text-muted truncate">{user.email}</p>
                  <p className="text-xs font-semibold text-swave-secondary">Administrator</p>
                </div>
              )}
              {handleLogout && (
                <Button
                  variant="ghost"
                  onClick={() => { onClose(); handleLogout(); }}
                  className="w-full justify-start text-swave-text-muted hover:text-swave-error hover:bg-swave-error/10 rounded-xl"
                  data-testid="admin-mobile-sidebar-logout-btn"
                >
                  <LogOut className="w-4 h-4 mr-3" />
                  Sign Out
                </Button>
              )}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

// Header Component
export const AdminHeader = ({
  activeTab,
  sidebarOpen,
  setSidebarOpen,
  wsConnected,
  refreshData,
  refreshing,
  notifications,
  setNotifications,
  showNotifications,
  setShowNotifications,
  notificationsRef,
  dismissNotification,
  setActiveTab,
  loadClientDetails,
  user,
  clients,
  content,
  pendingApprovals,
  handleLogout
}) => {
  const { theme, toggleTheme, isDark } = useTheme();
  
  return (
    <header className="sticky top-0 z-40 bg-swave-bg/80 backdrop-blur-md border-b border-swave-border">
      <div className="px-3 lg:px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button className="lg:hidden p-2 hover:bg-swave-surface rounded-lg" onClick={() => setSidebarOpen(true)}>
            <Menu className="w-5 h-5 text-white" />
          </button>
          <div>
            <h1 className="font-outfit text-base lg:text-lg font-bold flex items-center gap-2">
              {sidebarItems.find(i => i.id === activeTab)?.label || 'Admin'}
            </h1>
            <p className="text-[11px] text-swave-text-muted hidden sm:block leading-tight">
              {activeTab === 'dashboard' && "What needs your attention today?"}
              {activeTab === 'clients' && `${clients.length} total clients`}
              {activeTab === 'content' && `${content.length} posts total`}
              {activeTab === 'approvals' && `${pendingApprovals.length} pending approval`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* Theme Toggle Button */}
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={toggleTheme}
            className="text-swave-text-muted hover:text-white"
            title={`Switch to ${isDark ? 'light' : 'dark'} theme`}
            data-testid="header-theme-toggle"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </Button>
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
          
          {/* Unified Notifications Bell */}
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
            <NotificationsDropdown
              show={showNotifications}
              onClose={() => setShowNotifications(false)}
              notifications={notifications}
              setNotifications={setNotifications}
              dismissNotification={dismissNotification}
              setActiveTab={setActiveTab}
              loadClientDetails={loadClientDetails}
            />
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
            {/* Mobile Logout Button */}
            {handleLogout && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="lg:hidden p-2 text-swave-text-muted hover:text-red-400"
                title="Sign Out"
                data-testid="admin-mobile-logout-btn"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

// Notifications Dropdown Component
const NotificationsDropdown = ({
  show,
  onClose,
  notifications,
  setNotifications,
  dismissNotification,
  setActiveTab,
  loadClientDetails
}) => {
  if (!show) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        className="fixed left-2 right-2 top-14 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 bg-swave-surface border border-swave-border rounded-lg shadow-xl z-50"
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
              onClick={onClose}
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
                  if (notif.action) {
                    if (notif.action.tab) setActiveTab(notif.action.tab);
                    if (notif.action.clientId) {
                      setActiveTab('clients');
                      setTimeout(() => loadClientDetails(notif.action.clientId), 100);
                    }
                  }
                  dismissNotification(notif.id);
                  onClose();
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
    </AnimatePresence>
  );
};

// Media Preview Modal Component
export const MediaPreviewModal = ({ mediaPreview, onClose }) => {
  if (!mediaPreview) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="relative max-w-5xl max-h-[90vh] w-full"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={onClose}
            className="absolute -top-10 right-0 text-white hover:text-swave-primary transition-colors"
          >
            <X className="w-8 h-8" />
          </button>
          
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
            
            <div className="p-4 border-t border-swave-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                {mediaPreview.isVideo ? (
                  <span className="text-sm text-swave-text-muted">Video Preview</span>
                ) : (
                  <span className="text-sm text-swave-text-muted">Image Preview</span>
                )}
              </div>
              <a 
                href={mediaPreview.url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-sm text-swave-primary hover:underline flex items-center gap-1"
              >
                Open in new tab
              </a>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default {
  DesktopSidebar,
  MobileSidebar,
  AdminHeader,
  MediaPreviewModal
};
