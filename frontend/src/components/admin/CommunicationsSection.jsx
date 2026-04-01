import { useState, useEffect, useRef } from 'react';
import { 
  Inbox, MessageCircle, Copy, Send, Plus, Edit, Trash2, ArrowLeft, Clock, User
} from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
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
  loadAllData,
}) => {
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const messagesEndRef = useRef(null);
  
  // Default to inbox if no valid sub-tab selected
  const currentSubTab = ['inbox', 'whatsapp', 'templates'].includes(clientDetailTab) ? clientDetailTab : 'inbox';

  // Auto-scroll to bottom when viewing a thread
  useEffect(() => {
    if (selectedMessage && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [selectedMessage]);

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const getClientName = (userId, msg) => {
    const client = clients.find(c => c.id === userId);
    if (client) return client.business_name || client.email;
    // Fallback to data stored directly on the message
    return msg?.business_name || msg?.user_email || 'Unknown Client';
  };

  const handleSendReply = async () => {
    if (!replyText.trim() || !selectedMessage) return;
    
    try {
      setSendingReply(true);
      await replyToMessage(selectedMessage.id, replyText.trim());
      
      toast.success('Reply sent!');
      setReplyText('');
      
      // Reload data and update selected message
      if (loadAllData) await loadAllData();
      
      // Find updated message
      setTimeout(() => {
        const updatedMsg = messages.find(m => m.id === selectedMessage.id);
        if (updatedMsg) {
          setSelectedMessage(updatedMsg);
        }
      }, 500);
    } catch (err) {
      toast.error('Failed to send reply');
      console.error('Reply error:', err);
    } finally {
      setSendingReply(false);
    }
  };

  // Build conversation thread from original message + replies array
  const buildConversation = (msg) => {
    const clientName = getClientName(msg.user_id, msg);
    const thread = [{
      id: 'original',
      content: msg.message,
      sender: 'client',
      sender_name: clientName,
      created_at: msg.created_at
    }];
    
    // Add legacy admin_reply if exists and no replies array
    if (msg.admin_reply && (!msg.replies || msg.replies.length === 0)) {
      thread.push({
        id: 'legacy-reply',
        content: msg.admin_reply,
        sender: 'admin',
        sender_name: 'Admin',
        created_at: msg.replied_at
      });
    }
    
    // Add all replies from the replies array
    if (msg.replies && msg.replies.length > 0) {
      thread.push(...msg.replies.map(r => ({
        ...r,
        sender_name: r.sender === 'admin' ? (r.sender_name || 'Admin') : clientName
      })));
    }
    
    return thread;
  };

  // Message Detail View - Conversation Thread
  if (selectedMessage && currentSubTab === 'inbox') {
    const conversation = buildConversation(selectedMessage);
    const clientName = getClientName(selectedMessage.user_id, selectedMessage);
    
    return (
      <div className="space-y-4">
        <Button 
          variant="ghost" 
          onClick={() => { setSelectedMessage(null); if (loadAllData) loadAllData(); }}
          className="text-swave-text-muted hover:text-white"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Inbox
        </Button>

        <Card className="bg-swave-surface border-swave-border">
          <CardHeader className="border-b border-swave-border">
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="font-outfit text-lg">{selectedMessage.subject}</CardTitle>
                <CardDescription className="flex items-center gap-2 mt-1">
                  <User className="w-3 h-3" />
                  {clientName}
                  <span className="text-swave-text-muted">•</span>
                  <Clock className="w-3 h-3" />
                  {formatDate(selectedMessage.created_at)}
                  {selectedMessage.category && (
                    <Badge variant="outline" className="ml-2 text-xs">{selectedMessage.category}</Badge>
                  )}
                </CardDescription>
              </div>
              <Badge className={`${
                selectedMessage.status === 'open' 
                  ? 'bg-yellow-500/20 text-yellow-500 border-yellow-500/30'
                  : selectedMessage.last_reply_by === 'client'
                    ? 'bg-orange-500/20 text-orange-400 border-orange-500/30'
                    : 'bg-green-500/20 text-green-400 border-green-500/30'
              }`}>
                {selectedMessage.last_reply_by === 'client' ? 'Client Replied' : 
                 selectedMessage.status === 'open' ? 'Awaiting Reply' : 'Replied'}
              </Badge>
            </div>
          </CardHeader>
          
          {/* Conversation Thread */}
          <CardContent className="p-0">
            <div className="max-h-[400px] overflow-y-auto p-4 space-y-3">
              {conversation.map((msg, idx) => (
                <div 
                  key={msg.id || idx}
                  className={`flex ${msg.sender === 'admin' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[80%]`}>
                    <div className={`flex items-center gap-2 mb-1 ${msg.sender === 'admin' ? 'flex-row-reverse' : ''}`}>
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                        msg.sender === 'admin' 
                          ? 'bg-green-500/20' 
                          : 'bg-blue-500/20'
                      }`}>
                        <span className={`text-xs font-semibold ${
                          msg.sender === 'admin' ? 'text-green-400' : 'text-blue-400'
                        }`}>
                          {msg.sender === 'admin' ? 'A' : 'C'}
                        </span>
                      </div>
                      <span className="text-xs text-swave-text-muted">{msg.sender_name}</span>
                      <span className="text-xs text-swave-text-muted">{formatDate(msg.created_at)}</span>
                    </div>
                    <div className={`p-3 rounded-lg ${
                      msg.sender === 'admin'
                        ? 'bg-green-500/10 border border-green-500/20'
                        : 'bg-blue-500/10 border border-blue-500/20'
                    }`}>
                      <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
            
            {/* Reply Input - Always visible */}
            <div className="border-t border-swave-border p-4">
              <div className="flex gap-2">
                <Textarea
                  placeholder="Type your reply..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  className="input-swave flex-1 min-h-[60px] max-h-[120px] resize-none"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendReply();
                    }
                  }}
                  data-testid="admin-reply-input"
                />
                <Button
                  onClick={handleSendReply}
                  disabled={!replyText.trim() || sendingReply}
                  className="bg-swave-primary hover:bg-swave-primary-glow self-end"
                  data-testid="admin-reply-send"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
              <p className="text-xs text-swave-text-muted mt-2">Press Enter to send, Shift+Enter for new line</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Sub-tabs for Communications */}
      <div className="flex flex-wrap gap-2 border-b border-swave-border pb-4">
        {[
          { id: 'inbox', label: 'Support Inbox', icon: Inbox, count: messages.filter(m => m.status === 'open' || m.last_reply_by === 'client').length },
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
              <Badge className="ml-2 bg-red-500 text-white text-xs">{tab.count}</Badge>
            )}
          </Button>
        ))}
      </div>

      {/* Support Inbox */}
      {currentSubTab === 'inbox' && (
        <div className="space-y-4">
          {/* Stats Row */}
          <div className="grid grid-cols-3 gap-4">
            <Card className="bg-swave-surface border-swave-border">
              <CardContent className="p-3 text-center">
                <p className="text-lg font-bold text-blue-400">{messages.length}</p>
                <p className="text-xs text-swave-text-muted">Total Messages</p>
              </CardContent>
            </Card>
            <Card className="bg-swave-surface border-swave-border">
              <CardContent className="p-3 text-center">
                <p className="text-lg font-bold text-yellow-500">
                  {messages.filter(m => m.status === 'open' || m.last_reply_by === 'client').length}
                </p>
                <p className="text-xs text-swave-text-muted">Need Response</p>
              </CardContent>
            </Card>
            <Card className="bg-swave-surface border-swave-border">
              <CardContent className="p-3 text-center">
                <p className="text-lg font-bold text-green-500">{messages.filter(m => m.status === 'replied' && m.last_reply_by !== 'client').length}</p>
                <p className="text-xs text-swave-text-muted">Resolved</p>
              </CardContent>
            </Card>
          </div>
          
          {/* Messages List */}
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader className="border-b border-swave-border">
              <CardTitle className="text-lg font-outfit flex items-center gap-2">
                <Inbox className="w-5 h-5" />
                Client Support Messages
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              {messages.length > 0 ? (
                <div className="space-y-3">
                  {messages.map((msg) => {
                    const clientName = getClientName(msg.user_id, msg);
                    const needsResponse = msg.status === 'open' || msg.last_reply_by === 'client';
                    
                    return (
                      <div 
                        key={msg.id} 
                        className={`p-4 rounded-lg border cursor-pointer transition-all hover:border-swave-primary/50 ${
                          needsResponse
                            ? 'bg-yellow-500/5 border-yellow-500/30' 
                            : 'bg-swave-bg border-swave-border'
                        }`}
                        onClick={() => setSelectedMessage(msg)}
                        data-testid={`admin-message-${msg.id}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-semibold">{clientName}</span>
                              <Badge className={`${
                                msg.last_reply_by === 'client'
                                  ? 'bg-orange-500/20 text-orange-400 border-orange-500/30'
                                  : msg.status === 'open' 
                                    ? 'bg-yellow-500/20 text-yellow-500 border-yellow-500/30' 
                                    : 'bg-green-500/20 text-green-400 border-green-500/30'
                              }`}>
                                {msg.last_reply_by === 'client' ? 'New Reply' : 
                                 msg.status === 'open' ? 'Awaiting Reply' : 'Replied'}
                              </Badge>
                            </div>
                            <p className="font-medium text-sm mb-1">{msg.subject}</p>
                            <p className="text-sm text-swave-text-muted truncate">
                              {msg.last_reply_by === 'client' && msg.replies?.length > 0
                                ? `💬 Client: ${msg.replies[msg.replies.length - 1]?.content?.substring(0, 50)}...`
                                : msg.message.substring(0, 60)}...
                            </p>
                            <div className="flex items-center gap-3 text-xs text-swave-text-muted mt-2">
                              <span>{formatDate(msg.last_reply_at || msg.created_at)}</span>
                              {msg.category && <Badge variant="outline" className="text-xs">{msg.category}</Badge>}
                              {msg.replies?.length > 0 && (
                                <span className="flex items-center gap-1">
                                  <MessageCircle className="w-3 h-3" />
                                  {msg.replies.length + 1} messages
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Inbox className="w-8 h-8 mx-auto mb-4 text-swave-text-muted opacity-50" />
                  <p className="text-swave-text-muted">No messages yet</p>
                  <p className="text-sm text-swave-text-muted mt-1">Client support requests will appear here</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
      
      {/* WhatsApp Panel */}
      {currentSubTab === 'whatsapp' && WhatsAppPanel && <WhatsAppPanel />}
      
      {/* Templates Section */}
      {currentSubTab === 'templates' && (
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader className="flex flex-row items-center justify-between border-b border-swave-border">
            <div>
              <CardTitle className="text-lg font-outfit">Message Templates</CardTitle>
              <CardDescription>Quick responses for common questions</CardDescription>
            </div>
            <Button size="sm" className="bg-swave-primary" onClick={() => setShowTemplateModal(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Template
            </Button>
          </CardHeader>
          <CardContent className="p-4">
            {templates.length > 0 ? (
              <div className="grid gap-3">
                {templates.map((template) => (
                  <div key={template.id} className="p-4 rounded-lg bg-swave-bg border border-swave-border">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-medium">{template.name}</h4>
                        <p className="text-sm text-swave-text-muted mt-1">{template.content.substring(0, 100)}...</p>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="ghost" onClick={() => setEditingTemplate(template)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button size="sm" variant="ghost" className="text-red-400" onClick={async () => {
                          try {
                            const token = localStorage.getItem('swave_token');
                            await axios.delete(`${API_URL}/admin/templates/${template.id}`, {
                              headers: { Authorization: `Bearer ${token}` }
                            });
                            setTemplates(templates.filter(t => t.id !== template.id));
                          } catch (err) {
                            console.error('Delete template error:', err);
                          }
                        }}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Copy className="w-8 h-8 mx-auto mb-4 text-swave-text-muted opacity-50" />
                <p className="text-swave-text-muted">No templates yet</p>
                <Button className="mt-4 bg-swave-primary" onClick={() => setShowTemplateModal(true)}>
                  Create Your First Template
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};
