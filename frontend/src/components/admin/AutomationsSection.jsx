// AutomationsSection.jsx - Automation rules management UI
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Zap, Plus, Play, Pause, Edit2, Trash2, Eye, ChevronRight, Loader2,
  AlertTriangle, TrendingUp, CreditCard, Star, MessageSquare,
  Clock, CheckCircle, X, Settings, Activity, History, RefreshCw
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Badge } from '../ui/badge';
import { Switch } from '../ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Label } from '../ui/label';
import { toast } from 'sonner';
import axios from 'axios';
import { AUTOMATION_CATEGORIES } from '../../config/adminConfig';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

// Category Icon mapping
const getCategoryIcon = (category) => {
  const icons = {
    upgrade: TrendingUp,
    billing: CreditCard,
    churn: AlertTriangle,
    upsell: Star,
    engagement: MessageSquare
  };
  return icons[category] || Zap;
};

// Rule Card Component
const RuleCard = ({ rule, onToggle, onEdit, onDelete, onView }) => {
  const cfg = AUTOMATION_CATEGORIES[rule.category] || { label: 'Other', color: 'text-gray-400', bg: 'bg-gray-500/20' };
  const Icon = getCategoryIcon(rule.category);
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
    >
      <Card 
        className={`bg-swave-surface border-swave-border hover:border-swave-primary/30 transition-all ${!rule.is_active ? 'opacity-60' : ''}`}
        data-testid={`rule-card-${rule.id}`}
      >
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <div className={`w-10 h-10 rounded-lg ${cfg.bg} flex items-center justify-center flex-shrink-0`}>
                <Icon className={`w-5 h-5 ${cfg.color}`} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold truncate">{rule.name}</h3>
                  <Badge className={`${cfg.bg} ${cfg.color}`}>{cfg.label}</Badge>
                  {rule.priority === 'high' && (
                    <Badge className="bg-red-500/20 text-red-400">High Priority</Badge>
                  )}
                </div>
                {rule.description && (
                  <p className="text-sm text-swave-text-muted mt-1 line-clamp-2">{rule.description}</p>
                )}
              </div>
            </div>
            <Switch
              checked={rule.is_active}
              onCheckedChange={() => onToggle(rule.id)}
              data-testid={`rule-toggle-${rule.id}`}
            />
          </div>

          {/* Rule Details */}
          <div className="flex items-center gap-4 text-xs text-swave-text-muted mb-3">
            <span className="flex items-center gap-1">
              <Settings className="w-3.5 h-3.5" />
              {rule.conditions?.length || 0} conditions
            </span>
            <span className="flex items-center gap-1">
              <Activity className="w-3.5 h-3.5" />
              {rule.actions?.length || 0} actions
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {rule.cooldown_days}d cooldown
            </span>
          </div>

          {/* Stats Row */}
          <div className="flex items-center justify-between pt-3 border-t border-swave-border">
            <div className="flex items-center gap-4 text-xs">
              <span className="text-swave-text-muted">
                Triggered <strong className="text-white">{rule.times_triggered || 0}</strong> times
              </span>
              {rule.last_triggered_at && (
                <span className="text-swave-text-muted">
                  Last: {new Date(rule.last_triggered_at).toLocaleDateString()}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="sm" onClick={() => onView(rule)}>
                <Eye className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => onEdit(rule)}>
                <Edit2 className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className="text-red-400 hover:text-red-300" onClick={() => onDelete(rule)}>
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

// Rule Detail Modal
const RuleDetailModal = ({ rule, isOpen, onClose }) => {
  if (!rule) return null;

  const cfg = AUTOMATION_CATEGORIES[rule.category] || { label: 'Other', color: 'text-gray-400', bg: 'bg-gray-500/20' };
  const Icon = getCategoryIcon(rule.category);

  const operatorLabels = {
    '=': 'equals',
    '!=': 'not equals',
    '>': 'greater than',
    '>=': 'at least',
    '<': 'less than',
    '<=': 'at most',
    'in': 'is in',
    'not_in': 'is not in'
  };

  const actionLabels = {
    flag_client: 'Flag Client',
    show_banner: 'Show Banner',
    send_email: 'Send Email',
    notify_admin: 'Notify Admin',
    create_task: 'Create Task',
    lock_feature: 'Lock Feature',
    suggest_upgrade: 'Suggest Upgrade'
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg bg-swave-surface border-swave-border">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg ${cfg.bg} flex items-center justify-center`}>
              <Icon className={`w-5 h-5 ${cfg.color}`} />
            </div>
            <div>
              <DialogTitle>{rule.name}</DialogTitle>
              <DialogDescription>{rule.description}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Status */}
          <div className="flex items-center justify-between p-3 bg-swave-bg rounded-lg">
            <span className="text-sm">Status</span>
            <Badge className={rule.is_active ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'}>
              {rule.is_active ? 'Active' : 'Inactive'}
            </Badge>
          </div>

          {/* Conditions */}
          <div>
            <p className="text-sm font-medium mb-2 flex items-center gap-2">
              <Settings className="w-4 h-4 text-swave-primary" />
              Conditions (all must match)
            </p>
            <div className="space-y-2">
              {rule.conditions?.map((cond, i) => (
                <div key={i} className="p-2 bg-swave-bg rounded text-sm">
                  <span className="text-swave-primary font-mono">{cond.field}</span>
                  <span className="text-swave-text-muted mx-2">{operatorLabels[cond.operator] || cond.operator}</span>
                  <span className="text-white font-medium">{JSON.stringify(cond.value)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div>
            <p className="text-sm font-medium mb-2 flex items-center gap-2">
              <Activity className="w-4 h-4 text-swave-primary" />
              Actions
            </p>
            <div className="space-y-2">
              {rule.actions?.map((action, i) => (
                <div key={i} className="p-2 bg-swave-bg rounded text-sm flex items-center gap-2">
                  <Zap className="w-4 h-4 text-yellow-400" />
                  <span>{actionLabels[action.type] || action.type}</span>
                  {action.template && (
                    <Badge className="bg-blue-500/20 text-blue-400 text-xs">{action.template}</Badge>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 bg-swave-bg rounded-lg text-center">
              <p className="text-2xl font-bold">{rule.times_triggered || 0}</p>
              <p className="text-xs text-swave-text-muted">Times Triggered</p>
            </div>
            <div className="p-3 bg-swave-bg rounded-lg text-center">
              <p className="text-2xl font-bold">{rule.cooldown_days}</p>
              <p className="text-xs text-swave-text-muted">Cooldown (days)</p>
            </div>
            <div className="p-3 bg-swave-bg rounded-lg text-center">
              <p className="text-sm font-medium">
                {rule.last_triggered_at 
                  ? new Date(rule.last_triggered_at).toLocaleDateString() 
                  : 'Never'}
              </p>
              <p className="text-xs text-swave-text-muted">Last Triggered</p>
            </div>
          </div>

          {/* Recent Events */}
          {rule.recent_events?.length > 0 && (
            <div>
              <p className="text-sm font-medium mb-2">Recent Events</p>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {rule.recent_events.map((event, i) => (
                  <div key={i} className="p-2 bg-swave-bg rounded text-xs flex items-center justify-between">
                    <span>{event.client_name}</span>
                    <span className="text-swave-text-muted">
                      {new Date(event.triggered_at).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} className="border-swave-border">
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// Events Log Tab
const EventsLog = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.get(`${API_URL}/automations/events`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setEvents(res.data.events || []);
    } catch (error) {
      console.error('Failed to fetch events:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-swave-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-medium">Recent Automation Events</h3>
        <Button variant="outline" size="sm" onClick={fetchEvents} className="border-swave-border">
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {events.length > 0 ? (
        <div className="space-y-2">
          {events.map((event) => (
            <Card key={event.id} className="bg-swave-surface border-swave-border">
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg ${event.status === 'success' ? 'bg-green-500/20' : 'bg-red-500/20'} flex items-center justify-center`}>
                      {event.status === 'success' 
                        ? <CheckCircle className="w-4 h-4 text-green-400" />
                        : <X className="w-4 h-4 text-red-400" />
                      }
                    </div>
                    <div>
                      <p className="font-medium text-sm">{event.rule_name}</p>
                      <p className="text-xs text-swave-text-muted">{event.client_name}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-swave-text-muted">
                      {new Date(event.triggered_at).toLocaleString()}
                    </p>
                    <div className="flex gap-1 mt-1 justify-end">
                      {event.actions_taken?.slice(0, 2).map((action, i) => (
                        <Badge key={i} className="bg-swave-bg text-xs">{action.split(':')[0]}</Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-8 text-center">
            <History className="w-12 h-12 text-swave-text-muted mx-auto mb-4" />
            <p className="text-swave-text-muted">No automation events yet</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

// Main Automations Section
export const AutomationsSection = () => {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [running, setRunning] = useState(false);
  
  const [selectedRule, setSelectedRule] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [activeTab, setActiveTab] = useState('rules');

  const fetchRules = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.get(`${API_URL}/automations/rules`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRules(res.data.rules || []);
    } catch (error) {
      console.error('Failed to fetch rules:', error);
      toast.error('Failed to load automation rules');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const handleToggle = async (ruleId) => {
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.post(`${API_URL}/automations/rules/${ruleId}/toggle`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRules(rules.map(r => r.id === ruleId ? { ...r, is_active: res.data.is_active } : r));
      toast.success(`Rule ${res.data.is_active ? 'activated' : 'deactivated'}`);
    } catch (error) {
      toast.error('Failed to toggle rule');
    }
  };

  const handleView = async (rule) => {
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.get(`${API_URL}/automations/rules/${rule.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSelectedRule(res.data);
      setShowDetailModal(true);
    } catch (error) {
      toast.error('Failed to load rule details');
    }
  };

  const handleEdit = (rule) => {
    toast.info('Rule editing coming soon');
  };

  const handleDelete = async (rule) => {
    if (!window.confirm(`Delete rule "${rule.name}"?`)) return;
    
    try {
      const token = localStorage.getItem('swave_token');
      await axios.delete(`${API_URL}/automations/rules/${rule.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Rule deleted');
      fetchRules();
    } catch (error) {
      toast.error('Failed to delete rule');
    }
  };

  const handleRunAutomations = async () => {
    setRunning(true);
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.post(`${API_URL}/automations/run`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`Automations complete: ${res.data.summary.triggers_fired} triggered`);
      fetchRules();
    } catch (error) {
      toast.error('Failed to run automations');
    } finally {
      setRunning(false);
    }
  };

  // Filter rules
  const filteredRules = categoryFilter === 'all' 
    ? rules 
    : rules.filter(r => r.category === categoryFilter);

  // Stats
  const stats = {
    total: rules.length,
    active: rules.filter(r => r.is_active).length,
    triggered: rules.reduce((sum, r) => sum + (r.times_triggered || 0), 0)
  };

  return (
    <div className="space-y-6" data-testid="automations-section">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-outfit font-bold flex items-center gap-2">
            <Zap className="w-7 h-7 text-swave-primary" />
            Automations
          </h1>
          <p className="text-swave-text-muted">Automated rules for client management</p>
        </div>
        <Button 
          onClick={handleRunAutomations} 
          disabled={running}
          className="bg-swave-primary hover:bg-swave-primary-glow"
          data-testid="run-automations-btn"
        >
          {running ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Play className="w-4 h-4 mr-2" />}
          Run Now
        </Button>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-swave-text-muted">Total Rules</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <Zap className="w-8 h-8 text-swave-text-muted" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-swave-text-muted">Active</p>
                <p className="text-2xl font-bold text-green-400">{stats.active}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-400" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-swave-text-muted">Total Triggers</p>
                <p className="text-2xl font-bold text-purple-400">{stats.triggered}</p>
              </div>
              <Activity className="w-8 h-8 text-purple-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-swave-bg">
          <TabsTrigger value="rules">Rules</TabsTrigger>
          <TabsTrigger value="events">Event Log</TabsTrigger>
        </TabsList>

        <TabsContent value="rules" className="space-y-4 mt-4">
          {/* Category Filter */}
          <div className="flex flex-wrap gap-2">
            <Button
              variant={categoryFilter === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setCategoryFilter('all')}
              className={categoryFilter === 'all' ? 'bg-swave-primary' : 'border-swave-border'}
            >
              All
            </Button>
            {Object.entries(AUTOMATION_CATEGORIES).map(([key, cfg]) => (
              <Button
                key={key}
                variant={categoryFilter === key ? 'default' : 'outline'}
                size="sm"
                onClick={() => setCategoryFilter(key)}
                className={categoryFilter === key ? cfg.bg : 'border-swave-border'}
              >
                {cfg.label}
              </Button>
            ))}
          </div>

          {/* Rules List */}
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-8 h-8 animate-spin text-swave-primary" />
            </div>
          ) : filteredRules.length > 0 ? (
            <div className="grid md:grid-cols-2 gap-4">
              <AnimatePresence mode="popLayout">
                {filteredRules.map((rule) => (
                  <RuleCard
                    key={rule.id}
                    rule={rule}
                    onToggle={handleToggle}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    onView={handleView}
                  />
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <Card className="bg-swave-surface border-swave-border">
              <CardContent className="p-12 text-center">
                <Zap className="w-16 h-16 text-swave-text-muted mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No Rules Found</h3>
                <p className="text-swave-text-muted">
                  {categoryFilter !== 'all' 
                    ? `No ${AUTOMATION_CATEGORIES[categoryFilter]?.label} rules configured`
                    : 'Automation rules will appear here'}
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="events" className="mt-4">
          <EventsLog />
        </TabsContent>
      </Tabs>

      {/* Detail Modal */}
      <RuleDetailModal
        rule={selectedRule}
        isOpen={showDetailModal}
        onClose={() => setShowDetailModal(false)}
      />
    </div>
  );
};

export default AutomationsSection;
