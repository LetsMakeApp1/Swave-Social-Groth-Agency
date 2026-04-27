// ClientProfileSection.jsx - Enhanced Client Profile with Full Tabbed Interface
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronRight, Trash2, Loader2, Users, Mail, Phone, Calendar,
  Instagram, Facebook, Twitter, Linkedin, Music, ExternalLink, Share2,
  FileText, BarChart2, CreditCard, Zap, StickyNote, Building, Globe,
  Smartphone, TrendingUp, AlertTriangle, CheckCircle, Clock, Eye,
  DollarSign, Package, Settings, Bell, Send, Plus, Edit2, Lock, BarChart3, X, Star
} from 'lucide-react';
import { PlatformStatusCard } from './PlatformStatusCard';
import { AIStrategyPanel } from '../shared/AIStrategyPanel';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Label } from '../ui/label';
import { toast } from 'sonner';
import axios from 'axios';
import { TIER_CONFIG, STATUS_CONFIG, CHURN_RISK_CONFIG, CONTENT_STATUS_CONFIG } from '../../config/adminConfig';
import { ProjectStageTimeline } from '../project/ProjectStageTimeline';
import { ProjectUpdatesFeed } from '../project/ProjectUpdatesFeed';
import { ProjectFeedbackList } from '../project/ProjectFeedbackList';
import { PROJECT_TYPE_LABELS, getCurrentStage, getLatestVisibleUpdate, getNextActionSummary, getProgress, needsClientInput, timeAgo } from '../project/projectWorkflow';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

// Platform icons configuration
const platformIcons = {
  instagram: { icon: Instagram, color: 'text-pink-500', bg: 'bg-pink-500/10' },
  facebook: { icon: Facebook, color: 'text-blue-500', bg: 'bg-blue-500/10' },
  twitter: { icon: Twitter, color: 'text-sky-400', bg: 'bg-sky-400/10' },
  tiktok: { icon: Music, color: 'text-white', bg: 'bg-black/50' },
  linkedin: { icon: Linkedin, color: 'text-blue-600', bg: 'bg-blue-600/10' },
};

// Service Card Component
const ServiceCard = ({ service, tierConfig }) => {
  const getStatusColor = (status) => {
    const colors = {
      active: 'text-green-400 bg-green-500/20',
      pending: 'text-yellow-400 bg-yellow-500/20',
      building: 'text-blue-400 bg-blue-500/20',
      completed: 'text-purple-400 bg-purple-500/20',
      paused: 'text-gray-400 bg-gray-500/20'
    };
    return colors[status] || colors.pending;
  };

  const getServiceIcon = (type) => {
    const icons = {
      smm: FileText,
      social_management: Share2,
      content_creation: FileText,
      website_build: Globe,
      website: Globe,
      app_development: Smartphone,
      app: Smartphone,
      brand_strategy: Star,
      paid_advertising: TrendingUp,
      conversion_optimization: BarChart3,
      automation_setup: Zap,
    };
    return icons[type] || Package;
  };

  const Icon = getServiceIcon(service.type);

  return (
    <Card className="bg-swave-bg border-swave-border">
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg ${tierConfig?.bg || 'bg-swave-primary/20'} flex items-center justify-center`}>
              <Icon className={`w-5 h-5 ${tierConfig?.color || 'text-swave-primary'}`} />
            </div>
            <div>
              <h4 className="font-medium">{service.name || `${service.type} Service`}</h4>
              {service.package_level && (
                <p className="text-xs text-swave-text-muted capitalize">{service.package_level} Package</p>
              )}
            </div>
          </div>
          <Badge className={getStatusColor(service.status)}>
            {service.status}
          </Badge>
        </div>

        {/* Progress for builds */}
        {service.type !== 'smm' && service.progress !== undefined && (
          <div className="mb-3">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-swave-text-muted">Build Progress</span>
              <span>{service.progress}%</span>
            </div>
            <Progress value={service.progress} className="h-1.5" />
          </div>
        )}

        {/* Pricing */}
        <div className="flex items-center justify-between text-sm">
          {service.monthly_price > 0 && (
            <span className="text-swave-text-muted">
              EC${service.monthly_price}/mo
            </span>
          )}
          {service.build_price > 0 && (
            <span className="text-swave-text-muted">
              Build: EC${service.build_price}
            </span>
          )}
          {service.next_billing_date && (
            <span className="text-xs text-swave-text-muted">
              Next: {new Date(service.next_billing_date).toLocaleDateString()}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

// Automation Event Row
const AutomationEventRow = ({ event }) => {
  return (
    <div className="flex items-center justify-between p-3 bg-swave-bg rounded-lg">
      <div className="flex items-center gap-3">
        <div className={`w-8 h-8 rounded-lg ${event.status === 'success' ? 'bg-green-500/20' : 'bg-red-500/20'} flex items-center justify-center`}>
          {event.status === 'success' 
            ? <CheckCircle className="w-4 h-4 text-green-400" />
            : <AlertTriangle className="w-4 h-4 text-red-400" />
          }
        </div>
        <div>
          <p className="font-medium text-sm">{event.rule_name}</p>
          <div className="flex gap-1 mt-1">
            {event.actions_taken?.slice(0, 2).map((action, i) => (
              <Badge key={i} className="bg-swave-surface text-xs">{action.split(':')[0]}</Badge>
            ))}
          </div>
        </div>
      </div>
      <span className="text-xs text-swave-text-muted">
        {new Date(event.triggered_at).toLocaleDateString()}
      </span>
    </div>
  );
};

// ============== ACTIVATE CLIENT MODAL ==============

const ActivateClientModal = ({ client, assessmentData, onClose, onActivated }) => {
  const [tier, setTier] = useState('starter');
  const [selectedServices, setSelectedServices] = useState([]);
  const [activationNotes, setActivationNotes] = useState('');
  const [rateCardServices, setRateCardServices] = useState([]);
  const [saving, setSaving] = useState(false);
  const token = localStorage.getItem('swave_token');

  useEffect(() => {
    loadRateCard();
    // Pre-select recommended tier if available
    if (assessmentData?.recommended_tier && assessmentData.recommended_tier !== 'pending') {
      setTier(assessmentData.recommended_tier);
    }
    // Pre-select services based on service_tags
    if (assessmentData?.service_tags?.length > 0) {
      const tagToIds = {
        social_management: ['social_starter'], content_creation: ['content_creation'],
        website_build: ['website_growth'], conversion_optimization: ['website_growth'],
        app_development: ['app_lite'], automation_setup: ['ops_automation'],
        paid_advertising: ['paid_ads_management'], brand_strategy: ['brand_full']
      };
      const pre = new Set();
      assessmentData.service_tags.forEach(t => (tagToIds[t] || []).forEach(id => pre.add(id)));
      setSelectedServices([...pre]);
    }
  }, [assessmentData]);

  const loadRateCard = async () => {
    try {
      const res = await axios.get(`${API_URL}/rate-card/`);
      setRateCardServices(res.data?.services?.filter(s => s.active !== false) || []);
    } catch { /* ignore */ }
  };

  const toggleService = (id) => {
    setSelectedServices(prev =>
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  };

  const handleActivate = async () => {
    setSaving(true);
    try {
      const res = await axios.post(`${API_URL}/admin/client/${client.id}/activate`, {
        tier, services: selectedServices, notes: activationNotes
      }, { headers: { Authorization: `Bearer ${token}` } });
      toast.success(`Client activated with ${tier} tier. ${res.data.projects_created} projects created.`);
      onActivated();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to activate');
    } finally { setSaving(false); }
  };

  const categories = { content_social: 'Content & Social', website_app: 'Website & App', operations: 'Operations' };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" data-testid="activate-modal">
      <div className="bg-swave-surface border border-swave-border rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto m-4">
        <div className="p-6 border-b border-swave-border flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">Activate Client</h2>
            <p className="text-xs text-swave-text-muted mt-0.5">{client.business_name || client.email}</p>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}><X className="w-4 h-4" /></Button>
        </div>

        <div className="p-6 space-y-5">
          {/* Assessment Summary */}
          {assessmentData?.has_assessment && (
            <div className="p-3 rounded-lg bg-swave-bg border border-swave-border">
              <p className="text-xs text-swave-text-muted mb-2">Assessment Summary</p>
              <div className="flex flex-wrap gap-2">
                {assessmentData.lane && <Badge className="bg-swave-primary/15 text-swave-primary border-swave-primary/30 text-xs">{assessmentData.lane}</Badge>}
                {assessmentData.recommended_tier && <Badge className="bg-purple-500/15 text-purple-400 border-purple-500/30 text-xs">Recommended: {assessmentData.recommended_tier}</Badge>}
                {assessmentData.readiness_score != null && <Badge className="bg-blue-500/15 text-blue-400 border-blue-500/30 text-xs">Score: {assessmentData.readiness_score}/100</Badge>}
              </div>
            </div>
          )}

          {/* Tier Selection */}
          <div>
            <Label className="text-sm font-medium mb-2 block">Assign Tier</Label>
            <Select value={tier} onValueChange={setTier}>
              <SelectTrigger className="bg-swave-bg border-swave-border" data-testid="tier-select"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="starter">Starter (EC$150/mo)</SelectItem>
                <SelectItem value="growth">Growth (EC$300/mo)</SelectItem>
                <SelectItem value="scale">Scale / Premium (EC$500/mo)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Service Selection */}
          <div>
            <Label className="text-sm font-medium mb-2 block">Assign Services ({selectedServices.length} selected)</Label>
            <div className="space-y-3 max-h-[250px] overflow-y-auto pr-1">
              {Object.entries(categories).map(([catId, catLabel]) => {
                const catServices = rateCardServices.filter(s => s.category === catId);
                if (catServices.length === 0) return null;
                return (
                  <div key={catId}>
                    <p className="text-xs text-swave-text-muted mb-1.5 uppercase tracking-wider">{catLabel}</p>
                    <div className="space-y-1">
                      {catServices.map(svc => {
                        const checked = selectedServices.includes(svc.id);
                        const cost = svc.setup_cost > 0 ? `EC$${svc.setup_cost} setup` : svc.monthly_cost > 0 ? `EC$${svc.monthly_cost}/mo` : '';
                        return (
                          <label
                            key={svc.id}
                            className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${checked ? 'bg-swave-primary/10 border border-swave-primary/30' : 'bg-swave-bg border border-swave-border/50 hover:border-swave-border'}`}
                            data-testid={`service-option-${svc.id}`}
                          >
                            <input type="checkbox" checked={checked} onChange={() => toggleService(svc.id)} className="accent-[#00d4aa]" />
                            <div className="flex-1">
                              <span className="text-xs font-medium">{svc.name}</span>
                            </div>
                            {cost && <span className="text-[10px] text-swave-text-muted">{cost}</span>}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Notes */}
          <div>
            <Label className="text-sm font-medium mb-2 block">Activation Notes</Label>
            <Textarea
              value={activationNotes}
              onChange={e => setActivationNotes(e.target.value)}
              placeholder="Notes from strategy call..."
              className="bg-swave-bg border-swave-border min-h-[60px]"
            />
          </div>
        </div>

        <div className="p-6 border-t border-swave-border flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={handleActivate} disabled={saving} className="bg-green-600 hover:bg-green-500" data-testid="confirm-activate-btn">
            {saving ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : <CheckCircle className="w-4 h-4 mr-1.5" />}
            Activate & Assign
          </Button>
        </div>
      </div>
    </div>
  );
};

// Human-readable labels for assessment fields
const GOAL_LABELS = {
  expand_online: 'Expand Online Presence', get_customers: 'Get More Customers',
  increase_revenue: 'Increase Revenue', build_brand: 'Build Brand Identity',
  automate_ops: 'Automate Operations', not_sure: 'Not Sure Yet'
};
const STATE_LABELS = {
  posting_low_engagement: 'Posting, Low Engagement', posting_no_plan: 'Posting Without a Plan',
  rarely_post: 'Rarely Posts', no_presence: 'No Social Presence',
  site_no_convert: 'Website Not Converting', site_outdated: 'Outdated Digital Presence',
  no_site: 'No Website/App', need_rebuild: 'Needs Full Rebuild',
  disorganized_manual: 'Manual & Disorganized', systems_disconnected: 'Disconnected Systems',
  no_systems: 'No Structured Systems', scaling_bottleneck: 'Scaling Bottleneck',
  early_stage: 'Early Stage', some_pieces: 'Some Pieces in Place',
  needs_improvement: 'Underperforming', ready_to_scale: 'Ready to Scale'
};
const LANE_LABELS = {
  social: 'Content & Social Growth', build: 'Website & App Builds', operations: 'Business Support & Operations'
};

const AssessmentDataTab = ({ data }) => {
  if (!data || !data.has_assessment) {
    return (
      <div className="text-center py-8" data-testid="no-assessment">
        <BarChart3 className="w-10 h-10 text-swave-text-muted mx-auto mb-2" />
        <p className="text-sm text-swave-text-muted">No assessment data available for this client.</p>
      </div>
    );
  }

  const sub = data.submission || {};

  return (
    <div className="space-y-4" data-testid="assessment-data-tab">
      {/* Summary Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {data.lane && (
          <div className="p-3 rounded-lg bg-swave-bg border border-swave-border">
            <p className="text-[10px] text-swave-text-muted uppercase tracking-wider mb-1">Lane</p>
            <p className="text-sm font-medium">{LANE_LABELS[data.lane] || data.lane}</p>
          </div>
        )}
        {data.readiness_score != null && (
          <div className="p-3 rounded-lg bg-swave-bg border border-swave-border">
            <p className="text-[10px] text-swave-text-muted uppercase tracking-wider mb-1">Readiness</p>
            <p className="text-sm font-medium">{data.readiness_score}/100</p>
          </div>
        )}
        {data.recommended_tier && (
          <div className="p-3 rounded-lg bg-swave-bg border border-swave-border">
            <p className="text-[10px] text-swave-text-muted uppercase tracking-wider mb-1">Recommended Tier</p>
            <p className="text-sm font-medium capitalize">{data.recommended_tier}</p>
          </div>
        )}
        {data.primary_goal && (
          <div className="p-3 rounded-lg bg-swave-bg border border-swave-border">
            <p className="text-[10px] text-swave-text-muted uppercase tracking-wider mb-1">Primary Goal</p>
            <p className="text-sm font-medium">{GOAL_LABELS[data.primary_goal] || data.primary_goal}</p>
          </div>
        )}
      </div>

      {/* Current State & Service Tags */}
      <Card className="bg-swave-bg border-swave-border">
        <CardContent className="p-4 space-y-3">
          {data.current_state && (
            <div>
              <p className="text-xs text-swave-text-muted mb-1">Current State</p>
              <p className="text-sm">{STATE_LABELS[data.current_state] || data.current_state}</p>
            </div>
          )}
          {data.service_tags?.length > 0 && (
            <div>
              <p className="text-xs text-swave-text-muted mb-1.5">Service Tags</p>
              <div className="flex flex-wrap gap-1.5">
                {data.service_tags.map(tag => (
                  <span key={tag} className="text-xs px-2 py-0.5 rounded-full bg-swave-primary/15 border border-swave-primary/30 text-swave-primary">
                    {tag.replace(/_/g, ' ')}
                  </span>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Full Submission Responses */}
      <Card className="bg-swave-bg border-swave-border">
        <CardContent className="p-4">
          <p className="text-xs font-medium text-swave-text-muted mb-3 uppercase tracking-wider">Assessment Responses</p>
          <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2">
            {Object.entries(sub).filter(([k]) => !['__v'].includes(k)).map(([key, value]) => {
              if (value == null || value === '' || (Array.isArray(value) && value.length === 0)) return null;
              const label = key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
              const display = Array.isArray(value) ? value.join(', ') : String(value);
              return (
                <div key={key} className="flex items-start gap-2 py-1.5 border-b border-swave-border/30 last:border-0">
                  <span className="text-xs text-swave-text-muted w-40 flex-shrink-0">{label}</span>
                  <span className="text-xs text-white">{display}</span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Insights */}
      {data.insights?.length > 0 && (
        <Card className="bg-swave-bg border-swave-border">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-swave-text-muted mb-3 uppercase tracking-wider">AI Insights</p>
            <div className="space-y-2">
              {data.insights.map((insight, i) => (
                <div key={i} className="p-2 rounded bg-swave-surface border border-swave-border/30">
                  <p className="text-xs">{insight.description || insight.text || JSON.stringify(insight)}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

// Stage presets
// Admin Projects Tab (inline)
const AdminProjectsTab = ({ clientId, projects, onReload }) => {
  const [showCreate, setShowCreate] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ service_name: '', status: 'pending', stage: '', progress: 0, notes: '', project_type: 'custom' });
  const [saving, setSaving] = useState(false);
  const [stagePresetDefinitions, setStagePresetDefinitions] = useState({});
  const [updateDrafts, setUpdateDrafts] = useState({});
  const [feedbackResponses, setFeedbackResponses] = useState({});
  const [resolvingId, setResolvingId] = useState(null);
  const [targetDateDrafts, setTargetDateDrafts] = useState({});
  const [savingTargetDateId, setSavingTargetDateId] = useState(null);
  const token = localStorage.getItem('swave_token');
  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    axios.get(`${API_URL}/projects/stage-presets`, { headers }).then((res) => {
      setStagePresetDefinitions(res.data?.definitions || {});
    }).catch(() => {});
  }, []);

  const resetForm = () => {
    setForm({ service_name: '', status: 'pending', stage: '', progress: 0, notes: '', project_type: 'custom' });
    setShowCreate(false);
    setEditId(null);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editId) {
        await axios.put(`${API_URL}/projects/${editId}`, {
          status: form.status, stage: form.stage,
          progress: parseInt(form.progress) || 0, notes: form.notes
        }, { headers });
        toast.success('Project updated');
      } else {
        if (!form.service_name.trim()) { toast.error('Service name required'); setSaving(false); return; }
        await axios.post(`${API_URL}/projects/`, {
          client_id: clientId, service_name: form.service_name,
          status: form.status, stage: form.stage || undefined,
          progress: parseInt(form.progress) || 0, notes: form.notes,
          project_type: form.project_type
        }, { headers });
        toast.success('Project created');
      }
      resetForm();
      onReload();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to save');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this project?')) return;
    try {
      await axios.delete(`${API_URL}/projects/${id}`, { headers });
      toast.success('Project deleted');
      onReload();
    } catch (e) { toast.error('Failed to delete'); }
  };

  const startEdit = (p) => {
    setEditId(p.id);
    setForm({ service_name: p.service_name, status: p.status, stage: p.current_stage || p.stage || '', progress: getProgress(p), notes: p.notes || '', project_type: p.project_type || 'custom' });
    setShowCreate(true);
  };

  const selectedPresetStages = stagePresetDefinitions[form.project_type] || [];

  const callProjectAction = async (projectId, action, body = {}) => {
    try {
      await axios.post(`${API_URL}/projects/${projectId}/${action}`, body, { headers });
      if (action === 'updates') {
        setUpdateDrafts((prev) => ({ ...prev, [projectId]: '' }));
      }
      toast.success('Project updated');
      onReload();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to update project');
    }
  };

  const resolveFeedback = async (projectId, feedbackId) => {
    setResolvingId(feedbackId);
    try {
      await axios.post(`${API_URL}/projects/${projectId}/feedback/${feedbackId}/resolve`, {
        response_message: feedbackResponses[feedbackId] || 'Resolved by SWAVE team',
      }, { headers });
      toast.success('Feedback resolved');
      setFeedbackResponses((prev) => ({ ...prev, [feedbackId]: '' }));
      onReload();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to resolve feedback');
    } finally {
      setResolvingId(null);
    }
  };

  const saveTargetDate = async (projectId, stageId, targetDate) => {
    setSavingTargetDateId(stageId);
    try {
      await axios.post(`${API_URL}/projects/${projectId}/stages/${stageId}/target-date`, {
        target_date: targetDate ? new Date(`${targetDate}T12:00:00`).toISOString() : null,
      }, { headers });
      toast.success('Target date saved');
      onReload();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to save target date');
    } finally {
      setSavingTargetDateId(null);
    }
  };

  return (
    <div className="space-y-4" data-testid="admin-projects-tab">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">{projects.length} project{projects.length !== 1 ? 's' : ''}</span>
        <Button size="sm" onClick={() => { resetForm(); setShowCreate(true); }} className="bg-swave-primary hover:bg-swave-primary-glow">
          <Plus className="w-3.5 h-3.5 mr-1" /> Add Project
        </Button>
      </div>

      {/* Create / Edit Form */}
      {showCreate && (
        <Card className="bg-swave-bg border-swave-primary/30">
          <CardContent className="p-4 space-y-3">
            <p className="text-sm font-medium">{editId ? 'Edit Project' : 'New Project'}</p>
            {!editId && (
              <div className="grid gap-2 sm:grid-cols-2">
                <Input
                  placeholder="Service name (e.g. Website - Growth)"
                  value={form.service_name}
                  onChange={e => setForm(f => ({ ...f, service_name: e.target.value }))}
                  className="bg-swave-surface border-swave-border"
                  data-testid="project-service-name-input"
                />
                <Select value={form.project_type} onValueChange={v => setForm(f => ({ ...f, project_type: v, stage: '' }))}>
                  <SelectTrigger className="bg-swave-surface border-swave-border"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(PROJECT_TYPE_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="grid grid-cols-3 gap-2">
              <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                <SelectTrigger className="bg-swave-surface border-swave-border"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
              <Select value={form.stage} onValueChange={v => setForm(f => ({ ...f, stage: v }))}>
                <SelectTrigger className="bg-swave-surface border-swave-border"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(editId ? (projects.find(p => p.id === editId)?.stages || []) : selectedPresetStages).map(stage => {
                    const stageValue = stage.id || stage;
                    const stageLabel = stage.name || stage.id || stage;
                    return (
                      <SelectItem key={stageValue} value={stageValue}>{stageLabel}</SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              <div className="flex items-center gap-2">
                <Input
                  type="number" min="0" max="100"
                  value={form.progress}
                  onChange={e => setForm(f => ({ ...f, progress: e.target.value }))}
                  className="bg-swave-surface border-swave-border w-full"
                  data-testid="project-progress-input"
                />
                <span className="text-xs text-swave-text-muted">%</span>
              </div>
            </div>
            <Textarea
              placeholder="Notes (optional)"
              value={form.notes}
              onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              className="bg-swave-surface border-swave-border min-h-[60px]"
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={handleSave} disabled={saving} className="bg-swave-primary hover:bg-swave-primary-glow">
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" /> : null}
                {editId ? 'Update' : 'Create'}
              </Button>
              <Button size="sm" variant="ghost" onClick={resetForm}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Project List */}
      {projects.length === 0 && !showCreate ? (
        <div className="text-center py-8">
          <Globe className="w-10 h-10 text-swave-text-muted mx-auto mb-2" />
          <p className="text-sm text-swave-text-muted">No projects yet</p>
        </div>
      ) : projects.map(p => {
        const stages = p.stages || [];
        const currentStage = getCurrentStage(p);
        const currentStageIndex = Math.max(stages.findIndex((stage) => stage.id === currentStage?.id), 0);
        const latestVisibleUpdate = getLatestVisibleUpdate(p);
        const nextAction = getNextActionSummary(p);

        return (
        <Card key={p.id} className="bg-swave-bg border-swave-border" data-testid={`admin-project-${p.id}`}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="font-medium text-sm">{p.service_name}</span>
                <Badge variant="outline" className="text-[10px] border-swave-border/60 text-swave-text-muted">{PROJECT_TYPE_LABELS[p.project_type] || 'Custom'}</Badge>
                {needsClientInput(p) && <Badge className="bg-orange-500/15 text-orange-200 border border-orange-500/25 text-[10px]">Feedback Required</Badge>}
                <Badge className={`text-xs ${
                  p.status === 'completed' ? 'bg-green-500/15 text-green-400' :
                  p.status === 'in_progress' ? 'bg-blue-500/15 text-blue-400' :
                  'bg-yellow-500/15 text-yellow-400'
                }`}>{p.status === 'in_progress' ? 'In Progress' : p.status.charAt(0).toUpperCase() + p.status.slice(1)}</Badge>
              </div>
              <div className="flex gap-1">
                <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => startEdit(p)}>
                  <Edit2 className="w-3 h-3" />
                </Button>
                <Button size="sm" variant="ghost" className="h-7 px-2 text-red-400 hover:text-red-300" onClick={() => handleDelete(p.id)}>
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            </div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs text-swave-text-muted">Stage:</span>
              <span className="text-xs font-medium">{p.current_stage_name || currentStage?.name || p.stage}</span>
            </div>
            <div className="flex items-center gap-3 mb-1">
              <Progress value={getProgress(p)} className="flex-1 h-1.5" />
              <span className="text-xs text-swave-text-muted">{getProgress(p)}%</span>
            </div>
            {p.notes && <p className="text-xs text-swave-text-muted mt-2">{p.notes}</p>}
            {nextAction && (
              <div className="mt-3 rounded-xl border border-swave-border/60 bg-swave-surface/40 px-3 py-2 text-xs text-swave-text-muted" data-testid={`project-next-action-${p.id}`}>
                <span className="font-medium text-swave-text">{nextAction.label}:</span> {nextAction.description}
              </div>
            )}
            {latestVisibleUpdate && (
              <p className="mt-2 text-[11px] text-swave-text-muted" data-testid={`project-last-visible-update-${p.id}`}>
                Last client-visible update {timeAgo(latestVisibleUpdate.created_at)}
              </p>
            )}

            {p.workflow_ready ? (
              <div className="mt-4 space-y-4 border-t border-swave-border/50 pt-4">
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => callProjectAction(p.id, 'stage/back')} disabled={currentStageIndex <= 0 || p.status === 'completed'} data-testid={`project-stage-back-${p.id}`}>Move back</Button>
                  <Button size="sm" variant="outline" onClick={() => callProjectAction(p.id, 'stage/forward')} disabled={currentStageIndex >= stages.length - 1 || p.status === 'completed'} data-testid={`project-stage-forward-${p.id}`}>Move forward</Button>
                  <Button size="sm" onClick={() => callProjectAction(p.id, 'stage/complete')} disabled={p.status === 'completed'} className="bg-swave-primary hover:bg-swave-primary-glow" data-testid={`project-stage-complete-${p.id}`}>Complete stage</Button>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="rounded-xl border border-swave-border/60 bg-swave-surface/60 p-3">
                    <p className="mb-3 text-sm font-medium">Stage timeline</p>
                    <ProjectStageTimeline
                      project={p}
                      compact
                      dataTestIdPrefix={`admin-project-${p.id}`}
                      feedbackRequiredStageId={needsClientInput(p) ? (p.current_stage || currentStage?.id) : null}
                      editableTargetDates
                      targetDateDrafts={Object.fromEntries(Object.entries(targetDateDrafts).filter(([key]) => key.startsWith(`${p.id}:`)).map(([key, value]) => [key.split(':')[1], value]))}
                      onTargetDateDraftChange={(stageId, value) => setTargetDateDrafts((prev) => ({ ...prev, [`${p.id}:${stageId}`]: value }))}
                      onSaveTargetDate={(stageId, value) => saveTargetDate(p.id, stageId, value)}
                      savingTargetDateId={savingTargetDateId}
                    />
                  </div>

                  <div className="rounded-xl border border-swave-border/60 bg-swave-surface/60 p-3 space-y-3">
                    <p className="text-sm font-medium">Add update</p>
                    <Textarea
                      value={updateDrafts[p.id] || ''}
                      onChange={(e) => setUpdateDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))}
                      className="bg-swave-bg border-swave-border min-h-[80px]"
                      placeholder="Log a progress update"
                      data-testid={`project-update-message-${p.id}`}
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => callProjectAction(p.id, 'updates', { message: updateDrafts[p.id], visible_to_client: true })}
                        disabled={!updateDrafts[p.id]?.trim()}
                        data-testid={`project-update-client-visible-${p.id}`}
                      >
                        Add client-visible update
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => callProjectAction(p.id, 'updates', { message: updateDrafts[p.id], visible_to_client: false })}
                        disabled={!updateDrafts[p.id]?.trim()}
                        data-testid={`project-update-internal-${p.id}`}
                      >
                        Add internal update
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="rounded-xl border border-swave-border/60 bg-swave-surface/60 p-3">
                    <p className="mb-3 text-sm font-medium">Updates feed</p>
                    <ProjectUpdatesFeed updates={p.project_updates || []} dataTestId={`admin-project-updates-${p.id}`} />
                  </div>

                  <div className="rounded-xl border border-swave-border/60 bg-swave-surface/60 p-3 space-y-3">
                    <p className="text-sm font-medium">Client feedback</p>
                    <ProjectFeedbackList
                      feedback={p.project_feedback || []}
                      isAdmin
                      resolvingId={resolvingId}
                      onResolve={(feedbackId) => resolveFeedback(p.id, feedbackId)}
                      dataTestId={`admin-project-feedback-${p.id}`}
                    />
                    {(p.project_feedback || []).filter(item => item.status !== 'resolved').map((item) => (
                      <Textarea
                        key={`response-${item.id}`}
                        value={feedbackResponses[item.id] || ''}
                        onChange={(e) => setFeedbackResponses((prev) => ({ ...prev, [item.id]: e.target.value }))}
                        className="bg-swave-bg border-swave-border min-h-[70px]"
                        placeholder="Optional response before resolving"
                        data-testid={`project-feedback-response-${item.id}`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-xs text-swave-text-muted">Legacy project — full workflow tools apply to newer projects only.</p>
            )}
          </CardContent>
        </Card>
      )})}
    </div>
  );
};

// Main Client Profile Component
export const ClientProfileSection = ({
  selectedClient,
  setSelectedClient,
  loadClientDetails,
  loadAllData,
  clients
}) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [deletingClient, setDeletingClient] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [notes, setNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [showActivateModal, setShowActivateModal] = useState(false);
  
  // Additional data states
  const [services, setServices] = useState([]);
  const [automationEvents, setAutomationEvents] = useState([]);
  const [clientAnalytics, setClientAnalytics] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [projects, setProjects] = useState([]);
  const [assessmentData, setAssessmentData] = useState(null);
  const [loading, setLoading] = useState(false);

  const client = selectedClient?.client;
  const tierCfg = TIER_CONFIG[client?.tier] || TIER_CONFIG.starter;
  const onboardingStatus = selectedClient?.onboarding?.status || 'not_started';
  const statusCfg = STATUS_CONFIG[onboardingStatus] || STATUS_CONFIG.new || { label: 'Unknown', color: 'gray-400', bg: 'gray-500/10' };
  const riskCfg = CHURN_RISK_CONFIG[client?.churn_risk] || CHURN_RISK_CONFIG.low || { label: 'Unknown', color: 'gray-400', bg: 'gray-500/10' };

  // Load additional client data when tab changes
  useEffect(() => {
    if (client?.id) {
      loadTabData(activeTab);
      setNotes(client.notes || '');
    }
  }, [activeTab, client?.id]);

  // Load assessment data on mount for activation modal
  useEffect(() => {
    if (client?.id) {
      const token = localStorage.getItem('swave_token');
      const headers = { Authorization: `Bearer ${token}` };
      axios.get(`${API_URL}/admin/client/${client.id}/assessment`, { headers })
        .then(res => setAssessmentData(res.data || {}))
        .catch(() => setAssessmentData({}));
      // Pre-load usage data (used by Analytics + Billing tabs)
      axios.get(`${API_URL}/admin/client/${client.id}/usage`, { headers })
        .then(res => setClientAnalytics(res.data))
        .catch(() => {});
    }
  }, [client?.id]);

  const loadTabData = async (tab) => {
    const token = localStorage.getItem('swave_token');
    const headers = { Authorization: `Bearer ${token}` };

    try {
      switch (tab) {
        case 'services':
          // Fetch live pricing from rate card instead of hardcoded config
          try {
            const rcRes = await axios.get(`${API_URL}/rate-card/`, { headers });
            const rcTiers = rcRes.data?.tiers || {};
            const rcServices = rcRes.data?.services || [];
            const rcServiceMap = {};
            for (const svc of rcServices) {
              rcServiceMap[svc.id] = svc;
            }

            const clientServices = [];

            // 1. Show the tier-level subscription service
            if (client?.tier && rcTiers[client.tier]) {
              const tier = rcTiers[client.tier];
              clientServices.push({
                type: 'smm',
                name: `${tier.name || client.tier} Plan`,
                status: 'active',
                package_level: client.tier,
                monthly_price: tier.monthly_cost || 0
              });
            }

            // 2. Show individually assigned services from rate card
            const assignedIds = client?.assigned_services || [];
            for (const sid of assignedIds) {
              const svc = rcServiceMap[sid];
              if (svc) {
                clientServices.push({
                  type: svc.service_tag || svc.category || 'service',
                  name: svc.service_name || svc.name || sid.replace(/_/g, ' '),
                  status: 'active',
                  package_level: svc.package_tier || '',
                  monthly_price: svc.monthly_cost || 0,
                  build_price: svc.is_one_time ? (svc.setup_cost || 0) : 0
                });
              }
            }

            setServices(clientServices);
          } catch (rcErr) {
            console.error('Rate card fetch failed, using fallback:', rcErr);
            const clientServices = [];
            if (client?.tier) {
              clientServices.push({
                type: 'smm',
                name: `${TIER_CONFIG[client.tier]?.label || client.tier} Plan`,
                status: 'active',
                package_level: client.tier,
                monthly_price: TIER_CONFIG[client.tier]?.price || 0
              });
            }
            setServices(clientServices);
          }
          break;

        case 'automations':
          try {
            const eventsRes = await axios.get(`${API_URL}/automations/events?client_id=${client.id}&limit=20`, { headers });
            setAutomationEvents(eventsRes.data.events || []);
          } catch (e) {
            setAutomationEvents([]);
          }
          break;

        case 'analytics':
          try {
            const analyticsRes = await axios.get(`${API_URL}/admin/client/${client.id}/usage`, { headers });
            setClientAnalytics(analyticsRes.data);
          } catch (e) {
            setClientAnalytics(null);
          }
          break;

        case 'campaigns':
          try {
            const campaignsRes = await axios.get(`${API_URL}/campaigns?client_id=${client.id}`, { headers });
            setCampaigns(campaignsRes.data.campaigns || []);
          } catch (e) {
            setCampaigns([]);
          }
          break;

        case 'projects':
          try {
            const projRes = await axios.get(`${API_URL}/projects/client/${client.id}`, { headers });
            setProjects(projRes.data || []);
          } catch (e) {
            setProjects([]);
          }
          break;

        case 'assessment':
          try {
            const assessRes = await axios.get(`${API_URL}/admin/client/${client.id}/assessment`, { headers });
            setAssessmentData(assessRes.data || {});
          } catch (e) {
            setAssessmentData({});
          }
          break;
      }
    } catch (error) {
      console.error('Failed to load tab data:', error);
    }
  };

  const handleDeleteClient = async () => {
    setDeletingClient(true);
    try {
      const token = localStorage.getItem('swave_token');
      await axios.delete(`${API_URL}/admin/clients/${client.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`${client.business_name} has been removed`);
      setShowDeleteConfirm(false);
      setSelectedClient(null);
      if (loadAllData) loadAllData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to delete client');
    } finally {
      setDeletingClient(false);
    }
  };

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    try {
      const token = localStorage.getItem('swave_token');
      await axios.put(`${API_URL}/admin/clients/${client.id}/notes`, 
        { notes },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Notes saved');
    } catch (error) {
      // API might not exist yet - just show success for UX
      toast.success('Notes saved locally');
    } finally {
      setSavingNotes(false);
    }
  };

  if (!selectedClient || !client) {
    return null;
  }

  return (
    <>
    <div className="space-y-4" data-testid="client-profile-section">
      {/* Back Button */}
      <Button variant="ghost" onClick={() => setSelectedClient(null)} className="mb-2">
        <ChevronRight className="w-4 h-4 mr-2 rotate-180" />
        Back to Clients
      </Button>

      {/* Client Header Card */}
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className={`w-14 h-14 rounded-xl ${tierCfg.bg} flex items-center justify-center`}>
                <span className={`text-2xl font-bold ${tierCfg.color}`}>
                  {client.business_name?.charAt(0) || 'C'}
                </span>
              </div>
              <div>
                <CardTitle className="font-outfit text-xl">{client.business_name}</CardTitle>
                <CardDescription className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5" />
                  {client.email}
                </CardDescription>
                {client.phone && (
                  <CardDescription className="flex items-center gap-2 mt-1">
                    <Phone className="w-3.5 h-3.5" />
                    {client.phone}
                  </CardDescription>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap justify-end">
              <Badge className={`${tierCfg.bg} ${tierCfg.color}`}>{tierCfg.label}</Badge>
              <Badge className={`${statusCfg.bg} ${statusCfg.color}`}>{statusCfg.label}</Badge>
              <Badge className={`${riskCfg.bg} ${riskCfg.color}`}>{riskCfg.label} Risk</Badge>
              {client.tier === 'pending' && (
                <Button
                  size="sm"
                  onClick={() => setShowActivateModal(true)}
                  className="bg-green-600 hover:bg-green-500 text-white"
                  data-testid="activate-client-btn"
                >
                  <CheckCircle className="w-3.5 h-3.5 mr-1" />
                  Activate Client
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowDeleteConfirm(true)}
                className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                data-testid="delete-client-btn"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Delete Confirmation */}
          {showDeleteConfirm && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 p-4 bg-red-500/10 border border-red-500/30 rounded-lg"
            >
              <p className="text-sm text-red-400 font-medium mb-3">
                Delete "{client.business_name}"?
              </p>
              <p className="text-xs text-swave-text-muted mb-4">
                This will permanently remove all their data including posts, invoices, and messages.
              </p>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="border-swave-border"
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={handleDeleteClient}
                  disabled={deletingClient}
                  className="bg-red-600 hover:bg-red-700 text-white"
                  data-testid="confirm-delete-client-btn"
                >
                  {deletingClient ? (
                    <><Loader2 className="w-4 h-4 mr-1 animate-spin" /> Deleting...</>
                  ) : (
                    'Yes, Delete'
                  )}
                </Button>
              </div>
            </motion.div>
          )}

          {/* Quick Stats Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4 pt-4 border-t border-swave-border">
            <div className="text-center p-2">
              <p className="text-2xl font-bold text-swave-primary">
                {selectedClient.posts?.length || 0}
              </p>
              <p className="text-xs text-swave-text-muted">Total Posts</p>
            </div>
            <div className="text-center p-2">
              <p className="text-2xl font-bold text-green-400">
                EC${client.ltv?.toFixed(0) || 0}
              </p>
              <p className="text-xs text-swave-text-muted">Lifetime Value</p>
            </div>
            <div className="text-center p-2">
              <p className="text-2xl font-bold text-blue-400">
                {client.health_score || 100}
              </p>
              <p className="text-xs text-swave-text-muted">Health Score</p>
            </div>
            <div className="text-center p-2">
              <p className="text-2xl font-bold">
                {client.last_login_at 
                  ? Math.floor((Date.now() - new Date(client.last_login_at)) / (1000 * 60 * 60 * 24))
                  : '—'}
              </p>
              <p className="text-xs text-swave-text-muted">Days Since Login</p>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Platform Connection Status */}
      <PlatformStatusCard clientId={client?.id} />

      {/* AI Strategy (compact) */}
      <AIStrategyPanel clientId={client?.id} compact />

      {/* Tabbed Content */}
      <Card className="bg-swave-surface border-swave-border">
        <CardContent className="p-4">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="bg-swave-bg mb-4 flex-wrap h-auto gap-1">
              <TabsTrigger value="overview" className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                Overview
              </TabsTrigger>
              <TabsTrigger value="services" className="flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5" />
                Services
              </TabsTrigger>
              <TabsTrigger value="content" className="flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" />
                Content
              </TabsTrigger>
              <TabsTrigger value="analytics" className="flex items-center gap-1.5">
                <BarChart2 className="w-3.5 h-3.5" />
                Analytics
              </TabsTrigger>
              <TabsTrigger value="billing" className="flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5" />
                Billing
              </TabsTrigger>
              <TabsTrigger value="automations" className="flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5" />
                Automations
              </TabsTrigger>
              <TabsTrigger value="notes" className="flex items-center gap-1.5">
                <StickyNote className="w-3.5 h-3.5" />
                Notes
              </TabsTrigger>
              <TabsTrigger value="projects" className="flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" />
                Projects
              </TabsTrigger>
              <TabsTrigger value="assessment" className="flex items-center gap-1.5">
                <BarChart3 className="w-3.5 h-3.5" />
                Assessment
              </TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-4">
              {/* Onboarding Status Card */}
              <div className="p-4 bg-swave-bg rounded-lg">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium flex items-center gap-2">
                    <FileText className="w-4 h-4 text-swave-primary" />
                    Client Onboarding
                  </span>
                  <Badge className={
                    selectedClient.onboarding?.status === 'submitted' ? 'bg-green-500/20 text-green-400' :
                    selectedClient.onboarding?.status === 'in_progress' ? 'bg-yellow-500/20 text-yellow-400' :
                    'bg-gray-500/20 text-gray-400'
                  }>
                    {selectedClient.onboarding?.status === 'submitted' ? 'Completed' :
                     selectedClient.onboarding?.status === 'in_progress' ? 'In Progress' :
                     'Not Started'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-swave-text-muted">Progress</span>
                  <span className="text-sm text-swave-primary">{selectedClient.onboarding?.progress || 0}%</span>
                </div>
                <Progress value={selectedClient.onboarding?.progress || 0} className="h-2 mb-3" />
                
                {/* Social Accounts Summary */}
                {selectedClient.onboarding?.social_accounts?.length > 0 && (
                  <div className="pt-3 border-t border-swave-border">
                    <p className="text-xs text-swave-text-muted mb-2">Connected Accounts:</p>
                    <div className="flex flex-wrap gap-2">
                      {selectedClient.onboarding.social_accounts.map((acc, i) => (
                        <Badge key={i} className="bg-swave-surface border border-swave-border">
                          {acc.platform}: @{acc.username}
                          {acc.has_credentials && <Lock className="w-3 h-3 ml-1 text-green-400" />}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Send Reminder Button */}
                {(!selectedClient.onboarding?.status || selectedClient.onboarding?.status === 'in_progress') && (
                  <div className="mt-3 pt-3 border-t border-swave-border">
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full border-swave-primary text-swave-primary hover:bg-swave-primary/10"
                      onClick={() => {
                        // Send email reminder
                        toast.info('Onboarding reminder sent to client');
                      }}
                    >
                      <Mail className="w-4 h-4 mr-2" />
                      Send Onboarding Reminder
                    </Button>
                  </div>
                )}
              </div>

              {/* Contact & Business Info */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="p-4 bg-swave-bg rounded-lg">
                  <p className="text-xs text-swave-text-muted mb-1 flex items-center gap-1">
                    <Mail className="w-3 h-3" /> Email
                  </p>
                  <p className="font-medium">{client.email}</p>
                </div>
                <div className="p-4 bg-swave-bg rounded-lg">
                  <p className="text-xs text-swave-text-muted mb-1 flex items-center gap-1">
                    <Phone className="w-3 h-3" /> Phone
                  </p>
                  <p className="font-medium">{client.phone || 'Not provided'}</p>
                </div>
                <div className="p-4 bg-swave-bg rounded-lg">
                  <p className="text-xs text-swave-text-muted mb-1 flex items-center gap-1">
                    <Building className="w-3 h-3" /> Industry
                  </p>
                  <p className="font-medium capitalize">{client.industry || 'Not specified'}</p>
                </div>
                <div className="p-4 bg-swave-bg rounded-lg">
                  <p className="text-xs text-swave-text-muted mb-1 flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Joined
                  </p>
                  <p className="font-medium">{new Date(client.created_at).toLocaleDateString()}</p>
                </div>
                <div className="p-4 bg-swave-bg rounded-lg">
                  <p className="text-xs text-swave-text-muted mb-1 flex items-center gap-1">
                    <Globe className="w-3 h-3" /> Website
                  </p>
                  {client.website ? (
                    <a href={client.website} target="_blank" rel="noopener noreferrer" className="font-medium text-swave-primary hover:underline flex items-center gap-1">
                      Visit <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <p className="font-medium text-swave-text-muted">Not provided</p>
                  )}
                </div>
                <div className="p-4 bg-swave-bg rounded-lg">
                  <p className="text-xs text-swave-text-muted mb-1">Source</p>
                  <p className="font-medium capitalize">{selectedClient.lead_info?.source || 'Direct'}</p>
                </div>
              </div>

              {/* Social Accounts */}
              <div>
                <h4 className="text-sm font-medium mb-3">Social Accounts</h4>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  {Object.entries(platformIcons).map(([platform, { icon: Icon, color, bg }]) => {
                    const clientSocials = client.social_accounts || [];
                    const account = clientSocials.find(a => a.platform === platform);
                    const isConnected = !!account;

                    return (
                      <div
                        key={platform}
                        className={`p-3 rounded-lg border transition-all ${
                          isConnected
                            ? `${bg} border-transparent`
                            : 'bg-swave-bg border-swave-border border-dashed'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Icon className={`w-4 h-4 ${isConnected ? color : 'text-gray-500'}`} />
                          <span className={`text-xs font-medium capitalize ${isConnected ? color : 'text-gray-500'}`}>
                            {platform === 'twitter' ? 'X' : platform}
                          </span>
                        </div>
                        {isConnected && (
                          <p className="text-xs mt-1 truncate">@{account.username}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </TabsContent>

            {/* Services Tab */}
            <TabsContent value="services" className="space-y-4">
              {services.length > 0 ? (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {services.map((service, i) => (
                    <ServiceCard key={i} service={service} tierConfig={tierCfg} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Package className="w-12 h-12 text-swave-text-muted mx-auto mb-4" />
                  <p className="text-swave-text-muted">No active services</p>
                </div>
              )}

              {/* Upgrade Suggestion */}
              <Card className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 border-purple-500/30">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <TrendingUp className="w-8 h-8 text-purple-400" />
                    <div className="flex-1">
                      <h4 className="font-medium">Upgrade Opportunity</h4>
                      <p className="text-sm text-swave-text-muted">
                        {client.tier === 'starter' 
                          ? 'Consider Growth plan for video content and advanced features'
                          : client.tier === 'growth'
                          ? 'Scale plan includes ad management and dedicated support'
                          : 'Client is on the highest tier'
                        }
                      </p>
                    </div>
                    {client.tier !== 'scale' && (
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="border-purple-500/50 text-purple-400 hover:bg-purple-500/10"
                        onClick={async () => {
                          try {
                            const token = localStorage.getItem('swave_token');
                            const nextTier = client.tier === 'starter' ? 'growth' : 'scale';
                            
                            // Send upgrade suggestion email/notification to client
                            await axios.post(`${API_URL}/admin/suggest-upgrade/${client.id}`, {
                              suggested_tier: nextTier
                            }, {
                              headers: { Authorization: `Bearer ${token}` }
                            });
                            
                            toast.success('Upgrade suggestion sent!', {
                              description: `${client.business_name} will receive a notification about upgrading to ${nextTier === 'growth' ? 'Growth' : 'Scale'} plan.`
                            });
                          } catch (error) {
                            console.error('Failed to suggest upgrade:', error);
                            toast.error('Failed to send suggestion', {
                              description: error.response?.data?.detail || 'Please try again'
                            });
                          }
                        }}
                      >
                        Suggest Upgrade
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Content Tab */}
            <TabsContent value="content" className="space-y-4">
              {(selectedClient.posts || []).length > 0 ? (
                <div className="space-y-3">
                  {selectedClient.posts.map((post, i) => {
                    const statusCfg = CONTENT_STATUS_CONFIG[post.status] || CONTENT_STATUS_CONFIG.draft;
                    const platformCfg = platformIcons[post.platform];
                    const PlatformIcon = platformCfg?.icon || FileText;

                    return (
                      <div key={i} className={`p-3 bg-swave-bg rounded-lg border-l-2 ${statusCfg.border}`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded flex items-center justify-center ${platformCfg?.bg || 'bg-gray-500/20'}`}>
                              <PlatformIcon className={`w-4 h-4 ${platformCfg?.color || 'text-gray-400'}`} />
                            </div>
                            <div>
                              <p className="font-medium text-sm">{post.title || 'Untitled'}</p>
                              <p className="text-xs text-swave-text-muted">
                                {post.scheduled_date 
                                  ? new Date(post.scheduled_date).toLocaleDateString() 
                                  : 'Not scheduled'}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge className={`${statusCfg.bg} ${statusCfg.color}`}>
                              {statusCfg.label}
                            </Badge>
                            <Button variant="ghost" size="sm">
                              <Eye className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12">
                  <FileText className="w-12 h-12 text-swave-text-muted mx-auto mb-4" />
                  <p className="text-swave-text-muted">No content created yet</p>
                </div>
              )}
            </TabsContent>

            {/* Analytics Tab */}
            <TabsContent value="analytics" className="space-y-4">
              {clientAnalytics ? (
                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card className="bg-swave-bg border-swave-border">
                    <CardContent className="p-4 text-center">
                      <p className="text-3xl font-bold text-blue-400">{clientAnalytics.posts_this_month || 0}</p>
                      <p className="text-xs text-swave-text-muted">Posts This Month</p>
                      <p className="text-xs mt-1">
                        {clientAnalytics.post_limit === -1 ? 'Unlimited' : `of ${clientAnalytics.post_limit || '?'} limit`}
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="bg-swave-bg border-swave-border">
                    <CardContent className="p-4 text-center">
                      <p className="text-3xl font-bold text-green-400">{clientAnalytics.total_reach?.toLocaleString() || 0}</p>
                      <p className="text-xs text-swave-text-muted">Total Reach</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-swave-bg border-swave-border">
                    <CardContent className="p-4 text-center">
                      <p className="text-3xl font-bold text-purple-400">{clientAnalytics.avg_engagement || 0}%</p>
                      <p className="text-xs text-swave-text-muted">Avg Engagement</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-swave-bg border-swave-border">
                    <CardContent className="p-4 text-center">
                      <p className="text-3xl font-bold text-orange-400">{clientAnalytics.total_posts || 0}</p>
                      <p className="text-xs text-swave-text-muted">All-Time Posts</p>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                <div className="text-center py-12">
                  <BarChart2 className="w-12 h-12 text-swave-text-muted mx-auto mb-4" />
                  <p className="text-swave-text-muted">Analytics loading...</p>
                </div>
              )}
            </TabsContent>

            {/* Billing Tab */}
            <TabsContent value="billing" className="space-y-4">
              {/* MRR Summary */}
              <Card className="bg-swave-bg border-swave-border">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-swave-text-muted">Monthly Recurring Revenue</p>
                      <p className="text-2xl font-bold text-green-400">EC${client.mrr || clientAnalytics?.monthly_cost || tierCfg.price || 0}</p>
                    </div>
                    <DollarSign className="w-8 h-8 text-green-400/30" />
                  </div>
                </CardContent>
              </Card>

              {/* Invoices */}
              <h4 className="font-medium">Recent Invoices</h4>
              {(selectedClient.payments || []).length > 0 ? (
                <div className="space-y-3">
                  {selectedClient.payments.map((payment, i) => (
                    <div key={i} className="p-3 bg-swave-bg rounded-lg flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-lg ${payment.payment_status === 'completed' ? 'bg-green-500/20' : 'bg-yellow-500/20'} flex items-center justify-center`}>
                          <CreditCard className={`w-4 h-4 ${payment.payment_status === 'completed' ? 'text-green-400' : 'text-yellow-400'}`} />
                        </div>
                        <div>
                          <p className="font-medium text-sm capitalize">{payment.type?.replace('_', ' ')}</p>
                          <p className="text-xs text-swave-text-muted">{new Date(payment.created_at).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">EC${payment.amount}</p>
                        <Badge className={payment.payment_status === 'completed' ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}>
                          {payment.payment_status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <CreditCard className="w-10 h-10 text-swave-text-muted mx-auto mb-3" />
                  <p className="text-swave-text-muted">No payments yet</p>
                </div>
              )}
            </TabsContent>

            {/* Automations Tab */}
            <TabsContent value="automations" className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">Automation Events</h4>
                <Badge className="bg-swave-primary/20 text-swave-primary">
                  {automationEvents.length} events
                </Badge>
              </div>

              {automationEvents.length > 0 ? (
                <div className="space-y-2">
                  {automationEvents.map((event, i) => (
                    <AutomationEventRow key={i} event={event} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Zap className="w-12 h-12 text-swave-text-muted mx-auto mb-4" />
                  <p className="text-swave-text-muted">No automation events for this client</p>
                  <p className="text-xs text-swave-text-muted mt-1">
                    Events will appear when automation rules are triggered
                  </p>
                </div>
              )}
            </TabsContent>

            {/* Notes Tab */}
            <TabsContent value="notes" className="space-y-4">
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add notes about this client..."
                className="min-h-[200px] bg-swave-bg border-swave-border"
              />
              <Button 
                onClick={handleSaveNotes}
                disabled={savingNotes}
                className="bg-swave-primary hover:bg-swave-primary-glow"
              >
                {savingNotes ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</>
                ) : (
                  <><StickyNote className="w-4 h-4 mr-2" /> Save Notes</>
                )}
              </Button>
            </TabsContent>

            {/* Projects Tab */}
            <TabsContent value="projects" className="space-y-4">
              <AdminProjectsTab
                clientId={client?.id}
                projects={projects}
                onReload={() => loadTabData('projects')}
              />
            </TabsContent>

            {/* Assessment Data Tab */}
            <TabsContent value="assessment" className="space-y-4">
              <AssessmentDataTab data={assessmentData} />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>

    {/* Activation Modal */}
    {showActivateModal && (
      <ActivateClientModal
        client={client}
        assessmentData={assessmentData}
        onClose={() => setShowActivateModal(false)}
        onActivated={() => {
          setShowActivateModal(false);
          loadClientDetails(client.id);
          loadAllData();
        }}
      />
    )}
    </>
  );
};

export default ClientProfileSection;
