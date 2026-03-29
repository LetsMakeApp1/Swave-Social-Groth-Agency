import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  CheckCircle,
  Clock,
  CreditCard,
  Edit2,
  Eye,
  History,
  Loader2,
  MessageSquare,
  Play,
  RefreshCw,
  Settings,
  Star,
  Trash2,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../ui/dialog';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Switch } from '../ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Textarea } from '../ui/textarea';
import { AUTOMATION_CATEGORIES } from '../../config/adminConfig';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const RULE_OPERATOR_OPTIONS = ['=', '!=', '>', '>=', '<', '<=', 'in', 'not_in'];
const RULE_ACTION_OPTIONS = ['flag_client', 'show_banner', 'send_email', 'notify_admin', 'create_task', 'lock_feature', 'suggest_upgrade', 'send_notification'];
const PRIORITY_OPTIONS = ['low', 'medium', 'high'];

const getCategoryIcon = (category) => {
  const icons = {
    upgrade: TrendingUp,
    billing: CreditCard,
    churn: AlertTriangle,
    upsell: Star,
    engagement: MessageSquare,
  };
  return icons[category] || Zap;
};

const emptyCondition = () => ({ field: '', operator: '=', value: '' });
const emptyAction = () => ({ type: 'notify_admin', template: '', payload: '' });

const parseJsonValue = (value) => {
  if (value === '' || value === null || value === undefined) return '';
  try {
    return JSON.parse(value);
  } catch {
    if (value === 'true') return true;
    if (value === 'false') return false;
    const numeric = Number(value);
    return Number.isNaN(numeric) ? value : numeric;
  }
};

const serializeJsonValue = (value) => {
  if (value === undefined || value === null) return '';
  return typeof value === 'string' ? value : JSON.stringify(value);
};

const RuleCard = ({ rule, onToggle, onEdit, onDelete, onView }) => {
  const cfg = AUTOMATION_CATEGORIES[rule.category] || { label: 'Other', color: 'text-gray-400', bg: 'bg-gray-500/20' };
  const Icon = getCategoryIcon(rule.category);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
      <Card className={`bg-swave-surface border-swave-border hover:border-swave-primary/30 transition-all ${!rule.is_active ? 'opacity-60' : ''}`} data-testid={`rule-card-${rule.id}`}>
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-3 gap-4">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <div className={`w-10 h-10 rounded-lg ${cfg.bg} flex items-center justify-center flex-shrink-0`}>
                <Icon className={`w-5 h-5 ${cfg.color}`} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold truncate">{rule.name}</h3>
                  <Badge className={`${cfg.bg} ${cfg.color}`}>{cfg.label}</Badge>
                  {rule.priority === 'high' && <Badge className="bg-red-500/20 text-red-400">High Priority</Badge>}
                </div>
                {rule.description && <p className="text-sm text-swave-text-muted mt-1 line-clamp-2">{rule.description}</p>}
              </div>
            </div>
            <Switch checked={rule.is_active} onCheckedChange={() => onToggle(rule.id)} data-testid={`rule-toggle-${rule.id}`} />
          </div>

          <div className="flex items-center gap-4 text-xs text-swave-text-muted mb-3 flex-wrap">
            <span className="flex items-center gap-1"><Settings className="w-3.5 h-3.5" /> {rule.conditions?.length || 0} conditions</span>
            <span className="flex items-center gap-1"><Activity className="w-3.5 h-3.5" /> {rule.actions?.length || 0} actions</span>
            <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {rule.cooldown_days}d cooldown</span>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-swave-border gap-3 flex-wrap">
            <div className="flex items-center gap-4 text-xs flex-wrap">
              <span className="text-swave-text-muted">Triggered <strong className="text-white">{rule.times_triggered || 0}</strong> times</span>
              {rule.last_triggered_at && <span className="text-swave-text-muted">Last: {new Date(rule.last_triggered_at).toLocaleDateString()}</span>}
            </div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="sm" onClick={() => onView(rule)} data-testid={`rule-view-${rule.id}`}><Eye className="w-4 h-4" /></Button>
              <Button variant="ghost" size="sm" onClick={() => onEdit(rule)} data-testid={`rule-edit-${rule.id}`}><Edit2 className="w-4 h-4" /></Button>
              <Button variant="ghost" size="sm" className="text-red-400 hover:text-red-300" onClick={() => onDelete(rule)} data-testid={`rule-delete-${rule.id}`}><Trash2 className="w-4 h-4" /></Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

const RuleDetailModal = ({ rule, isOpen, onClose }) => {
  if (!rule) return null;
  const cfg = AUTOMATION_CATEGORIES[rule.category] || { label: 'Other', color: 'text-gray-400', bg: 'bg-gray-500/20' };
  const Icon = getCategoryIcon(rule.category);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg bg-swave-surface border-swave-border">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg ${cfg.bg} flex items-center justify-center`}><Icon className={`w-5 h-5 ${cfg.color}`} /></div>
            <div>
              <DialogTitle>{rule.name}</DialogTitle>
              <DialogDescription>{rule.description}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="flex items-center justify-between p-3 bg-swave-bg rounded-lg">
            <span className="text-sm">Status</span>
            <Badge className={rule.is_active ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'}>{rule.is_active ? 'Active' : 'Inactive'}</Badge>
          </div>

          <div>
            <p className="text-sm font-medium mb-2 flex items-center gap-2"><Settings className="w-4 h-4 text-swave-primary" /> Conditions</p>
            <div className="space-y-2">
              {rule.conditions?.map((cond, index) => (
                <div key={index} className="p-2 bg-swave-bg rounded text-sm">
                  <span className="text-swave-primary font-mono">{cond.field}</span>
                  <span className="text-swave-text-muted mx-2">{cond.operator}</span>
                  <span className="text-white font-medium">{JSON.stringify(cond.value)}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm font-medium mb-2 flex items-center gap-2"><Activity className="w-4 h-4 text-swave-primary" /> Actions</p>
            <div className="space-y-2">
              {rule.actions?.map((action, index) => (
                <div key={index} className="p-2 bg-swave-bg rounded text-sm flex items-center gap-2 justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <Zap className="w-4 h-4 text-yellow-400" />
                    <span className="truncate">{action.type}</span>
                  </div>
                  {action.template && <Badge className="bg-blue-500/20 text-blue-400 text-xs">{action.template}</Badge>}
                </div>
              ))}
            </div>
          </div>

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
              <p className="text-sm font-medium">{rule.last_triggered_at ? new Date(rule.last_triggered_at).toLocaleDateString() : 'Never'}</p>
              <p className="text-xs text-swave-text-muted">Last Triggered</p>
            </div>
          </div>

          {rule.recent_events?.length > 0 && (
            <div>
              <p className="text-sm font-medium mb-2">Recent Events</p>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {rule.recent_events.map((event, index) => (
                  <div key={index} className="p-2 bg-swave-bg rounded text-xs flex items-center justify-between">
                    <span>{event.client_name}</span>
                    <span className="text-swave-text-muted">{new Date(event.triggered_at).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} className="border-swave-border" data-testid="rule-detail-close-btn">Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const RuleEditorModal = ({ rule, isOpen, onClose, onSave, saving }) => {
  const [form, setForm] = useState(null);

  useEffect(() => {
    if (!rule) {
      setForm(null);
      return;
    }
    setForm({
      ...rule,
      conditions: (rule.conditions || []).map((cond) => ({ ...cond, value: serializeJsonValue(cond.value) })),
      actions: (rule.actions || []).map((action) => ({ ...action, payload: serializeJsonValue(action.payload || '') })),
    });
  }, [rule]);

  if (!rule || !form) return null;

  const updateCondition = (index, field, value) => {
    const next = [...form.conditions];
    next[index] = { ...next[index], [field]: value };
    setForm((prev) => ({ ...prev, conditions: next }));
  };

  const updateAction = (index, field, value) => {
    const next = [...form.actions];
    next[index] = { ...next[index], [field]: value };
    setForm((prev) => ({ ...prev, actions: next }));
  };

  const handleSubmit = async () => {
    try {
      const payload = {
        name: form.name,
        description: form.description,
        priority: form.priority,
        cooldown_days: Number(form.cooldown_days),
        is_active: form.is_active,
        conditions: form.conditions.map((cond) => ({ ...cond, value: parseJsonValue(cond.value) })),
        actions: form.actions.map((action) => ({
          type: action.type,
          template: action.template || null,
          payload: action.payload ? parseJsonValue(action.payload) : null,
        })),
      };
      await onSave(rule.id, payload);
      onClose();
    } catch (error) {
      // handled in parent
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl bg-swave-surface border-swave-border max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit automation rule</DialogTitle>
          <DialogDescription>Refine conditions, actions, timing, and rule status without leaving the Automations workspace.</DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label className="text-xs text-swave-text-muted">Rule name</Label>
              <Input value={form.name} onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))} className="mt-1 bg-swave-bg border-swave-border" data-testid="automation-rule-name-input" />
            </div>
            <div>
              <Label className="text-xs text-swave-text-muted">Trigger type</Label>
              <Input value={form.trigger_type} disabled className="mt-1 bg-swave-bg border-swave-border opacity-70" data-testid="automation-rule-trigger-type-input" />
            </div>
            <div className="md:col-span-2">
              <Label className="text-xs text-swave-text-muted">Description</Label>
              <Textarea value={form.description || ''} onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))} rows={3} className="mt-1 bg-swave-bg border-swave-border" data-testid="automation-rule-description-input" />
            </div>
            <div>
              <Label className="text-xs text-swave-text-muted">Priority</Label>
              <Select value={form.priority} onValueChange={(value) => setForm((prev) => ({ ...prev, priority: value }))}>
                <SelectTrigger className="mt-1 bg-swave-bg border-swave-border" data-testid="automation-rule-priority-select"><SelectValue /></SelectTrigger>
                <SelectContent>{PRIORITY_OPTIONS.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-swave-text-muted">Cooldown days</Label>
              <Input type="number" min="1" value={form.cooldown_days} onChange={(e) => setForm((prev) => ({ ...prev, cooldown_days: e.target.value }))} className="mt-1 bg-swave-bg border-swave-border" data-testid="automation-rule-cooldown-input" />
            </div>
            <div className="flex items-center justify-between rounded-2xl border border-swave-border bg-swave-bg px-4 py-3 md:col-span-2">
              <div>
                <p className="text-sm font-medium text-swave-text">Rule active</p>
                <p className="text-xs text-swave-text-muted">Inactive rules stay saved but won’t evaluate.</p>
              </div>
              <Switch checked={form.is_active} onCheckedChange={(checked) => setForm((prev) => ({ ...prev, is_active: checked }))} data-testid="automation-rule-active-switch" />
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-swave-border bg-swave-bg/40 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-swave-text">Conditions</p>
                <p className="text-xs text-swave-text-muted">All conditions must match for the rule to trigger.</p>
              </div>
              <Button type="button" variant="outline" className="border-swave-border" onClick={() => setForm((prev) => ({ ...prev, conditions: [...prev.conditions, emptyCondition()] }))} data-testid="automation-add-condition-btn">Add condition</Button>
            </div>
            {form.conditions.map((cond, index) => (
              <div key={`condition-${index}`} className="grid gap-3 lg:grid-cols-[1.5fr_1fr_1.5fr_auto] items-end rounded-2xl border border-swave-border bg-swave-surface p-3">
                <div>
                  <Label className="text-xs text-swave-text-muted">Field</Label>
                  <Input value={cond.field} onChange={(e) => updateCondition(index, 'field', e.target.value)} className="mt-1 bg-swave-bg border-swave-border" data-testid={`automation-condition-field-${index}`} />
                </div>
                <div>
                  <Label className="text-xs text-swave-text-muted">Operator</Label>
                  <Select value={cond.operator} onValueChange={(value) => updateCondition(index, 'operator', value)}>
                    <SelectTrigger className="mt-1 bg-swave-bg border-swave-border" data-testid={`automation-condition-operator-${index}`}><SelectValue /></SelectTrigger>
                    <SelectContent>{RULE_OPERATOR_OPTIONS.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs text-swave-text-muted">Value</Label>
                  <Input value={cond.value} onChange={(e) => updateCondition(index, 'value', e.target.value)} className="mt-1 bg-swave-bg border-swave-border" data-testid={`automation-condition-value-${index}`} />
                </div>
                <Button type="button" variant="ghost" className="text-red-400 hover:text-red-300" onClick={() => setForm((prev) => ({ ...prev, conditions: prev.conditions.filter((_, itemIndex) => itemIndex !== index) }))} data-testid={`automation-remove-condition-${index}`}>Remove</Button>
              </div>
            ))}
          </div>

          <div className="space-y-3 rounded-2xl border border-swave-border bg-swave-bg/40 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-swave-text">Actions</p>
                <p className="text-xs text-swave-text-muted">Actions fire in sequence when the rule matches.</p>
              </div>
              <Button type="button" variant="outline" className="border-swave-border" onClick={() => setForm((prev) => ({ ...prev, actions: [...prev.actions, emptyAction()] }))} data-testid="automation-add-action-btn">Add action</Button>
            </div>
            {form.actions.map((action, index) => (
              <div key={`action-${index}`} className="grid gap-3 lg:grid-cols-[1fr_1fr_1.7fr_auto] items-end rounded-2xl border border-swave-border bg-swave-surface p-3">
                <div>
                  <Label className="text-xs text-swave-text-muted">Type</Label>
                  <Select value={action.type} onValueChange={(value) => updateAction(index, 'type', value)}>
                    <SelectTrigger className="mt-1 bg-swave-bg border-swave-border" data-testid={`automation-action-type-${index}`}><SelectValue /></SelectTrigger>
                    <SelectContent>{RULE_ACTION_OPTIONS.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs text-swave-text-muted">Template</Label>
                  <Input value={action.template || ''} onChange={(e) => updateAction(index, 'template', e.target.value)} className="mt-1 bg-swave-bg border-swave-border" data-testid={`automation-action-template-${index}`} />
                </div>
                <div>
                  <Label className="text-xs text-swave-text-muted">Payload (JSON or plain text)</Label>
                  <Textarea value={action.payload || ''} onChange={(e) => updateAction(index, 'payload', e.target.value)} rows={2} className="mt-1 bg-swave-bg border-swave-border" data-testid={`automation-action-payload-${index}`} />
                </div>
                <Button type="button" variant="ghost" className="text-red-400 hover:text-red-300" onClick={() => setForm((prev) => ({ ...prev, actions: prev.actions.filter((_, itemIndex) => itemIndex !== index) }))} data-testid={`automation-remove-action-${index}`}>Remove</Button>
              </div>
            ))}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} className="border-swave-border" data-testid="automation-editor-cancel-btn">Cancel</Button>
          <Button onClick={handleSubmit} disabled={saving} data-testid="automation-editor-save-btn">{saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}Save rule</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const EventsLog = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.get(`${API_URL}/automations/events`, { headers: { Authorization: `Bearer ${token}` } });
      setEvents(res.data.events || []);
    } catch (error) {
      console.error('Failed to fetch events:', error);
      toast.error('Failed to load automation events');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchEvents(); }, []);

  if (loading) {
    return <div className="flex items-center justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-swave-primary" /></div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-medium">Recent Automation Events</h3>
        <Button variant="outline" size="sm" onClick={fetchEvents} className="border-swave-border" data-testid="refresh-automation-events-btn"><RefreshCw className="w-4 h-4 mr-2" />Refresh</Button>
      </div>

      {events.length > 0 ? (
        <div className="space-y-2">
          {events.map((event) => (
            <Card key={event.id} className="bg-swave-surface border-swave-border">
              <CardContent className="p-3">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg ${event.status === 'success' ? 'bg-green-500/20' : 'bg-red-500/20'} flex items-center justify-center`}>
                      {event.status === 'success' ? <CheckCircle className="w-4 h-4 text-green-400" /> : <X className="w-4 h-4 text-red-400" />}
                    </div>
                    <div>
                      <p className="font-medium text-sm">{event.rule_name}</p>
                      <p className="text-xs text-swave-text-muted">{event.client_name}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-swave-text-muted">{new Date(event.triggered_at).toLocaleString()}</p>
                    <div className="flex gap-1 mt-1 justify-end flex-wrap">
                      {event.actions_taken?.slice(0, 3).map((action, index) => <Badge key={index} className="bg-swave-bg text-xs">{action.split(':')[0]}</Badge>)}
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

const ReminderSettingsPanel = ({ settings, health, saving, onChange, onSave, onRunNow, running }) => {
  const reminderHoursText = useMemo(() => (settings.reminder_hours || []).join(', '), [settings.reminder_hours]);
  const lastRulesRun = health?.last_rules_run?.run_at ? new Date(health.last_rules_run.run_at).toLocaleString() : 'No run yet';
  const lastReminderRun = health?.last_reminder_run?.run_at ? new Date(health.last_reminder_run.run_at).toLocaleString() : 'No run yet';

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-4">
        <Card className="bg-swave-surface border-swave-border"><CardContent className="p-4"><p className="text-xs text-swave-text-muted">Reminder engine</p><p className="mt-2 text-xl font-semibold">{settings.enabled ? 'Enabled' : 'Paused'}</p></CardContent></Card>
        <Card className="bg-swave-surface border-swave-border"><CardContent className="p-4"><p className="text-xs text-swave-text-muted">Email delivery</p><p className="mt-2 text-xl font-semibold">{health?.email_enabled ? 'Configured' : 'In-app only'}</p></CardContent></Card>
        <Card className="bg-swave-surface border-swave-border"><CardContent className="p-4"><p className="text-xs text-swave-text-muted">Last rules run</p><p className="mt-2 text-sm font-medium text-swave-text">{lastRulesRun}</p></CardContent></Card>
        <Card className="bg-swave-surface border-swave-border"><CardContent className="p-4"><p className="text-xs text-swave-text-muted">Last reminder run</p><p className="mt-2 text-sm font-medium text-swave-text">{lastReminderRun}</p></CardContent></Card>
      </div>

      <Card className="bg-swave-surface border-swave-border">
        <CardHeader>
          <CardTitle>Stalled review reminder settings</CardTitle>
          <CardDescription>Control when SWAVE nudges clients and admins if projects, content approvals, or proposals sit in review too long.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex items-center justify-between rounded-2xl border border-swave-border bg-swave-bg px-4 py-3">
              <div>
                <p className="text-sm font-medium text-swave-text">Enable stalled review reminders</p>
                <p className="text-xs text-swave-text-muted">Scheduler will scan review queues automatically.</p>
              </div>
              <Switch checked={settings.enabled} onCheckedChange={(checked) => onChange('enabled', checked)} data-testid="approval-reminders-enabled-switch" />
            </div>
            <div>
              <Label className="text-xs text-swave-text-muted">Reminder checkpoints (hours)</Label>
              <Input value={reminderHoursText} onChange={(e) => onChange('reminder_hours', e.target.value.split(',').map((item) => item.trim()).filter(Boolean).map((value) => Number(value)).filter((value) => !Number.isNaN(value) && value > 0))} className="mt-1 bg-swave-bg border-swave-border" placeholder="24, 72, 168" data-testid="approval-reminders-hours-input" />
              <p className="mt-2 text-xs text-swave-text-muted">Use comma-separated hours, for example 24, 72, 168.</p>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {[
              ['in_app_enabled', 'In-app reminders', 'Create notification-center reminders'],
              ['email_enabled', 'Email reminders', 'Send reminder emails when email is configured'],
              ['remind_client', 'Notify clients', 'Send reminders to the client-side experience'],
              ['remind_admin', 'Notify admins', 'Send internal follow-up reminders'],
              ['monitor_projects', 'Monitor projects', 'Review / Revisions and Final Approval project stages'],
              ['monitor_content', 'Monitor content approvals', 'Pending content reviews waiting on client action'],
              ['monitor_proposals', 'Monitor proposal reviews', 'Proposal requests sitting in reviewing status'],
            ].map(([key, title, description]) => (
              <div key={key} className="flex items-center justify-between rounded-2xl border border-swave-border bg-swave-bg px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-swave-text">{title}</p>
                  <p className="text-xs text-swave-text-muted">{description}</p>
                </div>
                <Switch checked={settings[key]} onCheckedChange={(checked) => onChange(key, checked)} data-testid={`automation-setting-${key}-switch`} />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button onClick={onSave} disabled={saving} data-testid="save-automation-settings-btn">{saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}Save reminder settings</Button>
            <Button variant="outline" className="border-swave-border" onClick={onRunNow} disabled={running} data-testid="run-review-reminders-btn">{running ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Play className="w-4 h-4 mr-2" />}Run checks now</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export const AutomationsSection = () => {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [running, setRunning] = useState(false);
  const [savingRule, setSavingRule] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [selectedRule, setSelectedRule] = useState(null);
  const [editingRule, setEditingRule] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showEditorModal, setShowEditorModal] = useState(false);
  const [activeTab, setActiveTab] = useState('rules');
  const [health, setHealth] = useState(null);
  const [settings, setSettings] = useState({
    enabled: true,
    reminder_hours: [24, 72, 168],
    in_app_enabled: true,
    email_enabled: true,
    remind_client: true,
    remind_admin: true,
    monitor_projects: true,
    monitor_content: true,
    monitor_proposals: true,
  });

  const fetchRules = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.get(`${API_URL}/automations/rules`, { headers: { Authorization: `Bearer ${token}` } });
      setRules(res.data.rules || []);
    } catch (error) {
      console.error('Failed to fetch rules:', error);
      toast.error('Failed to load automation rules');
    } finally {
      setLoading(false);
    }
  };

  const fetchHealth = async () => {
    try {
      const token = localStorage.getItem('swave_token');
      const [settingsRes, healthRes] = await Promise.all([
        axios.get(`${API_URL}/automations/settings`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API_URL}/automations/health`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      setSettings(settingsRes.data.approval_reminders || settings);
      setHealth(healthRes.data);
    } catch (error) {
      console.error('Failed to fetch automation settings:', error);
      toast.error('Failed to load automation settings');
    }
  };

  useEffect(() => {
    fetchRules();
    fetchHealth();
  }, []);

  const handleToggle = async (ruleId) => {
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.post(`${API_URL}/automations/rules/${ruleId}/toggle`, {}, { headers: { Authorization: `Bearer ${token}` } });
      setRules((prev) => prev.map((rule) => (rule.id === ruleId ? { ...rule, is_active: res.data.is_active } : rule)));
      toast.success(`Rule ${res.data.is_active ? 'activated' : 'deactivated'}`);
    } catch (error) {
      toast.error('Failed to toggle rule');
    }
  };

  const handleView = async (rule) => {
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.get(`${API_URL}/automations/rules/${rule.id}`, { headers: { Authorization: `Bearer ${token}` } });
      setSelectedRule(res.data);
      setShowDetailModal(true);
    } catch (error) {
      toast.error('Failed to load rule details');
    }
  };

  const handleEdit = async (rule) => {
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.get(`${API_URL}/automations/rules/${rule.id}`, { headers: { Authorization: `Bearer ${token}` } });
      setEditingRule(res.data);
      setShowEditorModal(true);
    } catch (error) {
      toast.error('Failed to load rule editor');
    }
  };

  const handleSaveRule = async (ruleId, payload) => {
    setSavingRule(true);
    try {
      const token = localStorage.getItem('swave_token');
      await axios.patch(`${API_URL}/automations/rules/${ruleId}`, payload, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Automation rule updated');
      await fetchRules();
    } catch (error) {
      console.error('Failed to update rule:', error);
      toast.error(error.response?.data?.detail || 'Failed to update automation rule');
      throw error;
    } finally {
      setSavingRule(false);
    }
  };

  const handleDelete = async (rule) => {
    if (!window.confirm(`Delete rule "${rule.name}"?`)) return;
    try {
      const token = localStorage.getItem('swave_token');
      await axios.delete(`${API_URL}/automations/rules/${rule.id}`, { headers: { Authorization: `Bearer ${token}` } });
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
      const res = await axios.post(`${API_URL}/automations/run`, {}, { headers: { Authorization: `Bearer ${token}` } });
      toast.success(`Automations complete: ${res.data.summary.triggers_fired} rules triggered, ${res.data.summary.review_reminders_sent || 0} review reminders sent`);
      await Promise.all([fetchRules(), fetchHealth()]);
    } catch (error) {
      console.error('Failed to run automations:', error);
      toast.error('Failed to run automations');
    } finally {
      setRunning(false);
    }
  };

  const handleSettingsChange = (field, value) => setSettings((prev) => ({ ...prev, [field]: value }));

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    try {
      const token = localStorage.getItem('swave_token');
      const payload = { ...settings, reminder_hours: (settings.reminder_hours || []).map((value) => Number(value)).filter((value) => !Number.isNaN(value) && value > 0) };
      const res = await axios.patch(`${API_URL}/automations/settings`, payload, { headers: { Authorization: `Bearer ${token}` } });
      setSettings(res.data.approval_reminders);
      toast.success('Reminder settings saved');
      fetchHealth();
    } catch (error) {
      console.error('Failed to save automation settings:', error);
      toast.error(error.response?.data?.detail || 'Failed to save reminder settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const filteredRules = categoryFilter === 'all' ? rules : rules.filter((rule) => rule.category === categoryFilter);

  const stats = {
    total: rules.length,
    active: rules.filter((rule) => rule.is_active).length,
    triggered: rules.reduce((sum, rule) => sum + (rule.times_triggered || 0), 0),
  };

  return (
    <div className="space-y-6" data-testid="automations-section">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-outfit font-bold flex items-center gap-2"><Zap className="w-7 h-7 text-swave-primary" />Automations</h1>
          <p className="text-swave-text-muted">Rules, stalled-review reminders, and automation health for SWAVE operations.</p>
        </div>
        <Button onClick={handleRunAutomations} disabled={running} className="bg-swave-primary hover:bg-swave-primary-glow" data-testid="run-automations-btn">
          {running ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Play className="w-4 h-4 mr-2" />}Run all automations
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-swave-surface border-swave-border"><CardContent className="p-4"><div className="flex items-center justify-between"><div><p className="text-xs text-swave-text-muted">Total Rules</p><p className="text-2xl font-bold">{stats.total}</p></div><Zap className="w-8 h-8 text-swave-text-muted" /></div></CardContent></Card>
        <Card className="bg-swave-surface border-swave-border"><CardContent className="p-4"><div className="flex items-center justify-between"><div><p className="text-xs text-swave-text-muted">Active</p><p className="text-2xl font-bold text-green-400">{stats.active}</p></div><CheckCircle className="w-8 h-8 text-green-400" /></div></CardContent></Card>
        <Card className="bg-swave-surface border-swave-border"><CardContent className="p-4"><div className="flex items-center justify-between"><div><p className="text-xs text-swave-text-muted">Total Triggers</p><p className="text-2xl font-bold text-purple-400">{stats.triggered}</p></div><Activity className="w-8 h-8 text-purple-400" /></div></CardContent></Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-swave-bg">
          <TabsTrigger value="rules" data-testid="automations-tab-rules">Rules</TabsTrigger>
          <TabsTrigger value="reminders" data-testid="automations-tab-reminders">Review Reminders</TabsTrigger>
          <TabsTrigger value="events" data-testid="automations-tab-events">Event Log</TabsTrigger>
        </TabsList>

        <TabsContent value="rules" className="space-y-4 mt-4">
          <div className="flex flex-wrap gap-2">
            <Button variant={categoryFilter === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setCategoryFilter('all')} className={categoryFilter === 'all' ? 'bg-swave-primary' : 'border-swave-border'} data-testid="automation-filter-all">All</Button>
            {Object.entries(AUTOMATION_CATEGORIES).map(([key, cfg]) => (
              <Button key={key} variant={categoryFilter === key ? 'default' : 'outline'} size="sm" onClick={() => setCategoryFilter(key)} className={categoryFilter === key ? cfg.bg : 'border-swave-border'} data-testid={`automation-filter-${key}`}>{cfg.label}</Button>
            ))}
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-swave-primary" /></div>
          ) : filteredRules.length > 0 ? (
            <div className="grid xl:grid-cols-2 gap-4">
              <AnimatePresence mode="popLayout">
                {filteredRules.map((rule) => (
                  <RuleCard key={rule.id} rule={rule} onToggle={handleToggle} onEdit={handleEdit} onDelete={handleDelete} onView={handleView} />
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <Card className="bg-swave-surface border-swave-border">
              <CardContent className="p-12 text-center">
                <Zap className="w-16 h-16 text-swave-text-muted mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No Rules Found</h3>
                <p className="text-swave-text-muted">{categoryFilter !== 'all' ? `No ${AUTOMATION_CATEGORIES[categoryFilter]?.label} rules configured` : 'Automation rules will appear here.'}</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="reminders" className="mt-4">
          <ReminderSettingsPanel settings={settings} health={health} saving={savingSettings} onChange={handleSettingsChange} onSave={handleSaveSettings} onRunNow={handleRunAutomations} running={running} />
        </TabsContent>

        <TabsContent value="events" className="mt-4">
          <EventsLog />
        </TabsContent>
      </Tabs>

      <RuleDetailModal rule={selectedRule} isOpen={showDetailModal} onClose={() => setShowDetailModal(false)} />
      <RuleEditorModal rule={editingRule} isOpen={showEditorModal} onClose={() => setShowEditorModal(false)} onSave={handleSaveRule} saving={savingRule} />
    </div>
  );
};

export default AutomationsSection;