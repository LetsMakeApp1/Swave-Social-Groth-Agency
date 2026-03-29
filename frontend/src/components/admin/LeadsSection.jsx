import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { toast } from 'sonner';
import {
  UserPlus, Search, Phone, Mail, ExternalLink, ArrowRight,
  Clock, Target, ChevronDown, X, Plus,
  Users, Flame, AlertCircle, Percent, Eye, Pencil, Trash2, Check
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const STATUS_OPTIONS = [
  { value: 'new', label: 'New', color: 'bg-rose-500/15 text-rose-400 border-rose-500/30', dot: 'bg-rose-400' },
  { value: 'contacted', label: 'Contacted', color: 'bg-amber-500/15 text-amber-400 border-amber-500/30', dot: 'bg-amber-400' },
  { value: 'qualified', label: 'Qualified', color: 'bg-sky-500/15 text-sky-400 border-sky-500/30', dot: 'bg-sky-400' },
  { value: 'proposal_sent', label: 'Proposal Sent', color: 'bg-violet-500/15 text-violet-400 border-violet-500/30', dot: 'bg-violet-400' },
  { value: 'converted', label: 'Converted', color: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30', dot: 'bg-emerald-400' },
  { value: 'lost', label: 'Lost', color: 'bg-red-500/15 text-red-400 border-red-500/30', dot: 'bg-red-400' },
];

const SOURCE_LABELS = { website: 'Website', assessment: 'Assessment', quiz: 'Assessment', instagram: 'Instagram', whatsapp: 'WhatsApp', proposal: 'Proposal', manual: 'Manual', other: 'Other' };
const BUDGET_LABELS = { under_500: 'Under $500', '500_1000': '$500–$1K', '500_1500': '$500–$1.5K', '1000_2000': '$1K–$2K', '1500_3000': '$1.5K–$3K', '2000_5000': '$2K–$5K', '5000_plus': '$5K+', over_3000: '$3K+', flexible: 'Flexible' };
const TIMELINE_LABELS = { asap: 'ASAP', month: 'Within 1 month', this_month: 'This month', quarter: 'Within 3 months', '1_3_months': '1–3 months', exploring: 'Exploring' };
const STAGE_LABELS = { idea: 'Idea', launching: 'Launching', startup: 'Startup', early: 'Early Stage', new: 'New', established: 'Established', scaling: 'Scaling' };
const LOST_REASON_OPTIONS = [
  { value: 'no_budget', label: 'No budget' },
  { value: 'not_ready', label: 'Not ready' },
  { value: 'ghosted', label: 'Ghosted' },
];
const LOST_REASON_LABELS = Object.fromEntries(LOST_REASON_OPTIONS.map(option => [option.value, option.label]));
const PIPELINE_STAGES = [
  { value: 'new', label: 'New', description: 'Fresh in. Review fast.', accent: 'text-rose-400 border-rose-500/25 bg-rose-500/8' },
  { value: 'contacted', label: 'Contacted', description: 'Conversation started.', accent: 'text-amber-400 border-amber-500/25 bg-amber-500/8' },
  { value: 'qualified', label: 'Qualified', description: 'Real opportunity confirmed.', accent: 'text-sky-400 border-sky-500/25 bg-sky-500/8' },
  { value: 'proposal_sent', label: 'Proposal Sent', description: 'Pricing or plan shared.', accent: 'text-violet-400 border-violet-500/25 bg-violet-500/8' },
  { value: 'converted', label: 'Converted', description: 'Client activated.', accent: 'text-emerald-400 border-emerald-500/25 bg-emerald-500/8' },
];
const PIPELINE_ORDER = { new: 0, contacted: 1, qualified: 2, proposal_sent: 3, converted: 4, lost: 5 };

const QUICK_FILTERS = [
  { id: 'all', label: 'All Leads', icon: Users },
  { id: 'high', label: 'High Value', icon: Flame },
  { id: 'website', label: 'Website', icon: ExternalLink },
  { id: 'whatsapp', label: 'WhatsApp', icon: Phone },
  { id: 'ready', label: 'Ready to Close', icon: Target },
];
const SCORE_FORMULA = 'Budget (0-3) + Timeline (0-3) + Mindset (0-2) + Service Fit (0-2)';

function ScoreBadge({ score, label }) {
  const colors = { high: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30', medium: 'bg-amber-500/15 text-amber-400 border-amber-500/30', low: 'bg-slate-500/15 text-slate-400 border-slate-500/30' };
  return (
    <span data-testid={`lead-score-${label}`} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${colors[label] || colors.low}`}>
      {score}/10 {label.charAt(0).toUpperCase() + label.slice(1)}
    </span>
  );
}

function StatusBadge({ status, onClick }) {
  const opt = STATUS_OPTIONS.find(s => s.value === status) || STATUS_OPTIONS[0];
  return (
    <button onClick={onClick} className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border cursor-pointer hover:opacity-80 transition ${opt.color}`} data-testid={`lead-status-${status}`}>
      {opt.label} <ChevronDown className="w-3 h-3" />
    </button>
  );
}

// ---- Add Lead Modal ----
function AddLeadModal({ onClose, onCreated, token }) {
  const [form, setForm] = useState({ contact_name: '', email: '', business_name: '', phone: '', source: 'manual', notes: '' });
  const [saving, setSaving] = useState(false);
  const handleSubmit = async () => {
    if (!form.contact_name || !form.email) { toast.error('Name and email are required'); return; }
    setSaving(true);
    try {
      await axios.post(`${API_URL}/admin/leads`, form, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Lead created');
      onCreated();
      onClose();
    } catch (e) { toast.error(e.response?.data?.detail || 'Failed to create lead'); }
    setSaving(false);
  };
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} className="bg-swave-surface border border-swave-border rounded-2xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-outfit text-lg font-bold">Add Lead</h3>
          <button onClick={onClose} data-testid="add-lead-close-button"><X className="w-5 h-5 text-swave-text-muted" /></button>
        </div>
        <div className="space-y-4">
          <div><Label className="text-xs">Name *</Label><Input value={form.contact_name} onChange={e => setForm(f => ({ ...f, contact_name: e.target.value }))} placeholder="Contact name" data-testid="add-lead-name" /></div>
          <div><Label className="text-xs">Email *</Label><Input value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="Email" data-testid="add-lead-email" /></div>
          <div><Label className="text-xs">Business</Label><Input value={form.business_name} onChange={e => setForm(f => ({ ...f, business_name: e.target.value }))} placeholder="Business name" data-testid="add-lead-business" /></div>
          <div><Label className="text-xs">Phone</Label><Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+1..." data-testid="add-lead-phone" /></div>
          <div><Label className="text-xs">Source</Label>
            <select value={form.source} onChange={e => setForm(f => ({ ...f, source: e.target.value }))} className="w-full bg-swave-bg border border-swave-border rounded-lg px-3 py-2 text-sm" data-testid="add-lead-source">
              <option value="manual">Manual</option><option value="website">Website</option><option value="instagram">Instagram</option><option value="whatsapp">WhatsApp</option><option value="other">Other</option>
            </select>
          </div>
          <div><Label className="text-xs">Notes</Label><textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} className="w-full bg-swave-bg border border-swave-border rounded-lg px-3 py-2 text-sm resize-none" placeholder="Optional notes..." data-testid="add-lead-notes" /></div>
          <Button onClick={handleSubmit} disabled={saving} className="w-full bg-swave-primary hover:bg-swave-primary/90" data-testid="add-lead-submit">{saving ? 'Creating...' : 'Add Lead'}</Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ---- Convert to Client Modal ----
function ConvertModal({ lead, onClose, onConverted, token }) {
  const [form, setForm] = useState({ tier: lead.recommended_tier || 'starter', assigned_services: [], skip_onboarding: false, notes: '' });
  const [services, setServices] = useState([]);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    axios.get(`${API_URL}/rate-card/services`).then(r => { setServices(r.data?.services || r.data || []); }).catch(() => {});
  }, []);
  useEffect(() => {
    if (!services.length) return;
    if (form.assigned_services.length > 0) return;

    const serviceTypeOrder = { quick_win: 0, project: 1, strategic: 2 };
    const prioritizedTags = [lead.primary_service_tag, ...(lead.secondary_service_tags || []), ...(lead.service_tags || [])].filter(Boolean);
    const selected = new Set();

    prioritizedTags.forEach((tag) => {
      const match = [...services]
        .filter((service) => service.service_tag === tag)
        .sort((a, b) => {
          const typeDiff = (serviceTypeOrder[a.service_type] ?? 99) - (serviceTypeOrder[b.service_type] ?? 99);
          if (typeDiff !== 0) return typeDiff;
          return (Number(a.setup_cost || 0) + Number(a.monthly_cost || 0)) - (Number(b.setup_cost || 0) + Number(b.monthly_cost || 0));
        })[0];
      if (match) selected.add(match.id);
    });

    if (selected.size > 0) {
      setForm((prev) => ({ ...prev, assigned_services: [...selected] }));
    }
  }, [services, lead, form.assigned_services.length]);
  const toggleService = (id) => setForm(f => ({ ...f, assigned_services: f.assigned_services.includes(id) ? f.assigned_services.filter(s => s !== id) : [...f.assigned_services, id] }));
  const handleConvert = async () => {
    setSaving(true);
    try {
      const res = await axios.post(`${API_URL}/admin/leads/${lead.id}/convert`, form, { headers: { Authorization: `Bearer ${token}` } });
      toast.success(res.data.message || 'Lead converted to client');
      await onConverted?.(res.data);
      onClose();
    } catch (e) { toast.error(e.response?.data?.detail || 'Conversion failed'); }
    setSaving(false);
  };
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} className="bg-swave-surface border border-swave-border rounded-2xl w-full max-w-lg p-6 max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-outfit text-lg font-bold">Convert to Client</h3>
          <button onClick={onClose} data-testid="convert-close-button"><X className="w-5 h-5 text-swave-text-muted" /></button>
        </div>
        <p className="text-sm text-swave-text-muted mb-4">Converting <strong>{lead.contact_name || lead.email}</strong> ({lead.business_name || 'No business'})</p>
        <div className="space-y-4">
          <div><Label className="text-xs">Tier *</Label>
            <select value={form.tier} onChange={e => setForm(f => ({ ...f, tier: e.target.value }))} className="w-full bg-swave-bg border border-swave-border rounded-lg px-3 py-2 text-sm" data-testid="convert-tier">
              <option value="starter">Starter</option><option value="growth">Growth</option><option value="scale">Scale</option>
            </select>
          </div>
          {services.length > 0 && (
            <div>
              <Label className="text-xs mb-2 block">Assign Services</Label>
              <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                {services.map(s => (
                  <button key={s.id} onClick={() => toggleService(s.id)}
                    className={`text-left p-2 rounded-lg border text-xs transition ${form.assigned_services.includes(s.id) ? 'border-swave-primary bg-swave-primary/10' : 'border-swave-border bg-swave-bg hover:border-swave-border/80'}`}
                    data-testid={`convert-service-${s.id}`}>
                    <div className="flex items-center gap-1.5">
                      {form.assigned_services.includes(s.id) && <Check className="w-3 h-3 text-swave-primary" />}
                      <span className="truncate">{s.name}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
          <label className="flex items-center gap-2 cursor-pointer" data-testid="convert-skip-onboarding-row">
            <input type="checkbox" checked={form.skip_onboarding} onChange={e => setForm(f => ({ ...f, skip_onboarding: e.target.checked }))} className="rounded" data-testid="convert-skip-onboarding" />
            <span className="text-sm">Skip onboarding checklist</span>
          </label>
          <div><Label className="text-xs">Admin Notes</Label><textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} className="w-full bg-swave-bg border border-swave-border rounded-lg px-3 py-2 text-sm resize-none" data-testid="convert-notes" /></div>
          <Button onClick={handleConvert} disabled={saving} className="w-full bg-swave-primary hover:bg-swave-primary/90" data-testid="convert-submit">
            {saving ? 'Converting...' : <><ArrowRight className="w-4 h-4 mr-2" /> Convert to Client</>}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function LostReasonModal({ lead, onClose, onConfirm, saving }) {
  const [reason, setReason] = useState('no_budget');

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} className="bg-swave-surface border border-swave-border rounded-2xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-outfit text-lg font-bold">Mark as Lost</h3>
            <p className="text-sm text-swave-text-muted">Keep the lead for insight tracking.</p>
          </div>
          <button onClick={onClose} data-testid="lost-reason-close-button"><X className="w-5 h-5 text-swave-text-muted" /></button>
        </div>

        <div className="rounded-xl border border-swave-border bg-swave-bg p-3 mb-4">
          <p className="text-sm text-white" data-testid="lost-reason-lead-name">{lead?.contact_name || lead?.email || 'Selected lead'}</p>
          <p className="text-xs text-swave-text-muted">Choose the primary reason this deal is not moving forward.</p>
        </div>

        <div className="space-y-2 mb-5">
          {LOST_REASON_OPTIONS.map(option => (
            <button
              key={option.value}
              onClick={() => setReason(option.value)}
              className={`w-full text-left rounded-xl border px-4 py-3 text-sm transition ${reason === option.value ? 'border-red-500/40 bg-red-500/10 text-white' : 'border-swave-border bg-swave-bg text-swave-text-muted hover:border-swave-border/80 hover:text-white'}`}
              data-testid={`lost-reason-option-${option.value}`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <Button onClick={() => onConfirm(reason)} disabled={saving} className="w-full bg-red-500 hover:bg-red-500/90 text-white" data-testid="lost-reason-submit">
          {saving ? 'Saving...' : 'Save lost reason'}
        </Button>
      </motion.div>
    </motion.div>
  );
}

// ---- Lead Detail Panel ----
function LeadDetailPanel({ leadId, token, onClose, onStatusChange, onConvert, onRequestLostReason }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState('');
  const [editingNotes, setEditingNotes] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    setLoading(true);
    axios.get(`${API_URL}/admin/leads/${leadId}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => { setDetail(r.data); setNotes(r.data.notes || ''); })
      .catch(() => toast.error('Failed to load lead'))
      .finally(() => setLoading(false));
  }, [leadId, token]);

  const saveNotes = async () => {
    try {
      const res = await axios.put(`${API_URL}/admin/leads/${leadId}`, { notes }, { headers: { Authorization: `Bearer ${token}` } });
      if (res.data?.auto_transitioned) {
        toast.success('Notes saved — lead moved to Qualified');
      } else {
        toast.success('Notes saved');
      }
      setEditingNotes(false);
      setDetail(prev => ({ ...prev, notes, status: res.data?.updated_status || prev?.status }));
      onStatusChange?.();
    } catch { toast.error('Failed to save notes'); }
  };

  const updateDetailStatus = async (status) => {
    if (status === 'lost') {
      onRequestLostReason?.(detail);
      return;
    }

    setUpdatingStatus(true);
    try {
      const res = await axios.put(`${API_URL}/admin/leads/${leadId}`, { status }, { headers: { Authorization: `Bearer ${token}` } });
      setDetail(prev => ({ ...prev, status: res.data?.updated_status || status, lost_reason: null }));
      toast.success(`Status updated to ${STATUS_OPTIONS.find(option => option.value === status)?.label || status}`);
      onStatusChange?.();
    } catch {
      toast.error('Failed to update status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading) return <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center"><div className="animate-spin w-8 h-8 border-2 border-swave-primary border-t-transparent rounded-full" /></div>;
  if (!detail) return null;

  const a = detail.assessment || {};
  const assessmentSubmission = a.submission || {};

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex justify-end" onClick={onClose}>
      <motion.div initial={{ x: 400 }} animate={{ x: 0 }} exit={{ x: 400 }} transition={{ type: 'spring', damping: 25 }} className="w-full max-w-xl bg-swave-surface border-l border-swave-border h-full overflow-y-auto" onClick={e => e.stopPropagation()} data-testid="lead-detail-panel">
        <div className="sticky top-0 bg-swave-surface border-b border-swave-border p-4 flex items-center justify-between z-10">
          <div>
            <h3 className="font-outfit text-lg font-bold">{detail.contact_name || 'Unknown'}</h3>
            <p className="text-xs text-swave-text-muted">{detail.business_name || 'No business name'}</p>
          </div>
          <button onClick={onClose} data-testid="lead-detail-close-button"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-4 space-y-5">
          {/* Score + Status */}
          <div className="flex items-center gap-3 flex-wrap">
            <ScoreBadge score={detail.lead_score} label={detail.lead_score_label} />
            <StatusBadge status={detail.status} onClick={() => {}} />
            {detail.is_already_client && <Badge variant="outline" className="text-teal-400 border-teal-500/30">Already a Client</Badge>}
            {detail.status === 'lost' && detail.lost_reason && (
              <Badge variant="outline" className="text-red-300 border-red-500/30" data-testid="lead-detail-lost-reason">
                {LOST_REASON_LABELS[detail.lost_reason] || detail.lost_reason}
              </Badge>
            )}
          </div>

          <Card className="bg-swave-bg border-swave-border">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <p className="text-xs uppercase tracking-wider text-swave-text-muted">Lead Score Formula</p>
                  <p className="text-sm text-white" data-testid="lead-detail-score-formula">{detail.lead_score_formula || SCORE_FORMULA}</p>
                </div>
                <div className="text-xs text-swave-text-muted" data-testid="lead-detail-score-breakdown">
                  Budget {detail.lead_score_breakdown?.budget || 0} · Timeline {detail.lead_score_breakdown?.timeline || 0} · Mindset {detail.lead_score_breakdown?.mindset || 0} · Service Fit {detail.lead_score_breakdown?.services || 0}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {STATUS_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    onClick={() => updateDetailStatus(option.value)}
                    disabled={updatingStatus || detail.status === option.value}
                    className={`px-3 py-1.5 rounded-full border text-xs transition ${detail.status === option.value ? option.color : 'border-swave-border text-swave-text-muted hover:border-swave-primary/40 hover:text-white'}`}
                    data-testid={`lead-detail-status-${option.value}`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-swave-text-muted">
                Auto-rules: notes can move a lead to <strong>Qualified</strong>. Invoice creation can move a related lead to <strong>Proposal Sent</strong>.
              </p>
            </CardContent>
          </Card>

          {/* Contact */}
          <Card className="bg-swave-bg border-swave-border">
            <CardContent className="p-4 space-y-2 text-sm">
              <div className="flex items-center gap-2"><Mail className="w-3.5 h-3.5 text-swave-text-muted" /><a href={`mailto:${detail.email}`} className="text-swave-primary hover:underline">{detail.email}</a></div>
              {detail.phone && <div className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-swave-text-muted" /><a href={`tel:${detail.phone}`} className="hover:text-swave-primary">{detail.phone}</a></div>}
              <div className="flex items-center gap-2 text-swave-text-muted text-xs"><Clock className="w-3 h-3" /> {new Date(detail.created_at).toLocaleDateString()} via {SOURCE_LABELS[detail.source] || detail.source}</div>
            </CardContent>
          </Card>

          {/* Assessment Info */}
          {Object.keys(a).length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-swave-text-muted uppercase tracking-wider mb-2">Assessment Data</h4>
              <Card className="bg-swave-bg border-swave-border">
                <CardContent className="p-4 space-y-2 text-sm">
                  {(detail.lane || a.lane || assessmentSubmission.lane) && <div><span className="text-swave-text-muted">Lane:</span> <span className="capitalize">{detail.lane || a.lane || assessmentSubmission.lane}</span></div>}
                  {(detail.primary_goal || a.primary_goal || assessmentSubmission.primary_goal) && <div><span className="text-swave-text-muted">Goal:</span> {(detail.primary_goal || a.primary_goal || assessmentSubmission.primary_goal).replace(/_/g, ' ')}</div>}
                  {(detail.business_stage || a.business_stage || assessmentSubmission.business_stage) && <div><span className="text-swave-text-muted">Stage:</span> {STAGE_LABELS[detail.business_stage || a.business_stage || assessmentSubmission.business_stage] || detail.business_stage || a.business_stage || assessmentSubmission.business_stage}</div>}
                  {(detail.budget_range || a.budget_range || assessmentSubmission.budget_range) && <div><span className="text-swave-text-muted">Budget:</span> {BUDGET_LABELS[detail.budget_range || a.budget_range || assessmentSubmission.budget_range] || detail.budget_range || a.budget_range || assessmentSubmission.budget_range}</div>}
                  {(detail.timeline || a.timeline || assessmentSubmission.timeline) && <div><span className="text-swave-text-muted">Timeline:</span> {TIMELINE_LABELS[detail.timeline || a.timeline || assessmentSubmission.timeline] || detail.timeline || a.timeline || assessmentSubmission.timeline}</div>}
                  {(detail.investment_mindset || a.investment_mindset || assessmentSubmission.investment_mindset) && <div><span className="text-swave-text-muted">Mindset:</span> {(detail.investment_mindset || a.investment_mindset || assessmentSubmission.investment_mindset).replace(/_/g, ' ')}</div>}
                  {(detail.recommended_tier || a.recommended_tier) && <div><span className="text-swave-text-muted">Recommended Tier:</span> <span className="capitalize">{detail.recommended_tier || a.recommended_tier}</span></div>}
                </CardContent>
              </Card>
            </div>
          )}

          {/* Services + Interests */}
          {((detail.service_tags?.length > 0) || (detail.additional_interests?.length > 0) || detail.primary_service_tag || detail.primary_intent) && (
            <div>
              <h4 className="text-xs font-semibold text-swave-text-muted uppercase tracking-wider mb-2">Services & Interests</h4>
              <div className="grid gap-2 mb-3 sm:grid-cols-2">
                <Card className="bg-swave-bg border-swave-border">
                  <CardContent className="p-3 space-y-1">
                    <p className="text-[10px] uppercase tracking-wider text-swave-text-muted">Primary intent</p>
                    <p className="text-sm text-white" data-testid="lead-detail-primary-intent">{(detail.primary_intent || detail.primary_goal || '—').replace(/_/g, ' ')}</p>
                  </CardContent>
                </Card>
                <Card className="bg-swave-bg border-swave-border">
                  <CardContent className="p-3 space-y-1">
                    <p className="text-[10px] uppercase tracking-wider text-swave-text-muted">Primary service</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="text-xs capitalize border-swave-primary/30 text-swave-primary" data-testid="lead-detail-primary-service-tag">
                        {(detail.primary_service_tag || '—').replace(/_/g, ' ')}
                      </Badge>
                      <Badge variant="outline" className={`text-[10px] ${detail.requires_strategy_call ? 'border-amber-500/30 text-amber-300' : 'border-emerald-500/30 text-emerald-300'}`} data-testid="lead-detail-call-requirement">
                        {detail.requires_strategy_call ? 'Call required' : 'Call optional'}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(detail.service_tags || []).map(t => <Badge key={t} variant="outline" className="text-xs capitalize border-swave-primary/30 text-swave-primary">{t.replace(/_/g, ' ')}</Badge>)}
                {(detail.secondary_service_tags || []).map(t => <Badge key={`secondary-${t}`} variant="outline" className="text-xs capitalize border-amber-500/30 text-amber-300">Next: {t.replace(/_/g, ' ')}</Badge>)}
                {(detail.additional_interests || []).map(i => <Badge key={i} variant="outline" className="text-xs capitalize border-amber-500/30 text-amber-400">{i.replace(/_/g, ' ')}</Badge>)}
              </div>
            </div>
          )}

          {/* Notes */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-semibold text-swave-text-muted uppercase tracking-wider">Admin Notes</h4>
              {!editingNotes && <button onClick={() => setEditingNotes(true)} className="text-xs text-swave-primary hover:underline flex items-center gap-1" data-testid="lead-notes-edit-button"><Pencil className="w-3 h-3" /> Edit</button>}
            </div>
            {editingNotes ? (
              <div className="space-y-2">
                <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} className="w-full bg-swave-bg border border-swave-border rounded-lg px-3 py-2 text-sm resize-none" data-testid="lead-notes-input" />
                <div className="flex gap-2">
                  <Button size="sm" onClick={saveNotes} className="bg-swave-primary hover:bg-swave-primary/90" data-testid="lead-notes-save-button">Save</Button>
                  <Button size="sm" variant="ghost" onClick={() => { setEditingNotes(false); setNotes(detail.notes || ''); }} data-testid="lead-notes-cancel-button">Cancel</Button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-swave-text-muted bg-swave-bg rounded-lg p-3 min-h-[40px]">{detail.notes || 'No notes yet.'}</p>
            )}
          </div>

          {detail.status_history?.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-swave-text-muted uppercase tracking-wider mb-2">Pipeline History</h4>
              <div className="space-y-2" data-testid="lead-status-history">
                {[...detail.status_history].slice(-5).reverse().map((entry, index) => (
                  <Card key={`${entry.at || index}-${entry.to || index}`} className="bg-swave-bg border-swave-border">
                    <CardContent className="p-3 flex items-center justify-between gap-3 text-xs">
                      <div className="text-swave-text-muted">
                        <span className="text-white capitalize">{(entry.from || 'start').replace(/_/g, ' ')}</span>
                        {' → '}
                        <span className="text-white capitalize">{(entry.to || 'new').replace(/_/g, ' ')}</span>
                        {entry.lost_reason && <span className="text-red-300"> · {LOST_REASON_LABELS[entry.lost_reason] || entry.lost_reason}</span>}
                      </div>
                      <span className="text-swave-text-muted">{entry.at ? new Date(entry.at).toLocaleDateString() : '—'}</span>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Strategy Calls */}
          {detail.strategy_calls?.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-swave-text-muted uppercase tracking-wider mb-2">Strategy Calls</h4>
              {detail.strategy_calls.map((c, i) => (
                <Card key={i} className="bg-swave-bg border-swave-border mb-2">
                  <CardContent className="p-3 text-xs">
                    <span className="capitalize">{c.status}</span> — {c.date} at {c.time_slot}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Proposals */}
          {detail.proposals?.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-swave-text-muted uppercase tracking-wider mb-2">Proposals</h4>
              {detail.proposals.map((p, i) => (
                <Card key={i} className="bg-swave-bg border-swave-border mb-2">
                  <CardContent className="p-3 text-xs">
                    {p.status || 'new'} — {p.project_description?.slice(0, 80)}...
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Actions */}
          {detail.status !== 'converted' && !detail.is_already_client && (
            <Button onClick={() => onConvert(detail)} className="w-full bg-swave-primary hover:bg-swave-primary/90" data-testid="lead-detail-convert">
              <ArrowRight className="w-4 h-4 mr-2" /> Convert to Client
            </Button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}


// ===== MAIN COMPONENT =====
export default function LeadsSection({ onLeadConverted }) {
  const [leads, setLeads] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [quickFilter, setQuickFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [detailLeadId, setDetailLeadId] = useState(null);
  const [convertLead, setConvertLead] = useState(null);
  const [statusDropdown, setStatusDropdown] = useState(null);
  const [pendingLostLead, setPendingLostLead] = useState(null);
  const [savingLostReason, setSavingLostReason] = useState(false);

  const token = localStorage.getItem('swave_token');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [leadsRes, statsRes] = await Promise.all([
        axios.get(`${API_URL}/admin/leads`, { headers }),
        axios.get(`${API_URL}/admin/leads/stats`, { headers }),
      ]);
      setLeads(leadsRes.data.leads || []);
      setStats(statsRes.data || {});
    } catch (e) {
      toast.error('Failed to load leads');
    }
    setLoading(false);
  }, [token]);

  useEffect(() => { loadData(); }, [loadData]);

  const openLostReasonModal = (lead) => {
    setStatusDropdown(null);
    setPendingLostLead(lead);
  };

  const updateLeadStatus = async (leadId, status, extras = {}) => {
    try {
      const res = await axios.put(`${API_URL}/admin/leads/${leadId}`, { status, ...extras }, { headers: { Authorization: `Bearer ${token}` } });
      const statusLabel = STATUS_OPTIONS.find(option => option.value === (res.data?.updated_status || status))?.label || status;
      toast.success(extras.lost_reason ? `Lead marked lost: ${LOST_REASON_LABELS[extras.lost_reason]}` : `Status updated to ${statusLabel}`);
      setStatusDropdown(null);
      setPendingLostLead(null);
      loadData();
    } catch { toast.error('Failed to update status'); }
  };

  const handleConfirmLostReason = async (reason) => {
    if (!pendingLostLead) return;
    setSavingLostReason(true);
    await updateLeadStatus(pendingLostLead.id, 'lost', { lost_reason: reason });
    setSavingLostReason(false);
  };

  const deleteLead = async (leadId) => {
    if (!window.confirm('Delete this lead permanently?')) return;
    try {
      await axios.delete(`${API_URL}/admin/leads/${leadId}`, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Lead deleted');
      loadData();
    } catch { toast.error('Failed to delete lead'); }
  };

  // Apply filters
  let filtered = leads;
  if (search) {
    const s = search.toLowerCase();
    filtered = filtered.filter(l => (l.contact_name || '').toLowerCase().includes(s) || (l.business_name || '').toLowerCase().includes(s) || (l.email || '').toLowerCase().includes(s));
  }
  if (statusFilter) filtered = filtered.filter(l => l.status === statusFilter);
  if (sourceFilter) filtered = filtered.filter(l => (l.source || '') === sourceFilter);
  if (quickFilter === 'high') filtered = filtered.filter(l => l.lead_score_label === 'high');
  if (quickFilter === 'website') filtered = filtered.filter(l => ['website', 'assessment', 'quiz'].includes(l.source));
  if (quickFilter === 'whatsapp') filtered = filtered.filter(l => l.source === 'whatsapp');
  if (quickFilter === 'ready') filtered = filtered.filter(l => l.lead_score >= 7 && l.status !== 'converted' && l.status !== 'lost');

  filtered = [...filtered].sort((a, b) => {
    const statusOrder = (PIPELINE_ORDER[a.status] ?? 99) - (PIPELINE_ORDER[b.status] ?? 99);
    if (statusOrder !== 0) return statusOrder;
    return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
  });

  const pipelineCounts = STATUS_OPTIONS.reduce((acc, option) => {
    acc[option.value] = leads.filter(lead => (lead.status || 'new') === option.value).length;
    return acc;
  }, {});

  const statCards = [
    { label: 'New (7 Days)', value: stats.new_7d || 0, icon: UserPlus, color: 'text-rose-400' },
    { label: 'Hot Leads', value: stats.hot || 0, icon: Flame, color: 'text-orange-400' },
    { label: 'Unassigned', value: stats.unassigned || 0, icon: AlertCircle, color: 'text-amber-400' },
    { label: 'Conversion Rate', value: `${stats.conversion_rate || 0}%`, icon: Percent, color: 'text-emerald-400' },
  ];

  return (
    <div className="space-y-6" data-testid="leads-section">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-outfit text-2xl font-bold">Leads</h1>
          <p className="text-sm text-swave-text-muted">{stats.total || 0} total leads</p>
        </div>
        <Button onClick={() => setShowAddModal(true)} className="bg-swave-primary hover:bg-swave-primary/90" data-testid="add-lead-btn">
          <Plus className="w-4 h-4 mr-2" /> Add Lead
        </Button>
      </div>

      {/* Summary Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3" data-testid="leads-summary-bar">
        {statCards.map(s => (
          <Card key={s.label} className="bg-swave-surface border-swave-border">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`p-2 rounded-lg bg-swave-bg ${s.color}`}><s.icon className="w-4 h-4" /></div>
              <div>
                <p className="text-xl font-bold font-outfit">{s.value}</p>
                <p className="text-xs text-swave-text-muted">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="bg-swave-surface border-swave-border overflow-hidden" data-testid="lead-pipeline-strip">
        <CardContent className="p-4 space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-swave-text-muted mb-1">SWAVE Leads Pipeline</p>
              <p className="text-sm text-white">Assessment → Conversation → Strategy → Close</p>
            </div>
            <button
              onClick={() => { setStatusFilter(''); setQuickFilter('all'); }}
              className="text-xs text-swave-text-muted hover:text-white transition"
              data-testid="pipeline-clear-filter"
            >
              Show all leads
            </button>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr_auto_1fr] gap-2 items-stretch">
            {PIPELINE_STAGES.map((stage, index) => (
              <div key={stage.value} className="contents">
                <button
                  onClick={() => { setStatusFilter(statusFilter === stage.value ? '' : stage.value); setQuickFilter('all'); }}
                  className={`rounded-2xl border p-4 text-left transition ${stage.accent} ${statusFilter === stage.value ? 'ring-1 ring-white/20 shadow-[0_0_0_1px_rgba(255,255,255,0.08)]' : 'hover:border-white/20'}`}
                  data-testid={`pipeline-stage-${stage.value}`}
                >
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${STATUS_OPTIONS.find(option => option.value === stage.value)?.dot || 'bg-white'}`} />
                      <span className="font-semibold text-sm">{stage.label}</span>
                    </div>
                    <span className="font-outfit text-2xl font-bold">{pipelineCounts[stage.value] || 0}</span>
                  </div>
                  <p className="text-xs text-swave-text-muted leading-relaxed">{stage.description}</p>
                </button>

                {index < PIPELINE_STAGES.length - 1 && (
                  <div className="hidden xl:flex items-center justify-center text-swave-text-muted/60">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              onClick={() => { setStatusFilter(statusFilter === 'lost' ? '' : 'lost'); setQuickFilter('all'); }}
              className={`w-full lg:w-[240px] rounded-2xl border p-4 text-left transition ${statusFilter === 'lost' ? 'bg-red-500/12 border-red-500/35 text-red-300' : 'bg-swave-bg border-swave-border text-swave-text-muted hover:border-red-500/25 hover:text-white'}`}
              data-testid="pipeline-stage-lost"
            >
              <div className="flex items-center justify-between gap-3 mb-2">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                  <span className="font-semibold text-sm">Lost</span>
                </div>
                <span className="font-outfit text-2xl font-bold">{pipelineCounts.lost || 0}</span>
              </div>
              <p className="text-xs">No budget, not ready, or ghosted — keep for insight.</p>
            </button>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-swave-surface border-swave-border" data-testid="lead-score-formula-card">
        <CardContent className="p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-swave-text-muted mb-1">Lead score formula</p>
            <p className="text-sm text-white" data-testid="lead-score-formula-text">{stats.score_formula || SCORE_FORMULA}</p>
          </div>
          <p className="text-xs text-swave-text-muted max-w-xl" data-testid="lead-score-formula-help">
            High = 7–10, Medium = 4–6, Low = 0–3. This stays intentionally lightweight so the team can scan and prioritize fast.
          </p>
        </CardContent>
      </Card>

      {/* Filters */}
      <div className="space-y-3">
        {/* Quick filters */}
        <div className="flex gap-2 flex-wrap">
          {QUICK_FILTERS.map(f => (
            <button key={f.id} onClick={() => { setQuickFilter(f.id); setStatusFilter(''); setSourceFilter(''); }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition border ${quickFilter === f.id ? 'bg-swave-primary/15 border-swave-primary/40 text-swave-primary' : 'border-swave-border bg-swave-surface text-swave-text-muted hover:border-swave-border/80'}`}
              data-testid={`leads-filter-${f.id}`}
            ><f.icon className="w-3 h-3" /> {f.label}</button>
          ))}
        </div>
        {/* Search + Dropdown filters */}
        <div className="flex gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-swave-text-muted" />
            <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search leads..." className="pl-9" data-testid="leads-search" />
          </div>
          <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setQuickFilter('all'); }} className="bg-swave-surface border border-swave-border rounded-lg px-3 py-2 text-sm" data-testid="leads-status-filter">
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <select value={sourceFilter} onChange={e => { setSourceFilter(e.target.value); setQuickFilter('all'); }} className="bg-swave-surface border border-swave-border rounded-lg px-3 py-2 text-sm" data-testid="leads-source-filter">
            <option value="">All Sources</option>
            <option value="assessment">Assessment</option><option value="website">Website</option><option value="whatsapp">WhatsApp</option><option value="proposal">Proposal</option><option value="manual">Manual</option>
          </select>
        </div>
      </div>

      {/* Leads Table */}
      {loading ? (
        <div className="flex justify-center py-12"><div className="animate-spin w-8 h-8 border-2 border-swave-primary border-t-transparent rounded-full" /></div>
      ) : filtered.length === 0 ? (
          <Card className="bg-swave-surface border-swave-border"><CardContent className="p-12 text-center"><Users className="w-10 h-10 text-swave-text-muted mx-auto mb-3" /><p className="text-swave-text-muted" data-testid="leads-empty-state">No leads found</p></CardContent></Card>
      ) : (
        <div className="space-y-2" data-testid="leads-list">
          {filtered.map(lead => (
            <Card key={lead.id} className={`border transition group ${lead.status === 'converted' ? 'bg-swave-surface/85 border-swave-border/60 opacity-70' : lead.status === 'lost' ? 'bg-swave-surface/85 border-red-500/15 opacity-65' : 'bg-swave-surface border-swave-border hover:border-swave-border/80'}`}>
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  {/* Left: Name + Business + Contact */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-outfit font-semibold text-sm truncate cursor-pointer hover:text-swave-primary" onClick={() => setDetailLeadId(lead.id)} data-testid={`lead-name-${lead.id}`}>{lead.contact_name || 'Unknown'}</span>
                      <ScoreBadge score={lead.lead_score} label={lead.lead_score_label} />
                      <div className="relative">
                        <StatusBadge status={lead.status} onClick={() => setStatusDropdown(statusDropdown === lead.id ? null : lead.id)} />
                        {statusDropdown === lead.id && (
                          <div className="absolute top-full left-0 mt-1 bg-swave-surface border border-swave-border rounded-lg shadow-xl z-20 py-1 min-w-[140px]" data-testid={`lead-status-menu-${lead.id}`}>
                            {STATUS_OPTIONS.map(s => (
                              <button key={s.value} onClick={() => s.value === 'lost' ? openLostReasonModal(lead) : updateLeadStatus(lead.id, s.value)} className="w-full text-left px-3 py-1.5 text-xs hover:bg-swave-bg transition" data-testid={`lead-status-option-${lead.id}-${s.value}`}>{s.label}</button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-swave-text-muted truncate">{lead.business_name || 'No business'} · {SOURCE_LABELS[lead.source] || lead.source}</p>
                    {lead.status === 'lost' && lead.lost_reason && <p className="text-[11px] text-red-300 mt-1" data-testid={`lead-lost-reason-${lead.id}`}>Reason: {LOST_REASON_LABELS[lead.lost_reason] || lead.lost_reason}</p>}
                    {lead.status === 'converted' && <p className="text-[11px] text-emerald-300 mt-1" data-testid={`lead-converted-note-${lead.id}`}>Already converted — kept here for pipeline visibility.</p>}
                    <div className="flex items-center gap-4 mt-1.5 text-xs text-swave-text-muted">
                      <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> {lead.email}</span>
                      {lead.phone && <a href={`tel:${lead.phone}`} className="flex items-center gap-1 hover:text-swave-primary"><Phone className="w-3 h-3" /> {lead.phone}</a>}
                    </div>
                  </div>

                  {/* Right: Meta columns */}
                  <div className="hidden md:flex items-center gap-6 text-xs text-swave-text-muted flex-shrink-0">
                    <div className="text-center w-20">
                      <p className="text-[10px] uppercase tracking-wider mb-0.5">Budget</p>
                      <p className="font-medium text-white">{BUDGET_LABELS[lead.budget_range] || '—'}</p>
                    </div>
                    <div className="text-center w-20">
                      <p className="text-[10px] uppercase tracking-wider mb-0.5">Timeline</p>
                      <p className="font-medium text-white">{TIMELINE_LABELS[lead.timeline] || '—'}</p>
                    </div>
                    <div className="text-center w-24">
                      <p className="text-[10px] uppercase tracking-wider mb-0.5">Primary</p>
                      <p className="font-medium text-white truncate" data-testid={`lead-primary-service-${lead.id}`}>{lead.primary_service_tag ? lead.primary_service_tag.replace(/_/g, ' ') : '—'}</p>
                    </div>
                    <div className="text-center w-20">
                      <p className="text-[10px] uppercase tracking-wider mb-0.5">Call</p>
                      <p className={`font-medium ${lead.requires_strategy_call ? 'text-amber-300' : 'text-emerald-300'}`} data-testid={`lead-call-requirement-${lead.id}`}>{lead.requires_strategy_call ? 'Yes' : 'Skip'}</p>
                    </div>
                    <div className="text-center w-20">
                      <p className="text-[10px] uppercase tracking-wider mb-0.5">Stage</p>
                      <p className="font-medium text-white">{STAGE_LABELS[lead.business_stage] || '—'}</p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 flex-shrink-0 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition">
                    <button onClick={() => setDetailLeadId(lead.id)} className="p-1.5 rounded-lg hover:bg-swave-bg" title="View" data-testid={`lead-view-${lead.id}`}><Eye className="w-4 h-4 text-swave-text-muted" /></button>
                    {lead.status !== 'converted' && (
                      <button onClick={() => setConvertLead(lead)} className="p-1.5 rounded-lg hover:bg-swave-primary/10" title="Convert to Client" data-testid={`lead-convert-${lead.id}`}><ArrowRight className="w-4 h-4 text-swave-primary" /></button>
                    )}
                    <button onClick={() => deleteLead(lead.id)} className="p-1.5 rounded-lg hover:bg-red-500/10" title="Delete" data-testid={`lead-delete-${lead.id}`}><Trash2 className="w-4 h-4 text-red-400" /></button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Modals */}
      <AnimatePresence>
        {showAddModal && <AddLeadModal onClose={() => setShowAddModal(false)} onCreated={loadData} token={token} />}
        {convertLead && (
          <ConvertModal
            lead={convertLead}
            onClose={() => setConvertLead(null)}
            onConverted={async (result) => {
              await loadData();
              if (result?.client_id && onLeadConverted) {
                await onLeadConverted(result.client_id);
              }
            }}
            token={token}
          />
        )}
        {pendingLostLead && <LostReasonModal lead={pendingLostLead} onClose={() => setPendingLostLead(null)} onConfirm={handleConfirmLostReason} saving={savingLostReason} />}
        {detailLeadId && <LeadDetailPanel leadId={detailLeadId} token={token} onClose={() => setDetailLeadId(null)} onStatusChange={loadData} onConvert={(l) => { setDetailLeadId(null); setConvertLead(l); }} onRequestLostReason={(lead) => { setDetailLeadId(null); openLostReasonModal(lead); }} />}
      </AnimatePresence>
    </div>
  );
}
