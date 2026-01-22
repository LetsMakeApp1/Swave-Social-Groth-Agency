// Support Section Component
import { MessageSquare, FileText, CreditCard, Target, Zap, Send, Loader2 } from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';

export function SupportSection({
  supportForm,
  setSupportForm,
  handleSendSupport,
  sendingMessage
}) {
  return (
    <div className="space-y-6">
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader>
          <CardTitle className="font-outfit flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-purple-500" />
            Contact Support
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
              />
            </div>
            <Button
              onClick={handleSendSupport}
              disabled={sendingMessage}
              className="w-full bg-swave-secondary hover:bg-swave-secondary-glow"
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
      
      {/* Quick Links */}
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader>
          <CardTitle className="font-outfit">Quick Help</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 gap-3">
            {[
              { icon: FileText, label: 'How approvals work', desc: 'Learn about content approval' },
              { icon: CreditCard, label: 'Billing questions', desc: 'Payment and invoice help' },
              { icon: Target, label: 'Understanding your plan', desc: 'Features and limits' },
              { icon: Zap, label: 'Getting started', desc: 'Tips for new clients' }
            ].map((item, i) => (
              <button
                key={i}
                className="flex items-center gap-3 p-4 bg-swave-bg rounded-xl hover:bg-swave-bg/80 transition-colors text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-swave-secondary/10 flex items-center justify-center">
                  <item.icon className="w-5 h-5 text-swave-secondary" />
                </div>
                <div>
                  <p className="font-medium text-sm">{item.label}</p>
                  <p className="text-xs text-swave-text-muted">{item.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default SupportSection;
