// TeamSection.jsx - Owner-only team member management for Growth / Scale tiers
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, UserPlus, Trash2, Shield, Mail, Loader2, X, CheckCircle2,
  AlertCircle, Lock, Copy, Eye, EyeOff, UserCheck, UserX,
  History, LogIn, CreditCard, MessageSquare, ThumbsUp
} from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Badge } from '../ui/badge';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '../ui/select';
import { toast } from 'sonner';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const ROLE_BADGE_STYLES = {
  manager:    { color: 'text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/30' },
  marketing:  { color: 'text-pink-400',   bg: 'bg-pink-500/10',   border: 'border-pink-500/30' },
  accountant: { color: 'text-emerald-400',bg: 'bg-emerald-500/10',border: 'border-emerald-500/30' },
  viewer:     { color: 'text-slate-400',  bg: 'bg-slate-500/10',  border: 'border-slate-500/30' },
};

export default function TeamSection({ user }) {
  const [loading, setLoading] = useState(true);
  const [rolesData, setRolesData] = useState(null);
  const [members, setMembers] = useState([]);
  const [tab, setTab] = useState('members'); // 'members' | 'audit'
  const [auditEvents, setAuditEvents] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteForm, setInviteForm] = useState({ email: '', name: '', team_role: 'manager' });
  const [inviting, setInviting] = useState(false);
  const [lastInvite, setLastInvite] = useState(null); // { email, temp_password }
  const [showTempPw, setShowTempPw] = useState(false);
  const [removing, setRemoving] = useState(null);
  const [editingRole, setEditingRole] = useState(null); // member id being updated

  const ownerTier = (user?.tier || '').toLowerCase();
  const isEligibleTier = ['growth', 'scale'].includes(ownerTier);

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    if (tab === 'audit') loadAudit();
  }, [tab]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [rolesRes, membersRes] = await Promise.all([
        axios.get(`${API_URL}/team/roles`),
        axios.get(`${API_URL}/team/members`),
      ]);
      setRolesData(rolesRes.data);
      setMembers(membersRes.data?.members || []);
    } catch (err) {
      console.error('Failed to load team data:', err);
      toast.error('Could not load team data');
    } finally {
      setLoading(false);
    }
  };

  const loadAudit = async () => {
    setAuditLoading(true);
    try {
      const res = await axios.get(`${API_URL}/team/audit`);
      setAuditEvents(res.data?.events || []);
    } catch (err) {
      console.error('Failed to load audit log:', err);
      toast.error('Could not load audit trail');
    } finally {
      setAuditLoading(false);
    }
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!inviteForm.email.trim() || !inviteForm.name.trim()) {
      toast.error('Please provide email and name');
      return;
    }
    setInviting(true);
    try {
      const res = await axios.post(`${API_URL}/team/invite`, inviteForm);
      toast.success(`${inviteForm.name} invited successfully`);
      setLastInvite({ email: res.data.member.email, temp_password: res.data.temp_password });
      setInviteForm({ email: '', name: '', team_role: 'manager' });
      setShowInvite(false);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Invite failed');
    } finally {
      setInviting(false);
    }
  };

  const handleRoleChange = async (memberId, newRole) => {
    setEditingRole(memberId);
    try {
      await axios.patch(`${API_URL}/team/members/${memberId}`, { team_role: newRole });
      toast.success('Role updated');
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update role');
    } finally {
      setEditingRole(null);
    }
  };

  const handleToggleActive = async (member) => {
    try {
      await axios.patch(`${API_URL}/team/members/${member.id}`, { is_active: !member.is_active });
      toast.success(member.is_active ? 'Member deactivated' : 'Member reactivated');
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update');
    }
  };

  const handleRemove = async (member) => {
    if (!window.confirm(`Remove ${member.name || member.email} from your team? This cannot be undone.`)) return;
    setRemoving(member.id);
    try {
      await axios.delete(`${API_URL}/team/members/${member.id}`);
      toast.success('Team member removed');
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to remove member');
    } finally {
      setRemoving(null);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard');
  };

  // --- Upsell for non-eligible tiers ---------------------------------------
  if (!isEligibleTier && !loading) {
    return (
      <div className="space-y-6" data-testid="team-upsell">
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-8 text-center">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center mb-4">
              <Users className="w-8 h-8 text-purple-400" />
            </div>
            <h2 className="text-2xl font-outfit font-bold mb-2">Team Access is a Growth Perk</h2>
            <p className="text-swave-text-muted max-w-md mx-auto mb-6">
              Invite your manager, marketing lead, accountant, or other collaborators to work inside your
              SWAVE cockpit. Available on Growth (2 seats) and Scale (5 seats).
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg mx-auto text-left">
              <div className="p-4 rounded-xl border border-purple-500/30 bg-purple-500/5">
                <p className="font-semibold text-purple-300 mb-1">Growth</p>
                <p className="text-xs text-swave-text-muted">Owner + 2 team members · Role-based access</p>
              </div>
              <div className="p-4 rounded-xl border border-orange-500/30 bg-orange-500/5">
                <p className="font-semibold text-orange-300 mb-1">Scale</p>
                <p className="text-xs text-swave-text-muted">Owner + 5 team members · All roles unlocked</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-swave-secondary" />
      </div>
    );
  }

  const seatsRemaining = rolesData?.seats_remaining ?? 0;
  const canInvite = seatsRemaining > 0;

  return (
    <div className="space-y-6" data-testid="team-section">
      {/* Header + seat counter */}
      <Card className="bg-swave-surface border-swave-border">
        <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
              <Users className="w-6 h-6 text-purple-400" />
            </div>
            <div>
              <h2 className="text-xl font-outfit font-bold">Team Access</h2>
              <p className="text-sm text-swave-text-muted">
                {rolesData?.seats_used || 0} of {rolesData?.seats_max || 0} seats used · {seatsRemaining} remaining
              </p>
            </div>
          </div>
          <Button
            onClick={() => setShowInvite(true)}
            disabled={!canInvite}
            className="bg-gradient-to-r from-purple-500 to-pink-500 hover:opacity-90 text-white"
            data-testid="team-invite-btn"
          >
            <UserPlus className="w-4 h-4 mr-2" />
            Invite Team Member
          </Button>
        </CardContent>
      </Card>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-swave-surface border border-swave-border w-full sm:w-fit">
        <button
          onClick={() => setTab('members')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === 'members' ? 'bg-swave-primary/10 text-white border border-swave-primary/25' : 'text-swave-text-muted hover:text-white'
          }`}
          data-testid="team-tab-members"
        >
          <Users className="w-4 h-4 inline mr-2" />
          Members
        </button>
        <button
          onClick={() => setTab('audit')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === 'audit' ? 'bg-swave-primary/10 text-white border border-swave-primary/25' : 'text-swave-text-muted hover:text-white'
          }`}
          data-testid="team-tab-audit"
        >
          <History className="w-4 h-4 inline mr-2" />
          Audit Trail
        </button>
      </div>

      {tab === 'audit' && (
        <AuditTrail events={auditEvents} loading={auditLoading} onRefresh={loadAudit} />
      )}

      {tab === 'members' && (<>
      {/* Last invite credentials callout */}
      <AnimatePresence>
        {lastInvite && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            data-testid="invite-credentials-callout"
          >
            <Card className="bg-emerald-500/5 border-emerald-500/30">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex gap-3 items-start">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 mt-1 shrink-0" />
                    <div className="space-y-2">
                      <p className="font-semibold text-emerald-300">Invitation sent</p>
                      <p className="text-sm text-swave-text-muted">
                        A welcome email with the login credentials below was sent to <strong>{lastInvite.email}</strong>.
                        They can change the password after the first login.
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <div className="flex items-center gap-2 text-sm">
                          <Lock className="w-3.5 h-3.5 text-swave-text-muted" />
                          <code className="px-2 py-1 rounded bg-swave-bg border border-swave-border">
                            {showTempPw ? lastInvite.temp_password : '••••••••••••'}
                          </code>
                        </div>
                        <button
                          type="button"
                          className="text-xs text-swave-secondary hover:underline inline-flex items-center gap-1"
                          onClick={() => setShowTempPw(v => !v)}
                        >
                          {showTempPw ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                          {showTempPw ? 'Hide' : 'Show'}
                        </button>
                        <button
                          type="button"
                          className="text-xs text-swave-secondary hover:underline inline-flex items-center gap-1"
                          onClick={() => copyToClipboard(lastInvite.temp_password)}
                        >
                          <Copy className="w-3 h-3" /> Copy
                        </button>
                      </div>
                    </div>
                  </div>
                  <button
                    className="p-1 rounded hover:bg-swave-bg"
                    onClick={() => setLastInvite(null)}
                    aria-label="Dismiss"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Members table */}
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Members</CardTitle>
          <CardDescription className="text-xs">
            Owner has full access. Team members use their own credentials to access this account with the permissions of their role.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {/* Owner row */}
          <div className="px-5 py-4 border-t border-swave-border/60 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-swave-primary to-swave-primary-blue flex items-center justify-center text-white font-bold text-sm">
                {(user?.business_name || 'O').charAt(0)}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{user?.business_name} <span className="text-swave-text-muted text-xs">· you</span></p>
                <p className="text-xs text-swave-text-muted truncate">{user?.email}</p>
              </div>
            </div>
            <Badge className="bg-swave-primary/10 text-swave-primary border-swave-primary/30 border">
              <Shield className="w-3 h-3 mr-1" /> Owner
            </Badge>
          </div>

          {members.length === 0 && (
            <div className="px-5 py-8 border-t border-swave-border/60 text-center text-sm text-swave-text-muted">
              No team members yet. Invite your first collaborator to get started.
            </div>
          )}

          {members.map((m) => {
            const style = ROLE_BADGE_STYLES[m.team_role] || ROLE_BADGE_STYLES.viewer;
            return (
              <div
                key={m.id}
                className="px-5 py-4 border-t border-swave-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                data-testid={`team-member-row-${m.id}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-9 h-9 rounded-full ${style.bg} ${style.color} flex items-center justify-center font-bold text-sm border ${style.border}`}>
                    {(m.name || m.email).charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate flex items-center gap-2">
                      {m.name || '—'}
                      {!m.is_active && (
                        <span className="text-[10px] uppercase text-red-400 bg-red-500/10 border border-red-500/30 px-1.5 py-0.5 rounded">
                          Deactivated
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-swave-text-muted truncate flex items-center gap-1.5">
                      <Mail className="w-3 h-3" /> {m.email}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <Select
                    value={m.team_role}
                    onValueChange={(v) => handleRoleChange(m.id, v)}
                    disabled={editingRole === m.id}
                  >
                    <SelectTrigger
                      className="h-8 w-36 text-xs bg-swave-bg border-swave-border"
                      data-testid={`team-role-select-${m.id}`}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(rolesData?.roles || []).map((r) => (
                        <SelectItem key={r.key} value={r.key} className="text-xs">{r.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 border-swave-border text-xs"
                    onClick={() => handleToggleActive(m)}
                    data-testid={`team-toggle-active-${m.id}`}
                  >
                    {m.is_active ? (
                      <><UserX className="w-3.5 h-3.5 mr-1" /> Deactivate</>
                    ) : (
                      <><UserCheck className="w-3.5 h-3.5 mr-1" /> Reactivate</>
                    )}
                  </Button>

                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 text-red-400 hover:text-red-300 hover:bg-red-500/10 text-xs"
                    onClick={() => handleRemove(m)}
                    disabled={removing === m.id}
                    data-testid={`team-remove-${m.id}`}
                  >
                    {removing === m.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                  </Button>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Role reference */}
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Role permissions</CardTitle>
          <CardDescription className="text-xs">A quick reference for what each role can do.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(rolesData?.roles || []).map((r) => {
            const style = ROLE_BADGE_STYLES[r.key] || ROLE_BADGE_STYLES.viewer;
            return (
              <div key={r.key} className={`p-4 rounded-xl border ${style.border} ${style.bg}`}>
                <div className="flex items-center justify-between mb-1">
                  <p className={`font-semibold ${style.color}`}>{r.label}</p>
                </div>
                <p className="text-xs text-swave-text-muted">{r.description}</p>
              </div>
            );
          })}
        </CardContent>
      </Card>
      </>)}

      {/* Invite modal */}
      <AnimatePresence>
        {showInvite && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
            onClick={() => setShowInvite(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-swave-surface border border-swave-border rounded-2xl max-w-md w-full overflow-hidden"
              onClick={(e) => e.stopPropagation()}
              data-testid="team-invite-modal"
            >
              <div className="p-5 border-b border-swave-border flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <UserPlus className="w-5 h-5 text-purple-400" />
                  <h3 className="font-outfit font-bold text-lg">Invite Team Member</h3>
                </div>
                <button onClick={() => setShowInvite(false)} className="p-2 hover:bg-swave-bg rounded-lg">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleInvite} className="p-5 space-y-4">
                <div>
                  <label className="text-xs text-swave-text-muted uppercase tracking-wide">Name</label>
                  <Input
                    value={inviteForm.name}
                    onChange={(e) => setInviteForm({ ...inviteForm, name: e.target.value })}
                    placeholder="Jane Doe"
                    required
                    className="mt-1 bg-swave-bg border-swave-border"
                    data-testid="invite-name-input"
                  />
                </div>
                <div>
                  <label className="text-xs text-swave-text-muted uppercase tracking-wide">Email</label>
                  <Input
                    type="email"
                    value={inviteForm.email}
                    onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                    placeholder="jane@company.com"
                    required
                    className="mt-1 bg-swave-bg border-swave-border"
                    data-testid="invite-email-input"
                  />
                </div>
                <div>
                  <label className="text-xs text-swave-text-muted uppercase tracking-wide">Role</label>
                  <Select
                    value={inviteForm.team_role}
                    onValueChange={(v) => setInviteForm({ ...inviteForm, team_role: v })}
                  >
                    <SelectTrigger className="mt-1 bg-swave-bg border-swave-border" data-testid="invite-role-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(rolesData?.roles || []).map((r) => (
                        <SelectItem key={r.key} value={r.key}>
                          <div>
                            <div>{r.label}</div>
                            <div className="text-xs text-swave-text-muted">{r.description}</div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-500/5 border border-amber-500/20 text-xs text-amber-200">
                  <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <p>A welcome email with a temporary password will be sent. They&apos;ll be able to change it after first login.</p>
                </div>

                <div className="flex gap-2 pt-1">
                  <Button type="button" variant="outline" className="flex-1 border-swave-border" onClick={() => setShowInvite(false)}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={inviting}
                    className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:opacity-90"
                    data-testid="invite-submit-btn"
                  >
                    {inviting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <UserPlus className="w-4 h-4 mr-2" />}
                    Send Invite
                  </Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}


// ---------- Audit Trail subcomponent ----------------------------------------

function formatRelative(ts) {
  if (!ts) return '—';
  const date = new Date(ts);
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

const EVENT_ICON = {
  client_approved: { Icon: ThumbsUp, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  client_feedback: { Icon: MessageSquare, color: 'text-amber-400', bg: 'bg-amber-500/10' },
  invoice_paid:    { Icon: CreditCard, color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
  login:           { Icon: LogIn, color: 'text-slate-400', bg: 'bg-slate-500/10' },
};

function AuditTrail({ events, loading, onRefresh }) {
  return (
    <Card className="bg-swave-surface border-swave-border" data-testid="team-audit-list">
      <CardHeader className="pb-3 flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-base">Audit Trail</CardTitle>
          <CardDescription className="text-xs">
            Who did what, across content approvals, invoice payments, and sign-ins. Newest first.
          </CardDescription>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={onRefresh}
          className="border-swave-border text-xs"
          data-testid="audit-refresh-btn"
          disabled={loading}
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Refresh'}
        </Button>
      </CardHeader>
      <CardContent className="p-0">
        {loading && (
          <div className="p-8 flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-swave-text-muted" />
          </div>
        )}
        {!loading && events.length === 0 && (
          <div className="p-8 text-center text-sm text-swave-text-muted">
            No audit events yet. Once your team approves content, pays invoices, or signs in, activity will appear here.
          </div>
        )}
        {!loading && events.length > 0 && (
          <ul className="divide-y divide-swave-border/60">
            {events.map((e, idx) => {
              const cfg = EVENT_ICON[e.type] || EVENT_ICON.login;
              const { Icon } = cfg;
              return (
                <li key={idx} className="px-5 py-3 flex items-start gap-3" data-testid={`audit-event-${e.type}`}>
                  <div className={`w-8 h-8 rounded-lg ${cfg.bg} ${cfg.color} flex items-center justify-center shrink-0`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-white leading-snug">{e.summary}</p>
                    {e.detail && (
                      <p className="text-xs text-swave-text-muted italic mt-0.5 truncate">&ldquo;{e.detail}&rdquo;</p>
                    )}
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className="text-xs text-swave-text-muted">
                        {e.actor?.name || e.actor?.email || 'Unknown'}
                      </span>
                      <span className="text-[10px] uppercase tracking-wide text-purple-300 bg-purple-500/10 border border-purple-500/30 rounded-full px-1.5 py-0.5">
                        {e.actor?.role_label}
                      </span>
                      <span className="text-[10px] text-swave-text-muted">· {formatRelative(e.timestamp)}</span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
