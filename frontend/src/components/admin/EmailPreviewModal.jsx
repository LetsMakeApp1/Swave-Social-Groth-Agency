// Email Preview Modal Component for Admin Settings
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mail, Send, Eye, Clock, AlertCircle, CheckCircle2, CreditCard, FileText, Smartphone, Loader2 } from 'lucide-react';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Input } from '../ui/input';
import { toast } from 'sonner';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

// Sample data for preview
const sampleClient = {
  name: 'John Smith',
  business_name: 'Smith Digital Marketing',
  email: 'john@smithdigital.com',
};

const sampleInvoice = {
  id: 'INV-2025-001',
  amount: 250,
  description: 'Growth Plan - January 2025',
  due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  created_at: new Date().toISOString(),
};

// Email templates
const emailTemplates = {
  invoice_created: {
    subject: 'New Invoice from SWAVE - {invoice_id}',
    preheader: 'Your invoice for {description} is ready',
  },
  payment_reminder: {
    subject: 'Payment Reminder - Invoice {invoice_id} Due Soon',
    preheader: 'Your payment of EC${amount} is due in {days_until_due} days',
  },
  payment_due_today: {
    subject: 'Payment Due Today - Invoice {invoice_id}',
    preheader: 'Your payment of EC${amount} is due today',
  },
  payment_overdue: {
    subject: 'Overdue Notice - Invoice {invoice_id}',
    preheader: 'Your payment of EC${amount} is now overdue',
  },
  payment_received: {
    subject: 'Payment Received - Thank You!',
    preheader: 'We have received your payment of EC${amount}',
  },
  content_ready: {
    subject: 'New Content Ready for Review',
    preheader: 'Your {platform} content is ready for approval',
  },
  content_approved: {
    subject: 'Content Approved - Scheduled for Posting',
    preheader: 'Your {platform} content has been approved and scheduled',
  },
};

export function EmailPreviewModal({ isOpen, onClose, type, businessInfo, settings }) {
  const [deviceView, setDeviceView] = useState('desktop'); // 'desktop' or 'mobile'
  const [testEmail, setTestEmail] = useState('');
  const [sendingTest, setSendingTest] = useState(false);
  const [showEmailInput, setShowEmailInput] = useState(false);
  
  const handleSendTestEmail = async () => {
    if (!testEmail || !testEmail.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }
    
    setSendingTest(true);
    try {
      const response = await axios.post(`${API_URL}/admin/send-test-email`, {
        email_type: type,
        recipient_email: testEmail
      });
      
      if (response.data?.status === 'sent') {
        toast.success('Test email sent!', {
          description: `Check ${testEmail} for the test email`,
          duration: 5000
        });
        setShowEmailInput(false);
        setTestEmail('');
      }
    } catch (error) {
      console.error('Failed to send test email:', error);
      toast.error('Failed to send test email', {
        description: error.response?.data?.detail || 'Please try again'
      });
    } finally {
      setSendingTest(false);
    }
  };
  
  if (!isOpen) return null;
  
  const template = emailTemplates[type] || emailTemplates.invoice_created;
  const businessName = businessInfo?.business_name || 'SWAVE';
  const businessLogo = businessInfo?.logo_url || 'https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg';
  const primaryColor = businessInfo?.primary_color || '#FF6B6B';
  const accentColor = businessInfo?.accent_color || '#E91E63';
  
  // Replace placeholders in subject
  const subject = template.subject
    .replace('{invoice_id}', sampleInvoice.id)
    .replace('{description}', sampleInvoice.description)
    .replace('{amount}', sampleInvoice.amount)
    .replace('{days_until_due}', '3')
    .replace('{platform}', 'Instagram');
  
  // Get appropriate email content based on type
  const renderEmailContent = () => {
    switch (type) {
      case 'invoice_created':
        return (
          <>
            <p style={{ margin: '0 0 16px', color: '#374151', lineHeight: '1.6' }}>
              Hi {sampleClient.name},
            </p>
            <p style={{ margin: '0 0 16px', color: '#374151', lineHeight: '1.6' }}>
              A new invoice has been created for your account. Here are the details:
            </p>
            
            {/* Invoice Details Card */}
            <div style={{ background: '#F9FAFB', borderRadius: '12px', padding: '20px', margin: '24px 0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                <span style={{ color: '#6B7280', fontSize: '14px' }}>Invoice Number</span>
                <span style={{ fontWeight: '600', color: '#111827' }}>{sampleInvoice.id}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                <span style={{ color: '#6B7280', fontSize: '14px' }}>Description</span>
                <span style={{ fontWeight: '600', color: '#111827' }}>{sampleInvoice.description}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                <span style={{ color: '#6B7280', fontSize: '14px' }}>Due Date</span>
                <span style={{ fontWeight: '600', color: '#111827' }}>{new Date(sampleInvoice.due_date).toLocaleDateString()}</span>
              </div>
              <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: '12px', marginTop: '12px', display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontWeight: '600', color: '#111827' }}>Amount Due</span>
                <span style={{ fontWeight: '700', fontSize: '20px', color: primaryColor }}>EC${sampleInvoice.amount}</span>
              </div>
            </div>
            
            {settings?.include_payment_link !== false && (
              <div style={{ textAlign: 'center', margin: '24px 0' }}>
                <a href="#" style={{ 
                  display: 'inline-block', 
                  background: `linear-gradient(135deg, ${primaryColor}, ${accentColor})`,
                  color: 'white', 
                  padding: '14px 32px', 
                  borderRadius: '8px', 
                  textDecoration: 'none',
                  fontWeight: '600',
                  fontSize: '16px'
                }}>
                  Pay Now
                </a>
              </div>
            )}
          </>
        );
        
      case 'payment_reminder':
        return (
          <>
            <p style={{ margin: '0 0 16px', color: '#374151', lineHeight: '1.6' }}>
              Hi {sampleClient.name},
            </p>
            <p style={{ margin: '0 0 16px', color: '#374151', lineHeight: '1.6' }}>
              This is a friendly reminder that your invoice <strong>{sampleInvoice.id}</strong> is due in <strong>3 days</strong>.
            </p>
            
            {/* Reminder Card */}
            <div style={{ background: '#FEF3C7', borderRadius: '12px', padding: '20px', margin: '24px 0', border: '1px solid #FCD34D' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                <div style={{ width: '40px', height: '40px', background: '#F59E0B', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ color: 'white', fontSize: '20px' }}>⏰</span>
                </div>
                <div>
                  <p style={{ margin: 0, fontWeight: '600', color: '#92400E' }}>Payment Due Soon</p>
                  <p style={{ margin: 0, fontSize: '14px', color: '#A16207' }}>Due: {new Date(sampleInvoice.due_date).toLocaleDateString()}</p>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '12px', borderTop: '1px solid #FCD34D' }}>
                <span style={{ color: '#92400E' }}>Amount Due</span>
                <span style={{ fontWeight: '700', fontSize: '18px', color: '#92400E' }}>EC${sampleInvoice.amount}</span>
              </div>
            </div>
            
            {settings?.include_payment_link !== false && (
              <div style={{ textAlign: 'center', margin: '24px 0' }}>
                <a href="#" style={{ 
                  display: 'inline-block', 
                  background: `linear-gradient(135deg, ${primaryColor}, ${accentColor})`,
                  color: 'white', 
                  padding: '14px 32px', 
                  borderRadius: '8px', 
                  textDecoration: 'none',
                  fontWeight: '600',
                  fontSize: '16px'
                }}>
                  Pay Now
                </a>
              </div>
            )}
          </>
        );
        
      case 'payment_overdue':
        return (
          <>
            <p style={{ margin: '0 0 16px', color: '#374151', lineHeight: '1.6' }}>
              Hi {sampleClient.name},
            </p>
            <p style={{ margin: '0 0 16px', color: '#374151', lineHeight: '1.6' }}>
              Your invoice <strong>{sampleInvoice.id}</strong> is now <strong style={{ color: '#DC2626' }}>overdue</strong>. Please make your payment as soon as possible to avoid any service interruptions.
            </p>
            
            {/* Overdue Card */}
            <div style={{ background: '#FEE2E2', borderRadius: '12px', padding: '20px', margin: '24px 0', border: '1px solid #FCA5A5' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                <div style={{ width: '40px', height: '40px', background: '#DC2626', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ color: 'white', fontSize: '20px' }}>!</span>
                </div>
                <div>
                  <p style={{ margin: 0, fontWeight: '600', color: '#991B1B' }}>Payment Overdue</p>
                  <p style={{ margin: 0, fontSize: '14px', color: '#B91C1C' }}>Was due: {new Date(sampleInvoice.due_date).toLocaleDateString()}</p>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '12px', borderTop: '1px solid #FCA5A5' }}>
                <span style={{ color: '#991B1B' }}>Amount Overdue</span>
                <span style={{ fontWeight: '700', fontSize: '18px', color: '#DC2626' }}>EC${sampleInvoice.amount}</span>
              </div>
            </div>
            
            {settings?.include_payment_link !== false && (
              <div style={{ textAlign: 'center', margin: '24px 0' }}>
                <a href="#" style={{ 
                  display: 'inline-block', 
                  background: '#DC2626',
                  color: 'white', 
                  padding: '14px 32px', 
                  borderRadius: '8px', 
                  textDecoration: 'none',
                  fontWeight: '600',
                  fontSize: '16px'
                }}>
                  Pay Now - Overdue
                </a>
              </div>
            )}
          </>
        );
        
      case 'payment_received':
        return (
          <>
            <p style={{ margin: '0 0 16px', color: '#374151', lineHeight: '1.6' }}>
              Hi {sampleClient.name},
            </p>
            <p style={{ margin: '0 0 16px', color: '#374151', lineHeight: '1.6' }}>
              Thank you for your payment! We have successfully received your payment of <strong>EC${sampleInvoice.amount}</strong>.
            </p>
            
            {/* Success Card */}
            <div style={{ background: '#D1FAE5', borderRadius: '12px', padding: '20px', margin: '24px 0', border: '1px solid #6EE7B7' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                <div style={{ width: '40px', height: '40px', background: '#10B981', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ color: 'white', fontSize: '20px' }}>✓</span>
                </div>
                <div>
                  <p style={{ margin: 0, fontWeight: '600', color: '#065F46' }}>Payment Successful</p>
                  <p style={{ margin: 0, fontSize: '14px', color: '#047857' }}>Invoice: {sampleInvoice.id}</p>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '12px', borderTop: '1px solid #6EE7B7' }}>
                <span style={{ color: '#065F46' }}>Amount Paid</span>
                <span style={{ fontWeight: '700', fontSize: '18px', color: '#10B981' }}>EC${sampleInvoice.amount}</span>
              </div>
            </div>
            
            <p style={{ margin: '0 0 16px', color: '#374151', lineHeight: '1.6' }}>
              A receipt has been attached to this email for your records.
            </p>
          </>
        );
        
      case 'content_ready':
        return (
          <>
            <p style={{ margin: '0 0 16px', color: '#374151', lineHeight: '1.6' }}>
              Hi {sampleClient.name},
            </p>
            <p style={{ margin: '0 0 16px', color: '#374151', lineHeight: '1.6' }}>
              Great news! Your new Instagram content is ready for review. Please take a moment to review and approve it so we can get it scheduled.
            </p>
            
            {/* Content Preview Card */}
            <div style={{ background: '#F9FAFB', borderRadius: '12px', padding: '20px', margin: '24px 0', border: '1px solid #E5E7EB' }}>
              <div style={{ display: 'flex', gap: '16px' }}>
                <div style={{ width: '80px', height: '80px', background: '#E5E7EB', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontSize: '32px' }}>📸</span>
                </div>
                <div>
                  <p style={{ margin: '0 0 4px', fontWeight: '600', color: '#111827' }}>Instagram Post</p>
                  <p style={{ margin: '0 0 8px', fontSize: '14px', color: '#6B7280' }}>Carousel • 3 images</p>
                  <span style={{ background: '#FEF3C7', color: '#92400E', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '500' }}>
                    Pending Review
                  </span>
                </div>
              </div>
            </div>
            
            <div style={{ textAlign: 'center', margin: '24px 0' }}>
              <a href="#" style={{ 
                display: 'inline-block', 
                background: `linear-gradient(135deg, ${primaryColor}, ${accentColor})`,
                color: 'white', 
                padding: '14px 32px', 
                borderRadius: '8px', 
                textDecoration: 'none',
                fontWeight: '600',
                fontSize: '16px'
              }}>
                Review Content
              </a>
            </div>
          </>
        );
        
      case 'content_approved':
        return (
          <>
            <p style={{ margin: '0 0 16px', color: '#374151', lineHeight: '1.6' }}>
              Hi {sampleClient.name},
            </p>
            <p style={{ margin: '0 0 16px', color: '#374151', lineHeight: '1.6' }}>
              Your content has been approved and is now scheduled for posting. Here are the details:
            </p>
            
            {/* Approved Content Card */}
            <div style={{ background: '#D1FAE5', borderRadius: '12px', padding: '20px', margin: '24px 0', border: '1px solid #6EE7B7' }}>
              <div style={{ display: 'flex', gap: '16px' }}>
                <div style={{ width: '80px', height: '80px', background: '#10B981', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontSize: '32px', color: 'white' }}>✓</span>
                </div>
                <div>
                  <p style={{ margin: '0 0 4px', fontWeight: '600', color: '#065F46' }}>Instagram Post</p>
                  <p style={{ margin: '0 0 8px', fontSize: '14px', color: '#047857' }}>Carousel • 3 images</p>
                  <span style={{ background: '#10B981', color: 'white', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '500' }}>
                    Approved & Scheduled
                  </span>
                </div>
              </div>
              <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #6EE7B7' }}>
                <p style={{ margin: 0, fontSize: '14px', color: '#065F46' }}>
                  <strong>Scheduled for:</strong> Tomorrow at 10:00 AM
                </p>
              </div>
            </div>
            
            <p style={{ margin: '0 0 16px', color: '#374151', lineHeight: '1.6' }}>
              We'll notify you once the content goes live. Thank you for your trust in our services!
            </p>
          </>
        );
        
      default:
        return null;
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
        data-testid="email-preview-modal"
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-swave-surface rounded-2xl border border-swave-border max-w-4xl w-full max-h-[90vh] overflow-hidden shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-swave-border bg-swave-bg">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-swave-secondary/10 flex items-center justify-center">
                <Mail className="w-5 h-5 text-swave-secondary" />
              </div>
              <div>
                <h3 className="font-outfit font-semibold">Email Preview</h3>
                <p className="text-xs text-swave-text-muted">{subject}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {/* Device Toggle */}
              <div className="flex items-center gap-1 p-1 bg-swave-surface rounded-lg border border-swave-border">
                <button
                  onClick={() => setDeviceView('desktop')}
                  className={`p-2 rounded ${deviceView === 'desktop' ? 'bg-swave-primary text-white' : 'text-swave-text-muted hover:text-swave-text'}`}
                  data-testid="preview-desktop-btn"
                >
                  <Eye className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setDeviceView('mobile')}
                  className={`p-2 rounded ${deviceView === 'mobile' ? 'bg-swave-primary text-white' : 'text-swave-text-muted hover:text-swave-text'}`}
                  data-testid="preview-mobile-btn"
                >
                  <Smartphone className="w-4 h-4" />
                </button>
              </div>
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
          
          {/* Email Preview */}
          <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)] bg-gray-100">
            <div 
              className={`mx-auto bg-white rounded-lg shadow-lg overflow-hidden transition-all ${
                deviceView === 'mobile' ? 'max-w-[375px]' : 'max-w-[600px]'
              }`}
              data-testid="email-preview-content"
            >
              {/* Email Header */}
              <div style={{ 
                background: `linear-gradient(135deg, ${primaryColor}, ${accentColor})`, 
                padding: deviceView === 'mobile' ? '24px 16px' : '32px', 
                textAlign: 'center' 
              }}>
                <img 
                  src={businessLogo} 
                  alt={businessName}
                  style={{ 
                    width: deviceView === 'mobile' ? '60px' : '80px', 
                    height: deviceView === 'mobile' ? '60px' : '80px', 
                    borderRadius: '50%', 
                    marginBottom: '16px',
                    border: '3px solid rgba(255,255,255,0.3)'
                  }}
                />
                <h1 style={{ 
                  margin: 0, 
                  color: 'white', 
                  fontSize: deviceView === 'mobile' ? '20px' : '24px',
                  fontWeight: '700'
                }}>
                  {businessName}
                </h1>
              </div>
              
              {/* Email Body */}
              <div style={{ padding: deviceView === 'mobile' ? '24px 16px' : '32px' }}>
                {renderEmailContent()}
                
                {/* Footer */}
                <div style={{ 
                  borderTop: '1px solid #E5E7EB', 
                  marginTop: '32px', 
                  paddingTop: '24px',
                  textAlign: 'center'
                }}>
                  <p style={{ margin: '0 0 8px', color: '#9CA3AF', fontSize: '12px' }}>
                    This email was sent by {businessName}
                  </p>
                  <p style={{ margin: '0 0 16px', color: '#9CA3AF', fontSize: '12px' }}>
                    {businessInfo?.business_address || '123 Business Street, City, Country'}
                  </p>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '16px' }}>
                    <a href="#" style={{ color: '#6B7280', fontSize: '12px', textDecoration: 'none' }}>Unsubscribe</a>
                    <a href="#" style={{ color: '#6B7280', fontSize: '12px', textDecoration: 'none' }}>Privacy Policy</a>
                    <a href="#" style={{ color: '#6B7280', fontSize: '12px', textDecoration: 'none' }}>Contact Us</a>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Footer Actions */}
          <div className="p-4 border-t border-swave-border bg-swave-bg">
            {showEmailInput ? (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="flex-1">
                  <Input
                    type="email"
                    placeholder="Enter your email address"
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    className="bg-swave-surface border-swave-border"
                    data-testid="test-email-input"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Button 
                    variant="outline" 
                    onClick={() => { setShowEmailInput(false); setTestEmail(''); }}
                    className="border-swave-border"
                  >
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleSendTestEmail}
                    disabled={sendingTest || !testEmail}
                    className="bg-swave-secondary hover:bg-swave-secondary-glow"
                    data-testid="confirm-send-test-btn"
                  >
                    {sendingTest ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4 mr-2" />
                        Send
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-swave-text-muted">
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                  <span>Preview reflects current settings</span>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" onClick={onClose} className="border-swave-border">
                    Close
                  </Button>
                  <Button 
                    onClick={() => setShowEmailInput(true)}
                    className="bg-swave-secondary hover:bg-swave-secondary-glow"
                    data-testid="send-test-email-btn"
                  >
                    <Send className="w-4 h-4 mr-2" />
                    Send Test Email
                  </Button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export default EmailPreviewModal;
