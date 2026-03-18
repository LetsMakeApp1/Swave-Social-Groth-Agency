import { useState, useEffect } from 'react';
import { 
  Users, Search, Filter, Eye, AlertTriangle, ChevronRight, Trash2, Loader2,
  Instagram, Facebook, Twitter, Linkedin, Music, Share2, ExternalLink, Plus, X, Check,
  Phone, Mail, Building2, CheckCircle2, Archive, RotateCcw
} from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Badge } from '../ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Progress } from '../ui/progress';
import { Label } from '../ui/label';
import { Checkbox } from '../ui/checkbox';
import { toast } from 'sonner';
import axios from 'axios';
import { ClientProfileSection } from './ClientProfileSection';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

// Tier Configuration
const tierConfig = {
  pending: { label: 'Pending', color: 'text-yellow-400', bg: 'bg-yellow-500/10' },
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
  archived: { label: 'Archived', text: 'text-slate-400', bg: 'bg-slate-500/10' },
  draft: { label: 'Draft', text: 'text-gray-400', bg: 'bg-gray-500/10' },
  pending_review: { label: 'Pending Review', text: 'text-yellow-500', bg: 'bg-yellow-500/10' },
  approved: { label: 'Approved', text: 'text-green-500', bg: 'bg-green-500/10' },
  scheduled: { label: 'Scheduled', text: 'text-blue-500', bg: 'bg-blue-500/10' },
  published: { label: 'Published', text: 'text-swave-primary', bg: 'bg-swave-primary/10' },
  skipped: { label: 'Skipped', text: 'text-yellow-500', bg: 'bg-yellow-500/10' },
};

// Platform icons configuration
const platformIcons = {
  instagram: { icon: Instagram, color: 'text-pink-500', bg: 'bg-pink-500/10' },
  facebook: { icon: Facebook, color: 'text-blue-500', bg: 'bg-blue-500/10' },
  twitter: { icon: Twitter, color: 'text-sky-400', bg: 'bg-sky-400/10' },
  tiktok: { icon: Music, color: 'text-white', bg: 'bg-black/50' },
  linkedin: { icon: Linkedin, color: 'text-blue-600', bg: 'bg-blue-600/10' },
};

// Business type options
const businessTypes = [
  { value: 'service', label: 'Service Business' },
  { value: 'ecommerce', label: 'E-commerce' },
  { value: 'local', label: 'Local Business' },
  { value: 'creator', label: 'Creator/Influencer' },
  { value: 'startup', label: 'Startup' },
  { value: 'agency', label: 'Agency' },
  { value: 'other', label: 'Other' },
];

export const ClientsSection = ({
  clients,
  filteredClients,
  selectedClient,
  setSelectedClient,
  searchTerm,
  setSearchTerm,
  filterStatus,
  setFilterStatus,
  healthSummary,
  loadClientDetails,
  updateClientStatus,
  clientDetailTab,
  setClientDetailTab,
  loadAllData,
}) => {
  const [deletingClient, setDeletingClient] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
  const [showArchiveConfirm, setShowArchiveConfirm] = useState(null);
  const [archivingClient, setArchivingClient] = useState(null);
  const [showArchived, setShowArchived] = useState(false);
  
  // Add Client Modal State - Enhanced for Phase 3
  const [showAddClient, setShowAddClient] = useState(false);
  const [addingClient, setAddingClient] = useState(false);
  const [availableServices, setAvailableServices] = useState([]);
  const [loadingServices, setLoadingServices] = useState(false);
  const [newClient, setNewClient] = useState({
    email: '',
    name: '',
    business_name: '',
    phone: '',
    business_type: 'service',
    tier: 'starter',
    assigned_services: [],
    subscription_status: 'pending',
    skip_onboarding: false,
    notes: ''
  });
  const [createdClient, setCreatedClient] = useState(null);

  // Load available services from rate card
  useEffect(() => {
    if (showAddClient && availableServices.length === 0) {
      loadServices();
    }
  }, [showAddClient]);

  const loadServices = async () => {
    setLoadingServices(true);
    try {
      const res = await axios.get(`${API_URL}/rate-card/services`);
      setAvailableServices(res.data.services || []);
    } catch (error) {
      console.error('Failed to load services:', error);
      // Use fallback services
      setAvailableServices([
        { id: 'social_management', name: 'Social Media Management', monthly_cost: 150 },
        { id: 'content_creation', name: 'Content Creation', monthly_cost: 100 },
        { id: 'website_rapid', name: 'Website - Rapid Launch', setup_cost: 1000, is_one_time: true },
        { id: 'paid_ads_management', name: 'Paid Advertising', monthly_cost: 100 }
      ]);
    } finally {
      setLoadingServices(false);
    }
  };

  const toggleService = (serviceId) => {
    setNewClient(prev => ({
      ...prev,
      assigned_services: prev.assigned_services.includes(serviceId)
        ? prev.assigned_services.filter(id => id !== serviceId)
        : [...prev.assigned_services, serviceId]
    }));
  };

  const handleAddClient = async () => {
    if (!newClient.email || !newClient.business_name) {
      toast.error('Email and business name are required');
      return;
    }
    
    setAddingClient(true);
    try {
      const token = localStorage.getItem('swave_token');
      const response = await axios.post(`${API_URL}/admin/clients/create`, newClient, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setCreatedClient(response.data);
      toast.success(`${newClient.business_name} has been added`);
      
      if (loadAllData) loadAllData();
    } catch (error) {
      console.error('Failed to add client:', error);
      toast.error(error.response?.data?.detail || 'Failed to add client');
    } finally {
      setAddingClient(false);
    }
  };

  const closeAddClientModal = () => {
    setShowAddClient(false);
    setCreatedClient(null);
    setNewClient({
      email: '',
      name: '',
      business_name: '',
      phone: '',
      business_type: 'service',
      tier: 'starter',
      assigned_services: [],
      subscription_status: 'pending',
      skip_onboarding: false,
      notes: ''
    });
  };

  const handleDeleteClient = async (clientId, clientName) => {
    setDeletingClient(clientId);
    try {
      const token = localStorage.getItem('swave_token');
      await axios.delete(`${API_URL}/admin/clients/${clientId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`${clientName} and all associated data permanently deleted`);
      setShowDeleteConfirm(null);
      setSelectedClient(null);
      if (loadAllData) loadAllData();
    } catch (error) {
      console.error('Failed to delete client:', error);
      toast.error(error.response?.data?.detail || 'Failed to delete client');
    } finally {
      setDeletingClient(null);
    }
  };

  const handleArchiveClient = async (clientId, clientName) => {
    setArchivingClient(clientId);
    try {
      const token = localStorage.getItem('swave_token');
      await axios.put(`${API_URL}/admin/clients/${clientId}/archive`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`${clientName} has been archived`);
      setShowArchiveConfirm(null);
      setSelectedClient(null);
      if (loadAllData) loadAllData();
    } catch (error) {
      console.error('Failed to archive client:', error);
      toast.error(error.response?.data?.detail || 'Failed to archive client');
    } finally {
      setArchivingClient(null);
    }
  };

  const handleReactivateClient = async (clientId, clientName) => {
    setArchivingClient(clientId);
    try {
      const token = localStorage.getItem('swave_token');
      await axios.put(`${API_URL}/admin/clients/${clientId}/reactivate`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`${clientName} has been reactivated`);
      if (loadAllData) loadAllData();
    } catch (error) {
      console.error('Failed to reactivate client:', error);
      toast.error(error.response?.data?.detail || 'Failed to reactivate client');
    } finally {
      setArchivingClient(null);
    }
  };
  // Client List View (no client selected)
  if (!selectedClient) {
    return (
      <div className="space-y-4">
        {/* At-Risk Clients Alert */}
        {healthSummary && healthSummary.count > 0 && (
          <Card className="bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border-yellow-500/30">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-yellow-500/20 flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="w-5 h-5 text-yellow-500" />
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-sm flex items-center gap-2">
                    {healthSummary.count} Client{healthSummary.count > 1 ? 's' : ''} Need Attention
                    <span className="text-xs font-normal text-swave-text-muted">Health Score &lt; 70</span>
                  </h4>
                  <div className="mt-2 space-y-1">
                    {healthSummary.at_risk_clients?.slice(0, 3).map((c, i) => (
                      <div key={i} className="flex items-center justify-between text-sm">
                        <span className="text-swave-text-muted">{c.client_name}</span>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs px-1.5 py-0.5 rounded ${
                            c.risk_level === 'critical' ? 'bg-red-500/20 text-red-400' : 'bg-yellow-500/20 text-yellow-400'
                          }`}>
                            {c.health_score}/100
                          </span>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-6 text-xs"
                            onClick={() => loadClientDetails(c.client_id)}
                          >
                            View
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Search & Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-swave-text-muted" />
            <Input 
              placeholder="Search clients..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 bg-swave-surface border-swave-border"
            />
          </div>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-full sm:w-40 bg-swave-surface border-swave-border">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Filter" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Active</SelectItem>
              <SelectItem value="new">New</SelectItem>
              <SelectItem value="onboarding">Onboarding</SelectItem>
              <SelectItem value="building">Building</SelectItem>
              <SelectItem value="live">Live</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
            </SelectContent>
          </Select>
          <Button 
            onClick={() => setShowAddClient(true)}
            className="bg-swave-secondary hover:bg-swave-secondary-glow"
            data-testid="add-client-btn"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Client
          </Button>
        </div>

        {/* Add Client Modal */}
        {showAddClient && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={closeAddClientModal}>
            <Card className="w-full max-w-md bg-swave-surface border-swave-border" onClick={e => e.stopPropagation()}>
              <CardHeader className="border-b border-swave-border">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Add Client</CardTitle>
                    <CardDescription>Create a new client directly (skips assessment)</CardDescription>
                  </div>
                  <button onClick={closeAddClientModal} className="p-2 hover:bg-swave-bg rounded-lg">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                {createdClient ? (
                  // Success state - show credentials
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 text-green-500">
                      <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
                        <Check className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-semibold">Client Created!</p>
                        <p className="text-sm text-swave-text-muted">Share these credentials with the client</p>
                      </div>
                    </div>
                    
                    <div className="p-4 bg-swave-bg rounded-xl space-y-3">
                      <div>
                        <Label className="text-xs text-swave-text-muted">Email</Label>
                        <p className="font-mono text-sm">{createdClient.email}</p>
                      </div>
                      <div>
                        <Label className="text-xs text-swave-text-muted">Temporary Password</Label>
                        <p className="font-mono text-sm bg-swave-surface px-2 py-1 rounded">{createdClient.temp_password}</p>
                      </div>
                      <div>
                        <Label className="text-xs text-swave-text-muted">Tier</Label>
                        <p className="text-sm capitalize">{createdClient.tier}</p>
                      </div>
                      {createdClient.skip_onboarding && (
                        <div className="text-xs text-yellow-500 flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4" />
                          Onboarding skipped - client can access dashboard immediately
                        </div>
                      )}
                    </div>
                    
                    <p className="text-xs text-amber-500">
                      A welcome email with login details has been sent to the client.
                    </p>
                    
                    <Button onClick={closeAddClientModal} className="w-full">
                      Done
                    </Button>
                  </div>
                ) : (
                  // Enhanced Form - Phase 3
                  <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
                    {/* Contact Info */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="col-span-2">
                        <Label>Email *</Label>
                        <div className="relative mt-1">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-swave-text-muted" />
                          <Input
                            type="email"
                            value={newClient.email}
                            onChange={(e) => setNewClient({...newClient, email: e.target.value})}
                            placeholder="client@example.com"
                            className="pl-9"
                            data-testid="add-client-email"
                          />
                        </div>
                      </div>
                      
                      <div>
                        <Label>Contact Name</Label>
                        <Input
                          value={newClient.name}
                          onChange={(e) => setNewClient({...newClient, name: e.target.value})}
                          placeholder="John Doe"
                          className="mt-1"
                        />
                      </div>
                      
                      <div>
                        <Label>Phone</Label>
                        <div className="relative mt-1">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-swave-text-muted" />
                          <Input
                            value={newClient.phone}
                            onChange={(e) => setNewClient({...newClient, phone: e.target.value})}
                            placeholder="+1 767 xxx xxxx"
                            className="pl-9"
                          />
                        </div>
                      </div>
                    </div>
                    
                    {/* Business Info */}
                    <div>
                      <Label>Business Name *</Label>
                      <div className="relative mt-1">
                        <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-swave-text-muted" />
                        <Input
                          value={newClient.business_name}
                          onChange={(e) => setNewClient({...newClient, business_name: e.target.value})}
                          placeholder="Acme Corp"
                          className="pl-9"
                          data-testid="add-client-business"
                        />
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label>Business Type</Label>
                        <Select 
                          value={newClient.business_type} 
                          onValueChange={(v) => setNewClient({...newClient, business_type: v})}
                        >
                          <SelectTrigger className="mt-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {businessTypes.map(t => (
                              <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <Label>Tier</Label>
                        <Select 
                          value={newClient.tier} 
                          onValueChange={(v) => setNewClient({...newClient, tier: v})}
                        >
                          <SelectTrigger className="mt-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="starter">Starter</SelectItem>
                            <SelectItem value="growth">Growth</SelectItem>
                            <SelectItem value="scale">Scale</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    
                    {/* Assigned Services - Multi-select from Rate Card */}
                    <div>
                      <Label>Assigned Services</Label>
                      <p className="text-xs text-swave-text-muted mb-2">Select services from the rate card</p>
                      {loadingServices ? (
                        <div className="flex items-center justify-center py-4">
                          <Loader2 className="w-5 h-5 animate-spin text-swave-primary" />
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto p-2 bg-swave-bg rounded-lg border border-swave-border">
                          {availableServices.filter(s => s.active !== false).map((service) => (
                            <label
                              key={service.id}
                              className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-all ${
                                newClient.assigned_services.includes(service.id)
                                  ? 'bg-swave-primary/20 border border-swave-primary/50'
                                  : 'hover:bg-swave-surface border border-transparent'
                              }`}
                            >
                              <Checkbox
                                checked={newClient.assigned_services.includes(service.id)}
                                onCheckedChange={() => toggleService(service.id)}
                              />
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-medium truncate">{service.name}</p>
                                <p className="text-xs text-swave-text-muted">
                                  {service.is_one_time 
                                    ? `EC$${service.setup_cost || 0}` 
                                    : `EC$${service.monthly_cost || 0}/mo`}
                                </p>
                              </div>
                            </label>
                          ))}
                        </div>
                      )}
                      {newClient.assigned_services.length > 0 && (
                        <p className="text-xs text-swave-primary mt-2">
                          {newClient.assigned_services.length} service{newClient.assigned_services.length > 1 ? 's' : ''} selected
                        </p>
                      )}
                    </div>
                    
                    {/* Subscription Status */}
                    <div>
                      <Label>Subscription Status</Label>
                      <Select 
                        value={newClient.subscription_status} 
                        onValueChange={(v) => setNewClient({...newClient, subscription_status: v})}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Pending (Payment required)</SelectItem>
                          <SelectItem value="active">Active (Ready to go)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    {/* Skip Onboarding Checkbox */}
                    <div className="p-3 bg-swave-bg rounded-lg border border-swave-border">
                      <label className="flex items-start gap-3 cursor-pointer">
                        <Checkbox
                          checked={newClient.skip_onboarding}
                          onCheckedChange={(checked) => setNewClient({...newClient, skip_onboarding: checked})}
                          className="mt-0.5"
                        />
                        <div>
                          <p className="font-medium text-sm">Skip Onboarding</p>
                          <p className="text-xs text-swave-text-muted">
                            Client can access dashboard immediately. They&apos;ll see a banner encouraging them to complete onboarding.
                          </p>
                        </div>
                      </label>
                    </div>
                    
                    {/* Notes */}
                    <div>
                      <Label>Admin Notes</Label>
                      <Textarea
                        value={newClient.notes}
                        onChange={(e) => setNewClient({...newClient, notes: e.target.value})}
                        placeholder="Internal notes about this client..."
                        className="mt-1"
                        rows={2}
                      />
                    </div>
                    
                    {/* Actions */}
                    <div className="flex gap-3 pt-2 sticky bottom-0 bg-swave-surface pb-2">
                      <Button variant="outline" onClick={closeAddClientModal} className="flex-1">
                        Cancel
                      </Button>
                      <Button 
                        onClick={handleAddClient} 
                        disabled={addingClient}
                        className="flex-1 bg-swave-secondary"
                        data-testid="add-client-submit"
                      >
                        {addingClient ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                        Add Client
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Client List */}
        {filteredClients.length > 0 ? (
          <div className="grid gap-3">
            {filteredClients.map((client) => {
              const status = statusConfig[client.status] || statusConfig.new;
              const tier = tierConfig[client.tier] || tierConfig.pending;
              return (
                <Card key={client.id} className="bg-swave-surface border-swave-border hover:border-swave-primary/30 transition-colors">
                  <CardContent className="p-4">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-swave-primary/10 flex items-center justify-center flex-shrink-0">
                          <span className="font-bold text-swave-primary">
                            {client.business_name?.charAt(0) || 'C'}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold truncate">{client.business_name}</h3>
                            <span className={`text-xs px-2 py-0.5 rounded-full ${status.bg} ${status.text}`}>
                              {status.label}
                            </span>
                            <span className={`text-xs px-2 py-0.5 rounded ${tier.bg} ${tier.color}`}>
                              {tier.label}
                            </span>
                          </div>
                          <p className="text-sm text-swave-text-muted truncate">{client.email}</p>
                          <div className="flex items-center gap-3 mt-1 text-xs text-swave-text-muted">
                            <span>Source: {client.source || 'Direct'}</span>
                            {client.onboarding_progress !== undefined && (
                              <span>Progress: {client.onboarding_progress}%</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {client.status !== 'archived' ? (
                          <>
                            <Select onValueChange={(value) => updateClientStatus(client.id, value)}>
                              <SelectTrigger className="w-28 h-8 bg-swave-bg border-swave-border text-xs">
                                <SelectValue placeholder="Status" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="new">New</SelectItem>
                                <SelectItem value="onboarding">Onboarding</SelectItem>
                                <SelectItem value="building">Building</SelectItem>
                                <SelectItem value="live">Live</SelectItem>
                              </SelectContent>
                            </Select>
                            <Button 
                              size="sm" variant="outline"
                              className="border-swave-border h-8"
                              onClick={() => loadClientDetails(client.id)}
                              data-testid={`view-client-${client.id}`}
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button 
                              size="sm" variant="outline"
                              className="border-slate-600 h-8 hover:bg-slate-500/20 hover:text-slate-300"
                              onClick={() => setShowArchiveConfirm(client)}
                              data-testid={`archive-client-${client.id}`}
                              title="Archive"
                            >
                              <Archive className="w-4 h-4" />
                            </Button>
                            <Button 
                              size="sm" variant="outline"
                              className="border-red-900 h-8 hover:bg-red-500/20 hover:text-red-400"
                              onClick={() => setShowDeleteConfirm(client)}
                              data-testid={`delete-client-${client.id}`}
                              title="Delete permanently"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button
                              size="sm"
                              className="bg-green-600 hover:bg-green-700 h-8 text-xs"
                              onClick={() => handleReactivateClient(client.id, client.business_name)}
                              disabled={archivingClient === client.id}
                              data-testid={`reactivate-client-${client.id}`}
                            >
                              {archivingClient === client.id ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <RotateCcw className="w-3 h-3 mr-1" />}
                              Reactivate
                            </Button>
                            <Button 
                              size="sm" variant="outline"
                              className="border-red-900 h-8 hover:bg-red-500/20 hover:text-red-400"
                              onClick={() => setShowDeleteConfirm(client)}
                              data-testid={`delete-client-${client.id}`}
                              title="Delete permanently"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="bg-swave-surface border-swave-border">
            <CardContent className="p-8 text-center">
              <Users className="w-12 h-12 text-swave-text-muted mx-auto mb-4" />
              <p className="text-swave-text-muted">
                {searchTerm || filterStatus !== 'all' ? 'No clients match your filters' : 'No clients yet'}
              </p>
            </CardContent>
          </Card>
        )}

        {/* Archive Confirmation Modal */}
        {showArchiveConfirm && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowArchiveConfirm(null)}>
            <Card className="w-full max-w-sm bg-swave-surface border-swave-border" onClick={e => e.stopPropagation()} data-testid="archive-confirm-modal">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-slate-500/20 flex items-center justify-center">
                    <Archive className="w-5 h-5 text-slate-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold">Archive Client</h3>
                    <p className="text-sm text-swave-text-muted">This will hide the client from active views</p>
                  </div>
                </div>
                <p className="text-sm text-swave-text-body">
                  Are you sure you want to archive <strong>{showArchiveConfirm.business_name}</strong>? All their data will be preserved and you can reactivate them at any time.
                </p>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setShowArchiveConfirm(null)} className="flex-1 border-swave-border">Cancel</Button>
                  <Button
                    onClick={() => handleArchiveClient(showArchiveConfirm.id, showArchiveConfirm.business_name)}
                    disabled={archivingClient === showArchiveConfirm.id}
                    className="flex-1 bg-slate-600 hover:bg-slate-700"
                    data-testid="archive-confirm-btn"
                  >
                    {archivingClient === showArchiveConfirm.id ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Archive className="w-4 h-4 mr-2" />}
                    Archive
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowDeleteConfirm(null)}>
            <Card className="w-full max-w-sm bg-swave-surface border-red-900/50" onClick={e => e.stopPropagation()} data-testid="delete-confirm-modal">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
                    <Trash2 className="w-5 h-5 text-red-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-red-400">Delete Client Permanently</h3>
                    <p className="text-sm text-swave-text-muted">This action cannot be undone</p>
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30">
                  <p className="text-sm text-red-300">
                    All data for <strong>{showDeleteConfirm.business_name}</strong> will be permanently erased including posts, invoices, payments, messages, proposals, and social data.
                  </p>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setShowDeleteConfirm(null)} className="flex-1 border-swave-border">Cancel</Button>
                  <Button
                    onClick={() => handleDeleteClient(showDeleteConfirm.id, showDeleteConfirm.business_name)}
                    disabled={deletingClient === showDeleteConfirm.id}
                    className="flex-1 bg-red-600 hover:bg-red-700"
                    data-testid="delete-confirm-btn"
                  >
                    {deletingClient === showDeleteConfirm.id ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Trash2 className="w-4 h-4 mr-2" />}
                    Delete Permanently
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    );
  }

  // Client Detail View - Use the enhanced ClientProfileSection
  return (
    <ClientProfileSection
      selectedClient={selectedClient}
      setSelectedClient={setSelectedClient}
      loadClientDetails={loadClientDetails}
      loadAllData={loadAllData}
      clients={clients}
    />
  );
};
