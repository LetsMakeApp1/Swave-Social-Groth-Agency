// CampaignsSection.jsx - Marketing campaigns management UI
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Megaphone, Plus, Calendar, Target, Users, TrendingUp,
  Edit2, Trash2, Eye, ChevronRight, Loader2, X,
  BarChart2, CheckCircle, Clock, Pause, Play
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import { Label } from '../ui/label';
import { toast } from 'sonner';
import axios from 'axios';
import { CAMPAIGN_STATUS_CONFIG, TIER_CONFIG } from '../../config/adminConfig';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

// Campaign Card Component
const resolveCampaignClientName = (campaign, clients = []) => campaign.client_name || clients.find((client) => client.id === campaign.client_id)?.business_name || 'Unknown';

const CampaignCard = ({ campaign, clients, onView, onEdit, onDelete, onStatusChange }) => {
  const statusCfg = CAMPAIGN_STATUS_CONFIG[campaign.status] || CAMPAIGN_STATUS_CONFIG.planned;
  const clientName = resolveCampaignClientName(campaign, clients);
  
  // Calculate progress based on dates
  const getProgress = () => {
    if (!campaign.start_date || !campaign.end_date) return 0;
    const start = new Date(campaign.start_date);
    const end = new Date(campaign.end_date);
    const now = new Date();
    if (now < start) return 0;
    if (now > end) return 100;
    const total = end - start;
    const elapsed = now - start;
    return Math.round((elapsed / total) * 100);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
    >
      <Card className="bg-swave-surface border-swave-border hover:border-swave-primary/30 transition-all cursor-pointer"
        onClick={() => onView(campaign)}
        data-testid={`campaign-card-${campaign.id}`}
      >
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-semibold truncate">{campaign.name}</h3>
                <Badge className={`${statusCfg.bg} ${statusCfg.color}`}>
                  {statusCfg.label}
                </Badge>
              </div>
              <p className="text-sm text-swave-text-muted mt-1" data-testid={`campaign-client-name-${campaign.id}`}>{clientName}</p>
            </div>
            <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
              <Button variant="ghost" size="sm" onClick={() => onEdit(campaign)}>
                <Edit2 className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className="text-red-400 hover:text-red-300" onClick={() => onDelete(campaign)}>
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {campaign.goal && (
            <p className="text-sm text-swave-text-muted mb-3 line-clamp-2">{campaign.goal}</p>
          )}

          {/* Date Range */}
          <div className="flex items-center gap-2 text-xs text-swave-text-muted mb-3">
            <Calendar className="w-3.5 h-3.5" />
            <span>
              {campaign.start_date ? new Date(campaign.start_date).toLocaleDateString() : 'TBD'} - 
              {campaign.end_date ? new Date(campaign.end_date).toLocaleDateString() : 'TBD'}
            </span>
          </div>

          {/* Progress */}
          {campaign.status === 'active' && (
            <div className="mb-3">
              <Progress value={getProgress()} className="h-1.5" />
            </div>
          )}

          {/* Metrics Row */}
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1 text-swave-text-muted">
                <Megaphone className="w-3.5 h-3.5" />
                {campaign.post_count || 0} posts
              </span>
              {campaign.target_reach && (
                <span className="flex items-center gap-1 text-swave-text-muted">
                  <Target className="w-3.5 h-3.5" />
                  {(campaign.target_reach / 1000).toFixed(0)}K reach
                </span>
              )}
            </div>
            <ChevronRight className="w-4 h-4 text-swave-text-muted" />
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

// Campaign Detail Modal
const CampaignDetailModal = ({ campaign, isOpen, onClose, onStatusChange, clients }) => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && campaign?.id) {
      fetchAnalytics();
    }
  }, [isOpen, campaign?.id]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.get(`${API_URL}/campaigns/${campaign.id}/analytics`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAnalytics(res.data);
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!campaign) return null;

  const statusCfg = CAMPAIGN_STATUS_CONFIG[campaign.status] || CAMPAIGN_STATUS_CONFIG.planned;
  const clientName = resolveCampaignClientName(campaign, clients);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl bg-swave-surface border-swave-border">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="font-outfit text-xl">{campaign.name}</DialogTitle>
            <Badge className={`${statusCfg.bg} ${statusCfg.color}`}>{statusCfg.label}</Badge>
          </div>
          <DialogDescription>{clientName}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Campaign Info */}
          {campaign.goal && (
            <div className="p-3 bg-swave-bg rounded-lg">
              <p className="text-xs text-swave-text-muted mb-1">Goal</p>
              <p className="text-sm">{campaign.goal}</p>
            </div>
          )}

          {campaign.description && (
            <div className="p-3 bg-swave-bg rounded-lg">
              <p className="text-xs text-swave-text-muted mb-1">Description</p>
              <p className="text-sm">{campaign.description}</p>
            </div>
          )}

          {/* Date Range */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-swave-bg rounded-lg">
              <p className="text-xs text-swave-text-muted mb-1">Start Date</p>
              <p className="font-medium">
                {campaign.start_date ? new Date(campaign.start_date).toLocaleDateString() : 'Not set'}
              </p>
            </div>
            <div className="p-3 bg-swave-bg rounded-lg">
              <p className="text-xs text-swave-text-muted mb-1">End Date</p>
              <p className="font-medium">
                {campaign.end_date ? new Date(campaign.end_date).toLocaleDateString() : 'Not set'}
              </p>
            </div>
          </div>

          {/* Analytics */}
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-swave-primary" />
            </div>
          ) : analytics ? (
            <div className="space-y-4">
              {/* Post Stats */}
              <div className="grid grid-cols-4 gap-3">
                <div className="p-3 bg-swave-bg rounded-lg text-center">
                  <p className="text-2xl font-bold text-swave-primary">{analytics.posts?.total || 0}</p>
                  <p className="text-xs text-swave-text-muted">Total Posts</p>
                </div>
                <div className="p-3 bg-swave-bg rounded-lg text-center">
                  <p className="text-2xl font-bold text-green-400">{analytics.posts?.published || 0}</p>
                  <p className="text-xs text-swave-text-muted">Published</p>
                </div>
                <div className="p-3 bg-swave-bg rounded-lg text-center">
                  <p className="text-2xl font-bold text-blue-400">{analytics.posts?.scheduled || 0}</p>
                  <p className="text-xs text-swave-text-muted">Scheduled</p>
                </div>
                <div className="p-3 bg-swave-bg rounded-lg text-center">
                  <p className="text-2xl font-bold text-yellow-400">{analytics.posts?.pending || 0}</p>
                  <p className="text-xs text-swave-text-muted">Pending</p>
                </div>
              </div>

              {/* Engagement Metrics */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-swave-bg rounded-lg">
                  <div className="flex items-center gap-2 mb-1">
                    <Users className="w-4 h-4 text-blue-400" />
                    <span className="text-xs text-swave-text-muted">Reach</span>
                  </div>
                  <p className="text-xl font-bold">{(analytics.metrics?.reach || 0).toLocaleString()}</p>
                  {campaign.target_reach && (
                    <Progress 
                      value={Math.min((analytics.metrics.reach / campaign.target_reach) * 100, 100)} 
                      className="h-1 mt-2" 
                    />
                  )}
                </div>
                <div className="p-3 bg-swave-bg rounded-lg">
                  <div className="flex items-center gap-2 mb-1">
                    <TrendingUp className="w-4 h-4 text-green-400" />
                    <span className="text-xs text-swave-text-muted">Engagement</span>
                  </div>
                  <p className="text-xl font-bold">{(analytics.metrics?.engagement || 0).toLocaleString()}</p>
                  <p className="text-xs text-swave-text-muted mt-1">{analytics.metrics?.engagement_rate || 0}% rate</p>
                </div>
                <div className="p-3 bg-swave-bg rounded-lg">
                  <div className="flex items-center gap-2 mb-1">
                    <BarChart2 className="w-4 h-4 text-purple-400" />
                    <span className="text-xs text-swave-text-muted">Interactions</span>
                  </div>
                  <div className="flex items-center gap-3 mt-2 text-xs">
                    <span>{analytics.metrics?.likes || 0} likes</span>
                    <span>{analytics.metrics?.comments || 0} comments</span>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <DialogFooter className="flex gap-2">
          {campaign.status === 'planned' && (
            <Button
              onClick={() => onStatusChange(campaign.id, 'active')}
              className="bg-green-600 hover:bg-green-700"
            >
              <Play className="w-4 h-4 mr-2" />
              Start Campaign
            </Button>
          )}
          {campaign.status === 'active' && (
            <Button
              variant="outline"
              onClick={() => onStatusChange(campaign.id, 'paused')}
              className="border-yellow-500 text-yellow-500 hover:bg-yellow-500/10"
            >
              <Pause className="w-4 h-4 mr-2" />
              Pause
            </Button>
          )}
          {campaign.status === 'paused' && (
            <Button
              onClick={() => onStatusChange(campaign.id, 'active')}
              className="bg-green-600 hover:bg-green-700"
            >
              <Play className="w-4 h-4 mr-2" />
              Resume
            </Button>
          )}
          {['active', 'paused'].includes(campaign.status) && (
            <Button
              variant="outline"
              onClick={() => onStatusChange(campaign.id, 'completed')}
              className="border-blue-500 text-blue-500 hover:bg-blue-500/10"
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              Mark Complete
            </Button>
          )}
          <Button variant="outline" onClick={onClose} className="border-swave-border">
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// Create/Edit Campaign Modal
const CampaignFormModal = ({ isOpen, onClose, campaign, clients, onSave }) => {
  const [form, setForm] = useState({
    client_id: '',
    name: '',
    goal: '',
    description: '',
    start_date: '',
    end_date: '',
    target_reach: '',
    target_engagement: '',
    target_leads: ''
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (campaign) {
      setForm({
        client_id: campaign.client_id || '',
        name: campaign.name || '',
        goal: campaign.goal || '',
        description: campaign.description || '',
        start_date: campaign.start_date?.split('T')[0] || '',
        end_date: campaign.end_date?.split('T')[0] || '',
        target_reach: campaign.target_reach || '',
        target_engagement: campaign.target_engagement || '',
        target_leads: campaign.target_leads || ''
      });
    } else {
      setForm({
        client_id: '',
        name: '',
        goal: '',
        description: '',
        start_date: '',
        end_date: '',
        target_reach: '',
        target_engagement: '',
        target_leads: ''
      });
    }
  }, [campaign, isOpen]);

  const handleSave = async () => {
    if (!form.client_id || !form.name) {
      toast.error('Please fill in required fields');
      return;
    }

    setSaving(true);
    try {
      const token = localStorage.getItem('swave_token');
      const payload = {
        ...form,
        target_reach: form.target_reach ? parseInt(form.target_reach) : null,
        target_engagement: form.target_engagement ? parseFloat(form.target_engagement) : null,
        target_leads: form.target_leads ? parseInt(form.target_leads) : null
      };

      if (campaign?.id) {
        const res = await axios.patch(`${API_URL}/campaigns/${campaign.id}`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Campaign updated');
        onSave?.(res.data.campaign);
      } else {
        const res = await axios.post(`${API_URL}/campaigns`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Campaign created');
        onSave?.(res.data.campaign);
      }
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to save campaign');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg bg-swave-surface border-swave-border">
        <DialogHeader>
          <DialogTitle>{campaign ? 'Edit Campaign' : 'Create Campaign'}</DialogTitle>
          <DialogDescription>
            {campaign ? 'Update campaign details' : 'Set up a new marketing campaign'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div>
            <Label className="text-swave-text-muted">Client *</Label>
            <Select value={form.client_id} onValueChange={(v) => setForm({ ...form, client_id: v })}>
              <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                <SelectValue placeholder="Select client" />
              </SelectTrigger>
              <SelectContent>
                {clients.map((client) => (
                  <SelectItem key={client.id} value={client.id}>
                    {client.business_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-swave-text-muted">Campaign Name *</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Summer Sale 2025"
              className="bg-swave-bg border-swave-border mt-1"
            />
          </div>

          <div>
            <Label className="text-swave-text-muted">Goal</Label>
            <Input
              value={form.goal}
              onChange={(e) => setForm({ ...form, goal: e.target.value })}
              placeholder="e.g., Increase brand awareness"
              className="bg-swave-bg border-swave-border mt-1"
            />
          </div>

          <div>
            <Label className="text-swave-text-muted">Description</Label>
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Campaign details..."
              className="bg-swave-bg border-swave-border mt-1"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-swave-text-muted">Start Date</Label>
              <Input
                type="date"
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                className="bg-swave-bg border-swave-border mt-1"
              />
            </div>
            <div>
              <Label className="text-swave-text-muted">End Date</Label>
              <Input
                type="date"
                value={form.end_date}
                onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                className="bg-swave-bg border-swave-border mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label className="text-swave-text-muted">Target Reach</Label>
              <Input
                type="number"
                value={form.target_reach}
                onChange={(e) => setForm({ ...form, target_reach: e.target.value })}
                placeholder="10000"
                className="bg-swave-bg border-swave-border mt-1"
              />
            </div>
            <div>
              <Label className="text-swave-text-muted">Engagement %</Label>
              <Input
                type="number"
                step="0.1"
                value={form.target_engagement}
                onChange={(e) => setForm({ ...form, target_engagement: e.target.value })}
                placeholder="5.0"
                className="bg-swave-bg border-swave-border mt-1"
              />
            </div>
            <div>
              <Label className="text-swave-text-muted">Target Leads</Label>
              <Input
                type="number"
                value={form.target_leads}
                onChange={(e) => setForm({ ...form, target_leads: e.target.value })}
                placeholder="50"
                className="bg-swave-bg border-swave-border mt-1"
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} className="border-swave-border">
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving} className="bg-swave-primary hover:bg-swave-primary-glow">
            {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            {campaign ? 'Update' : 'Create'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// Main Campaigns Section
export const CampaignsSection = ({ clients }) => {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [clientFilter, setClientFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState(null);

  const fetchCampaigns = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('swave_token');
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (clientFilter !== 'all') params.append('client_id', clientFilter);
      
      const res = await axios.get(`${API_URL}/campaigns?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCampaigns(res.data.campaigns || []);
    } catch (error) {
      console.error('Failed to fetch campaigns:', error);
      toast.error('Failed to load campaigns');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaigns();
  }, [statusFilter, clientFilter]);

  useEffect(() => {
    if (!campaigns.length) {
      setSelectedCampaign(null);
      return;
    }
    if (selectedCampaign?.id) {
      const refreshedSelection = campaigns.find((item) => item.id === selectedCampaign.id);
      if (refreshedSelection) {
        setSelectedCampaign(refreshedSelection);
      }
    }
  }, [campaigns]);

  const handleView = (campaign) => {
    setSelectedCampaign(campaign);
    setShowDetailModal(true);
  };

  const handleEdit = (campaign) => {
    setEditingCampaign(campaign);
    setShowFormModal(true);
  };

  const handleDelete = async (campaign) => {
    if (!window.confirm(`Delete campaign "${campaign.name}"?`)) return;
    
    try {
      const token = localStorage.getItem('swave_token');
      await axios.delete(`${API_URL}/campaigns/${campaign.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Campaign deleted');
      fetchCampaigns();
    } catch (error) {
      toast.error('Failed to delete campaign');
    }
  };

  const handleStatusChange = async (campaignId, newStatus) => {
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.patch(`${API_URL}/campaigns/${campaignId}`, { status: newStatus }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`Campaign ${newStatus}`);
      setCampaigns((prev) => prev.map((item) => item.id === campaignId ? res.data.campaign : item));
      setSelectedCampaign(res.data.campaign);
      fetchCampaigns();
      setShowDetailModal(false);
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const handleCreate = () => {
    setEditingCampaign(null);
    setShowFormModal(true);
  };

  const handleSavedCampaign = (savedCampaign) => {
    if (!savedCampaign) {
      fetchCampaigns();
      return;
    }
    setCampaigns((prev) => {
      const exists = prev.some((item) => item.id === savedCampaign.id);
      return exists ? prev.map((item) => item.id === savedCampaign.id ? savedCampaign : item) : [savedCampaign, ...prev];
    });
    setSelectedCampaign(savedCampaign);
    fetchCampaigns();
  };

  const visibleCampaigns = campaigns.filter((campaign) => {
    const needle = searchTerm.trim().toLowerCase();
    if (!needle) return true;
    const clientName = resolveCampaignClientName(campaign, clients).toLowerCase();
    return [campaign.name, campaign.goal, campaign.description, clientName].filter(Boolean).some((value) => value.toLowerCase().includes(needle));
  });

  // Stats
  const stats = {
    total: campaigns.length,
    active: campaigns.filter(c => c.status === 'active').length,
    planned: campaigns.filter(c => c.status === 'planned').length,
    completed: campaigns.filter(c => c.status === 'completed').length
  };

  return (
    <div className="space-y-6" data-testid="campaigns-section">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-outfit font-bold flex items-center gap-2">
            <Megaphone className="w-7 h-7 text-swave-primary" />
            Campaigns
          </h1>
          <p className="text-swave-text-muted">Manage campaign planning, client assignment, launch status, and performance tracking professionally.</p>
        </div>
        <Button onClick={handleCreate} className="bg-swave-primary hover:bg-swave-primary-glow" data-testid="create-campaign-btn">
          <Plus className="w-4 h-4 mr-2" />
          New Campaign
        </Button>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-swave-text-muted">Total</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <Megaphone className="w-8 h-8 text-swave-text-muted" />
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
              <Play className="w-8 h-8 text-green-400" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-swave-text-muted">Planned</p>
                <p className="text-2xl font-bold text-gray-400">{stats.planned}</p>
              </div>
              <Clock className="w-8 h-8 text-gray-400" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-swave-text-muted">Completed</p>
                <p className="text-2xl font-bold text-blue-400">{stats.completed}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-blue-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <Input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search campaign or client" className="w-56 bg-swave-surface border-swave-border" data-testid="campaign-search-input" />
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-36 bg-swave-surface border-swave-border">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="planned">Planned</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="paused">Paused</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
          </SelectContent>
        </Select>

        <Select value={clientFilter} onValueChange={setClientFilter}>
          <SelectTrigger className="w-48 bg-swave-surface border-swave-border">
            <SelectValue placeholder="Client" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Clients</SelectItem>
            {clients.map((client) => (
              <SelectItem key={client.id} value={client.id}>
                {client.business_name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Campaign List */}
      {!loading && campaigns.some((campaign) => campaign.has_missing_client) && (
        <Card className="bg-amber-500/10 border-amber-500/30">
          <CardContent className="p-4 text-sm text-amber-100">
            Some campaigns are linked to missing clients. Open the campaign editor to reassign them to an active client and restore full workflow tracking.
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-swave-primary" />
        </div>
      ) : visibleCampaigns.length > 0 ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence mode="popLayout">
            {visibleCampaigns.map((campaign) => (
              <CampaignCard
                key={campaign.id}
                campaign={campaign}
                clients={clients}
                onView={handleView}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onStatusChange={handleStatusChange}
              />
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-12 text-center">
            <Megaphone className="w-16 h-16 text-swave-text-muted mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No Campaigns Yet</h3>
            <p className="text-swave-text-muted mb-4">
              Create your first campaign to start tracking marketing performance
            </p>
            <Button onClick={handleCreate} className="bg-swave-primary hover:bg-swave-primary-glow">
              <Plus className="w-4 h-4 mr-2" />
              Create Campaign
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Modals */}
      <CampaignDetailModal
        campaign={selectedCampaign}
        isOpen={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        onStatusChange={handleStatusChange}
        clients={clients}
      />

      <CampaignFormModal
        isOpen={showFormModal}
        onClose={() => setShowFormModal(false)}
        campaign={editingCampaign}
        clients={clients}
        onSave={handleSavedCampaign}
      />
    </div>
  );
};

export default CampaignsSection;
