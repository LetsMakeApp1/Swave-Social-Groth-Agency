import { useState } from 'react';
import { 
  Users, Search, Filter, Eye, AlertTriangle, ChevronRight, Trash2, Loader2,
  Instagram, Facebook, Twitter, Linkedin, Music, Share2, ExternalLink
} from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Badge } from '../ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Progress } from '../ui/progress';
import { toast } from 'sonner';
import axios from 'axios';
import { ClientProfileSection } from './ClientProfileSection';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

// Tier Configuration
const tierConfig = {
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
  draft: { label: 'Draft', text: 'text-gray-400', bg: 'bg-gray-500/10' },
  pending_review: { label: 'Pending Review', text: 'text-yellow-500', bg: 'bg-yellow-500/10' },
  approved: { label: 'Approved', text: 'text-green-500', bg: 'bg-green-500/10' },
  scheduled: { label: 'Scheduled', text: 'text-blue-500', bg: 'bg-blue-500/10' },
  published: { label: 'Published', text: 'text-swave-primary', bg: 'bg-swave-primary/10' },
};

// Platform icons configuration
const platformIcons = {
  instagram: { icon: Instagram, color: 'text-pink-500', bg: 'bg-pink-500/10' },
  facebook: { icon: Facebook, color: 'text-blue-500', bg: 'bg-blue-500/10' },
  twitter: { icon: Twitter, color: 'text-sky-400', bg: 'bg-sky-400/10' },
  tiktok: { icon: Music, color: 'text-white', bg: 'bg-black/50' },
  linkedin: { icon: Linkedin, color: 'text-blue-600', bg: 'bg-blue-600/10' },
};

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

  const handleDeleteClient = async (clientId, clientName) => {
    setDeletingClient(clientId);
    try {
      const token = localStorage.getItem('swave_token');
      await axios.delete(`${API_URL}/admin/clients/${clientId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`${clientName} has been removed`);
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
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="new">New</SelectItem>
              <SelectItem value="onboarding">Onboarding</SelectItem>
              <SelectItem value="building">Building</SelectItem>
              <SelectItem value="live">Live</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Client List */}
        {filteredClients.length > 0 ? (
          <div className="grid gap-3">
            {filteredClients.map((client) => {
              const status = statusConfig[client.status] || statusConfig.new;
              const tier = tierConfig[client.tier] || tierConfig.growth;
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
                          size="sm" 
                          variant="outline"
                          className="border-swave-border h-8"
                          onClick={() => loadClientDetails(client.id)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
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
      </div>
    );
  }

  // Client Detail View
  return (
    <div className="space-y-4">
      <Button variant="ghost" onClick={() => setSelectedClient(null)} className="mb-2">
        <ChevronRight className="w-4 h-4 mr-2 rotate-180" />
        Back to Clients
      </Button>
      
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="font-outfit text-xl">{selectedClient.client?.business_name}</CardTitle>
              <CardDescription>{selectedClient.client?.email}</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              {selectedClient.client?.tier && (
                <Badge className={`${tierConfig[selectedClient.client.tier]?.bg} ${tierConfig[selectedClient.client.tier]?.color}`}>
                  {tierConfig[selectedClient.client.tier]?.label}
                </Badge>
              )}
              <Badge className={`${statusConfig[selectedClient.onboarding?.status]?.bg} ${statusConfig[selectedClient.onboarding?.status]?.text}`}>
                {statusConfig[selectedClient.onboarding?.status]?.label || 'New'}
              </Badge>
              {/* Delete Client Button */}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowDeleteConfirm(selectedClient.client?.id)}
                className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                data-testid="delete-client-btn"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </div>
          
          {/* Delete Confirmation */}
          {showDeleteConfirm === selectedClient.client?.id && (
            <div className="mt-4 p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
              <p className="text-sm text-red-400 font-medium mb-3">
                Are you sure you want to delete "{selectedClient.client?.business_name}"?
              </p>
              <p className="text-xs text-swave-text-muted mb-4">
                This will permanently remove the client and all their data including posts, invoices, and messages.
              </p>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowDeleteConfirm(null)}
                  className="border-swave-border"
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleDeleteClient(selectedClient.client?.id, selectedClient.client?.business_name)}
                  disabled={deletingClient === selectedClient.client?.id}
                  className="bg-red-600 hover:bg-red-700 text-white"
                  data-testid="confirm-delete-client-btn"
                >
                  {deletingClient === selectedClient.client?.id ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    'Yes, Delete Client'
                  )}
                </Button>
              </div>
            </div>
          )}
        </CardHeader>
        <CardContent>
          <Tabs value={clientDetailTab} onValueChange={setClientDetailTab}>
            <TabsList className="bg-swave-bg mb-4">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="social">Social</TabsTrigger>
              <TabsTrigger value="content">Content</TabsTrigger>
              <TabsTrigger value="analytics">Analytics</TabsTrigger>
              <TabsTrigger value="invoices">Invoices</TabsTrigger>
              <TabsTrigger value="notes">Notes</TabsTrigger>
            </TabsList>
            
            <TabsContent value="overview" className="space-y-4">
              {/* Onboarding Progress */}
              {selectedClient.onboarding && (
                <div className="p-4 bg-swave-bg rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Onboarding Progress</span>
                    <span className="text-sm text-swave-primary">{selectedClient.onboarding.progress || 0}%</span>
                  </div>
                  <Progress value={selectedClient.onboarding.progress || 0} className="h-2" />
                </div>
              )}
              
              {/* Contact Info */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 bg-swave-bg rounded-lg">
                  <p className="text-xs text-swave-text-muted mb-1">Email</p>
                  <p className="font-medium">{selectedClient.client?.email}</p>
                </div>
                <div className="p-4 bg-swave-bg rounded-lg">
                  <p className="text-xs text-swave-text-muted mb-1">Phone</p>
                  <p className="font-medium">{selectedClient.client?.phone || 'Not provided'}</p>
                </div>
                <div className="p-4 bg-swave-bg rounded-lg">
                  <p className="text-xs text-swave-text-muted mb-1">Joined</p>
                  <p className="font-medium">{new Date(selectedClient.client?.created_at).toLocaleDateString()}</p>
                </div>
                <div className="p-4 bg-swave-bg rounded-lg">
                  <p className="text-xs text-swave-text-muted mb-1">Source</p>
                  <p className="font-medium capitalize">{selectedClient.lead_info?.source || 'Direct'}</p>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="social" className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                {[
                  { platform: 'instagram', icon: Instagram, color: 'text-pink-500', bg: 'bg-pink-500/10' },
                  { platform: 'facebook', icon: Facebook, color: 'text-blue-500', bg: 'bg-blue-500/10' },
                  { platform: 'tiktok', icon: Music, color: 'text-white', bg: 'bg-black/50' },
                  { platform: 'twitter', icon: Twitter, color: 'text-sky-400', bg: 'bg-sky-400/10' },
                  { platform: 'linkedin', icon: Linkedin, color: 'text-blue-600', bg: 'bg-blue-600/10' },
                ].map(({ platform, icon: Icon, color, bg }) => {
                  const clientSocials = selectedClient.client?.social_accounts || [];
                  const account = clientSocials.find(a => a.platform === platform);
                  const isConnected = !!account;
                  
                  return (
                    <div 
                      key={platform}
                      className={`p-4 rounded-lg border transition-all ${
                        isConnected 
                          ? `${bg} border-transparent` 
                          : 'bg-swave-bg border-swave-border border-dashed'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <Icon className={`w-5 h-5 ${isConnected ? color : 'text-gray-500'}`} />
                        <span className={`text-sm font-medium capitalize ${isConnected ? color : 'text-gray-500'}`}>
                          {platform === 'twitter' ? 'X' : platform}
                        </span>
                      </div>
                      {isConnected ? (
                        <div>
                          <p className="text-sm font-medium truncate" title={account.username}>
                            @{account.username}
                          </p>
                          {account.profile_url && (
                            <a 
                              href={account.profile_url} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-xs text-swave-primary hover:underline flex items-center gap-1 mt-1"
                            >
                              View Profile <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs text-gray-500">Not linked</p>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="p-3 bg-blue-500/5 border border-blue-500/20 rounded-lg">
                <p className="text-xs text-swave-text-muted">
                  <Share2 className="w-3 h-3 inline mr-1" />
                  Clients can link their social accounts from their dashboard
                </p>
              </div>
            </TabsContent>
            
            <TabsContent value="content">
              {(selectedClient.posts || []).length > 0 ? (
                <div className="space-y-3">
                  {selectedClient.posts.map((post, i) => (
                    <div key={i} className="p-3 bg-swave-bg rounded-lg flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {platformIcons[post.platform] && (
                          <div className={`w-8 h-8 rounded flex items-center justify-center ${platformIcons[post.platform].bg}`}>
                            {(() => { const Icon = platformIcons[post.platform].icon; return <Icon className={`w-4 h-4 ${platformIcons[post.platform].color}`} />; })()}
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-sm">{post.title}</p>
                          <p className="text-xs text-swave-text-muted">{post.scheduled_date || 'Not scheduled'}</p>
                        </div>
                      </div>
                      <Badge className={`${statusConfig[post.status]?.bg} ${statusConfig[post.status]?.text}`}>
                        {statusConfig[post.status]?.label}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-swave-text-muted text-center py-8">No content created yet</p>
              )}
            </TabsContent>
            
            <TabsContent value="analytics">
              <p className="text-swave-text-muted text-center py-8">Analytics coming soon</p>
            </TabsContent>
            
            <TabsContent value="invoices">
              {(selectedClient.payments || []).length > 0 ? (
                <div className="space-y-3">
                  {selectedClient.payments.map((payment, i) => (
                    <div key={i} className="p-3 bg-swave-bg rounded-lg flex items-center justify-between">
                      <div>
                        <p className="font-medium text-sm capitalize">{payment.type?.replace('_', ' ')}</p>
                        <p className="text-xs text-swave-text-muted">{new Date(payment.created_at).toLocaleDateString()}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">${payment.amount}</p>
                        <Badge className={`${statusConfig[payment.payment_status]?.bg} ${statusConfig[payment.payment_status]?.text}`}>
                          {payment.payment_status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-swave-text-muted text-center py-8">No payments yet</p>
              )}
            </TabsContent>
            
            <TabsContent value="notes">
              <Textarea 
                placeholder="Add notes about this client..."
                className="min-h-[150px] bg-swave-bg border-swave-border"
              />
              <Button className="mt-3 bg-swave-primary hover:bg-swave-primary-glow">
                Save Notes
              </Button>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};
