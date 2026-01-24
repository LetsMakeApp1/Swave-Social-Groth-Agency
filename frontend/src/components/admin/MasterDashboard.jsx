// MasterDashboard.jsx - CEO/OPS View with KPIs and Panels
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Users, DollarSign, UserPlus, Clock, AlertTriangle,
  TrendingUp, TrendingDown, ArrowRight, Calendar, CheckCircle2,
  Loader2, RefreshCw, ChevronRight, Zap, Building, Smartphone,
  Lightbulb, Heart, Activity
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import { TIER_CONFIG, CHURN_RISK_CONFIG } from '../../config/adminConfig';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

// Health Score Tips Component
const HealthScoreTips = ({ clients }) => {
  // Calculate tips based on actual client data
  const getTips = () => {
    const tips = [];
    
    // Check for inactive clients
    const inactiveClients = clients?.filter(c => c.days_since_login > 7) || [];
    if (inactiveClients.length > 0) {
      tips.push({
        id: 'inactive',
        icon: Clock,
        color: 'text-yellow-400',
        bgColor: 'bg-yellow-500/20',
        title: 'Re-engage Inactive Clients',
        description: `${inactiveClients.length} client(s) haven't logged in recently. Send a check-in message or schedule a call.`,
        impact: 'high',
        clients: inactiveClients.slice(0, 3).map(c => c.business_name)
      });
    }
    
    // Check for high usage clients (upgrade opportunity)
    const highUsageClients = clients?.filter(c => c.post_usage_percent >= 80 && c.tier !== 'scale') || [];
    if (highUsageClients.length > 0) {
      tips.push({
        id: 'high-usage',
        icon: TrendingUp,
        color: 'text-purple-400',
        bgColor: 'bg-purple-500/20',
        title: 'Upgrade High-Usage Clients',
        description: `${highUsageClients.length} client(s) are using 80%+ of their plan. Consider suggesting an upgrade.`,
        impact: 'medium',
        clients: highUsageClients.slice(0, 3).map(c => c.business_name)
      });
    }
    
    // Check for at-risk clients
    const atRiskClients = clients?.filter(c => c.churn_risk === 'high' || c.churn_risk === 'medium') || [];
    if (atRiskClients.length > 0) {
      tips.push({
        id: 'at-risk',
        icon: AlertTriangle,
        color: 'text-red-400',
        bgColor: 'bg-red-500/20',
        title: 'Reduce Churn Risk',
        description: `${atRiskClients.length} client(s) show signs of churn risk. Proactive outreach can improve retention.`,
        impact: 'high',
        clients: atRiskClients.slice(0, 3).map(c => c.business_name)
      });
    }
    
    // General tips
    if (tips.length < 3) {
      tips.push({
        id: 'engagement',
        icon: Heart,
        color: 'text-pink-400',
        bgColor: 'bg-pink-500/20',
        title: 'Boost Engagement',
        description: 'Reply to comments within 1 hour and post during peak hours (6-9 PM) to increase client satisfaction.',
        impact: 'medium'
      });
    }
    
    if (tips.length < 3) {
      tips.push({
        id: 'content-variety',
        icon: Activity,
        color: 'text-blue-400',
        bgColor: 'bg-blue-500/20',
        title: 'Diversify Content',
        description: 'Mix Reels, carousels, and stories. Varied content keeps audiences engaged and improves metrics.',
        impact: 'medium'
      });
    }
    
    return tips.slice(0, 3);
  };
  
  const tips = getTips();
  
  return (
    <Card className="bg-swave-surface border-swave-border">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <Lightbulb className="w-5 h-5 text-yellow-400" />
          <CardTitle className="text-lg">Health Score Tips</CardTitle>
        </div>
        <CardDescription>Actions to improve client health and retention</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {tips.map((tip) => (
          <div 
            key={tip.id}
            className="p-3 bg-swave-bg rounded-lg border border-swave-border hover:border-swave-primary/30 transition-colors"
          >
            <div className="flex items-start gap-3">
              <div className={`w-8 h-8 rounded-lg ${tip.bgColor} flex items-center justify-center flex-shrink-0`}>
                <tip.icon className={`w-4 h-4 ${tip.color}`} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-medium text-sm">{tip.title}</p>
                  <Badge className={`text-xs ${tip.impact === 'high' ? 'bg-red-500/20 text-red-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
                    {tip.impact} impact
                  </Badge>
                </div>
                <p className="text-xs text-swave-text-muted">{tip.description}</p>
                {tip.clients && tip.clients.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {tip.clients.map((name, i) => (
                      <span key={i} className="text-xs px-2 py-0.5 bg-swave-surface rounded-full text-swave-text-muted">
                        {name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

// KPI Card Component
const KPICard = ({ title, value, subValue, change, changeType, icon: Icon, color, onClick }) => (
  <motion.div
    whileHover={{ scale: 1.02 }}
    className="cursor-pointer"
    onClick={onClick}
  >
    <Card className="bg-swave-surface border-swave-border hover:border-swave-primary/50 transition-colors">
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-swave-text-muted uppercase tracking-wide">{title}</p>
            <p className={`text-2xl font-bold mt-1 ${color || 'text-white'}`}>{value}</p>
            {subValue && <p className="text-sm text-swave-text-muted">{subValue}</p>}
          </div>
          <div className={`p-2 rounded-lg ${color ? `bg-${color.split('-')[1]}-500/20` : 'bg-swave-primary/20'}`}>
            <Icon className={`w-5 h-5 ${color || 'text-swave-primary'}`} />
          </div>
        </div>
        {change !== undefined && (
          <div className={`flex items-center gap-1 mt-2 text-sm ${changeType === 'positive' ? 'text-green-400' : changeType === 'negative' ? 'text-red-400' : 'text-swave-text-muted'}`}>
            {changeType === 'positive' ? <TrendingUp className="w-4 h-4" /> : changeType === 'negative' ? <TrendingDown className="w-4 h-4" /> : null}
            <span>{change}</span>
          </div>
        )}
      </CardContent>
    </Card>
  </motion.div>
);

// Client Health Row
const ClientHealthRow = ({ client, onView }) => {
  const tierCfg = TIER_CONFIG[client.tier] || TIER_CONFIG.starter;
  const riskCfg = CHURN_RISK_CONFIG[client.churn_risk] || CHURN_RISK_CONFIG.low;
  const usageColor = client.post_usage_percent >= 90 ? 'text-red-400' : client.post_usage_percent >= 80 ? 'text-yellow-400' : 'text-green-400';
  
  return (
    <div 
      className="flex items-center justify-between p-3 hover:bg-swave-bg/50 rounded-lg transition-colors cursor-pointer"
      onClick={() => onView(client)}
    >
      <div className="flex items-center gap-3 flex-1">
        <div className="w-8 h-8 rounded-full bg-swave-primary/20 flex items-center justify-center text-sm font-medium">
          {client.business_name?.charAt(0) || '?'}
        </div>
        <div className="min-w-0">
          <p className="font-medium truncate">{client.business_name}</p>
          <p className="text-xs text-swave-text-muted">{client.email}</p>
        </div>
      </div>
      <Badge className={`${tierCfg.bg} ${tierCfg.color} ml-2`}>{tierCfg.label}</Badge>
      <div className="w-24 mx-4">
        <div className="flex items-center justify-between text-xs mb-1">
          <span className={usageColor}>{client.posts_used}/{client.post_limit}</span>
          <span className="text-swave-text-muted">{client.post_usage_percent}%</span>
        </div>
        <Progress value={client.post_usage_percent} className="h-1.5" />
      </div>
      <div className="w-20 text-center">
        <span className="text-xs text-swave-text-muted">
          {client.days_since_login === 999 ? 'Never' : `${client.days_since_login}d ago`}
        </span>
      </div>
      <Badge className={`${riskCfg.bg} ${riskCfg.color} w-20 justify-center`}>{riskCfg.label}</Badge>
      <ChevronRight className="w-4 h-4 text-swave-text-muted ml-2" />
    </div>
  );
};

// Upgrade Opportunity Card
const UpgradeCard = ({ opportunity, onView }) => (
  <div 
    className="p-3 bg-swave-bg/50 rounded-lg hover:bg-swave-bg transition-colors cursor-pointer"
    onClick={() => onView(opportunity)}
  >
    <div className="flex items-center justify-between">
      <div>
        <p className="font-medium text-sm">{opportunity.business_name}</p>
        <div className="flex items-center gap-2 mt-1">
          <Badge className={`${TIER_CONFIG[opportunity.current_tier]?.bg} ${TIER_CONFIG[opportunity.current_tier]?.color} text-xs`}>
            {opportunity.current_tier}
          </Badge>
          <ArrowRight className="w-3 h-3 text-swave-text-muted" />
          <Badge className={`${TIER_CONFIG[opportunity.recommended_tier]?.bg} ${TIER_CONFIG[opportunity.recommended_tier]?.color} text-xs`}>
            {opportunity.recommended_tier}
          </Badge>
        </div>
      </div>
      <div className="text-right">
        <p className="text-xs text-swave-text-muted">Post usage</p>
        <p className="text-lg font-bold text-swave-primary">{opportunity.post_usage?.percent}%</p>
      </div>
    </div>
    <div className="mt-2 flex flex-wrap gap-1">
      {opportunity.triggers?.slice(0, 2).map((t, i) => (
        <span key={i} className="text-xs px-2 py-0.5 bg-purple-500/20 text-purple-400 rounded-full">
          {t.type}
        </span>
      ))}
    </div>
  </div>
);

export default function MasterDashboard({ setActiveTab, setSelectedClient, loadClientDetails }) {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [automationsEnabled, setAutomationsEnabled] = useState(true);
  
  const token = localStorage.getItem('swave_token');

  const fetchDashboardData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    
    try {
      const [dashRes, autoRes] = await Promise.all([
        axios.get(`${API_URL}/dashboard/full`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API_URL}/automations/rules`, {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => ({ data: { rules: [] } }))
      ]);
      
      setDashboardData(dashRes.data);
      
      // Check if any churn-related automations are active
      const churnRules = autoRes.data.rules?.filter(r => 
        r.name?.toLowerCase().includes('churn') || 
        r.trigger_type === 'login_inactive' ||
        r.category === 'retention'
      ) || [];
      const hasActiveChurnRules = churnRules.some(r => r.is_active);
      setAutomationsEnabled(hasActiveChurnRules);
      
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    // Refresh every 60 seconds
    const interval = setInterval(() => fetchDashboardData(true), 60000);
    return () => clearInterval(interval);
  }, []);

  const handleViewClient = async (client) => {
    setSelectedClient(null);
    await loadClientDetails(client.id);
    setActiveTab('clients');
  };

  const handleViewUpgrade = (opportunity) => {
    handleViewClient(opportunity);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-swave-primary" />
      </div>
    );
  }

  const { kpis, client_health, delivery_load, revenue, upgrade_opportunities } = dashboardData || {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-outfit font-bold">Dashboard</h1>
          <p className="text-swave-text-muted">Overview of your business operations</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => fetchDashboardData(true)}
          disabled={refreshing}
          className="border-swave-border"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* KPI Bar */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <KPICard
          title="Active Clients"
          value={kpis?.active_clients?.value || 0}
          change={kpis?.active_clients?.change_percent ? `${kpis.active_clients.change_percent > 0 ? '+' : ''}${kpis.active_clients.change_percent}%` : undefined}
          changeType={kpis?.active_clients?.change_percent > 0 ? 'positive' : kpis?.active_clients?.change_percent < 0 ? 'negative' : 'neutral'}
          icon={Users}
          color="text-blue-400"
          onClick={() => setActiveTab('clients')}
        />
        <KPICard
          title="MRR"
          value={`EC$${(kpis?.mrr?.value || 0).toLocaleString()}`}
          icon={DollarSign}
          color="text-green-400"
          onClick={() => setActiveTab('billing')}
        />
        <KPICard
          title="New Leads"
          value={kpis?.new_leads?.value_7d || 0}
          subValue={`${kpis?.new_leads?.value_30d || 0} this month`}
          icon={UserPlus}
          color="text-purple-400"
        />
        <KPICard
          title="Pending Approvals"
          value={kpis?.pending_approvals?.value || 0}
          subValue={kpis?.pending_approvals?.urgent ? `${kpis.pending_approvals.urgent} urgent` : undefined}
          icon={Clock}
          color="text-yellow-400"
          onClick={() => setActiveTab('approvals')}
        />
        <KPICard
          title="Churn Risk"
          value={kpis?.churn_risk?.value || 0}
          subValue={kpis?.churn_risk?.critical ? `${kpis.churn_risk.critical} critical` : undefined}
          icon={AlertTriangle}
          color="text-red-400"
          onClick={() => setActiveTab('clients')}
        />
      </div>

      {/* Churn Risk Alert Banner - Show when there are at-risk clients AND automations are enabled */}
      {automationsEnabled && client_health?.summary?.at_risk > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-red-500/20 via-orange-500/10 to-red-500/20 border border-red-500/30 rounded-xl p-4"
        >
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-red-500/20 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-red-400" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-semibold text-red-400">Churn Risk Alert</h3>
                <Badge className="bg-red-500/20 text-red-400 border-red-500/30">
                  {client_health.summary.at_risk} client{client_health.summary.at_risk > 1 ? 's' : ''} at risk
                </Badge>
              </div>
              <p className="text-sm text-swave-text-muted mb-3">
                The automation engine has detected clients who may be at risk of churning. 
                Take immediate action to retain them.
              </p>
              <div className="flex flex-wrap gap-2">
                {client_health?.clients
                  ?.filter(c => c.churn_risk === 'high' || c.churn_risk === 'critical')
                  ?.slice(0, 4)
                  ?.map((client) => (
                    <button
                      key={client.id}
                      onClick={() => handleViewClient(client)}
                      className="flex items-center gap-2 px-3 py-1.5 bg-swave-surface/80 hover:bg-swave-surface rounded-lg border border-swave-border hover:border-red-500/50 transition-colors"
                    >
                      <div className="w-6 h-6 rounded-full bg-red-500/20 flex items-center justify-center text-xs font-medium text-red-400">
                        {client.business_name?.charAt(0) || '?'}
                      </div>
                      <span className="text-sm font-medium">{client.business_name}</span>
                      <Badge className={`text-xs ${
                        client.churn_risk === 'critical' ? 'bg-red-600/20 text-red-400' : 'bg-orange-500/20 text-orange-400'
                      }`}>
                        {client.churn_risk}
                      </Badge>
                    </button>
                  ))}
                {client_health?.summary?.at_risk > 4 && (
                  <button
                    onClick={() => setActiveTab('clients')}
                    className="flex items-center gap-1 px-3 py-1.5 text-sm text-swave-primary hover:underline"
                  >
                    +{client_health.summary.at_risk - 4} more
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setActiveTab('automations')}
              className="flex-shrink-0 border-red-500/30 text-red-400 hover:bg-red-500/10"
            >
              <Zap className="w-4 h-4 mr-2" />
              View Automations
            </Button>
          </div>
        </motion.div>
      )}

      {/* Main Grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Client Health Panel */}
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg">Client Health</CardTitle>
                <CardDescription>Monitor client engagement and risk</CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setActiveTab('clients')}>
                View All <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {/* Header Row */}
            <div className="flex items-center text-xs text-swave-text-muted px-3 pb-2 border-b border-swave-border">
              <span className="flex-1">Client</span>
              <span className="w-16 ml-2">Tier</span>
              <span className="w-24 mx-4">Usage</span>
              <span className="w-20 text-center">Last Login</span>
              <span className="w-20 text-center">Risk</span>
              <span className="w-6"></span>
            </div>
            <div className="space-y-1 mt-2 max-h-80 overflow-y-auto">
              {client_health?.clients?.slice(0, 8).map((client) => (
                <ClientHealthRow key={client.id} client={client} onView={handleViewClient} />
              ))}
              {(!client_health?.clients || client_health.clients.length === 0) && (
                <p className="text-center text-swave-text-muted py-8">No clients yet</p>
              )}
            </div>
            {/* Summary */}
            <div className="flex items-center justify-between mt-4 pt-4 border-t border-swave-border text-sm">
              <span className="text-swave-text-muted">{client_health?.summary?.total || 0} total clients</span>
              <div className="flex gap-4">
                <span className="text-green-400">{client_health?.summary?.healthy || 0} healthy</span>
                <span className="text-red-400">{client_health?.summary?.at_risk || 0} at risk</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Delivery Load Panel */}
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg">Delivery Load</CardTitle>
                <CardDescription>Content workload this week</CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setActiveTab('content')}>
                View Content <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Quick Stats */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-swave-bg rounded-lg">
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-blue-400" />
                  <span className="text-2xl font-bold">{delivery_load?.scheduled_this_week || 0}</span>
                </div>
                <p className="text-xs text-swave-text-muted mt-1">Scheduled this week</p>
              </div>
              <div className="p-4 bg-swave-bg rounded-lg">
                <div className="flex items-center gap-2">
                  <Clock className={`w-5 h-5 ${delivery_load?.urgent_approvals > 0 ? 'text-red-400' : 'text-yellow-400'}`} />
                  <span className="text-2xl font-bold">{delivery_load?.pending_approval || 0}</span>
                </div>
                <p className="text-xs text-swave-text-muted mt-1">Pending approval {delivery_load?.urgent_approvals > 0 && <span className="text-red-400">({delivery_load.urgent_approvals} urgent)</span>}</p>
              </div>
            </div>

            {/* Weekly Breakdown */}
            <div>
              <p className="text-xs text-swave-text-muted mb-2">Posts by Day</p>
              <div className="flex items-end gap-1 h-20">
                {delivery_load?.daily_breakdown?.map((day, i) => {
                  const maxCount = Math.max(...(delivery_load.daily_breakdown.map(d => d.count) || [1]));
                  const height = maxCount > 0 ? (day.count / maxCount) * 100 : 0;
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center">
                      <div 
                        className="w-full bg-swave-primary/30 rounded-t transition-all hover:bg-swave-primary/50"
                        style={{ height: `${Math.max(height, 5)}%` }}
                      />
                      <span className="text-xs text-swave-text-muted mt-1">{day.day}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Clients Near Limit */}
            {delivery_load?.clients_near_limit > 0 && (
              <div className="p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-yellow-500" />
                  <span className="text-sm font-medium text-yellow-500">
                    {delivery_load.clients_near_limit} clients near post limit
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Revenue Panel */}
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg">Revenue</CardTitle>
                <CardDescription>Financial overview</CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setActiveTab('billing')}>
                View Billing <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* MRR by Tier */}
            <div>
              <p className="text-xs text-swave-text-muted mb-2">MRR by Tier</p>
              <div className="space-y-2">
                {Object.entries(revenue?.mrr?.by_tier || {}).map(([tier, data]) => {
                  const cfg = TIER_CONFIG[tier];
                  const percent = revenue?.mrr?.total ? (data.mrr / revenue.mrr.total) * 100 : 0;
                  return (
                    <div key={tier} className="flex items-center gap-3">
                      <Badge className={`${cfg?.bg} ${cfg?.color} w-20`}>{cfg?.label}</Badge>
                      <div className="flex-1">
                        <Progress value={percent} className="h-2" />
                      </div>
                      <span className="text-sm font-medium w-24 text-right">EC${data.mrr.toLocaleString()}</span>
                      <span className="text-xs text-swave-text-muted w-16">{data.clients} clients</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Builds & Overdue */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-swave-bg rounded-lg">
                <div className="flex items-center gap-2 text-sm">
                  <Building className="w-4 h-4 text-blue-400" />
                  <span>Websites in Progress</span>
                </div>
                <p className="text-xl font-bold mt-1">{revenue?.builds_in_progress?.websites || 0}</p>
              </div>
              <div className="p-3 bg-swave-bg rounded-lg">
                <div className="flex items-center gap-2 text-sm">
                  <Smartphone className="w-4 h-4 text-purple-400" />
                  <span>Apps in Progress</span>
                </div>
                <p className="text-xl font-bold mt-1">{revenue?.builds_in_progress?.apps || 0}</p>
              </div>
            </div>

            {/* Overdue Alert */}
            {revenue?.overdue?.count > 0 && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-500" />
                    <span className="text-sm font-medium text-red-500">
                      {revenue.overdue.count} overdue invoices
                    </span>
                  </div>
                  <span className="text-sm font-bold text-red-400">
                    EC${revenue.overdue.amount?.toLocaleString()}
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Upgrade Opportunities Panel */}
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Zap className="w-5 h-5 text-purple-400" />
                  Upgrade Opportunities
                </CardTitle>
                <CardDescription>Clients ready for tier upgrades</CardDescription>
              </div>
              <Badge className="bg-purple-500/20 text-purple-400">
                {upgrade_opportunities?.total_count || 0} total
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-72 overflow-y-auto">
              {upgrade_opportunities?.opportunities?.slice(0, 5).map((opp) => (
                <UpgradeCard key={opp.client_id} opportunity={opp} onView={handleViewUpgrade} />
              ))}
              {(!upgrade_opportunities?.opportunities || upgrade_opportunities.opportunities.length === 0) && (
                <p className="text-center text-swave-text-muted py-8">No upgrade opportunities yet</p>
              )}
            </div>
            {/* Summary */}
            {upgrade_opportunities?.summary && (
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-swave-border text-sm">
                <div className="flex gap-4">
                  <span className="text-blue-400">{upgrade_opportunities.summary.starter_to_growth} Starter→Growth</span>
                  <span className="text-purple-400">{upgrade_opportunities.summary.growth_to_scale} Growth→Scale</span>
                </div>
                <span className="text-green-400 font-medium">
                  +EC${upgrade_opportunities.summary.total_potential_mrr?.toLocaleString()} potential MRR
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Health Score Tips Panel */}
        <HealthScoreTips clients={client_health?.clients || []} />
      </div>
    </div>
  );
}
