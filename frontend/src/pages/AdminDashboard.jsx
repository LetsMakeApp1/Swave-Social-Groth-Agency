import { useState, useEffect } from 'react';
import { useNavigate, Link, Routes, Route } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  LayoutDashboard, 
  Users, 
  Calendar, 
  FileText,
  MessageSquare,
  LogOut,
  Menu,
  X,
  TrendingUp,
  Loader2,
  UserCheck,
  Clock,
  Zap,
  Mail,
  ChevronRight,
  Plus,
  Eye,
  Edit,
  Trash2,
  Check,
  Send,
  Instagram,
  Facebook
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';
const SWAVE_LOGO = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg";

const sidebarItems = [
  { id: 'overview', icon: LayoutDashboard, label: 'Overview' },
  { id: 'clients', icon: Users, label: 'Clients' },
  { id: 'leads', icon: TrendingUp, label: 'Leads' },
  { id: 'bookings', icon: Calendar, label: 'Bookings' },
  { id: 'content', icon: FileText, label: 'Content' },
  { id: 'messages', icon: MessageSquare, label: 'Messages' },
];

const statusColors = {
  onboarding: { bg: 'bg-yellow-500/10', text: 'text-yellow-500', label: 'Onboarding' },
  building: { bg: 'bg-blue-500/10', text: 'text-blue-500', label: 'Building' },
  live: { bg: 'bg-green-500/10', text: 'text-green-500', label: 'Live' },
  new: { bg: 'bg-gray-500/10', text: 'text-gray-400', label: 'New' },
  draft: { bg: 'bg-gray-500/10', text: 'text-gray-400', label: 'Draft' },
  pending_review: { bg: 'bg-yellow-500/10', text: 'text-yellow-500', label: 'Pending Review' },
  approved: { bg: 'bg-green-500/10', text: 'text-green-500', label: 'Approved' },
  scheduled: { bg: 'bg-blue-500/10', text: 'text-blue-500', label: 'Scheduled' },
  published: { bg: 'bg-swave-success/10', text: 'text-swave-success', label: 'Published' },
  open: { bg: 'bg-yellow-500/10', text: 'text-yellow-500', label: 'Open' },
  replied: { bg: 'bg-green-500/10', text: 'text-green-500', label: 'Replied' }
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { user, logout, isAuthenticated, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // Data states
  const [stats, setStats] = useState(null);
  const [clients, setClients] = useState([]);
  const [leads, setLeads] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [messages, setMessages] = useState([]);
  const [content, setContent] = useState([]);
  
  // Selected items
  const [selectedClient, setSelectedClient] = useState(null);
  const [selectedMessage, setSelectedMessage] = useState(null);
  
  // Forms
  const [newPost, setNewPost] = useState({ client_id: '', title: '', content: '', platform: 'instagram', status: 'draft' });
  const [replyText, setReplyText] = useState('');

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login');
      return;
    }
    if (user && user.role !== 'admin') {
      toast.error('Admin access required');
      navigate('/dashboard');
      return;
    }
  }, [isAuthenticated, authLoading, user, navigate]);

  useEffect(() => {
    if (isAuthenticated && user?.role === 'admin') {
      loadAllData();
    }
  }, [isAuthenticated, user]);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [statsRes, clientsRes, leadsRes, bookingsRes, messagesRes, contentRes] = await Promise.all([
        axios.get(`${API_URL}/admin/stats`),
        axios.get(`${API_URL}/admin/clients`),
        axios.get(`${API_URL}/admin/leads`),
        axios.get(`${API_URL}/admin/bookings`),
        axios.get(`${API_URL}/admin/messages`),
        axios.get(`${API_URL}/admin/content`)
      ]);
      
      setStats(statsRes.data);
      setClients(clientsRes.data.clients || []);
      setLeads(leadsRes.data.leads || []);
      setBookings(bookingsRes.data.bookings || []);
      setMessages(messagesRes.data.messages || []);
      setContent(contentRes.data.posts || []);
    } catch (error) {
      console.error('Error loading admin data:', error);
      if (error.response?.status === 403) {
        toast.error('Admin access required');
        navigate('/dashboard');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const updateClientStatus = async (clientId, status) => {
    try {
      await axios.put(`${API_URL}/admin/clients/${clientId}/status?status=${status}`);
      toast.success('Status updated');
      loadAllData();
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const createPost = async () => {
    if (!newPost.client_id || !newPost.title || !newPost.content) {
      toast.error('Please fill all required fields');
      return;
    }
    try {
      await axios.post(`${API_URL}/admin/content`, newPost);
      toast.success('Post created');
      setNewPost({ client_id: '', title: '', content: '', platform: 'instagram', status: 'draft' });
      loadAllData();
    } catch (error) {
      toast.error('Failed to create post');
    }
  };

  const updatePostStatus = async (postId, status) => {
    try {
      await axios.put(`${API_URL}/admin/content/${postId}`, { status });
      toast.success('Post updated');
      loadAllData();
    } catch (error) {
      toast.error('Failed to update post');
    }
  };

  const deletePost = async (postId) => {
    if (!confirm('Delete this post?')) return;
    try {
      await axios.delete(`${API_URL}/admin/content/${postId}`);
      toast.success('Post deleted');
      loadAllData();
    } catch (error) {
      toast.error('Failed to delete post');
    }
  };

  const replyToMessage = async (messageId) => {
    if (!replyText.trim()) return;
    try {
      await axios.put(`${API_URL}/admin/messages/${messageId}/reply?reply=${encodeURIComponent(replyText)}`);
      toast.success('Reply sent');
      setReplyText('');
      setSelectedMessage(null);
      loadAllData();
    } catch (error) {
      toast.error('Failed to send reply');
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-swave-bg flex items-center justify-center">
        <Loader2 className="w-12 h-12 animate-spin text-swave-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-swave-bg flex">
      {/* Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 fixed h-screen bg-swave-surface/50 backdrop-blur-xl border-r border-swave-border">
        <div className="p-6">
          <Link to="/" className="flex items-center gap-3">
            <img src={SWAVE_LOGO} alt="SWAVE" className="h-10 w-10 object-contain" />
            <div>
              <span className="font-outfit font-bold text-xl text-white">SWAVE</span>
              <p className="text-xs text-swave-secondary">Admin Panel</p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 px-4 py-6 overflow-y-auto">
          <ul className="space-y-2">
            {sidebarItems.map((item) => (
              <li key={item.id}>
                <button
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    activeTab === item.id 
                      ? 'bg-swave-secondary/10 text-swave-secondary' 
                      : 'text-swave-text-muted hover:bg-swave-surface hover:text-white'
                  }`}
                >
                  <item.icon className="w-5 h-5" strokeWidth={1.5} />
                  <span className="font-medium">{item.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="p-4 border-t border-swave-border">
          <Button
            variant="ghost"
            onClick={handleLogout}
            className="w-full justify-start text-swave-text-muted hover:text-white"
          >
            <LogOut className="w-5 h-5 mr-3" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-64 bg-swave-surface border-r border-swave-border overflow-y-auto">
            <div className="p-6 flex items-center justify-between">
              <span className="font-outfit font-bold text-lg text-swave-secondary">Admin</span>
              <button onClick={() => setSidebarOpen(false)}>
                <X className="w-6 h-6 text-swave-text-muted" />
              </button>
            </div>
            <nav className="px-4 py-6">
              <ul className="space-y-2">
                {sidebarItems.map((item) => (
                  <li key={item.id}>
                    <button
                      onClick={() => { setActiveTab(item.id); setSidebarOpen(false); }}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg ${
                        activeTab === item.id ? 'bg-swave-secondary/10 text-swave-secondary' : 'text-swave-text-muted'
                      }`}
                    >
                      <item.icon className="w-5 h-5" />
                      <span>{item.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 lg:ml-64">
        {/* Top Bar */}
        <header className="sticky top-0 z-40 bg-swave-bg/70 backdrop-blur-md border-b border-swave-border">
          <div className="px-4 lg:px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button className="lg:hidden" onClick={() => setSidebarOpen(true)}>
                <Menu className="w-6 h-6 text-white" />
              </button>
              <h1 className="font-outfit text-xl lg:text-2xl font-bold">
                {sidebarItems.find(i => i.id === activeTab)?.label || 'Admin'}
              </h1>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium">{user?.email}</p>
              <p className="text-xs text-swave-secondary">Administrator</p>
            </div>
          </div>
        </header>

        <div className="p-4 lg:p-6">
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Stats Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="bg-swave-surface border-swave-border">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-swave-primary/10 flex items-center justify-center">
                        <Users className="w-5 h-5 text-swave-primary" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold">{stats?.totals?.clients || 0}</p>
                        <p className="text-xs text-swave-text-muted">Clients</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-swave-surface border-swave-border">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-swave-secondary/10 flex items-center justify-center">
                        <TrendingUp className="w-5 h-5 text-swave-secondary" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold">{stats?.totals?.leads || 0}</p>
                        <p className="text-xs text-swave-text-muted">Leads</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-swave-surface border-swave-border">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                        <Calendar className="w-5 h-5 text-green-500" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold">{stats?.totals?.bookings || 0}</p>
                        <p className="text-xs text-swave-text-muted">Bookings</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-swave-surface border-swave-border">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-yellow-500/10 flex items-center justify-center">
                        <Mail className="w-5 h-5 text-yellow-500" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold">{stats?.totals?.pending_messages || 0}</p>
                        <p className="text-xs text-swave-text-muted">Pending</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Client Status */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit text-lg">Client Pipeline</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="text-center p-4 bg-yellow-500/5 rounded-lg border border-yellow-500/20">
                      <p className="text-3xl font-bold text-yellow-500">{stats?.client_status?.onboarding || 0}</p>
                      <p className="text-sm text-swave-text-muted">Onboarding</p>
                    </div>
                    <div className="text-center p-4 bg-blue-500/5 rounded-lg border border-blue-500/20">
                      <p className="text-3xl font-bold text-blue-500">{stats?.client_status?.building || 0}</p>
                      <p className="text-sm text-swave-text-muted">Building</p>
                    </div>
                    <div className="text-center p-4 bg-green-500/5 rounded-lg border border-green-500/20">
                      <p className="text-3xl font-bold text-green-500">{stats?.client_status?.live || 0}</p>
                      <p className="text-sm text-swave-text-muted">Live</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Recent Activity */}
              <div className="grid lg:grid-cols-2 gap-6">
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="font-outfit text-lg">Recent Leads</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {(stats?.recent_leads || []).length > 0 ? (
                      <div className="space-y-3">
                        {stats.recent_leads.map((lead, i) => (
                          <div key={i} className="flex items-center justify-between py-2 border-b border-swave-border last:border-0">
                            <div>
                              <p className="font-medium">{lead.business_name || lead.email}</p>
                              <p className="text-xs text-swave-text-muted">{lead.source}</p>
                            </div>
                            <span className={`text-xs px-2 py-1 rounded ${statusColors[lead.tier]?.bg || 'bg-gray-500/10'} ${statusColors[lead.tier]?.text || 'text-gray-400'}`}>
                              {lead.tier || 'new'}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-swave-text-muted text-center py-4">No recent leads</p>
                    )}
                  </CardContent>
                </Card>

                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="font-outfit text-lg">Recent Messages</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {(stats?.recent_messages || []).length > 0 ? (
                      <div className="space-y-3">
                        {stats.recent_messages.map((msg, i) => (
                          <div key={i} className="flex items-center justify-between py-2 border-b border-swave-border last:border-0">
                            <div>
                              <p className="font-medium text-sm">{msg.subject}</p>
                              <p className="text-xs text-swave-text-muted">{msg.business_name}</p>
                            </div>
                            <span className={`text-xs px-2 py-1 rounded ${statusColors[msg.status]?.bg} ${statusColors[msg.status]?.text}`}>
                              {msg.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-swave-text-muted text-center py-4">No messages</p>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {/* CLIENTS TAB */}
          {activeTab === 'clients' && (
            <div className="space-y-4">
              {clients.length > 0 ? (
                <div className="grid gap-4">
                  {clients.map((client) => (
                    <Card key={client.id} className="bg-swave-surface border-swave-border">
                      <CardContent className="p-4">
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="font-semibold text-lg">{client.business_name}</h3>
                              <span className={`text-xs px-2 py-1 rounded ${statusColors[client.status]?.bg} ${statusColors[client.status]?.text}`}>
                                {statusColors[client.status]?.label || client.status}
                              </span>
                            </div>
                            <p className="text-sm text-swave-text-muted">{client.email}</p>
                            <p className="text-sm text-swave-text-muted">
                              Tier: <span className="text-swave-secondary capitalize">{client.tier || 'Not set'}</span>
                              {' | '}Source: {client.source || 'Direct'}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Select onValueChange={(value) => updateClientStatus(client.id, value)}>
                              <SelectTrigger className="w-32 bg-swave-bg border-swave-border">
                                <SelectValue placeholder="Status" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="onboarding">Onboarding</SelectItem>
                                <SelectItem value="building">Building</SelectItem>
                                <SelectItem value="live">Live</SelectItem>
                              </SelectContent>
                            </Select>
                            <Button 
                              variant="outline" 
                              size="sm"
                              className="border-swave-border"
                              onClick={() => setSelectedClient(client)}
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <Card className="bg-swave-surface border-swave-border">
                  <CardContent className="p-8 text-center">
                    <Users className="w-12 h-12 text-swave-text-muted mx-auto mb-4" />
                    <p className="text-swave-text-muted">No clients yet</p>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* LEADS TAB */}
          {activeTab === 'leads' && (
            <div className="space-y-4">
              {leads.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-swave-border">
                        <th className="text-left py-3 px-4 text-sm text-swave-text-muted">Business</th>
                        <th className="text-left py-3 px-4 text-sm text-swave-text-muted">Email</th>
                        <th className="text-left py-3 px-4 text-sm text-swave-text-muted">Source</th>
                        <th className="text-left py-3 px-4 text-sm text-swave-text-muted">Tier</th>
                        <th className="text-left py-3 px-4 text-sm text-swave-text-muted">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {leads.map((lead) => (
                        <tr key={lead.id} className="border-b border-swave-border hover:bg-swave-surface/50">
                          <td className="py-3 px-4 font-medium">{lead.business_name || '-'}</td>
                          <td className="py-3 px-4 text-sm">{lead.email}</td>
                          <td className="py-3 px-4 text-sm capitalize">{lead.source}</td>
                          <td className="py-3 px-4">
                            <span className="text-xs px-2 py-1 rounded bg-swave-secondary/10 text-swave-secondary capitalize">
                              {lead.tier || 'new'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-sm text-swave-text-muted">
                            {new Date(lead.created_at).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Card className="bg-swave-surface border-swave-border">
                  <CardContent className="p-8 text-center">
                    <TrendingUp className="w-12 h-12 text-swave-text-muted mx-auto mb-4" />
                    <p className="text-swave-text-muted">No leads yet</p>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* BOOKINGS TAB */}
          {activeTab === 'bookings' && (
            <div className="space-y-4">
              {bookings.length > 0 ? (
                <div className="grid gap-4">
                  {bookings.map((booking) => (
                    <Card key={booking.id} className="bg-swave-surface border-swave-border">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">{booking.date} at {booking.time_slot}</p>
                            <p className="text-sm text-swave-text-muted">{booking.notes || 'Strategy Call'}</p>
                          </div>
                          <span className={`text-xs px-2 py-1 rounded ${
                            booking.status === 'scheduled' ? 'bg-blue-500/10 text-blue-500' : 'bg-green-500/10 text-green-500'
                          }`}>
                            {booking.status}
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <Card className="bg-swave-surface border-swave-border">
                  <CardContent className="p-8 text-center">
                    <Calendar className="w-12 h-12 text-swave-text-muted mx-auto mb-4" />
                    <p className="text-swave-text-muted">No bookings yet</p>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* CONTENT TAB */}
          {activeTab === 'content' && (
            <div className="space-y-6">
              {/* Create New Post */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit">Create Content Post</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid lg:grid-cols-2 gap-4">
                    <div>
                      <Label>Client</Label>
                      <Select onValueChange={(value) => setNewPost({...newPost, client_id: value})}>
                        <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                          <SelectValue placeholder="Select client" />
                        </SelectTrigger>
                        <SelectContent>
                          {clients.map(c => (
                            <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Platform</Label>
                      <Select onValueChange={(value) => setNewPost({...newPost, platform: value})} defaultValue="instagram">
                        <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="instagram">Instagram</SelectItem>
                          <SelectItem value="facebook">Facebook</SelectItem>
                          <SelectItem value="tiktok">TikTok</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label>Title</Label>
                    <Input 
                      value={newPost.title}
                      onChange={(e) => setNewPost({...newPost, title: e.target.value})}
                      className="input-swave mt-1"
                      placeholder="Post title"
                    />
                  </div>
                  <div>
                    <Label>Content</Label>
                    <Textarea 
                      value={newPost.content}
                      onChange={(e) => setNewPost({...newPost, content: e.target.value})}
                      className="input-swave mt-1 min-h-[100px]"
                      placeholder="Write the post content..."
                    />
                  </div>
                  <Button onClick={createPost} className="bg-swave-secondary hover:bg-swave-secondary-glow">
                    <Plus className="w-4 h-4 mr-2" />
                    Create Post
                  </Button>
                </CardContent>
              </Card>

              {/* Existing Posts */}
              <div className="space-y-4">
                <h3 className="font-outfit text-lg font-semibold">All Content</h3>
                {content.length > 0 ? (
                  <div className="grid gap-4">
                    {content.map((post) => {
                      const client = clients.find(c => c.id === post.client_id);
                      const statusInfo = statusColors[post.status] || statusColors.draft;
                      return (
                        <Card key={post.id} className="bg-swave-surface border-swave-border">
                          <CardContent className="p-4">
                            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                  {post.platform === 'instagram' && <Instagram className="w-4 h-4 text-pink-500" />}
                                  {post.platform === 'facebook' && <Facebook className="w-4 h-4 text-blue-500" />}
                                  <h4 className="font-semibold">{post.title}</h4>
                                  <span className={`text-xs px-2 py-0.5 rounded ${statusInfo.bg} ${statusInfo.text}`}>
                                    {statusInfo.label}
                                  </span>
                                </div>
                                <p className="text-sm text-swave-text-muted mb-2">Client: {client?.business_name || 'Unknown'}</p>
                                <p className="text-sm line-clamp-2">{post.content}</p>
                                {post.client_feedback && (
                                  <div className="mt-2 p-2 bg-yellow-500/10 rounded text-sm">
                                    <span className="text-yellow-500 font-medium">Feedback:</span> {post.client_feedback}
                                  </div>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <Select onValueChange={(value) => updatePostStatus(post.id, value)}>
                                  <SelectTrigger className="w-32 bg-swave-bg border-swave-border text-sm">
                                    <SelectValue placeholder="Status" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="draft">Draft</SelectItem>
                                    <SelectItem value="pending_review">Send for Review</SelectItem>
                                    <SelectItem value="scheduled">Schedule</SelectItem>
                                    <SelectItem value="published">Published</SelectItem>
                                  </SelectContent>
                                </Select>
                                <Button variant="ghost" size="sm" onClick={() => deletePost(post.id)}>
                                  <Trash2 className="w-4 h-4 text-red-500" />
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
                      <FileText className="w-12 h-12 text-swave-text-muted mx-auto mb-4" />
                      <p className="text-swave-text-muted">No content posts yet</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          )}

          {/* MESSAGES TAB */}
          {activeTab === 'messages' && (
            <div className="space-y-4">
              {messages.length > 0 ? (
                <div className="grid gap-4">
                  {messages.map((msg) => {
                    const statusInfo = statusColors[msg.status] || statusColors.open;
                    return (
                      <Card key={msg.id} className="bg-swave-surface border-swave-border">
                        <CardContent className="p-4">
                          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <h4 className="font-semibold">{msg.subject}</h4>
                                <span className={`text-xs px-2 py-0.5 rounded ${statusInfo.bg} ${statusInfo.text}`}>
                                  {statusInfo.label}
                                </span>
                              </div>
                              <p className="text-sm text-swave-text-muted mb-2">
                                From: {msg.business_name} ({msg.user_email})
                              </p>
                              <p className="text-sm">{msg.message}</p>
                              {msg.admin_reply && (
                                <div className="mt-3 p-3 bg-swave-primary/10 rounded-lg">
                                  <p className="text-xs text-swave-primary font-medium mb-1">Your Reply:</p>
                                  <p className="text-sm">{msg.admin_reply}</p>
                                </div>
                              )}
                            </div>
                            {msg.status === 'open' && (
                              <div className="w-full lg:w-auto">
                                {selectedMessage === msg.id ? (
                                  <div className="space-y-2">
                                    <Textarea 
                                      value={replyText}
                                      onChange={(e) => setReplyText(e.target.value)}
                                      className="input-swave min-h-[80px]"
                                      placeholder="Write your reply..."
                                    />
                                    <div className="flex gap-2">
                                      <Button size="sm" onClick={() => replyToMessage(msg.id)} className="bg-swave-primary">
                                        <Send className="w-4 h-4 mr-1" />
                                        Send
                                      </Button>
                                      <Button size="sm" variant="ghost" onClick={() => setSelectedMessage(null)}>
                                        Cancel
                                      </Button>
                                    </div>
                                  </div>
                                ) : (
                                  <Button size="sm" variant="outline" onClick={() => setSelectedMessage(msg.id)}>
                                    Reply
                                  </Button>
                                )}
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <Card className="bg-swave-surface border-swave-border">
                  <CardContent className="p-8 text-center">
                    <MessageSquare className="w-12 h-12 text-swave-text-muted mx-auto mb-4" />
                    <p className="text-swave-text-muted">No messages yet</p>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
