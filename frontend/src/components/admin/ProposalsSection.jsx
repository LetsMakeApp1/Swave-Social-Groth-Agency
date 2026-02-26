import { useState, useEffect } from 'react';
import {
  FileText, Search, Filter, Eye, Loader2, CheckCircle2, Clock,
  X, ArrowRight, User, Mail, Building2, Paperclip, ExternalLink,
  AlertCircle, DollarSign, Calendar
} from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { toast } from 'sonner';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

// Status Configuration
const statusConfig = {
  new: { label: 'New', color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/30' },
  reviewing: { label: 'Reviewing', color: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/30' },
  converted: { label: 'Converted', color: 'text-green-400', bg: 'bg-green-500/10', border: 'border-green-500/30' },
  closed: { label: 'Closed', color: 'text-gray-400', bg: 'bg-gray-500/10', border: 'border-gray-500/30' },
};

export const ProposalsSection = ({ clients, loadAllData }) => {
  const [loading, setLoading] = useState(true);
  const [proposals, setProposals] = useState([]);
  const [statusCounts, setStatusCounts] = useState({});
  const [selectedProposal, setSelectedProposal] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [showConvertModal, setShowConvertModal] = useState(false);

  useEffect(() => {
    loadProposals();
  }, [filterStatus]);

  const loadProposals = async () => {
    setLoading(true);
    try {
      const params = filterStatus !== 'all' ? `?status=${filterStatus}` : '';
      const res = await axios.get(`${API_URL}/proposals/${params}`);
      setProposals(res.data.proposals || []);
      setStatusCounts(res.data.status_counts || {});
    } catch (error) {
      console.error('Failed to load proposals:', error);
      toast.error('Failed to load proposals');
    } finally {
      setLoading(false);
    }
  };

  const loadProposalDetails = async (proposalId) => {
    try {
      const res = await axios.get(`${API_URL}/proposals/${proposalId}`);
      setSelectedProposal(res.data);
    } catch (error) {
      console.error('Failed to load proposal details:', error);
      toast.error('Failed to load proposal details');
    }
  };

  const updateStatus = async (proposalId, newStatus, adminNotes = '') => {
    setUpdatingStatus(true);
    try {
      const token = localStorage.getItem('swave_token');
      await axios.put(`${API_URL}/proposals/${proposalId}/status`, {
        status: newStatus,
        admin_notes: adminNotes
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`Proposal marked as ${statusConfig[newStatus]?.label}`);
      loadProposals();
      if (selectedProposal?.id === proposalId) {
        loadProposalDetails(proposalId);
      }
    } catch (error) {
      console.error('Failed to update status:', error);
      toast.error('Failed to update status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  // Filter proposals
  const filteredProposals = proposals.filter(p => {
    const matchesSearch = !searchTerm || 
      p.business_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.name?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  return (
    <div className="space-y-6" data-testid="proposals-section">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-outfit text-2xl font-bold flex items-center gap-2">
            <FileText className="w-6 h-6 text-swave-primary" />
            Custom Proposals
          </h2>
          <p className="text-sm text-swave-text-muted">
            Review and manage custom proposal requests
          </p>
        </div>
        
        {/* Status Tabs */}
        <div className="flex gap-2 overflow-x-auto">
          <Button
            size="sm"
            variant={filterStatus === 'all' ? 'default' : 'outline'}
            onClick={() => setFilterStatus('all')}
            className={filterStatus === 'all' ? 'bg-swave-primary' : 'border-swave-border'}
          >
            All ({Object.values(statusCounts).reduce((a, b) => a + b, 0)})
          </Button>
          {Object.entries(statusConfig).map(([key, config]) => (
            <Button
              key={key}
              size="sm"
              variant={filterStatus === key ? 'default' : 'outline'}
              onClick={() => setFilterStatus(key)}
              className={filterStatus === key ? 'bg-swave-primary' : 'border-swave-border'}
            >
              {config.label} ({statusCounts[key] || 0})
            </Button>
          ))}
        </div>
      </div>

      {/* Search */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-swave-text-muted" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name, email, or business..."
            className="pl-10"
          />
        </div>
      </div>

      {/* Main Content - Split View */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Proposals List */}
        <div className="lg:col-span-1 space-y-3">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-swave-primary" />
            </div>
          ) : filteredProposals.length === 0 ? (
            <Card className="bg-swave-surface border-swave-border">
              <CardContent className="p-8 text-center">
                <FileText className="w-12 h-12 text-swave-text-muted mx-auto mb-3" />
                <p className="text-swave-text-muted">No proposals found</p>
              </CardContent>
            </Card>
          ) : (
            filteredProposals.map((proposal) => {
              const status = statusConfig[proposal.status] || statusConfig.new;
              const isSelected = selectedProposal?.id === proposal.id;
              
              return (
                <Card 
                  key={proposal.id}
                  onClick={() => loadProposalDetails(proposal.id)}
                  className={`bg-swave-surface border-swave-border cursor-pointer transition-all hover:border-swave-primary/50 ${
                    isSelected ? 'ring-2 ring-swave-primary' : ''
                  }`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-swave-text-muted" />
                        <h3 className="font-semibold truncate max-w-[150px]">{proposal.business_name}</h3>
                      </div>
                      <Badge className={`${status.bg} ${status.color} text-xs`}>
                        {status.label}
                      </Badge>
                    </div>
                    
                    <div className="space-y-1 text-sm text-swave-text-muted">
                      <div className="flex items-center gap-2">
                        <User className="w-3 h-3" />
                        <span className="truncate">{proposal.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Mail className="w-3 h-3" />
                        <span className="truncate">{proposal.email}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3 h-3" />
                        <span>{formatDate(proposal.created_at)}</span>
                      </div>
                    </div>
                    
                    {proposal.attachments?.length > 0 && (
                      <div className="flex items-center gap-1 mt-2 text-xs text-swave-primary">
                        <Paperclip className="w-3 h-3" />
                        {proposal.attachments.length} attachment{proposal.attachments.length > 1 ? 's' : ''}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        {/* Proposal Detail Panel */}
        <div className="lg:col-span-2">
          {selectedProposal ? (
            <Card className="bg-swave-surface border-swave-border h-full">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="font-outfit text-xl flex items-center gap-2">
                      <Building2 className="w-5 h-5 text-swave-primary" />
                      {selectedProposal.business_name}
                    </CardTitle>
                    <CardDescription>
                      Submitted {formatDate(selectedProposal.created_at)}
                    </CardDescription>
                  </div>
                  <Badge className={`${statusConfig[selectedProposal.status]?.bg} ${statusConfig[selectedProposal.status]?.color}`}>
                    {statusConfig[selectedProposal.status]?.label}
                  </Badge>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-6">
                {/* Contact Info */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg bg-swave-bg border border-swave-border">
                    <Label className="text-xs text-swave-text-muted">Contact Name</Label>
                    <p className="font-medium flex items-center gap-2">
                      <User className="w-4 h-4 text-swave-primary" />
                      {selectedProposal.name}
                    </p>
                  </div>
                  <div className="p-4 rounded-lg bg-swave-bg border border-swave-border">
                    <Label className="text-xs text-swave-text-muted">Email</Label>
                    <p className="font-medium flex items-center gap-2">
                      <Mail className="w-4 h-4 text-swave-primary" />
                      <a href={`mailto:${selectedProposal.email}`} className="hover:text-swave-primary transition-colors">
                        {selectedProposal.email}
                      </a>
                    </p>
                  </div>
                </div>
                
                {/* Description */}
                <div>
                  <Label className="text-sm font-medium mb-2 block">Description of Need</Label>
                  <div className="p-4 rounded-lg bg-swave-bg border border-swave-border">
                    <p className="text-sm text-swave-text-body whitespace-pre-wrap">
                      {selectedProposal.description}
                    </p>
                  </div>
                </div>
                
                {/* Attachments */}
                {selectedProposal.attachments?.length > 0 && (
                  <div>
                    <Label className="text-sm font-medium mb-2 block">Attachments</Label>
                    <div className="flex flex-wrap gap-2">
                      {selectedProposal.attachments.map((att, i) => (
                        <a
                          key={i}
                          href={`data:${att.content_type};base64,${att.data}`}
                          download={att.filename}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-swave-bg border border-swave-border hover:border-swave-primary/50 transition-colors"
                        >
                          <Paperclip className="w-4 h-4 text-swave-primary" />
                          <span className="text-sm truncate max-w-[150px]">{att.filename}</span>
                          <ExternalLink className="w-3 h-3 text-swave-text-muted" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Linked Assessment */}
                {selectedProposal.linked_assessment_id && (
                  <div className="p-3 rounded-lg bg-purple-500/10 border border-purple-500/30 flex items-center gap-3">
                    <AlertCircle className="w-5 h-5 text-purple-400" />
                    <div>
                      <p className="text-sm font-medium">Linked to Assessment</p>
                      <p className="text-xs text-swave-text-muted">ID: {selectedProposal.linked_assessment_id}</p>
                    </div>
                  </div>
                )}
                
                {/* Admin Notes */}
                {selectedProposal.admin_notes && (
                  <div>
                    <Label className="text-sm font-medium mb-2 block">Admin Notes</Label>
                    <div className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/30">
                      <p className="text-sm">{selectedProposal.admin_notes}</p>
                    </div>
                  </div>
                )}
                
                {/* Converted Invoice Link */}
                {selectedProposal.converted_invoice_id && (
                  <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/30 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 text-green-400" />
                      <div>
                        <p className="text-sm font-medium">Converted to Invoice</p>
                        <p className="text-xs text-swave-text-muted">Invoice ID: {selectedProposal.converted_invoice_id}</p>
                      </div>
                    </div>
                    <Button size="sm" variant="outline" className="border-green-500/30">
                      View Invoice
                    </Button>
                  </div>
                )}
                
                {/* Actions */}
                <div className="flex flex-wrap gap-3 pt-4 border-t border-swave-border">
                  {selectedProposal.status === 'new' && (
                    <>
                      <Button 
                        onClick={() => updateStatus(selectedProposal.id, 'reviewing')}
                        disabled={updatingStatus}
                        className="bg-yellow-500 hover:bg-yellow-600"
                      >
                        <Clock className="w-4 h-4 mr-2" />
                        Mark as Reviewing
                      </Button>
                      <Button 
                        onClick={() => setShowConvertModal(true)}
                        disabled={updatingStatus}
                        className="bg-green-500 hover:bg-green-600"
                      >
                        <DollarSign className="w-4 h-4 mr-2" />
                        Convert to Invoice
                      </Button>
                    </>
                  )}
                  
                  {selectedProposal.status === 'reviewing' && (
                    <>
                      <Button 
                        onClick={() => setShowConvertModal(true)}
                        disabled={updatingStatus}
                        className="bg-green-500 hover:bg-green-600"
                      >
                        <DollarSign className="w-4 h-4 mr-2" />
                        Convert to Invoice
                      </Button>
                      <Button 
                        onClick={() => updateStatus(selectedProposal.id, 'closed', 'Closed after review')}
                        disabled={updatingStatus}
                        variant="outline"
                        className="border-swave-border"
                      >
                        <X className="w-4 h-4 mr-2" />
                        Close
                      </Button>
                    </>
                  )}
                  
                  {(selectedProposal.status === 'new' || selectedProposal.status === 'reviewing') && (
                    <Button 
                      onClick={() => window.location.href = `mailto:${selectedProposal.email}?subject=Re: Your SWAVE Proposal Request`}
                      variant="outline"
                      className="border-swave-border"
                    >
                      <Mail className="w-4 h-4 mr-2" />
                      Email Client
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-swave-surface border-swave-border h-full">
              <CardContent className="flex flex-col items-center justify-center h-full min-h-[400px]">
                <FileText className="w-16 h-16 text-swave-text-muted mb-4" />
                <p className="text-swave-text-muted text-center">
                  Select a proposal to view details
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Convert to Invoice Modal */}
      {showConvertModal && selectedProposal && (
        <ConvertToInvoiceModal
          proposal={selectedProposal}
          clients={clients}
          onClose={() => setShowConvertModal(false)}
          onConverted={(invoiceId) => {
            // Link the invoice to the proposal
            axios.put(`${API_URL}/proposals/${selectedProposal.id}/link-invoice?invoice_id=${invoiceId}`, {}, {
              headers: { Authorization: `Bearer ${localStorage.getItem('swave_token')}` }
            }).then(() => {
              loadProposals();
              loadProposalDetails(selectedProposal.id);
              setShowConvertModal(false);
              toast.success('Proposal converted to invoice');
            });
          }}
          loadAllData={loadAllData}
        />
      )}
    </div>
  );
};

// Convert to Invoice Modal - Reuses existing invoice system
const ConvertToInvoiceModal = ({ proposal, clients, onClose, onConverted, loadAllData }) => {
  const [selectedClientId, setSelectedClientId] = useState('');
  const [creating, setCreating] = useState(false);
  const [createNewClient, setCreateNewClient] = useState(false);

  // Try to find existing client by email
  useEffect(() => {
    if (proposal?.email && clients) {
      const existingClient = clients.find(c => c.email?.toLowerCase() === proposal.email?.toLowerCase());
      if (existingClient) {
        setSelectedClientId(existingClient.id);
      } else {
        setCreateNewClient(true);
      }
    }
  }, [proposal, clients]);

  const handleConvert = async () => {
    setCreating(true);
    try {
      const token = localStorage.getItem('swave_token');
      
      // If no client exists, we need to create one first
      if (createNewClient && !selectedClientId) {
        // Create client first
        const clientRes = await axios.post(`${API_URL}/admin/clients/create`, {
          email: proposal.email,
          name: proposal.name,
          business_name: proposal.business_name,
          business_type: 'other',
          tier: 'starter',
          skip_onboarding: false,
          subscription_status: 'pending',
          notes: `Created from proposal request: ${proposal.description?.substring(0, 100)}...`
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        setSelectedClientId(clientRes.data.user_id);
        toast.success('Client account created');
        
        // Now navigate to invoices section to create invoice
        // The admin will use the existing invoice creation UI
        if (loadAllData) await loadAllData();
        toast.info('Now create an invoice for this client in the Billing section');
        onConverted(null); // No invoice yet, but client created
        return;
      }
      
      // If client exists, navigate to create invoice
      toast.info('Navigate to Billing > Create Invoice for this client');
      onConverted(null);
      
    } catch (error) {
      console.error('Failed to convert:', error);
      toast.error(error.response?.data?.detail || 'Failed to convert proposal');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md">
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader>
            <CardTitle className="font-outfit text-lg flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-green-500" />
              Convert to Invoice
            </CardTitle>
            <CardDescription>
              Create a client and invoice for this proposal
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-4">
            {/* Proposal Summary */}
            <div className="p-3 rounded-lg bg-swave-bg border border-swave-border">
              <p className="text-sm font-medium">{proposal.business_name}</p>
              <p className="text-xs text-swave-text-muted">{proposal.email}</p>
            </div>
            
            {/* Client Selection */}
            {!createNewClient && clients?.length > 0 ? (
              <div>
                <Label>Link to Client</Label>
                <Select value={selectedClientId} onValueChange={setSelectedClientId}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select client..." />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map(client => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.business_name} ({client.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/30">
                <p className="text-sm text-blue-400 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  A new client account will be created
                </p>
              </div>
            )}
            
            <p className="text-xs text-swave-text-muted">
              After creating the client, use the Billing section to create a custom invoice using the Rate Card.
            </p>
            
            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={onClose} className="flex-1 border-swave-border">
                Cancel
              </Button>
              <Button 
                onClick={handleConvert}
                disabled={creating}
                className="flex-1 bg-green-500 hover:bg-green-600"
              >
                {creating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <ArrowRight className="w-4 h-4 mr-2" />}
                {createNewClient ? 'Create Client' : 'Continue'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ProposalsSection;
