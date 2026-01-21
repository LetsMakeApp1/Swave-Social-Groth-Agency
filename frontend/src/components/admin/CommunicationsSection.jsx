import { 
  Inbox, MessageCircle, Copy, Send, Plus, Edit, Trash2
} from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export const CommunicationsSection = ({
  messages,
  clients,
  replyToMessage,
  templates,
  setTemplates,
  clientDetailTab,
  setClientDetailTab,
  filterStatus,
  setFilterStatus,
  editingTemplate,
  setEditingTemplate,
  newTemplate,
  setNewTemplate,
  showTemplateModal,
  setShowTemplateModal,
  WhatsAppPanel,
}) => {
  // Default to inbox if no valid sub-tab selected
  const currentSubTab = ['inbox', 'whatsapp', 'templates'].includes(clientDetailTab) ? clientDetailTab : 'inbox';

  return (
    <div className="space-y-6">
      {/* Sub-tabs for Communications */}
      <div className="flex flex-wrap gap-2 border-b border-swave-border pb-4">
        {[
          { id: 'inbox', label: 'Support Inbox', icon: Inbox, count: messages.filter(m => m.status === 'open').length },
          { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle, count: 0 },
          { id: 'templates', label: 'Templates', icon: Copy, count: templates.length },
        ].map((tab) => (
          <Button
            key={tab.id}
            variant={currentSubTab === tab.id ? 'default' : 'outline'}
            size="sm"
            onClick={() => setClientDetailTab(tab.id)}
            className={currentSubTab === tab.id ? 'bg-swave-primary' : 'border-swave-border'}
          >
            <tab.icon className="w-4 h-4 mr-2" />
            {tab.label}
            {tab.count > 0 && (
              <span className="ml-2 bg-white/20 px-1.5 py-0.5 rounded text-xs">{tab.count}</span>
            )}
          </Button>
        ))}
      </div>

      {/* Support Inbox Sub-tab */}
      {currentSubTab === 'inbox' && (
        <div className="space-y-4">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-4">
            <Card className="bg-swave-surface border-swave-border">
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-blue-400">{messages.length}</p>
                <p className="text-xs text-swave-text-muted">Total Messages</p>
              </CardContent>
            </Card>
            <Card className="bg-swave-surface border-swave-border">
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-yellow-500">{messages.filter(m => m.status === 'open').length}</p>
                <p className="text-xs text-swave-text-muted">Awaiting Reply</p>
              </CardContent>
            </Card>
            <Card className="bg-swave-surface border-swave-border">
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-green-500">{messages.filter(m => m.status === 'replied').length}</p>
                <p className="text-xs text-swave-text-muted">Replied</p>
              </CardContent>
            </Card>
          </div>

          {/* Messages List */}
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle className="font-outfit text-base flex items-center gap-2">
                <Inbox className="w-5 h-5 text-blue-400" />
                Client Support Messages
              </CardTitle>
              <CardDescription>Support requests from your clients</CardDescription>
            </CardHeader>
            <CardContent>
              {messages.length > 0 ? (
                <div className="space-y-4">
                  {messages.map((msg) => {
                    const client = clients.find(c => c.email === msg.user_email || c.id === msg.client_id);
                    const clientName = msg.business_name || client?.business_name || msg.user_email?.split('@')[0] || 'Client';
                    const avatarInitial = clientName.charAt(0).toUpperCase();
                    
                    return (
                      <div 
                        key={msg.id} 
                        className={`p-4 rounded-lg border ${msg.status === 'open' ? 'border-yellow-500/30 bg-yellow-500/5' : 'border-swave-border bg-swave-bg'}`}
                      >
                        <div className="flex items-start gap-3 mb-3">
                          <div className="w-10 h-10 rounded-full bg-swave-primary/20 flex items-center justify-center flex-shrink-0">
                            <span className="text-sm font-semibold text-swave-primary">{avatarInitial}</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-semibold">{clientName}</p>
                                <p className="text-xs text-swave-text-muted">{msg.user_email}</p>
                              </div>
                              <Badge variant="outline" className={`${msg.status === 'open' ? 'border-yellow-500/50 text-yellow-500' : 'border-green-500/50 text-green-500'}`}>
                                {msg.status === 'open' ? 'Awaiting Reply' : 'Replied'}
                              </Badge>
                            </div>
                            <p className="text-sm font-medium text-swave-primary mt-1">{msg.subject}</p>
                          </div>
                        </div>
                        
                        {/* Conversation Thread */}
                        <div className="ml-13 space-y-3">
                          {/* Original Message */}
                          <div className="bg-swave-surface rounded-lg p-3 border border-swave-border">
                            <div className="flex items-center gap-2 mb-1">
                              <div className="w-6 h-6 rounded-full bg-swave-primary/20 flex items-center justify-center">
                                <span className="text-xs font-semibold text-swave-primary">{avatarInitial}</span>
                              </div>
                              <span className="text-xs font-medium">{clientName}</span>
                              <span className="text-xs text-swave-text-muted">
                                {new Date(msg.created_at).toLocaleString()}
                              </span>
                            </div>
                            <p className="text-sm pl-8">{msg.message}</p>
                          </div>
                          
                          {/* Admin Reply */}
                          {msg.admin_reply && (
                            <div className="bg-green-500/10 rounded-lg p-3 border border-green-500/30">
                              <div className="flex items-center gap-2 mb-1">
                                <div className="w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center">
                                  <span className="text-xs font-semibold text-green-500">A</span>
                                </div>
                                <span className="text-xs font-medium text-green-400">Admin (You)</span>
                                <span className="text-xs text-swave-text-muted">
                                  {msg.replied_at ? new Date(msg.replied_at).toLocaleString() : 'Just now'}
                                </span>
                              </div>
                              <p className="text-sm pl-8">{msg.admin_reply}</p>
                            </div>
                          )}
                          
                          {/* Reply Input */}
                          {msg.status === 'open' && (
                            <div className="flex gap-2">
                              <Input
                                placeholder="Type your reply..."
                                className="input-swave flex-1"
                                id={`reply-${msg.id}`}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    const input = document.getElementById(`reply-${msg.id}`);
                                    if (input && input.value) {
                                      replyToMessage(msg.id, input.value);
                                      input.value = '';
                                    }
                                  }
                                }}
                              />
                              <Button
                                size="sm"
                                className="bg-swave-primary hover:bg-swave-primary-glow"
                                onClick={async () => {
                                  const input = document.getElementById(`reply-${msg.id}`);
                                  if (input && input.value) {
                                    await replyToMessage(msg.id, input.value);
                                    input.value = '';
                                  }
                                }}
                              >
                                <Send className="w-4 h-4" />
                              </Button>
                            </div>
                          )}
                        </div>
                        
                        {/* Category & Date Footer */}
                        <div className="flex items-center justify-between text-xs text-swave-text-muted mt-3 pt-2 border-t border-swave-border/50">
                          <span>{new Date(msg.created_at).toLocaleDateString()}</span>
                          {msg.category && <Badge variant="outline" className="text-xs">{msg.category}</Badge>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Inbox className="w-12 h-12 mx-auto mb-4 text-swave-text-muted opacity-50" />
                  <p className="text-swave-text-muted">No messages yet</p>
                  <p className="text-sm text-swave-text-muted mt-1">Client support requests will appear here</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* WhatsApp Sub-tab */}
      {currentSubTab === 'whatsapp' && (
        <WhatsAppPanel />
      )}

      {/* Templates Sub-tab */}
      {currentSubTab === 'templates' && (
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-outfit text-lg font-semibold">Message Templates</h3>
              <p className="text-sm text-swave-text-muted">Reusable templates for WhatsApp and emails</p>
            </div>
            <Button 
              onClick={() => {
                setEditingTemplate(null);
                setNewTemplate({ name: '', category: 'welcome', content: '' });
                setShowTemplateModal(true);
              }}
              className="bg-swave-primary hover:bg-swave-primary-glow"
              data-testid="create-template-btn"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Template
            </Button>
          </div>

          {/* Category Filters */}
          <div className="flex flex-wrap gap-2">
            {['all', 'welcome', 'follow_up', 'reminder', 'promotion', 'custom'].map((cat) => (
              <Button
                key={cat}
                variant={filterStatus === cat ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterStatus(cat)}
                className={filterStatus === cat ? 'bg-swave-primary' : 'border-swave-border'}
              >
                {cat === 'all' ? 'All' : cat.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </Button>
            ))}
          </div>

          {/* Templates Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {templates
              .filter(t => filterStatus === 'all' || t.category === filterStatus)
              .map((template) => (
              <Card key={template.id} className="bg-swave-surface border-swave-border hover:border-swave-primary/50 transition-colors">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="font-outfit text-sm">{template.name}</CardTitle>
                      <Badge variant="outline" className="mt-1 text-xs capitalize">
                        {template.category.replace('_', ' ')}
                      </Badge>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingTemplate(template);
                          setNewTemplate({
                            name: template.name,
                            category: template.category,
                            content: template.content
                          });
                          setShowTemplateModal(true);
                        }}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={async () => {
                          if (window.confirm('Delete this template?')) {
                            try {
                              await axios.delete(`${API_URL}/admin/templates/${template.id}`);
                              setTemplates(prev => prev.filter(t => t.id !== template.id));
                              toast.success('Template deleted');
                            } catch (e) {
                              toast.error('Failed to delete template');
                            }
                          }
                        }}
                      >
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-swave-text-muted line-clamp-3 mb-3">
                    {template.content}
                  </p>
                  {template.variables?.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {template.variables.map((v, i) => (
                        <span key={i} className="text-xs bg-swave-primary/10 text-swave-primary px-2 py-0.5 rounded">
                          {`{{${v}}}`}
                        </span>
                      ))}
                    </div>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full mt-3 border-swave-border"
                    onClick={() => {
                      navigator.clipboard.writeText(template.content);
                      toast.success('Template copied to clipboard');
                    }}
                  >
                    <Copy className="w-4 h-4 mr-2" />
                    Copy Template
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          {templates.length === 0 && (
            <Card className="bg-swave-surface border-swave-border">
              <CardContent className="py-12 text-center">
                <Copy className="w-12 h-12 mx-auto mb-4 text-swave-text-muted opacity-50" />
                <h3 className="font-semibold mb-2">No Templates Yet</h3>
                <p className="text-sm text-swave-text-muted mb-4">Create reusable message templates for WhatsApp and emails</p>
                <Button onClick={() => setShowTemplateModal(true)} className="bg-swave-primary">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Your First Template
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};
