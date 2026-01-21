import { motion } from 'framer-motion';
import { 
  Users, Calendar, Clock, CreditCard, DollarSign, ChevronRight, AlertTriangle,
  Plus, MessageSquare, Zap, CalendarDays, TrendingUp, MessageCircle
} from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';

// Tier Configuration
const tierConfig = {
  starter: { label: 'Starter', color: 'text-blue-400', bg: 'bg-blue-500/10' },
  growth: { label: 'Growth', color: 'text-purple-400', bg: 'bg-purple-500/10' },
  scale: { label: 'Scale', color: 'text-orange-400', bg: 'bg-orange-500/10' },
};

// Status Configuration
const statusConfig = {
  live: { label: 'Live', text: 'text-green-500', bg: 'bg-green-500/10' },
  building: { label: 'Building', text: 'text-blue-500', bg: 'bg-blue-500/10' },
  onboarding: { label: 'Onboarding', text: 'text-yellow-500', bg: 'bg-yellow-500/10' },
  new: { label: 'New', text: 'text-purple-500', bg: 'bg-purple-500/10' },
  paused: { label: 'Paused', text: 'text-gray-500', bg: 'bg-gray-500/10' },
  churned: { label: 'Churned', text: 'text-red-500', bg: 'bg-red-500/10' },
  draft: { label: 'Draft', text: 'text-gray-400', bg: 'bg-gray-500/10' },
  pending_review: { label: 'Pending Review', text: 'text-yellow-500', bg: 'bg-yellow-500/10' },
  approved: { label: 'Approved', text: 'text-green-500', bg: 'bg-green-500/10' },
  scheduled: { label: 'Scheduled', text: 'text-blue-500', bg: 'bg-blue-500/10' },
  published: { label: 'Published', text: 'text-swave-primary', bg: 'bg-swave-primary/10' },
};

export const DashboardSection = ({
  stats,
  clients,
  content,
  leads,
  messages,
  pendingApprovals,
  outstandingInvoices,
  thisWeekPosts,
  setActiveTab,
  setSelectedClient,
  setFilterStatus,
}) => {
  return (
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

      {/* Client Pipeline + Recent Leads */}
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
  );
};
