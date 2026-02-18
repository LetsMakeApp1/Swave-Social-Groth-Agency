// Support Section Component - Conversation-Based Messaging
import { useState, useEffect, useRef } from 'react';
import { MessageSquare, Send, Loader2, Clock, CheckCircle2, AlertCircle, ChevronRight, Plus, ArrowLeft, User } from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Badge } from '../ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export function SupportSection({
  supportForm,
  setSupportForm,
  handleSendSupport,
  sendingMessage
}) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [showNewMessage, setShowNewMessage] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const messagesEndRef = useRef(null);

  // Load messages on mount
  useEffect(() => {
    loadMessages();
  }, []);

  // Auto-scroll to bottom when viewing a thread
  useEffect(() => {
    if (selectedMessage && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [selectedMessage]);

  const loadMessages = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('swave_token');
      const response = await axios.get(`${API_URL}/support/messages`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(response.data.messages || []);
    } catch (err) {
      console.error('Failed to load messages:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSendReply = async () => {
    if (!replyText.trim() || !selectedMessage) return;
    
    try {
      setSendingReply(true);
      const token = localStorage.getItem('swave_token');
      await axios.post(`${API_URL}/support/messages/${selectedMessage.id}/reply`, 
        { content: replyText.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success('Reply sent!');
      setReplyText('');
      
      // Reload messages and update selected
      await loadMessages();
      // Get updated message
      const updatedMessages = await axios.get(`${API_URL}/support/messages`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const updatedMsg = updatedMessages.data.messages?.find(m => m.id === selectedMessage.id);
      if (updatedMsg) {
        setSelectedMessage(updatedMsg);
      }
    } catch (err) {
      toast.error('Failed to send reply');
      console.error('Reply error:', err);
    } finally {
      setSendingReply(false);
    }
  };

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

  const getStatusBadge = (status, hasReplies, lastReplyBy) => {
    if (lastReplyBy === 'admin') {
      return <Badge className="bg-green-500/20 text-green-400 border-green-500/30">New Reply</Badge>;
    }
    if (status === 'open') {
      return <Badge className="bg-yellow-500/20 text-yellow-500 border-yellow-500/30">Awaiting Response</Badge>;
    }
    return <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">Active</Badge>;
  };

  // Build conversation thread from original message + replies array
  const buildConversation = (msg) => {
    const thread = [{
      id: 'original',
      content: msg.message,
      sender: 'client',
      sender_name: 'You',
      created_at: msg.created_at
    }];
    
    // Add legacy admin_reply if exists and no replies array
    if (msg.admin_reply && (!msg.replies || msg.replies.length === 0)) {
      thread.push({
        id: 'legacy-reply',
        content: msg.admin_reply,
        sender: 'admin',
        sender_name: 'SWAVE Support',
        created_at: msg.replied_at
      });
    }
    
    // Add all replies from the replies array
    if (msg.replies && msg.replies.length > 0) {
      thread.push(...msg.replies.map(r => ({
        ...r,
        sender_name: r.sender === 'admin' ? 'SWAVE Support' : 'You'
      })));
    }
    
    return thread;
  };

  // Message Detail View - Conversation Thread
  if (selectedMessage) {
    const conversation = buildConversation(selectedMessage);
    
    return (
      <div className="flex flex-col h-full max-h-[calc(100vh-200px)]">
        <Button 
          variant="ghost" 
          onClick={() => { setSelectedMessage(null); loadMessages(); }}
          className="text-swave-text-muted hover:text-white self-start mb-3"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Messages
        </Button>

        <Card className="bg-swave-surface border-swave-border flex-1 flex flex-col overflow-hidden">
          <CardHeader className="border-b border-swave-border flex-shrink-0">
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="font-outfit text-lg">{selectedMessage.subject}</CardTitle>
                <CardDescription className="flex items-center gap-2 mt-1">
                  <Clock className="w-3 h-3" />
                  Started {formatDate(selectedMessage.created_at)}
                  {selectedMessage.category && (
                    <Badge variant="outline" className="ml-2 text-xs">{selectedMessage.category}</Badge>
                  )}
                </CardDescription>
              </div>
              {getStatusBadge(selectedMessage.status, selectedMessage.replies?.length > 0, selectedMessage.last_reply_by)}
            </div>
          </CardHeader>
          
          {/* Conversation Thread */}
          <CardContent className="flex-1 overflow-y-auto p-4 space-y-3">
            {conversation.map((msg, idx) => (
              <div 
                key={msg.id || idx}
                className={`flex ${msg.sender === 'client' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[80%] ${msg.sender === 'client' ? 'order-1' : 'order-2'}`}>
                  <div className={`flex items-center gap-2 mb-1 ${msg.sender === 'client' ? 'flex-row-reverse' : ''}`}>
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                      msg.sender === 'client' 
                        ? 'bg-swave-primary/20' 
                        : 'bg-swave-secondary/20'
                    }`}>
                      <span className={`text-xs font-semibold ${
                        msg.sender === 'client' ? 'text-swave-primary' : 'text-swave-secondary'
                      }`}>
                        {msg.sender === 'client' ? 'Y' : 'S'}
                      </span>
                    </div>
                    <span className="text-xs text-swave-text-muted">{msg.sender_name}</span>
                    <span className="text-xs text-swave-text-muted">{formatDate(msg.created_at)}</span>
                  </div>
                  <div className={`p-3 rounded-lg ${
                    msg.sender === 'client'
                      ? 'bg-swave-primary/10 border border-swave-primary/20'
                      : 'bg-swave-secondary/10 border border-swave-secondary/20'
                  }`}>
                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </CardContent>
          
          {/* Reply Input - Always visible */}
          <div className="border-t border-swave-border p-4 flex-shrink-0">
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
                data-testid="support-reply-input"
              />
              <Button
                onClick={handleSendReply}
                disabled={!replyText.trim() || sendingReply}
                className="bg-swave-primary hover:bg-swave-primary-glow self-end"
                data-testid="support-reply-send"
              >
                {sendingReply ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </Button>
            </div>
            <p className="text-xs text-swave-text-muted mt-2">Press Enter to send, Shift+Enter for new line</p>
          </div>
        </Card>
      </div>
    );
  }

  // New Message Form
  if (showNewMessage) {
    return (
      <div className="space-y-4">
        <Button 
          variant="ghost" 
          onClick={() => setShowNewMessage(false)}
          className="text-swave-text-muted hover:text-white"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Messages
        </Button>
        
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader>
            <CardTitle className="font-outfit text-lg">New Support Request</CardTitle>
            <CardDescription>Our team typically responds within 24 hours</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium text-swave-text-muted mb-2 block">Category</label>
              <Select 
                value={supportForm.category || 'general'} 
                onValueChange={(val) => setSupportForm({...supportForm, category: val})}
              >
                <SelectTrigger className="input-swave">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">General Question</SelectItem>
                  <SelectItem value="billing">Billing</SelectItem>
                  <SelectItem value="technical">Technical Issue</SelectItem>
                  <SelectItem value="content">Content Request</SelectItem>
                  <SelectItem value="feature">Feature Request</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <label className="text-sm font-medium text-swave-text-muted mb-2 block">Subject</label>
              <Input
                placeholder="What do you need help with?"
                value={supportForm.subject || ''}
                onChange={(e) => setSupportForm({...supportForm, subject: e.target.value})}
                className="input-swave"
                data-testid="support-subject-input"
              />
            </div>
            
            <div>
              <label className="text-sm font-medium text-swave-text-muted mb-2 block">Message</label>
              <Textarea
                placeholder="Describe your issue or question in detail..."
                value={supportForm.message || ''}
                onChange={(e) => setSupportForm({...supportForm, message: e.target.value})}
                className="input-swave min-h-[120px]"
                data-testid="support-message-input"
              />
            </div>
            
            <Button
              onClick={async () => {
                await handleSendSupport();
                setShowNewMessage(false);
                loadMessages();
              }}
              disabled={sendingMessage || !supportForm.subject || !supportForm.message}
              className="w-full bg-gradient-to-r from-swave-primary to-swave-secondary hover:opacity-90"
              data-testid="support-send-btn"
            >
              {sendingMessage ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Sending...</>
              ) : (
                <><Send className="w-4 h-4 mr-2" /> Send Message</>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Messages List View
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-outfit font-semibold">Support Messages</h2>
          <p className="text-sm text-swave-text-muted">Get help from our team</p>
        </div>
        <Button
          onClick={() => setShowNewMessage(true)}
          className="bg-gradient-to-r from-swave-primary to-swave-secondary hover:opacity-90"
          data-testid="new-support-message-btn"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Message
        </Button>
      </div>
      
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-swave-primary" />
        </div>
      ) : messages.length > 0 ? (
        <div className="space-y-3">
          {messages.map((msg) => (
            <Card 
              key={msg.id}
              className="bg-swave-surface border-swave-border hover:border-swave-primary/50 cursor-pointer transition-all"
              onClick={() => setSelectedMessage(msg)}
              data-testid={`support-message-${msg.id}`}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold truncate">{msg.subject}</h3>
                      {getStatusBadge(msg.status, msg.replies?.length > 0, msg.last_reply_by)}
                    </div>
                    <p className="text-sm text-swave-text-muted truncate mb-2">
                      {msg.last_reply_by === 'admin' 
                        ? `💬 SWAVE replied: ${msg.replies?.[msg.replies.length - 1]?.content?.substring(0, 50) || msg.admin_reply?.substring(0, 50)}...`
                        : msg.message.substring(0, 80)}...
                    </p>
                    <div className="flex items-center gap-3 text-xs text-swave-text-muted">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatDate(msg.last_reply_at || msg.created_at)}
                      </span>
                      {msg.category && (
                        <Badge variant="outline" className="text-xs">{msg.category}</Badge>
                      )}
                      {msg.replies?.length > 0 && (
                        <span className="flex items-center gap-1">
                          <MessageSquare className="w-3 h-3" />
                          {msg.replies.length + 1} messages
                        </span>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-swave-text-muted flex-shrink-0" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="py-12 text-center">
            <MessageSquare className="w-12 h-12 mx-auto mb-4 text-swave-text-muted opacity-50" />
            <h3 className="font-semibold mb-2">No messages yet</h3>
            <p className="text-sm text-swave-text-muted mb-4">Have a question? We're here to help!</p>
            <Button
              onClick={() => setShowNewMessage(true)}
              className="bg-gradient-to-r from-swave-primary to-swave-secondary hover:opacity-90"
            >
              <Plus className="w-4 h-4 mr-2" />
              Start a Conversation
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
