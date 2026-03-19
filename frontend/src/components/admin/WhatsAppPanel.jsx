import { useState, useEffect } from 'react';
import { 
  MessageCircle, Settings, Loader2, Send, Bell, RefreshCw, 
  CheckCircle2, XCircle, Clock, X 
} from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Badge } from '../ui/badge';
import { toast } from 'sonner';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export const WhatsAppPanel = () => {
  const [whatsappStatus, setWhatsappStatus] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sendForm, setSendForm] = useState({ phone: '', message: '', template: '' });
  const [sending, setSending] = useState(false);
  const [clients, setClients] = useState([]);
  const [selectedClient, setSelectedClient] = useState('');
  const [notificationType, setNotificationType] = useState('welcome');

  useEffect(() => {
    loadWhatsAppData();
  }, []);

  const loadWhatsAppData = async () => {
    try {
      setLoading(true);
      const [statusRes, templatesRes, logsRes, clientsRes] = await Promise.all([
        axios.get(`${API_URL}/whatsapp/status`),
        axios.get(`${API_URL}/whatsapp/templates`),
        axios.get(`${API_URL}/whatsapp/logs?limit=20`),
        axios.get(`${API_URL}/admin/clients`)
      ]);
      
      setWhatsappStatus(statusRes.data);
      setTemplates(templatesRes.data.templates || []);
      setLogs(logsRes.data.logs || []);
      setClients(clientsRes.data.clients || []);
    } catch (error) {
      console.error('Failed to load WhatsApp data:', error);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!sendForm.phone || !sendForm.message) {
      toast.error('Please enter phone number and message');
      return;
    }
    
    setSending(true);
    try {
      const res = await axios.post(`${API_URL}/whatsapp/send`, {
        to_phone: sendForm.phone,
        message: sendForm.message
      });
      
      if (res.data.success) {
        const via = res.data.channel === 'sms' ? 'SMS' : 'WhatsApp';
        toast.success(`Message sent via ${via}!`);
        setSendForm({ phone: '', message: '', template: '' });
        loadWhatsAppData();
      } else if (res.data.mocked) {
        toast.info('Message logged (Twilio not configured)');
        setSendForm({ phone: '', message: '', template: '' });
      } else {
        toast.error(res.data.error || 'Failed to send message');
      }
    } catch (error) {
      const msg = error.response?.data?.detail || error.response?.data?.error || 'Failed to send message';
      toast.error(msg);
    } finally {
      setSending(false);
    }
  };

  const sendNotification = async () => {
    if (!selectedClient) {
      toast.error('Please select a client');
      return;
    }
    
    setSending(true);
    try {
      const res = await axios.post(`${API_URL}/whatsapp/notify`, {
        client_id: selectedClient,
        notification_type: notificationType
      });
      
      if (res.data.success) {
        const via = res.data.channel === 'sms' ? 'SMS' : 'WhatsApp';
        toast.success(`Notification sent via ${via}!`);
        setSelectedClient('');
        loadWhatsAppData();
      } else if (res.data.mocked) {
        toast.info('Notification logged (Twilio not configured)');
      } else {
        toast.error(res.data.error || 'Failed to send notification');
      }
    } catch (error) {
      const msg = error.response?.data?.detail || error.response?.data?.error || 'Failed to send notification';
      toast.error(msg);
    } finally {
      setSending(false);
    }
  };

  const applyTemplate = (templateName) => {
    const template = templates.find(t => t.name === templateName);
    if (template) {
      setSendForm(prev => ({ ...prev, template: templateName, message: template.preview }));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-swave-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Status Banner */}
      <Card className={`border ${whatsappStatus?.configured ? 'bg-green-500/5 border-green-500/20' : 'bg-yellow-500/5 border-yellow-500/20'}`}>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${whatsappStatus?.configured ? 'bg-green-500/20' : 'bg-yellow-500/20'}`}>
                <MessageCircle className={`w-5 h-5 ${whatsappStatus?.configured ? 'text-green-500' : 'text-yellow-500'}`} />
              </div>
              <div>
                <p className={`font-medium ${whatsappStatus?.configured ? 'text-green-500' : 'text-yellow-500'}`}>
                  {whatsappStatus?.configured ? 'WhatsApp Connected' : 'WhatsApp Not Configured'}
                </p>
                <p className="text-sm text-swave-text-muted">
                  {whatsappStatus?.configured 
                    ? `Using ${whatsappStatus.whatsapp_number}` 
                    : 'Add Twilio credentials to activate'}
                </p>
              </div>
            </div>
            {!whatsappStatus?.configured && (
              <Badge variant="outline" className="border-yellow-500/50 text-yellow-500">
                Messages will be logged only
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Send Message Form */}
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader>
            <CardTitle className="font-outfit text-base flex items-center gap-2">
              <Send className="w-4 h-4 text-swave-primary" />
              Send Message
            </CardTitle>
            <CardDescription>Send a direct WhatsApp message</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Phone Number</Label>
              <Input
                value={sendForm.phone}
                onChange={(e) => setSendForm(prev => ({ ...prev, phone: e.target.value }))}
                placeholder="+1758XXXXXXX"
                className="input-swave mt-1"
              />
              <p className="text-xs text-swave-text-muted mt-1">Include country code (St. Lucia: +1758)</p>
            </div>
            
            <div>
              <Label>Template (Optional)</Label>
              <Select value={sendForm.template} onValueChange={applyTemplate}>
                <SelectTrigger className="input-swave mt-1">
                  <SelectValue placeholder="Select a template..." />
                </SelectTrigger>
                <SelectContent>
                  {templates.map((t) => (
                    <SelectItem key={t.name} value={t.name}>
                      {t.name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>Message</Label>
              <Textarea
                value={sendForm.message}
                onChange={(e) => setSendForm(prev => ({ ...prev, message: e.target.value }))}
                placeholder="Type your message..."
                className="input-swave mt-1 min-h-[120px]"
              />
            </div>
            
            <Button 
              onClick={sendMessage}
              disabled={sending || !sendForm.phone || !sendForm.message}
              className="w-full bg-green-600 hover:bg-green-700"
            >
              {sending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
              Send WhatsApp Message
            </Button>
          </CardContent>
        </Card>

        {/* Send Notification to Client */}
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader>
            <CardTitle className="font-outfit text-base flex items-center gap-2">
              <Bell className="w-4 h-4 text-swave-secondary" />
              Send Client Notification
            </CardTitle>
            <CardDescription>Send templated notification to a client</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Select Client</Label>
              <Select value={selectedClient} onValueChange={setSelectedClient}>
                <SelectTrigger className="input-swave mt-1">
                  <SelectValue placeholder="Choose a client..." />
                </SelectTrigger>
                <SelectContent>
                  {clients.filter(c => c.phone).map((client) => (
                    <SelectItem key={client.id} value={client.id}>
                      {client.business_name || client.email} ({client.phone})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {clients.filter(c => c.phone).length === 0 && (
                <p className="text-xs text-yellow-500 mt-1">No clients with phone numbers found</p>
              )}
            </div>
            
            <div>
              <Label>Notification Type</Label>
              <Select value={notificationType} onValueChange={setNotificationType}>
                <SelectTrigger className="input-swave mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="welcome">Welcome Message</SelectItem>
                  <SelectItem value="booking_confirmation">Booking Confirmation</SelectItem>
                  <SelectItem value="payment_reminder">Payment Reminder</SelectItem>
                  <SelectItem value="content_approval">Content Ready for Approval</SelectItem>
                  <SelectItem value="system_live">System is Live</SelectItem>
                  <SelectItem value="monthly_report">Monthly Report</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <Button 
              onClick={sendNotification}
              disabled={sending || !selectedClient}
              className="w-full bg-swave-secondary hover:bg-swave-secondary/90"
            >
              {sending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Bell className="w-4 h-4 mr-2" />}
              Send Notification
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Message Templates */}
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader>
          <CardTitle className="font-outfit text-base">Available Templates</CardTitle>
          <CardDescription>{templates.length} pre-built message templates</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
            {templates.map((template) => (
              <div 
                key={template.name}
                className="p-3 rounded-lg bg-swave-bg border border-swave-border hover:border-swave-primary/50 transition-colors cursor-pointer"
                onClick={() => applyTemplate(template.name)}
              >
                <div className="flex items-center gap-2 mb-2">
                  <MessageCircle className="w-4 h-4 text-green-500" />
                  <span className="font-medium text-sm">
                    {template.name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </span>
                </div>
                <p className="text-xs text-swave-text-muted line-clamp-2">{template.preview}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Message Logs */}
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="font-outfit text-base">Message Logs</CardTitle>
              <CardDescription>Recent WhatsApp messages</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={loadWhatsAppData} className="border-swave-border">
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {logs.length > 0 ? (
            <div className="space-y-2">
              {logs.map((log) => (
                <div 
                  key={log.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-swave-bg border border-swave-border"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      log.status === 'sent' ? 'bg-green-500/20' :
                      log.status === 'failed' ? 'bg-red-500/20' :
                      'bg-yellow-500/20'
                    }`}>
                      {log.status === 'sent' ? (
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                      ) : log.status === 'failed' ? (
                        <XCircle className="w-4 h-4 text-red-500" />
                      ) : (
                        <Clock className="w-4 h-4 text-yellow-500" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-sm">{log.to_phone}</p>
                      <p className="text-xs text-swave-text-muted line-clamp-1">{log.message}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant="outline" className={`text-xs ${
                      log.status === 'sent' ? 'border-green-500/50 text-green-500' :
                      log.status === 'failed' ? 'border-red-500/50 text-red-500' :
                      'border-yellow-500/50 text-yellow-500'
                    }`}>
                      {log.status}
                    </Badge>
                    <p className="text-xs text-swave-text-muted mt-1">
                      {new Date(log.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-swave-text-muted">
              <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No messages sent yet</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Setup / Troubleshooting Instructions */}
      {(!whatsappStatus?.configured || logs.some(l => l.status === 'failed')) && (
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader>
            <CardTitle className="font-outfit text-base flex items-center gap-2">
              <Settings className="w-4 h-4" />
              {whatsappStatus?.configured ? 'Troubleshooting' : 'Setup Instructions'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4 text-sm">
              {!whatsappStatus?.configured && (
                <div>
                  <p className="text-swave-text-muted mb-2">Add Twilio credentials to your backend <code className="bg-swave-bg px-1.5 py-0.5 rounded">.env</code>:</p>
                  <div className="bg-swave-bg p-4 rounded-lg font-mono text-xs space-y-1">
                    <p><span className="text-swave-primary">TWILIO_ACCOUNT_SID</span>=your_account_sid</p>
                    <p><span className="text-swave-primary">TWILIO_AUTH_TOKEN</span>=your_auth_token</p>
                    <p><span className="text-swave-primary">TWILIO_WHATSAPP_NUMBER</span>=whatsapp:+1XXXXXXXXXX</p>
                  </div>
                </div>
              )}
              <div>
                <p className="font-medium text-white mb-1">WhatsApp Setup</p>
                <p className="text-swave-text-muted">To send WhatsApp messages, register your number as a <a href="https://www.twilio.com/console/sms/whatsapp/senders" target="_blank" rel="noopener noreferrer" className="text-swave-primary hover:underline">WhatsApp Sender</a> in Twilio Console.</p>
              </div>
              <div>
                <p className="font-medium text-white mb-1">SMS Geo Permissions</p>
                <p className="text-swave-text-muted">To send SMS to international numbers, enable the target regions in <a href="https://www.twilio.com/console/sms/settings/geo-permissions" target="_blank" rel="noopener noreferrer" className="text-swave-primary hover:underline">Twilio Geo Permissions</a>.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default WhatsAppPanel;
