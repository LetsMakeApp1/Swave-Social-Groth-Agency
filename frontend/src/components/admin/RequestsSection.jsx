// RequestsSection.jsx - Admin section for managing upgrade and service requests
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  TrendingUp, Package, Clock, CheckCircle2, XCircle, AlertCircle,
  User, Mail, Calendar, ArrowUpRight, Filter, RefreshCw, Loader2,
  MessageSquare, Send, ChevronDown, Building, Briefcase
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../ui/tabs';
import { Textarea } from '../ui/textarea';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const STATUS_CONFIG = {
  pending: { label: 'Pending', color: 'text-yellow-400', bg: 'bg-yellow-500/20', icon: Clock },
  approved: { label: 'Approved', color: 'text-green-400', bg: 'bg-green-500/20', icon: CheckCircle2 },
  rejected: { label: 'Rejected', color: 'text-red-400', bg: 'bg-red-500/20', icon: XCircle },
  in_progress: { label: 'In Progress', color: 'text-blue-400', bg: 'bg-blue-500/20', icon: ArrowUpRight },
  completed: { label: 'Completed', color: 'text-green-400', bg: 'bg-green-500/20', icon: CheckCircle2 },
};

const TIER_CONFIG = {
  starter: { label: 'Starter', color: 'text-blue-400', bg: 'bg-blue-500/20', price: 250 },
  growth: { label: 'Growth', color: 'text-purple-400', bg: 'bg-purple-500/20', price: 350 },
  scale: { label: 'Scale', color: 'text-orange-400', bg: 'bg-orange-500/20', price: 550 },
};

// Request Card Component
const RequestCard = ({ request, type, onStatusChange, onRespond }) => {
  const [showActions, setShowActions] = useState(false);
  const [responding, setResponding] = useState(false);
  const [response, setResponse] = useState('');
  const [updating, setUpdating] = useState(false);
  
  const status = STATUS_CONFIG[request.status] || STATUS_CONFIG.pending;
  const StatusIcon = status.icon;
  
  const handleStatusChange = async (newStatus) => {
    setUpdating(true);
    try {
      await onStatusChange(request.id, newStatus, type);
      setShowActions(false);
    } finally {
      setUpdating(false);
    }
  };
  
  const handleSendResponse = async () => {
    if (!response.trim()) {
      toast.error('Please enter a response message');
      return;
    }
    setUpdating(true);
    try {
      await onRespond(request.id, response, type);
      setResponse('');
      setResponding(false);
    } finally {
      setUpdating(false);
    }
  };
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-swave-surface border border-swave-border rounded-xl overflow-hidden hover:border-swave-primary/30 transition-colors"
    >
      <div className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl ${type === 'upgrade' ? 'bg-purple-500/20' : 'bg-blue-500/20'} flex items-center justify-center`}>
              {type === 'upgrade' ? (
                <TrendingUp className={`w-5 h-5 ${type === 'upgrade' ? 'text-purple-400' : 'text-blue-400'}`} />
              ) : (
                <Package className="w-5 h-5 text-blue-400" />
              )}
            </div>
            <div>
              <h4 className="font-medium text-white">
                {type === 'upgrade' 
                  ? `Upgrade to ${TIER_CONFIG[request.requested_tier]?.label || request.requested_tier}`
                  : request.service_name
                }
              </h4>
              <p className="text-sm text-swave-text-muted flex items-center gap-1">
                <Building className="w-3 h-3" />
                {request.business_name || request.email}
              </p>
            </div>
          </div>
          
          <Badge className={`${status.bg} ${status.color} flex items-center gap-1`}>
            <StatusIcon className="w-3 h-3" />
            {status.label}
          </Badge>
        </div>
        
        {/* Details */}
        <div className="space-y-2 mb-3">
          {type === 'upgrade' && (
            <div className="flex items-center gap-4 text-sm">
              <span className="text-swave-text-muted">Current:</span>
              <Badge className={`${TIER_CONFIG[request.current_tier]?.bg || 'bg-gray-500/20'} ${TIER_CONFIG[request.current_tier]?.color || 'text-gray-400'}`}>
                {TIER_CONFIG[request.current_tier]?.label || request.current_tier}
              </Badge>
              <ArrowUpRight className="w-4 h-4 text-swave-text-muted" />
              <Badge className={`${TIER_CONFIG[request.requested_tier]?.bg} ${TIER_CONFIG[request.requested_tier]?.color}`}>
                {TIER_CONFIG[request.requested_tier]?.label || request.requested_tier}
              </Badge>
            </div>
          )}
          
          {type === 'service' && (
            <div className="flex items-center gap-2 text-sm">
              <Briefcase className="w-4 h-4 text-swave-text-muted" />
              <span className="text-swave-text-muted">Service Type:</span>
              <span className="text-white capitalize">{request.service_type?.replace(/_/g, ' ')}</span>
            </div>
          )}
          
          <div className="flex items-center gap-2 text-sm text-swave-text-muted">
            <Mail className="w-4 h-4" />
            {request.email}
          </div>
          
          <div className="flex items-center gap-2 text-sm text-swave-text-muted">
            <Calendar className="w-4 h-4" />
            {new Date(request.created_at).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}
          </div>
          
          {request.notes && (
            <div className="p-2 bg-swave-bg rounded-lg text-sm">
              <p className="text-swave-text-muted">Notes: {request.notes}</p>
            </div>
          )}
        </div>
        
        {/* Actions */}
        {request.status === 'pending' && (
          <div className="flex items-center gap-2 pt-3 border-t border-swave-border">
            <Button
              size="sm"
              onClick={() => handleStatusChange('approved')}
              disabled={updating}
              className="bg-green-500/20 text-green-400 hover:bg-green-500/30 border-0"
            >
              {updating ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-1" />}
              Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleStatusChange('rejected')}
              disabled={updating}
              className="border-red-500/30 text-red-400 hover:bg-red-500/10"
            >
              <XCircle className="w-4 h-4 mr-1" />
              Reject
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setResponding(!responding)}
              disabled={updating}
              className="border-swave-border ml-auto"
            >
              <MessageSquare className="w-4 h-4 mr-1" />
              Respond
            </Button>
          </div>
        )}
        
        {request.status !== 'pending' && (
          <div className="flex items-center gap-2 pt-3 border-t border-swave-border">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowActions(!showActions)}
              className="border-swave-border"
            >
              Change Status
              <ChevronDown className={`w-4 h-4 ml-1 transition-transform ${showActions ? 'rotate-180' : ''}`} />
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setResponding(!responding)}
              className="border-swave-border ml-auto"
            >
              <MessageSquare className="w-4 h-4 mr-1" />
              Message
            </Button>
          </div>
        )}
        
        {/* Status Change Options */}
        <AnimatePresence>
          {showActions && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="flex flex-wrap gap-2 pt-3">
                {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                  <Button
                    key={key}
                    size="sm"
                    variant="outline"
                    onClick={() => handleStatusChange(key)}
                    disabled={updating || request.status === key}
                    className={`${request.status === key ? config.bg : 'border-swave-border'} ${request.status === key ? config.color : ''}`}
                  >
                    <config.icon className="w-3 h-3 mr-1" />
                    {config.label}
                  </Button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* Response Form */}
        <AnimatePresence>
          {responding && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="pt-3 space-y-2">
                <Textarea
                  placeholder="Type your response to the client..."
                  value={response}
                  onChange={(e) => setResponse(e.target.value)}
                  className="bg-swave-bg border-swave-border min-h-[80px]"
                />
                <div className="flex justify-end gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setResponding(false)}
                    className="border-swave-border"
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleSendResponse}
                    disabled={updating || !response.trim()}
                    className="bg-swave-primary text-white"
                  >
                    {updating ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Send className="w-4 h-4 mr-1" />}
                    Send Response
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

// Main Component
export default function RequestsSection() {
  const [activeTab, setActiveTab] = useState('upgrade');
  const [loading, setLoading] = useState(true);
  const [upgradeRequests, setUpgradeRequests] = useState([]);
  const [serviceRequests, setServiceRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);
  
  const loadRequests = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    
    try {
      const token = localStorage.getItem('swave_token');
      const headers = { Authorization: `Bearer ${token}` };
      
      const [upgradeRes, serviceRes] = await Promise.all([
        axios.get(`${API_URL}/admin/upgrade-requests`, { headers }),
        axios.get(`${API_URL}/admin/service-requests`, { headers })
      ]);
      
      setUpgradeRequests(upgradeRes.data.requests || []);
      setServiceRequests(serviceRes.data.requests || []);
    } catch (error) {
      console.error('Failed to load requests:', error);
      toast.error('Failed to load requests');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };
  
  useEffect(() => {
    loadRequests();
  }, []);
  
  const handleStatusChange = async (requestId, newStatus, type) => {
    try {
      const token = localStorage.getItem('swave_token');
      const endpoint = type === 'upgrade' 
        ? `${API_URL}/admin/upgrade-requests/${requestId}/status`
        : `${API_URL}/admin/service-requests/${requestId}/status`;
      
      await axios.put(`${endpoint}?status=${newStatus}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success(`Request ${newStatus}`);
      loadRequests(true);
    } catch (error) {
      console.error('Failed to update status:', error);
      toast.error('Failed to update status');
    }
  };
  
  const handleRespond = async (requestId, message, type) => {
    try {
      const token = localStorage.getItem('swave_token');
      // Find the request to get user_id
      const request = type === 'upgrade' 
        ? upgradeRequests.find(r => r.id === requestId)
        : serviceRequests.find(r => r.id === requestId);
      
      if (!request) {
        toast.error('Request not found');
        return;
      }
      
      // Send notification to client
      await axios.post(`${API_URL}/admin/notifications/send`, {
        user_id: request.user_id,
        title: type === 'upgrade' ? 'Upgrade Request Update' : 'Service Request Update',
        message: message,
        type: 'request_response'
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success('Response sent to client');
    } catch (error) {
      console.error('Failed to send response:', error);
      toast.error('Failed to send response');
    }
  };
  
  // Filter requests
  const filteredUpgradeRequests = statusFilter === 'all' 
    ? upgradeRequests 
    : upgradeRequests.filter(r => r.status === statusFilter);
  
  const filteredServiceRequests = statusFilter === 'all'
    ? serviceRequests
    : serviceRequests.filter(r => r.status === statusFilter);
  
  // Stats
  const pendingUpgrades = upgradeRequests.filter(r => r.status === 'pending').length;
  const pendingServices = serviceRequests.filter(r => r.status === 'pending').length;
  const totalPending = pendingUpgrades + pendingServices;
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-swave-primary" />
      </div>
    );
  }
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white font-outfit">Requests</h1>
          <p className="text-swave-text-muted">
            Manage upgrade and service requests from clients
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          {totalPending > 0 && (
            <Badge className="bg-yellow-500/20 text-yellow-400">
              <AlertCircle className="w-3 h-3 mr-1" />
              {totalPending} pending
            </Badge>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadRequests(true)}
            disabled={refreshing}
            className="border-swave-border"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>
      
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-purple-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{upgradeRequests.length}</p>
                <p className="text-xs text-swave-text-muted">Upgrade Requests</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
                <Package className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{serviceRequests.length}</p>
                <p className="text-xs text-swave-text-muted">Service Requests</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-yellow-500/20 flex items-center justify-center">
                <Clock className="w-5 h-5 text-yellow-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-yellow-400">{totalPending}</p>
                <p className="text-xs text-swave-text-muted">Pending Review</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-green-500/20 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5 text-green-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-green-400">
                  {upgradeRequests.filter(r => r.status === 'approved').length + 
                   serviceRequests.filter(r => r.status === 'approved').length}
                </p>
                <p className="text-xs text-swave-text-muted">Approved</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Tabs & Filter */}
      <Card className="bg-swave-surface border-swave-border">
        <CardContent className="p-0">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 border-b border-swave-border gap-4">
              <TabsList className="bg-swave-bg">
                <TabsTrigger value="upgrade" className="data-[state=active]:bg-purple-500/20 data-[state=active]:text-purple-400">
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Upgrades
                  {pendingUpgrades > 0 && (
                    <span className="ml-2 px-1.5 py-0.5 text-xs bg-yellow-500/20 text-yellow-400 rounded-full">
                      {pendingUpgrades}
                    </span>
                  )}
                </TabsTrigger>
                <TabsTrigger value="service" className="data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-400">
                  <Package className="w-4 h-4 mr-2" />
                  Services
                  {pendingServices > 0 && (
                    <span className="ml-2 px-1.5 py-0.5 text-xs bg-yellow-500/20 text-yellow-400 rounded-full">
                      {pendingServices}
                    </span>
                  )}
                </TabsTrigger>
              </TabsList>
              
              {/* Status Filter */}
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-swave-text-muted" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="bg-swave-bg border border-swave-border rounded-lg px-3 py-1.5 text-sm"
                >
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </div>
            
            {/* Upgrade Requests Tab */}
            <TabsContent value="upgrade" className="p-4 mt-0">
              {filteredUpgradeRequests.length === 0 ? (
                <div className="text-center py-12">
                  <TrendingUp className="w-12 h-12 text-swave-text-muted mx-auto mb-4 opacity-50" />
                  <p className="text-swave-text-muted">No upgrade requests yet</p>
                  <p className="text-sm text-swave-text-muted mt-1">
                    Clients can request upgrades from their dashboard
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {filteredUpgradeRequests.map((request) => (
                    <RequestCard
                      key={request.id}
                      request={request}
                      type="upgrade"
                      onStatusChange={handleStatusChange}
                      onRespond={handleRespond}
                    />
                  ))}
                </div>
              )}
            </TabsContent>
            
            {/* Service Requests Tab */}
            <TabsContent value="service" className="p-4 mt-0">
              {filteredServiceRequests.length === 0 ? (
                <div className="text-center py-12">
                  <Package className="w-12 h-12 text-swave-text-muted mx-auto mb-4 opacity-50" />
                  <p className="text-swave-text-muted">No service requests yet</p>
                  <p className="text-sm text-swave-text-muted mt-1">
                    Clients can request additional services from their Growth Hub
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {filteredServiceRequests.map((request) => (
                    <RequestCard
                      key={request.id}
                      request={request}
                      type="service"
                      onStatusChange={handleStatusChange}
                      onRespond={handleRespond}
                    />
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
