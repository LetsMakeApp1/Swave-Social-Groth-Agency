import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { toast } from 'sonner';
import {
  UserPlus, Search, Filter, Phone, Mail, ExternalLink, ArrowRight,
  Clock, DollarSign, Target, ChevronDown, X, Plus, TrendingUp,
  Users, Flame, AlertCircle, Percent, Eye, Pencil, Trash2, Check
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const STATUS_OPTIONS = [
  { value: 'new', label: 'New', color: 'bg-blue-500/15 text-blue-400 border-blue-500/30' },
  { value: 'contacted', label: 'Contacted', color: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
  { value: 'qualified', label: 'Qualified', color: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  { value: 'proposal_sent', label: 'Proposal Sent', color: 'bg-purple-500/15 text-purple-400 border-purple-500/30' },
  { value: 'converted', label: 'Converted', color: 'bg-teal-500/15 text-teal-400 border-teal-500/30' },
  { value: 'lost', label: 'Lost', color: 'bg-red-500/15 text-red-400 border-red-500/30' },
];

const SOURCE_LABELS = { website: 'Website', assessment: 'Assessment', quiz: 'Assessment', instagram: 'Instagram', whatsapp: 'WhatsApp', proposal: 'Proposal', manual: 'Manual', other: 'Other' };
const BUDGET_LABELS = { under_500: 'Under $500', '500_1000': '$500–$1K', '1000_2000': '$1K–$2K', '2000_5000': '$2K–$5K', '5000_plus': '$5K+' };
const TIMELINE_LABELS = { asap: 'ASAP', month: 'Within 1 month', quarter: 'Within 3 months', exploring: 'Exploring' };
const STAGE_LABELS = { startup: 'Startup', early: 'Early Stage', established: 'Established', scaling: 'Scaling' };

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
  const toggleService = (id) => setForm(f => ({ ...f, assigned_services: f.assigned_services.includes(id) ? f.assigned_services.filter(s => s !== id) : [...f.assigned_services, id] }));
  const handleConvert = async () => {
    setSaving(true);
    try {
      const res = await axios.post(`${API_URL}/admin/leads/${lead.id}/convert`, form, { headers: { Authorization: `Bearer ${token}` } });
      toast.success(res.data.message || 'Lead converted to client');
      onConverted();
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

// ---- Lead Detail Panel ----
function LeadDetailPanel({ leadId, token, onClose, onStatusChange, onConvert }) {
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
      await axios.put(`${API_URL}/admin/leads/${leadId}`, { notes }, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Notes saved');
      setEditingNotes(false);
      setDetail(prev => ({ ...prev, notes }));
      onStatusChange?.();
    } catch { toast.error('Failed to save notes'); }
  };

  const updateDetailStatus = async (status) => {
    setUpdatingStatus(true);
    try {
      await axios.put(`${API_URL}/admin/leads/${leadId}`, { status }, { headers: { Authorization: `Bearer ${token}` } });
      setDetail(prev => ({ ...prev, status }));
      toast.success(`Status updated to ${status}`);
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
                  {a.lane && <div><span className="text-swave-text-muted">Lane:</span> <span className="capitalize">{a.lane}</span></div>}
                  {a.primary_goal && <div><span className="text-swave-text-muted">Goal:</span> {a.primary_goal.replace(/_/g, ' ')}</div>}
                  {a.business_stage && <div><span className="text-swave-text-muted">Stage:</span> {STAGE_LABELS[a.business_stage] || a.business_stage}</div>}
                  {a.budget_range && <div><span className="text-swave-text-muted">Budget:</span> {BUDGET_LABELS[a.budget_range] || a.budget_range}</div>}
                  {a.timeline && <div><span className="text-swave-text-muted">Timeline:</span> {TIMELINE_LABELS[a.timeline] || a.timeline}</div>}
                  {a.investment_mindset && <div><span className="text-swave-text-muted">Mindset:</span> {a.investment_mindset.replace(/_/g, ' ')}</div>}
                  {a.recommended_tier && <div><span className="text-swave-text-muted">Recommended Tier:</span> <span className="capitalize">{a.recommended_tier}</span></div>}
                </CardContent>
              </Card>
            </div>
          )}

          {/* Services + Interests */}
          {((detail.service_tags?.length > 0) || (detail.additional_interests?.length > 0)) && (
            <div>
              <h4 className="text-xs font-semibold text-swave-text-muted uppercase tracking-wider mb-2">Services & Interests</h4>
              <div className="flex flex-wrap gap-1.5">
                {(detail.service_tags || []).map(t => <Badge key={t} variant="outline" className="text-xs capitalize border-swave-primary/30 text-swave-primary">{t.replace(/_/g, ' ')}</Badge>)}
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
export default function LeadsSection() {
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

  const token = localStorage.getItem('swave_token');

  const loadData = useCallback(async () => {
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

  const updateLeadStatus = async (leadId, status) => {
    try {
      await axios.put(`${API_URL}/admin/leads/${leadId}`, { status }, { headers: { Authorization: `Bearer ${token}` } });
      toast.success(`Status updated to ${status}`);
      setStatusDropdown(null);
      loadData();
    } catch { toast.error('Failed to update status'); }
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

  const statCards = [
    { label: 'New (7 Days)', value: stats.new_7d || 0, icon: UserPlus, color: 'text-blue-400' },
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
            <Card key={lead.id} className="bg-swave-surface border-swave-border hover:border-swave-border/80 transition group">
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
                              <button key={s.value} onClick={() => updateLeadStatus(lead.id, s.value)} className="w-full text-left px-3 py-1.5 text-xs hover:bg-swave-bg transition" data-testid={`lead-status-option-${lead.id}-${s.value}`}>{s.label}</button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-swave-text-muted truncate">{lead.business_name || 'No business'} · {SOURCE_LABELS[lead.source] || lead.source}</p>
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
                      <p className="text-[10px] uppercase tracking-wider mb-0.5">Services</p>
                      <p className="font-medium text-white truncate">{(lead.service_tags || []).length > 0 ? lead.service_tags.slice(0, 2).map(t => t.replace(/_/g, ' ')).join(', ') : '—'}</p>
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
        {convertLead && <ConvertModal lead={convertLead} onClose={() => setConvertLead(null)} onConverted={loadData} token={token} />}
        {detailLeadId && <LeadDetailPanel leadId={detailLeadId} token={token} onClose={() => setDetailLeadId(null)} onStatusChange={loadData} onConvert={(l) => { setDetailLeadId(null); setConvertLead(l); }} />}
      </AnimatePresence>
    </div>
  );
}
