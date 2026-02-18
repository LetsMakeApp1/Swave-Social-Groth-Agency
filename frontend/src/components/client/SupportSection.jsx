// Support Section Component - With Message History
import { useState, useEffect } from 'react';
import { MessageSquare, Send, Loader2, Clock, CheckCircle2, AlertCircle, ChevronRight, Plus, ArrowLeft } from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Badge } from '../ui/badge';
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

  // Load messages on mount
  useEffect(() => {
    loadMessages();
  }, []);

  const loadMessages = async () => {
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.get(`${API_URL}/support/messages`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(res.data.messages || []);
    } catch (error) {
      console.error('Failed to load messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSendAndRefresh = async () => {
    await handleSendSupport();
    setShowNewMessage(false);
    setSupportForm({ subject: '', message: '', category: 'general' });
    // Reload messages after short delay
    setTimeout(loadMessages, 500);
  };

  const getStatusBadge = (status, hasReply) => {
    if (hasReply) {
      return <Badge className="bg-green-500/20 text-green-400 text-xs">Replied</Badge>;
    }
    switch (status) {
      case 'open':
        return <Badge className="bg-yellow-500/20 text-yellow-400 text-xs">Awaiting Reply</Badge>;
      case 'closed':
        return <Badge className="bg-gray-500/20 text-gray-400 text-xs">Closed</Badge>;
      default:
        return <Badge className="bg-blue-500/20 text-blue-400 text-xs">{status}</Badge>;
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

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  // Message Detail View
  if (selectedMessage) {
    return (
      <div className="space-y-4">
        <Button 
          variant="ghost" 
          onClick={() => setSelectedMessage(null)}
          className="text-swave-text-muted hover:text-white"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Messages
        </Button>

        <Card className="bg-swave-surface border-swave-border">
          <CardHeader className="border-b border-swave-border">
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="font-outfit text-lg">{selectedMessage.subject}</CardTitle>
                <CardDescription className="flex items-center gap-2 mt-1">
                  <Clock className="w-3 h-3" />
                  {formatDate(selectedMessage.created_at)}
                </CardDescription>
              </div>
              {getStatusBadge(selectedMessage.status, selectedMessage.admin_reply)}
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {/* Your Message */}
            <div className="p-4 border-b border-swave-border/50">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-full bg-swave-primary/20 flex items-center justify-center">
                  <span className="text-xs font-semibold text-swave-primary">You</span>
                </div>
                <span className="text-sm font-medium">Your Message</span>
                <span className="text-xs text-swave-text-muted">{formatDate(selectedMessage.created_at)}</span>
              </div>
              <div className="ml-10 p-3 bg-swave-bg rounded-lg">
                <p className="text-sm whitespace-pre-wrap">{selectedMessage.message}</p>
              </div>
            </div>

            {/* Admin Reply */}
            {selectedMessage.admin_reply ? (
              <div className="p-4 bg-swave-secondary/5">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-full bg-swave-secondary/20 flex items-center justify-center">
                    <span className="text-xs font-semibold text-swave-secondary">SW</span>
                  </div>
                  <span className="text-sm font-medium text-swave-secondary">SWAVE Support</span>
                  <span className="text-xs text-swave-text-muted">{formatDate(selectedMessage.replied_at)}</span>
                </div>
                <div className="ml-10 p-3 bg-swave-surface rounded-lg border border-swave-secondary/20">
                  <p className="text-sm whitespace-pre-wrap">{selectedMessage.admin_reply}</p>
                </div>
              </div>
            ) : (
              <div className="p-6 text-center">
                <AlertCircle className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
                <p className="text-sm text-swave-text-muted">Awaiting response from SWAVE support</p>
                <p className="text-xs text-swave-text-muted mt-1">We typically respond within 24 hours</p>
              </div>
            )}
          </CardContent>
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
            <CardTitle className="font-outfit flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-swave-secondary" />
              New Support Message
            </CardTitle>
            <CardDescription>We typically respond within 24 hours</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Subject</label>
                <Input
                  value={supportForm.subject}
                  onChange={(e) => setSupportForm(prev => ({ ...prev, subject: e.target.value }))}
                  placeholder="What do you need help with?"
                  className="bg-swave-bg border-swave-border"
                  data-testid="support-subject"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Message</label>
                <Textarea
                  value={supportForm.message}
                  onChange={(e) => setSupportForm(prev => ({ ...prev, message: e.target.value }))}
                  placeholder="Describe your question or issue..."
                  className="bg-swave-bg border-swave-border"
                  rows={6}
                  data-testid="support-message"
                />
              </div>
              <Button
                onClick={handleSendAndRefresh}
                disabled={sendingMessage || !supportForm.subject || !supportForm.message}
                className="w-full bg-swave-secondary hover:bg-swave-secondary-glow"
                data-testid="send-support-btn"
              >
                {sendingMessage ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Send Message
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Message List View
  return (
    <div className="space-y-4">
      {/* Header with New Message Button */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-outfit text-xl font-bold">Support Messages</h2>
          <p className="text-sm text-swave-text-muted">View your conversations with SWAVE support</p>
        </div>
        <Button 
          onClick={() => setShowNewMessage(true)}
          className="bg-swave-secondary hover:bg-swave-secondary-glow"
          data-testid="new-message-btn"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Message
        </Button>
      </div>

      {/* Messages List */}
      <Card className="bg-swave-surface border-swave-border">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-swave-primary" />
              <p className="text-sm text-swave-text-muted mt-2">Loading messages...</p>
            </div>
          ) : messages.length === 0 ? (
            <div className="p-8 text-center">
              <MessageSquare className="w-12 h-12 text-swave-text-muted mx-auto mb-3 opacity-50" />
              <p className="font-medium">No messages yet</p>
              <p className="text-sm text-swave-text-muted mt-1">Start a conversation with our support team</p>
              <Button 
                onClick={() => setShowNewMessage(true)}
                className="mt-4 bg-swave-secondary hover:bg-swave-secondary-glow"
              >
                <Plus className="w-4 h-4 mr-2" />
                Send Your First Message
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-swave-border/50">
              {messages.map((msg) => (
                <button
                  key={msg.id}
                  onClick={() => setSelectedMessage(msg)}
                  className="w-full p-4 text-left hover:bg-swave-bg/50 transition-colors flex items-center justify-between group"
                  data-testid={`message-${msg.id}`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium truncate">{msg.subject}</p>
                      {getStatusBadge(msg.status, msg.admin_reply)}
                    </div>
                    <p className="text-sm text-swave-text-muted truncate">
                      {msg.admin_reply ? (
                        <span className="text-swave-secondary">↩ SWAVE replied: {msg.admin_reply.substring(0, 60)}...</span>
                      ) : (
                        msg.message.substring(0, 80) + (msg.message.length > 80 ? '...' : '')
                      )}
                    </p>
                    <p className="text-xs text-swave-text-muted mt-1 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDate(msg.created_at)}
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-swave-text-muted group-hover:text-white transition-colors flex-shrink-0 ml-4" />
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default SupportSection;
