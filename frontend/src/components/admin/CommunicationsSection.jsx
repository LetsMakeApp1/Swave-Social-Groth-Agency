import { useState, useEffect, useRef } from 'react';
import { 
  Inbox, MessageCircle, Mail, Copy, Send, Plus, Edit, Trash2, ArrowLeft, 
  Clock, User, Phone, FileText, Loader2, Check, X, ChevronDown,
  Smartphone, AlertCircle
} from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Badge } from '../ui/badge';
import { Label } from '../ui/label';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

// ─── Helpers ────────────────────────────────────────────────

const timeAgo = (dateStr) => {
  if (!dateStr) return '';
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now - date;
  const mins = Math.floor(diffMs / 60000);
  const hrs = Math.floor(diffMs / 3600000);
  const days = Math.floor(diffMs / 86400000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  if (hrs < 24) return `${hrs}h ago`;
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
};

const getClientName = (userId, msg, clients) => {
  const client = clients.find(c => c.id === userId);
  if (client) return client.business_name || client.email;
  return msg?.business_name || msg?.user_email || 'Unknown';
};

// ─── Support Inbox Sub-Tab ──────────────────────────────────

const SupportInbox = ({ messages, clients, replyToMessage, loadAllData }) => {
  const [selected, setSelected] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    if (selected && endRef.current) endRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [selected]);

  const handleSend = async () => {
    if (!replyText.trim() || !selected) return;
    setSending(true);
    try {
      await replyToMessage(selected.id, replyText.trim());
      setReplyText('');
      toast.success('Reply sent');
      loadAllData?.();
    } catch { toast.error('Failed to send reply'); }
    finally { setSending(false); }
  };

  if (selected) {
    const name = getClientName(selected.user_id, selected, clients);
    const thread = [{ id: 'orig', content: selected.message, sender: 'client', sender_name: name, created_at: selected.created_at }];
    if (selected.replies?.length) {
      thread.push(...selected.replies.map(r => ({ ...r, sender_name: r.sender === 'admin' ? (r.sender_name || 'Admin') : name })));
    } else if (selected.admin_reply) {
      thread.push({ id: 'legacy', content: selected.admin_reply, sender: 'admin', sender_name: 'Admin', created_at: selected.replied_at });
    }
    return (
      <div className="space-y-3">
        <Button variant="ghost" size="sm" onClick={() => setSelected(null)} data-testid="back-to-inbox"><ArrowLeft className="w-4 h-4 mr-1" />Back</Button>
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{selected.subject}</CardTitle>
            <CardDescription>{name} · {timeAgo(selected.created_at)}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 max-h-[50vh] overflow-y-auto">
            {thread.map((m, i) => (
              <div key={m.id || i} className={`flex ${m.sender === 'admin' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${m.sender === 'admin' ? 'bg-swave-primary/20 text-white' : 'bg-swave-bg text-swave-text-body'}`}>
                  <p className="text-[10px] text-swave-text-muted mb-1">{m.sender_name} · {timeAgo(m.created_at)}</p>
                  <p className="whitespace-pre-wrap">{m.content}</p>
                </div>
              </div>
            ))}
            <div ref={endRef} />
          </CardContent>
        </Card>
        <div className="flex gap-2">
          <Input value={replyText} onChange={e => setReplyText(e.target.value)} placeholder="Type your reply..." onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()} className="flex-1" />
          <Button onClick={handleSend} disabled={sending || !replyText.trim()} className="bg-swave-primary" data-testid="send-reply-btn">
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {messages.length === 0 ? (
        <div className="text-center py-12 text-swave-text-muted"><Inbox className="w-10 h-10 mx-auto mb-3 opacity-40" /><p>No support messages yet</p></div>
      ) : messages.map(msg => {
        const name = getClientName(msg.user_id, msg, clients);
        const needsResponse = msg.status === 'open' || msg.last_reply_by === 'client';
        return (
          <div key={msg.id} onClick={() => setSelected(msg)} className="p-3 rounded-xl bg-swave-surface border border-swave-border hover:border-swave-primary/40 cursor-pointer transition-all" data-testid={`msg-${msg.id}`}>
            <div className="flex items-center justify-between mb-1">
              <span className="font-medium text-sm">{name}</span>
              <div className="flex items-center gap-2">
                {needsResponse && <Badge className="bg-amber-500/20 text-amber-400 text-[10px]">Needs Reply</Badge>}
                <span className="text-[10px] text-swave-text-muted">{timeAgo(msg.created_at)}</span>
              </div>
            </div>
            <p className="text-xs text-swave-text-muted font-medium">{msg.subject}</p>
            <p className="text-xs text-swave-text-muted truncate mt-0.5">{msg.message}</p>
          </div>
        );
      })}
    </div>
  );
};

// ─── Email Sub-Tab ──────────────────────────────────────────

const EmailTab = ({ clients, templates }) => {
  const [composing, setComposing] = useState(false);
  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [form, setForm] = useState({ to_email: '', subject: '', body: '', client_id: '' });
  const [sending, setSending] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState('');

  useEffect(() => { loadLogs(); }, []);

  const loadLogs = async () => {
    setLoadingLogs(true);
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.get(`${API_URL}/admin/email-logs`, { headers: { Authorization: `Bearer ${token}` } });
      setLogs(res.data.logs || []);
    } catch { setLogs([]); }
    finally { setLoadingLogs(false); }
  };

  const handleSend = async () => {
    if (!form.to_email || !form.subject || !form.body) { toast.error('Please fill in all fields'); return; }
    setSending(true);
    try {
      const token = localStorage.getItem('swave_token');
      await axios.post(`${API_URL}/admin/send-email`, form, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Email sent!');
      setComposing(false);
      setForm({ to_email: '', subject: '', body: '', client_id: '' });
      loadLogs();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to send email');
    } finally { setSending(false); }
  };

  const applyTemplate = (tplId) => {
    const tpl = templates.find(t => t.id === tplId);
    if (tpl) {
      setForm(prev => ({ ...prev, subject: tpl.subject || prev.subject, body: tpl.content }));
      setSelectedTemplate(tplId);
    }
  };

  const selectClient = (clientId) => {
    const c = clients.find(cl => cl.id === clientId);
    if (c) setForm(prev => ({ ...prev, to_email: c.email, client_id: c.id }));
  };

  if (composing) {
    const emailTemplates = templates.filter(t => !t.channel || t.channel === 'all' || t.channel === 'email');
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => setComposing(false)}><ArrowLeft className="w-4 h-4 mr-1" />Back</Button>
          <h3 className="font-semibold text-sm">Compose Email</h3>
        </div>
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-4 space-y-3">
            {/* Client picker */}
            <div>
              <Label className="text-xs">To (pick client or type email)</Label>
              <div className="flex gap-2 mt-1">
                <select onChange={e => selectClient(e.target.value)} className="bg-swave-bg border border-swave-border rounded-lg px-2 py-1.5 text-sm flex-1" defaultValue="">
                  <option value="">Select client...</option>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.business_name || c.email}</option>)}
                </select>
                <span className="text-swave-text-muted self-center text-xs">or</span>
                <Input value={form.to_email} onChange={e => setForm(prev => ({ ...prev, to_email: e.target.value, client_id: '' }))} placeholder="email@example.com" className="flex-1" />
              </div>
            </div>
            {/* Template picker */}
            {emailTemplates.length > 0 && (
              <div>
                <Label className="text-xs">Apply Template</Label>
                <select value={selectedTemplate} onChange={e => applyTemplate(e.target.value)} className="w-full bg-swave-bg border border-swave-border rounded-lg px-2 py-1.5 text-sm mt-1">
                  <option value="">None</option>
                  {emailTemplates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
            )}
            <div>
              <Label className="text-xs">Subject</Label>
              <Input value={form.subject} onChange={e => setForm(prev => ({ ...prev, subject: e.target.value }))} placeholder="Email subject" className="mt-1" />
            </div>
            <div>
              <Label className="text-xs">Body</Label>
              <Textarea value={form.body} onChange={e => setForm(prev => ({ ...prev, body: e.target.value }))} placeholder="Write your email..." rows={6} className="mt-1" />
              <p className="text-[10px] text-swave-text-muted mt-1">Use {'{{business_name}}'}, {'{{client_name}}'} etc. as variables if using a template.</p>
            </div>
            <Button onClick={handleSend} disabled={sending} className="w-full bg-swave-primary">
              {sending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Send className="w-4 h-4 mr-2" />}Send Email
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Button onClick={() => setComposing(true)} className="w-full bg-swave-primary" data-testid="compose-email-btn">
        <Mail className="w-4 h-4 mr-2" />Compose Email
      </Button>
      <h4 className="font-semibold text-sm text-swave-text-muted">Recent Emails</h4>
      {loadingLogs ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : logs.length === 0 ? (
        <div className="text-center py-8 text-swave-text-muted"><Mail className="w-8 h-8 mx-auto mb-2 opacity-40" /><p className="text-sm">No emails sent yet</p></div>
      ) : logs.map(log => (
        <div key={log.id} className="p-3 rounded-xl bg-swave-surface border border-swave-border">
          <div className="flex items-center justify-between mb-1">
            <span className="text-sm font-medium truncate">{log.to}</span>
            <Badge className={log.status === 'sent' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}>{log.status}</Badge>
          </div>
          <p className="text-xs font-medium text-swave-text-muted">{log.subject}</p>
          <p className="text-[10px] text-swave-text-muted mt-1">{timeAgo(log.created_at)} · by {log.sent_by_email}</p>
        </div>
      ))}
    </div>
  );
};

// ─── WhatsApp / SMS Sub-Tab ─────────────────────────────────

const WhatsAppSmsTab = ({ WhatsAppPanel }) => (
  <div className="space-y-4">
    {WhatsAppPanel ? <WhatsAppPanel /> : (
      <div className="text-center py-8 text-swave-text-muted"><MessageCircle className="w-8 h-8 mx-auto mb-2 opacity-40" /><p className="text-sm">WhatsApp panel not available</p></div>
    )}
    {/* SMS placeholder */}
    <Card className="bg-swave-surface border-swave-border border-dashed opacity-70">
      <CardContent className="p-4 flex items-center gap-3">
        <Smartphone className="w-5 h-5 text-swave-text-muted" />
        <div>
          <p className="text-sm font-medium">SMS Messaging</p>
          <p className="text-xs text-swave-text-muted">Coming soon — send text messages directly to client phones.</p>
        </div>
        <Badge className="ml-auto bg-swave-primary/20 text-swave-primary text-[10px]">Soon</Badge>
      </CardContent>
    </Card>
  </div>
);

// ─── Templates Sub-Tab ──────────────────────────────────────

const TemplatesTab = ({ templates, setTemplates }) => {
  const [editing, setEditing] = useState(null); // null = list, object = editing
  const [saving, setSaving] = useState(false);
  const blank = { name: '', category: 'custom', channel: 'all', subject: '', content: '' };

  const save = async () => {
    if (!editing.name || !editing.content) { toast.error('Name and content are required'); return; }
    setSaving(true);
    try {
      const token = localStorage.getItem('swave_token');
      const headers = { Authorization: `Bearer ${token}` };
      if (editing.id) {
        await axios.put(`${API_URL}/admin/templates/${editing.id}`, editing, { headers });
        setTemplates(prev => prev.map(t => t.id === editing.id ? { ...t, ...editing } : t));
        toast.success('Template updated');
      } else {
        const res = await axios.post(`${API_URL}/admin/templates`, editing, { headers });
        setTemplates(prev => [...prev, res.data.template]);
        toast.success('Template created');
      }
      setEditing(null);
    } catch { toast.error('Failed to save template'); }
    finally { setSaving(false); }
  };

  const remove = async (id) => {
    try {
      const token = localStorage.getItem('swave_token');
      await axios.delete(`${API_URL}/admin/templates/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      setTemplates(prev => prev.filter(t => t.id !== id));
      toast.success('Template deleted');
    } catch { toast.error('Failed to delete'); }
  };

  if (editing) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => setEditing(null)}><ArrowLeft className="w-4 h-4 mr-1" />Back</Button>
          <h3 className="font-semibold text-sm">{editing.id ? 'Edit Template' : 'New Template'}</h3>
        </div>
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-4 space-y-3">
            <div>
              <Label className="text-xs">Template Name</Label>
              <Input value={editing.name} onChange={e => setEditing(prev => ({ ...prev, name: e.target.value }))} placeholder="e.g. Welcome Email" className="mt-1" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Category</Label>
                <select value={editing.category} onChange={e => setEditing(prev => ({ ...prev, category: e.target.value }))} className="w-full bg-swave-bg border border-swave-border rounded-lg px-2 py-1.5 text-sm mt-1">
                  <option value="welcome">Welcome</option>
                  <option value="follow_up">Follow Up</option>
                  <option value="reminder">Reminder</option>
                  <option value="promotion">Promotion</option>
                  <option value="custom">Custom</option>
                </select>
              </div>
              <div>
                <Label className="text-xs">Channel</Label>
                <select value={editing.channel} onChange={e => setEditing(prev => ({ ...prev, channel: e.target.value }))} className="w-full bg-swave-bg border border-swave-border rounded-lg px-2 py-1.5 text-sm mt-1">
                  <option value="all">All Channels</option>
                  <option value="email">Email Only</option>
                  <option value="whatsapp">WhatsApp Only</option>
                  <option value="sms">SMS Only</option>
                </select>
              </div>
            </div>
            {(editing.channel === 'email' || editing.channel === 'all') && (
              <div>
                <Label className="text-xs">Email Subject</Label>
                <Input value={editing.subject || ''} onChange={e => setEditing(prev => ({ ...prev, subject: e.target.value }))} placeholder="Subject line" className="mt-1" />
              </div>
            )}
            <div>
              <Label className="text-xs">Message Body</Label>
              <Textarea value={editing.content} onChange={e => setEditing(prev => ({ ...prev, content: e.target.value }))} placeholder="Type message... Use {{business_name}}, {{client_name}} etc." rows={6} className="mt-1" />
              <p className="text-[10px] text-swave-text-muted mt-1">Variables: {'{{business_name}}'}, {'{{client_name}}'}, {'{{month}}'}, {'{{leads}}'}, {'{{tier}}'}</p>
            </div>
            <Button onClick={save} disabled={saving} className="w-full bg-swave-primary">
              {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Check className="w-4 h-4 mr-2" />}{editing.id ? 'Update' : 'Create'} Template
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const channelBadge = (ch) => {
    const map = { email: 'bg-blue-500/20 text-blue-400', whatsapp: 'bg-green-500/20 text-green-400', sms: 'bg-orange-500/20 text-orange-400', all: 'bg-purple-500/20 text-purple-400' };
    return <Badge className={`${map[ch] || map.all} text-[10px]`}>{ch === 'all' ? 'All' : ch}</Badge>;
  };

  return (
    <div className="space-y-4">
      <Button onClick={() => setEditing({ ...blank })} className="w-full bg-swave-primary" data-testid="add-template-btn">
        <Plus className="w-4 h-4 mr-2" />New Template
      </Button>
      {templates.length === 0 ? (
        <div className="text-center py-10 text-swave-text-muted"><Copy className="w-8 h-8 mx-auto mb-2 opacity-40" /><p className="text-sm">No templates yet</p></div>
      ) : templates.map(tpl => (
        <Card key={tpl.id} className="bg-swave-surface border-swave-border">
          <CardContent className="p-3">
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-medium text-sm truncate">{tpl.name}</span>
                {channelBadge(tpl.channel || 'all')}
                <Badge className="bg-swave-bg text-swave-text-muted text-[10px]">{tpl.category}</Badge>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <Button variant="ghost" size="sm" onClick={() => setEditing({ ...tpl })} className="p-1.5 h-auto"><Edit className="w-3.5 h-3.5" /></Button>
                <Button variant="ghost" size="sm" onClick={() => remove(tpl.id)} className="p-1.5 h-auto text-red-400 hover:text-red-300"><Trash2 className="w-3.5 h-3.5" /></Button>
              </div>
            </div>
            {tpl.subject && <p className="text-xs text-swave-text-muted mb-1">Subject: {tpl.subject}</p>}
            <p className="text-xs text-swave-text-muted truncate">{tpl.content}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

// ─── Main Communications Section ────────────────────────────

export const CommunicationsSection = ({
  messages,
  clients,
  replyToMessage,
  templates,
  setTemplates,
  clientDetailTab,
  setClientDetailTab,
  WhatsAppPanel,
  loadAllData,
  // Accept but ignore legacy props so callers don't break
  filterStatus, setFilterStatus, editingTemplate, setEditingTemplate, newTemplate, setNewTemplate, showTemplateModal, setShowTemplateModal,
}) => {
  const tabs = [
    { id: 'inbox', label: 'Support Inbox', icon: Inbox },
    { id: 'email', label: 'Email', icon: Mail },
    { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
    { id: 'templates', label: 'Templates', icon: Copy },
  ];
  const current = tabs.find(t => t.id === clientDetailTab) ? clientDetailTab : 'inbox';

  return (
    <div className="space-y-4">
      {/* Tab bar */}
      <div className="flex gap-1 overflow-x-auto pb-1 -mx-1 px-1">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const active = current === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setClientDetailTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm whitespace-nowrap transition-all flex-shrink-0 ${
                active ? 'bg-swave-primary/15 text-swave-primary border border-swave-primary/30' : 'text-swave-text-muted hover:bg-swave-bg'
              }`}
              data-testid={`comms-tab-${tab.id}`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      {current === 'inbox' && <SupportInbox messages={messages} clients={clients} replyToMessage={replyToMessage} loadAllData={loadAllData} />}
      {current === 'email' && <EmailTab clients={clients} templates={templates || []} />}
      {current === 'whatsapp' && <WhatsAppSmsTab WhatsAppPanel={WhatsAppPanel} />}
      {current === 'templates' && <TemplatesTab templates={templates || []} setTemplates={setTemplates} />}
    </div>
  );
};

export default CommunicationsSection;
