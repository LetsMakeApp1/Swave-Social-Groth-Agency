import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, CreditCard, Globe, DollarSign, Eye, Edit, Trash2, Send, X, 
  Download, Printer, FileText, Building2, Mail, Phone, Calendar,
  CheckCircle2, Clock, AlertCircle, Sparkles
} from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { DatePicker } from '../ui/date-picker';
import { toast } from 'sonner';
import AppLogo from '../AppLogo';

// SWAVE Logo

// Service catalog with rates
const SERVICE_CATALOG = [
  { id: 'starter_monthly', name: 'Starter Plan - Monthly', category: 'Subscription', rate: 150, description: '8-12 posts/month, 2 platforms' },
  { id: 'growth_monthly', name: 'Growth Plan - Monthly', category: 'Subscription', rate: 250, description: '15-30 posts/month, 3 platforms' },
  { id: 'scale_monthly', name: 'Scale Plan - Monthly', category: 'Subscription', rate: 400, description: '30+ posts/month, unlimited platforms' },
  { id: 'onboarding_starter', name: 'Onboarding Fee - Starter', category: 'Setup', rate: 100, description: 'Account setup & strategy session' },
  { id: 'onboarding_growth', name: 'Onboarding Fee - Growth', category: 'Setup', rate: 150, description: 'Full onboarding with brand kit' },
  { id: 'onboarding_scale', name: 'Onboarding Fee - Scale', category: 'Setup', rate: 200, description: 'Premium onboarding with training' },
  { id: 'build_deposit', name: 'Build Deposit', category: 'Setup', rate: 200, description: 'First month content creation deposit' },
  { id: 'extra_post', name: 'Additional Post', category: 'Add-on', rate: 15, description: 'Single additional content post' },
  { id: 'extra_platform', name: 'Extra Platform', category: 'Add-on', rate: 50, description: 'Additional social platform/month' },
  { id: 'video_content', name: 'Video Content Package', category: 'Add-on', rate: 100, description: '4 video posts/month' },
  { id: 'story_package', name: 'Stories Package', category: 'Add-on', rate: 75, description: 'Daily story content' },
  { id: 'ad_campaign', name: 'Ad Campaign Setup', category: 'Campaign', rate: 150, description: 'Paid ad campaign setup' },
  { id: 'ad_management', name: 'Ad Management - Monthly', category: 'Campaign', rate: 100, description: 'Monthly ad optimization' },
  { id: 'photography', name: 'Photo Shoot Session', category: 'Content', rate: 250, description: 'On-location photo session' },
  { id: 'brand_refresh', name: 'Brand Refresh Package', category: 'Content', rate: 300, description: 'Logo, colors, templates update' },
  { id: 'rush_delivery', name: 'Rush Delivery Fee', category: 'Other', rate: 50, description: '24-48 hour turnaround' },
  { id: 'consultation', name: 'Strategy Consultation', category: 'Other', rate: 75, description: '1-hour strategy session' },
  { id: 'custom', name: 'Custom Service', category: 'Other', rate: 0, description: 'Custom service or adjustment' },
];

// Status configuration for invoices
const statusConfig = {
  paid: { bg: 'bg-green-500/10', text: 'text-green-500', label: 'Paid', icon: CheckCircle2 },
  pending: { bg: 'bg-yellow-500/10', text: 'text-yellow-500', label: 'Pending', icon: Clock },
  overdue: { bg: 'bg-red-500/10', text: 'text-red-500', label: 'Overdue', icon: AlertCircle },
  sent: { bg: 'bg-blue-500/10', text: 'text-blue-500', label: 'Sent', icon: Send },
  cancelled: { bg: 'bg-gray-500/10', text: 'text-gray-400', label: 'Cancelled', icon: X },
  draft: { bg: 'bg-purple-500/10', text: 'text-purple-400', label: 'Draft', icon: FileText },
};

const RECURRING_TYPES = ['monthly', 'subscription', 'recurring'];
const PACKAGE_CONTRACT_DEFAULTS = { starter: 3, growth: 6, scale: 12 };

const isRecurringType = (type) => RECURRING_TYPES.includes(type);

const formatContractPeriod = (invoice) => {
  if (!invoice?.contract_start_date || !invoice?.contract_end_date) return 'No contract period';
  return `${new Date(invoice.contract_start_date).toLocaleDateString()} → ${new Date(invoice.contract_end_date).toLocaleDateString()}`;
};

const contractWarningClasses = {
  expired: 'bg-red-500/10 text-red-300 border-red-500/20',
  warning: 'bg-amber-500/10 text-amber-300 border-amber-500/20',
  info: 'bg-blue-500/10 text-blue-300 border-blue-500/20',
};

const addMonthsToDate = (startDate, months) => {
  if (!startDate || !months) return '';
  const start = new Date(`${startDate}T00:00:00`);
  if (Number.isNaN(start.getTime())) return '';
  const end = new Date(start);
  end.setMonth(end.getMonth() + Number(months));
  end.setDate(end.getDate() - 1);
  return end.toISOString().split('T')[0];
};

const getMonthsBetweenDates = (startDate, endDate) => {
  if (!startDate || !endDate) return '';
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return '';
  const inclusiveEnd = new Date(end);
  inclusiveEnd.setDate(inclusiveEnd.getDate() + 1);
  let months = (inclusiveEnd.getFullYear() - start.getFullYear()) * 12 + (inclusiveEnd.getMonth() - start.getMonth());
  if (inclusiveEnd.getDate() > start.getDate()) months += 1;
  return Math.max(months, 1);
};

// Invoice Line Item Component with Custom Service Support
const InvoiceLineItem = ({ item, index, onUpdate, onRemove, isEditable = true }) => {
  const selectedService = SERVICE_CATALOG.find(s => s.id === item.service_id);
  const isCustom = item.service_id === 'custom' || item.is_custom;
  
  return (
    <div className="flex flex-col gap-3 p-3 bg-swave-bg rounded-lg border border-swave-border/50">
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Service Selection or Custom Toggle */}
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <Label className="text-xs text-swave-text-muted">Service</Label>
            <button 
              type="button"
              onClick={() => onUpdate(index, { 
                ...item, 
                is_custom: !isCustom, 
                service_id: !isCustom ? 'custom' : '',
                description: !isCustom ? item.description : '',
                rate: !isCustom ? item.rate : 0
              })}
              className={`text-[10px] px-2 py-0.5 rounded-full transition-colors ${
                isCustom 
                  ? 'bg-purple-500/20 text-purple-400' 
                  : 'bg-swave-bg border border-swave-border text-swave-text-muted hover:border-swave-primary'
              }`}
              disabled={!isEditable}
            >
              {isCustom ? '✓ Custom' : 'Custom Entry'}
            </button>
          </div>
          
          {isCustom ? (
            <Input
              value={item.custom_name || ''}
              onChange={(e) => onUpdate(index, { 
                ...item, 
                custom_name: e.target.value,
                description: e.target.value
              })}
              placeholder="Enter custom service name..."
              className="bg-swave-surface border-swave-border"
              disabled={!isEditable}
            />
          ) : (
            <Select 
              value={item.service_id} 
              onValueChange={(value) => {
                const service = SERVICE_CATALOG.find(s => s.id === value);
                onUpdate(index, { 
                  service_id: value, 
                  description: service?.name || '',
                  rate: service?.rate || 0,
                  quantity: item.quantity || 1,
                  is_custom: value === 'custom',
                  custom_name: ''
                });
              }}
              disabled={!isEditable}
            >
              <SelectTrigger className="bg-swave-surface border-swave-border">
                <SelectValue placeholder="Select service..." />
              </SelectTrigger>
              <SelectContent>
                {['Subscription', 'Setup', 'Add-on', 'Campaign', 'Content', 'Other'].map(category => (
                  <div key={category}>
                    <div className="px-2 py-1.5 text-xs font-semibold text-swave-text-muted bg-swave-bg">{category}</div>
                    {SERVICE_CATALOG.filter(s => s.category === category).map(service => (
                      <SelectItem key={service.id} value={service.id}>
                        <div className="flex justify-between items-center w-full">
                          <span>{service.name}</span>
                          <span className="text-swave-text-muted ml-2">EC${service.rate}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </div>
                ))}
              </SelectContent>
            </Select>
          )}
          {!isCustom && selectedService && (
            <p className="text-xs text-swave-text-muted mt-1">{selectedService.description}</p>
          )}
        </div>
        
        {/* Quantity, Rate, Amount */}
        <div className="flex items-end gap-2">
          <div className="w-16">
            <Label className="text-xs text-swave-text-muted">Qty</Label>
            <Input
              type="number"
              min="1"
              value={item.quantity || 1}
              onChange={(e) => onUpdate(index, { ...item, quantity: parseInt(e.target.value) || 1 })}
              className="bg-swave-surface border-swave-border text-center"
              disabled={!isEditable}
            />
          </div>
          <div className="w-28">
            <Label className="text-xs text-swave-text-muted">Rate (EC$)</Label>
            <Input
              type="number"
              step="0.01"
              value={item.rate || 0}
              onChange={(e) => onUpdate(index, { ...item, rate: parseFloat(e.target.value) || 0 })}
              className="bg-swave-surface border-swave-border"
              disabled={!isEditable}
              placeholder="0.00"
            />
          </div>
          <div className="w-24">
            <Label className="text-xs text-swave-text-muted">Amount</Label>
            <div className="h-9 flex items-center justify-end px-3 bg-swave-surface/50 rounded-md border border-swave-border/50 font-semibold">
              EC${((item.quantity || 1) * (item.rate || 0)).toFixed(2)}
            </div>
          </div>
          {isEditable && (
            <Button variant="ghost" size="sm" onClick={() => onRemove(index)} className="text-red-500 hover:text-red-400">
              <Trash2 className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
      
      {/* Custom Description Field for Custom Services */}
      {isCustom && (
        <div>
          <Label className="text-xs text-swave-text-muted">Description (optional)</Label>
          <Input
            value={item.custom_description || ''}
            onChange={(e) => onUpdate(index, { ...item, custom_description: e.target.value })}
            placeholder="Add details about this service..."
            className="bg-swave-surface border-swave-border mt-1"
            disabled={!isEditable}
          />
        </div>
      )}
    </div>
  );
};

// Professional Invoice View Modal (PDF-style)
const InvoiceViewModal = ({ invoice, client, onClose, onEdit }) => {
  if (!invoice) return null;
  
  const status = statusConfig[invoice.status] || statusConfig.pending;
  const StatusIcon = status.icon;
  const subtotal = invoice.items?.reduce((sum, item) => sum + ((item.quantity || 1) * (item.rate || 0)), 0) || invoice.amount || 0;
  const tax = 0; // Can be made configurable
  const total = subtotal + tax;
  
  const handlePrint = () => {
    window.print();
  };
  
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white text-gray-900 rounded-xl max-w-3xl w-full my-8 shadow-2xl print:shadow-none print:rounded-none"
        onClick={(e) => e.stopPropagation()}
        data-testid="invoice-view-modal"
      >
        {/* Action Bar (hidden on print) */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 print:hidden">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handlePrint} className="border-gray-300 text-gray-700">
              <Printer className="w-4 h-4 mr-2" />
              Print
            </Button>
            <Button variant="outline" size="sm" className="border-gray-300 text-gray-700">
              <Download className="w-4 h-4 mr-2" />
              Download PDF
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onEdit} className="border-gray-300 text-gray-700">
              <Edit className="w-4 h-4 mr-2" />
              Edit
            </Button>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>
        
        {/* Invoice Content */}
        <div className="p-8 print:p-12">
          {/* Header */}
          <div className="flex justify-between items-start mb-8">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-pink-500 rounded-xl flex items-center justify-center shadow-lg">
                <AppLogo className="w-10 h-10 object-contain rounded" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-500 bg-clip-text text-transparent">SWAVE</h1>
                <p className="text-sm text-gray-500">Growth Operating System</p>
              </div>
            </div>
            <div className="text-right">
              <h2 className="text-3xl font-bold text-gray-900">INVOICE</h2>
              <p className="text-lg font-semibold text-purple-600">{invoice.invoice_number}</p>
            </div>
          </div>
          
          {/* Status Badge */}
          <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full mb-6 ${
            invoice.status === 'paid' ? 'bg-green-100 text-green-700' :
            invoice.status === 'overdue' ? 'bg-red-100 text-red-700' :
            invoice.status === 'sent' ? 'bg-blue-100 text-blue-700' :
            'bg-yellow-100 text-yellow-700'
          }`}>
            <StatusIcon className="w-4 h-4" />
            <span className="font-semibold text-sm">{status.label}</span>
          </div>
          
          {/* Bill To / Invoice Details */}
          <div className="grid md:grid-cols-2 gap-8 mb-8">
            <div>
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Bill To</h3>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="font-semibold text-lg text-gray-900">{invoice.client_name || client?.business_name || 'Client'}</p>
                {client?.email && (
                  <p className="text-sm text-gray-600 flex items-center gap-2 mt-1">
                    <Mail className="w-4 h-4" />
                    {client.email}
                  </p>
                )}
                {client?.phone && (
                  <p className="text-sm text-gray-600 flex items-center gap-2 mt-1">
                    <Phone className="w-4 h-4" />
                    {client.phone}
                  </p>
                )}
              </div>
            </div>
            <div>
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Invoice Details</h3>
              <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Issue Date</span>
                  <span className="font-medium">{new Date(invoice.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Due Date</span>
                  <span className={`font-medium ${invoice.status === 'overdue' ? 'text-red-600' : ''}`}>
                    {new Date(invoice.due_date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                  </span>
                </div>
                {invoice.paid_at && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Paid On</span>
                    <span className="font-medium text-green-600">
                      {new Date(invoice.paid_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {invoice.is_recurring_contract && (
            <div className="mb-8">
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Recurring Contract</h3>
              <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Contract Period</span>
                  <span className="font-medium text-right">{formatContractPeriod(invoice)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Duration</span>
                  <span className="font-medium">{invoice.contract_duration_months || invoice.contract_default_months || '—'} months</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Default Source</span>
                  <span className="font-medium capitalize">{(invoice.contract_default_source || 'package_default').replace('_', ' ')}</span>
                </div>
                {invoice.contract_warning && (
                  <div className={`rounded-lg border px-3 py-2 text-sm ${contractWarningClasses[invoice.contract_warning_variant] || contractWarningClasses.info}`} data-testid="invoice-contract-warning">
                    {invoice.contract_warning}
                  </div>
                )}
              </div>
            </div>
          )}
          
          {/* Line Items Table */}
          <div className="mb-8">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Services</h3>
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-purple-50 to-pink-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Description</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase w-20">Qty</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase w-28">Rate</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase w-28">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {invoice.items && invoice.items.length > 0 ? (
                    invoice.items.map((item, i) => {
                      const service = SERVICE_CATALOG.find(s => s.id === item.service_id);
                      return (
                        <tr key={i} className="hover:bg-gray-50">
                          <td className="px-4 py-3">
                            <p className="font-medium text-gray-900">{service?.name || item.description || 'Service'}</p>
                            {service?.description && (
                              <p className="text-xs text-gray-500">{service.description}</p>
                            )}
                          </td>
                          <td className="px-4 py-3 text-center text-gray-700">{item.quantity || 1}</td>
                          <td className="px-4 py-3 text-right text-gray-700">EC${(item.rate || 0).toFixed(2)}</td>
                          <td className="px-4 py-3 text-right font-semibold text-gray-900">
                            EC${((item.quantity || 1) * (item.rate || 0)).toFixed(2)}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{invoice.description || 'Service'}</p>
                        <p className="text-xs text-gray-500">{invoice.type || 'Monthly'}</p>
                      </td>
                      <td className="px-4 py-3 text-center text-gray-700">1</td>
                      <td className="px-4 py-3 text-right text-gray-700">EC${invoice.amount?.toFixed(2)}</td>
                      <td className="px-4 py-3 text-right font-semibold text-gray-900">EC${invoice.amount?.toFixed(2)}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          
          {/* Totals */}
          <div className="flex justify-end mb-8">
            <div className="w-72">
              <div className="flex justify-between py-2 text-gray-600">
                <span>Subtotal</span>
                <span className="font-medium">EC${(invoice.subtotal || subtotal).toFixed(2)}</span>
              </div>
              {invoice.discount_amount > 0 && (
                <div className="flex justify-between py-2 text-green-600 border-b border-gray-200">
                  <span>
                    Discount
                    {invoice.discount_percent > 0 && <span className="text-xs ml-1">({invoice.discount_percent}%)</span>}
                  </span>
                  <span className="font-medium">-EC${invoice.discount_amount.toFixed(2)}</span>
                </div>
              )}
              {invoice.discount_reason && (
                <div className="text-xs text-gray-500 italic pb-2 border-b border-gray-200">
                  {invoice.discount_reason}
                </div>
              )}
              {tax > 0 && (
                <div className="flex justify-between py-2 text-gray-600 border-b border-gray-200">
                  <span>Tax</span>
                  <span className="font-medium">EC${tax.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between py-3 text-lg">
                <span className="font-bold text-gray-900">Total</span>
                <span className="font-bold text-purple-600">EC${invoice.amount?.toFixed(2) || total.toFixed(2)}</span>
              </div>
              {invoice.status !== 'paid' && (
                <div className="flex justify-between py-2 bg-purple-50 rounded-lg px-3 mt-2">
                  <span className="font-semibold text-purple-700">Amount Due</span>
                  <span className="font-bold text-purple-700">EC${invoice.amount?.toFixed(2) || total.toFixed(2)}</span>
                </div>
              )}
            </div>
          </div>
          
          {/* Notes */}
          {invoice.notes && (
            <div className="mb-8">
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Notes</h3>
              <p className="text-gray-600 bg-gray-50 rounded-lg p-4">{invoice.notes}</p>
            </div>
          )}
          
          {/* Footer */}
          <div className="border-t border-gray-200 pt-6 text-center">
            <p className="text-sm text-gray-500 mb-2">Thank you for your business!</p>
            <div className="flex justify-center items-center gap-4 text-xs text-gray-400">
              <span className="flex items-center gap-1">
                <Globe className="w-3 h-3" />
                swaveservices.com
              </span>
              <span className="flex items-center gap-1">
                <Mail className="w-3 h-3" />
                hello@swaveservices.com
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-2">Payment accepted via Stripe & PayPal</p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

// Create Invoice Modal
const CreateInvoiceModal = ({ clients, onClose, onSave }) => {
  const [selectedClientId, setSelectedClientId] = useState('');
  const [items, setItems] = useState([{ service_id: '', quantity: 1, rate: 0, description: '' }]);
  const [invoiceType, setInvoiceType] = useState('monthly');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const today = new Date().toISOString().split('T')[0];
  const [contractStartDate, setContractStartDate] = useState(today);
  const [contractDurationMonths, setContractDurationMonths] = useState(3);
  const [contractEndDate, setContractEndDate] = useState(addMonthsToDate(today, 3));
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({ client: false, items: false });
  
  const selectedClient = clients.find(c => c.id === selectedClientId);
  const subtotal = items.reduce((sum, item) => sum + ((item.quantity || 1) * (item.rate || 0)), 0);
  const packageDefaultMonths = PACKAGE_CONTRACT_DEFAULTS[selectedClient?.tier] || 6;

  const handleContractStartChange = (date) => {
    const nextStart = date ? date.toISOString().split('T')[0] : '';
    setContractStartDate(nextStart);
    if (contractDurationMonths) setContractEndDate(addMonthsToDate(nextStart, contractDurationMonths));
  };

  const handleDurationChange = (value) => {
    const months = parseInt(value, 10) || '';
    setContractDurationMonths(months);
    if (contractStartDate && months) setContractEndDate(addMonthsToDate(contractStartDate, months));
  };

  const handleEndDateChange = (date) => {
    const nextEnd = date ? date.toISOString().split('T')[0] : '';
    setContractEndDate(nextEnd);
    if (contractStartDate && nextEnd) setContractDurationMonths(getMonthsBetweenDates(contractStartDate, nextEnd));
  };
  
  const addItem = () => {
    setItems([...items, { service_id: '', quantity: 1, rate: 0, description: '' }]);
  };
  
  const updateItem = (index, updatedItem) => {
    const newItems = [...items];
    newItems[index] = updatedItem;
    setItems(newItems);
    // Clear items error when user makes changes
    if (errors.items) setErrors(e => ({ ...e, items: false }));
  };
  
  const removeItem = (index) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };
  
  const validateForm = () => {
    const validItems = items.filter(item => 
      (item.service_id || item.is_custom) && item.rate > 0
    );
    
    const newErrors = {
      client: !selectedClientId,
      items: validItems.length === 0
    };
    
    setErrors(newErrors);
    
    if (newErrors.client || newErrors.items) {
      const missing = [];
      if (newErrors.client) missing.push('Client');
      if (newErrors.items) missing.push('at least one service with a rate');
      toast.error(`Please fill required fields: ${missing.join(', ')}`);
      return false;
    }
    
    return true;
  };
  
  const handleSave = async () => {
    if (!validateForm()) return;
    
    const validItems = items.filter(item => 
      (item.service_id || item.is_custom) && item.rate > 0
    );
    
    setSaving(true);
    try {
      await onSave({
        client_id: selectedClientId,
        type: invoiceType,
        items: validItems.map(item => ({
          ...item,
          description: item.is_custom 
            ? (item.custom_name || 'Custom Service')
            : (SERVICE_CATALOG.find(s => s.id === item.service_id)?.name || item.description)
        })),
        amount: subtotal,
        due_date: dueDate || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        notes,
        contract_start_date: isRecurringType(invoiceType) ? contractStartDate : '',
        contract_duration_months: isRecurringType(invoiceType) ? contractDurationMonths : '',
        contract_end_date: isRecurringType(invoiceType) ? contractEndDate : '',
        description: validItems.map(i => 
          i.is_custom 
            ? (i.custom_name || 'Custom Service')
            : (SERVICE_CATALOG.find(s => s.id === i.service_id)?.name || i.description)
        ).filter(Boolean).join(', ')
      });
      onClose();
    } catch (error) {
      console.error('Failed to create invoice:', error);
      toast.error('Failed to create invoice. Please try again.');
    } finally {
      setSaving(false);
    }
  };
  
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        className="bg-swave-surface border border-swave-border rounded-2xl max-w-4xl w-full my-8 shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 bg-swave-surface border-b border-swave-border px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="font-outfit text-xl font-bold">Create Invoice</h2>
              <p className="text-sm text-swave-text-muted">Add services and generate invoice</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-5 h-5" />
          </Button>
        </div>
        
        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Client Selection */}
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <Label className="text-sm font-medium">Client *</Label>
              <Select 
                value={selectedClientId} 
                onValueChange={(value) => {
                  setSelectedClientId(value);
                  const client = clients.find(c => c.id === value);
                  const defaultMonths = PACKAGE_CONTRACT_DEFAULTS[client?.tier] || 6;
                  if (isRecurringType(invoiceType)) {
                    setContractDurationMonths(defaultMonths);
                    setContractEndDate(addMonthsToDate(contractStartDate, defaultMonths));
                  }
                  if (errors.client) setErrors(e => ({ ...e, client: false }));
                }}
              >
                <SelectTrigger 
                  className={`bg-swave-bg mt-1 ${
                    errors.client 
                      ? 'border-red-500 ring-1 ring-red-500' 
                      : 'border-swave-border'
                  }`}
                  data-testid="invoice-client-select"
                >
                  <SelectValue placeholder="Select a client..." />
                </SelectTrigger>
                <SelectContent>
                  {clients.map(client => (
                    <SelectItem key={client.id} value={client.id}>
                      <div className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-swave-text-muted" />
                        {client.business_name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.client && (
                <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  Please select a client
                </p>
              )}
              {selectedClient && !errors.client && (
                <p className="text-xs text-swave-text-muted mt-1">{selectedClient.email}</p>
              )}
            </div>
            <div>
              <Label className="text-sm font-medium">Invoice Type</Label>
              <Select value={invoiceType} onValueChange={(value) => {
                setInvoiceType(value);
                if (isRecurringType(value)) {
                  setContractDurationMonths(packageDefaultMonths);
                  setContractEndDate(addMonthsToDate(contractStartDate, packageDefaultMonths));
                }
              }}>
                <SelectTrigger className="bg-swave-bg mt-1 border-swave-border" data-testid="invoice-type-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="subscription">Subscription</SelectItem>
                  <SelectItem value="recurring">Recurring Contract</SelectItem>
                  <SelectItem value="setup">Setup Fee</SelectItem>
                  <SelectItem value="addon">Add-on</SelectItem>
                  <SelectItem value="custom">Custom</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-sm font-medium">Due Date</Label>
              <div className="mt-1">
                <DatePicker
                  date={dueDate ? new Date(dueDate) : undefined}
                  onDateChange={(date) => setDueDate(date ? date.toISOString().split('T')[0] : '')}
                  placeholder="Select due date (default: 14 days)"
                  minDate={new Date()}
                />
              </div>
            </div>
          </div>

          {isRecurringType(invoiceType) && (
            <div className="rounded-2xl border border-swave-border bg-swave-bg/70 p-4 space-y-4" data-testid="invoice-contract-settings">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <Label className="text-sm font-medium">Contract Duration</Label>
                  <p className="text-xs text-swave-text-muted mt-1">Prefilled from the client package, with full admin override.</p>
                </div>
                <span className="text-xs px-2 py-1 rounded-full bg-swave-surface border border-swave-border text-swave-text-muted" data-testid="invoice-contract-default-badge">
                  {selectedClient?.tier ? `${selectedClient.tier} default: ${packageDefaultMonths} months` : 'Default: 6 months'}
                </span>
              </div>
              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <Label className="text-sm font-medium">Contract Start Date</Label>
                  <div className="mt-1">
                    <DatePicker date={contractStartDate ? new Date(contractStartDate) : undefined} onDateChange={handleContractStartChange} placeholder="Select contract start" />
                  </div>
                </div>
                <div>
                  <Label className="text-sm font-medium">Duration (Months)</Label>
                  <Input type="number" min="1" value={contractDurationMonths} onChange={(e) => handleDurationChange(e.target.value)} className="bg-swave-surface border-swave-border mt-1" data-testid="invoice-contract-duration-months" />
                </div>
                <div>
                  <Label className="text-sm font-medium">Contract End Date</Label>
                  <div className="mt-1">
                    <DatePicker date={contractEndDate ? new Date(contractEndDate) : undefined} onDateChange={handleEndDateChange} placeholder="Select contract end" />
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs text-amber-200" data-testid="invoice-contract-warning-note">
                SWAVE will continue generating recurring invoices after contract expiry, but expired contracts will be flagged clearly in billing history.
              </div>
            </div>
          )}
          
          {/* Line Items */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <Label className="text-sm font-medium">Services & Items *</Label>
              <Button variant="outline" size="sm" onClick={addItem} className="border-swave-border">
                <Plus className="w-4 h-4 mr-1" />
                Add Item
              </Button>
            </div>
            {errors.items && (
              <div className="mb-3 p-3 bg-red-500/10 border border-red-500/30 rounded-lg flex items-center gap-2 text-red-400 text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>Please add at least one service with a valid rate (greater than $0)</span>
              </div>
            )}
            <div className="space-y-3">
              {items.map((item, index) => (
                <InvoiceLineItem
                  key={index}
                  item={item}
                  index={index}
                  onUpdate={updateItem}
                  onRemove={removeItem}
                />
              ))}
            </div>
          </div>
          
          {/* Totals */}
          <div className="flex justify-end">
            <div className="w-72 bg-swave-bg rounded-lg p-4">
              <div className="flex justify-between py-2 text-swave-text-muted">
                <span>Subtotal</span>
                <span className="font-medium text-swave-text">EC${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-3 border-t border-swave-border text-lg">
                <span className="font-bold">Total</span>
                <span className="font-bold text-swave-primary">EC${subtotal.toFixed(2)}</span>
              </div>
            </div>
          </div>
          
          {/* Notes */}
          <div>
            <Label className="text-sm font-medium">Notes (Optional)</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add any additional notes for the client..."
              className="bg-swave-bg border-swave-border mt-1 min-h-[80px]"
            />
          </div>
        </div>
        
        {/* Footer */}
        <div className="sticky bottom-0 bg-swave-surface border-t border-swave-border px-6 py-4 flex justify-end gap-3">
          <Button variant="outline" onClick={onClose} className="border-swave-border" data-testid="invoice-cancel-btn">
            Cancel
          </Button>
          <Button 
            onClick={handleSave}
            disabled={saving}
            className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
            data-testid="invoice-save-btn"
          >
            {saving ? (
              <>
                <Sparkles className="w-4 h-4 mr-2 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <Send className="w-4 h-4 mr-2" />
                Create & Send Invoice
              </>
            )}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export const InvoicesSection = ({
  clients,
  invoices,
  newInvoice,
  setNewInvoice,
  createInvoice,
  updateInvoiceStatus,
  deleteInvoice,
  editingInvoice,
  setEditingInvoice,
  updateInvoice,
  viewingInvoice,
  setViewingInvoice,
}) => {
  const [showCreateModal, setShowCreateModal] = useState(false);
  
  // Find client details for viewing invoice
  const viewingClient = useMemo(() => {
    if (!viewingInvoice) return null;
    return clients.find(c => c.id === viewingInvoice.client_id);
  }, [viewingInvoice, clients]);
  
  const handleCreateInvoice = async (invoiceData) => {
    setNewInvoice(invoiceData);
    await createInvoice(invoiceData);
  };
  
  return (
    <div className="space-y-6">
      {/* Create Invoice Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <CreateInvoiceModal
            clients={clients}
            onClose={() => setShowCreateModal(false)}
            onSave={handleCreateInvoice}
          />
        )}
      </AnimatePresence>
      
      {/* View Invoice Modal */}
      <AnimatePresence>
        {viewingInvoice && (
          <InvoiceViewModal
            invoice={viewingInvoice}
            client={viewingClient}
            onClose={() => setViewingInvoice(null)}
            onEdit={() => {
              setEditingInvoice(viewingInvoice);
              setViewingInvoice(null);
            }}
          />
        )}
      </AnimatePresence>
      
      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5 text-green-500" />
              </div>
              <div>
                <p className="text-2xl font-bold text-green-500">
                  {invoices.filter(i => i.status === 'paid').length}
                </p>
                <p className="text-xs text-swave-text-muted">Paid</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-yellow-500/10 flex items-center justify-center">
                <Clock className="w-5 h-5 text-yellow-500" />
              </div>
              <div>
                <p className="text-2xl font-bold text-yellow-500">
                  {invoices.filter(i => i.status === 'pending').length}
                </p>
                <p className="text-xs text-swave-text-muted">Pending</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-red-500/10 flex items-center justify-center">
                <AlertCircle className="w-5 h-5 text-red-500" />
              </div>
              <div>
                <p className="text-2xl font-bold text-red-500">
                  {invoices.filter(i => i.status === 'overdue').length}
                </p>
                <p className="text-xs text-swave-text-muted">Overdue</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-purple-500" />
              </div>
              <div>
                <p className="text-2xl font-bold text-purple-500">
                  EC${invoices.filter(i => i.status === 'pending' || i.status === 'overdue').reduce((sum, i) => sum + (i.amount || 0), 0).toFixed(0)}
                </p>
                <p className="text-xs text-swave-text-muted">Outstanding</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Create Invoice Button */}
      <Card className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border-purple-500/30">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                <FileText className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-outfit font-semibold text-lg">Create New Invoice</h3>
                <p className="text-sm text-swave-text-muted">Add multiple services with custom rates</p>
              </div>
            </div>
            <Button 
              onClick={() => setShowCreateModal(true)}
              className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
              data-testid="create-invoice-btn"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Invoice
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Payment Methods Info */}
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader>
          <CardTitle className="font-outfit text-base">Payment Methods</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="p-4 bg-swave-bg rounded-lg flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <CreditCard className="w-5 h-5 text-blue-500" />
              </div>
              <div>
                <p className="font-medium text-sm">Stripe</p>
                <p className="text-xs text-green-500">Connected</p>
              </div>
            </div>
            <div className="p-4 bg-swave-bg rounded-lg flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-600/10 flex items-center justify-center">
                <Globe className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="font-medium text-sm">PayPal</p>
                <p className="text-xs text-green-500">Connected</p>
              </div>
            </div>
            <div className="p-4 bg-swave-bg rounded-lg flex items-center gap-3 opacity-50">
              <div className="w-10 h-10 rounded-lg bg-gray-500/10 flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-gray-500" />
              </div>
              <div>
                <p className="font-medium text-sm">Bank Transfer</p>
                <p className="text-xs text-swave-text-muted">Coming soon</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Invoice History */}
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader>
          <CardTitle className="font-outfit text-base">Recent Invoices</CardTitle>
        </CardHeader>
        <CardContent>
          {invoices.length > 0 ? (
            <div className="space-y-3">
              {invoices.map((invoice) => {
                const status = statusConfig[invoice.status] || statusConfig.pending;
                const StatusIcon = status.icon;
                return (
                  <div 
                    key={invoice.id} 
                    className="p-4 bg-swave-bg rounded-lg hover:bg-swave-surface-highlight transition-colors cursor-pointer group" 
                    data-testid={`invoice-${invoice.id}`}
                    onClick={() => setViewingInvoice(invoice)}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-lg ${status.bg} flex items-center justify-center`}>
                          <StatusIcon className={`w-5 h-5 ${status.text}`} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-semibold">{invoice.invoice_number}</p>
                            <span className={`text-xs px-2 py-0.5 rounded ${status.bg} ${status.text}`}>
                              {status.label}
                            </span>
                            {invoice.is_recurring_contract && (
                              <span className="text-[10px] px-2 py-0.5 rounded border border-swave-border text-swave-text-muted">
                                Contract · {invoice.contract_duration_months || invoice.contract_default_months || '—'}m
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-swave-text-muted">{invoice.client_name}</p>
                          <p className="text-xs text-swave-text-muted">
                            {invoice.description} • Due: {new Date(invoice.due_date).toLocaleDateString()}
                          </p>
                          {invoice.is_recurring_contract && (
                            <p className="text-[11px] text-swave-text-muted mt-1">{formatContractPeriod(invoice)}</p>
                          )}
                          {invoice.contract_warning && (
                            <p className={`mt-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] ${contractWarningClasses[invoice.contract_warning_variant] || contractWarningClasses.info}`}>
                              <AlertCircle className="w-3 h-3" />
                              {invoice.contract_warning}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-lg">EC${invoice.amount}</p>
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Select onValueChange={(status) => {
                            event.stopPropagation();
                            updateInvoiceStatus(invoice.id, status);
                          }}>
                            <SelectTrigger className="w-28 h-8 bg-swave-surface border-swave-border text-xs" onClick={(e) => e.stopPropagation()}>
                              <SelectValue placeholder="Update" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">Pending</SelectItem>
                              <SelectItem value="sent">Sent</SelectItem>
                              <SelectItem value="paid">Mark Paid</SelectItem>
                              <SelectItem value="overdue">Overdue</SelectItem>
                              <SelectItem value="cancelled">Cancel</SelectItem>
                            </SelectContent>
                          </Select>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={(e) => {
                              e.stopPropagation();
                              setViewingInvoice(invoice);
                            }} 
                            data-testid={`view-invoice-${invoice.id}`}
                          >
                            <Eye className="w-4 h-4 text-swave-primary" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingInvoice(invoice);
                            }} 
                            data-testid={`edit-invoice-${invoice.id}`}
                          >
                            <Edit className="w-4 h-4 text-blue-500" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteInvoice(invoice.id);
                            }} 
                            data-testid={`delete-invoice-${invoice.id}`}
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-purple-500/10 flex items-center justify-center">
                <FileText className="w-8 h-8 text-purple-500" />
              </div>
              <p className="text-lg font-medium mb-1">No invoices yet</p>
              <p className="text-swave-text-muted text-sm mb-4">Create your first invoice to get started</p>
              <Button 
                onClick={() => setShowCreateModal(true)}
                className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Invoice
              </Button>
            </div>
          )}

          {/* Edit Invoice Modal */}
          {editingInvoice && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50" onClick={() => setEditingInvoice(null)}>
              <div className="bg-swave-surface border border-swave-border rounded-xl p-6 w-full max-w-lg m-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                <h3 className="font-outfit font-semibold text-lg mb-4">Edit Invoice</h3>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs">Invoice Number</Label>
                      <Input 
                        value={editingInvoice.invoice_number}
                        disabled
                        className="bg-swave-bg border-swave-border mt-1 opacity-50"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Status</Label>
                      <Select 
                        value={editingInvoice.status}
                        onValueChange={(v) => setEditingInvoice({...editingInvoice, status: v})}
                      >
                        <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="draft">Draft</SelectItem>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="sent">Sent</SelectItem>
                          <SelectItem value="paid">Paid</SelectItem>
                          <SelectItem value="overdue">Overdue</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs">Subtotal (EC$)</Label>
                      <Input 
                        type="number"
                        value={editingInvoice.subtotal || editingInvoice.amount}
                        onChange={(e) => {
                          const subtotal = parseFloat(e.target.value) || 0;
                          const discount = editingInvoice.discount_amount || 0;
                          setEditingInvoice({
                            ...editingInvoice, 
                            subtotal: subtotal,
                            amount: subtotal - discount
                          });
                        }}
                        className="bg-swave-bg border-swave-border mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Final Amount (EC$)</Label>
                      <Input 
                        type="number"
                        value={editingInvoice.amount}
                        disabled
                        className="bg-swave-bg border-swave-border mt-1 opacity-70 font-semibold text-green-400"
                      />
                    </div>
                  </div>
                  
                  {/* Discount Section */}
                  <div className="p-3 bg-swave-bg rounded-lg border border-swave-border/50">
                    <Label className="text-xs font-semibold text-yellow-500 mb-2 block">💰 Apply Discount</Label>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-xs">Discount Amount (EC$)</Label>
                        <Input 
                          type="number"
                          min="0"
                          value={editingInvoice.discount_amount || ''}
                          onChange={(e) => {
                            const discount = parseFloat(e.target.value) || 0;
                            const subtotal = editingInvoice.subtotal || editingInvoice.amount || 0;
                            const percent = subtotal > 0 ? Math.round((discount / subtotal) * 100 * 10) / 10 : 0;
                            setEditingInvoice({
                              ...editingInvoice, 
                              discount_amount: discount,
                              discount_percent: percent,
                              amount: subtotal - discount
                            });
                          }}
                          placeholder="0.00"
                          className="bg-swave-surface border-swave-border mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Discount %</Label>
                        <Input 
                          type="number"
                          min="0"
                          max="100"
                          value={editingInvoice.discount_percent || ''}
                          onChange={(e) => {
                            const percent = parseFloat(e.target.value) || 0;
                            const subtotal = editingInvoice.subtotal || editingInvoice.amount || 0;
                            const discount = Math.round((subtotal * percent / 100) * 100) / 100;
                            setEditingInvoice({
                              ...editingInvoice, 
                              discount_percent: percent,
                              discount_amount: discount,
                              amount: subtotal - discount
                            });
                          }}
                          placeholder="0%"
                          className="bg-swave-surface border-swave-border mt-1"
                        />
                      </div>
                    </div>
                    <div className="mt-2">
                      <Label className="text-xs">Discount Reason (optional)</Label>
                      <Input 
                        value={editingInvoice.discount_reason || ''}
                        onChange={(e) => setEditingInvoice({...editingInvoice, discount_reason: e.target.value})}
                        placeholder="e.g., Loyalty discount, Early payment, Promo code"
                        className="bg-swave-surface border-swave-border mt-1"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <Label className="text-xs">Description</Label>
                    <Input 
                      value={editingInvoice.description}
                      onChange={(e) => setEditingInvoice({...editingInvoice, description: e.target.value})}
                      className="bg-swave-bg border-swave-border mt-1"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs">Type</Label>
                      <Select 
                        value={editingInvoice.type}
                        onValueChange={(v) => setEditingInvoice({...editingInvoice, type: v})}
                      >
                        <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="setup">Setup Fee</SelectItem>
                          <SelectItem value="monthly">Monthly Plan</SelectItem>
                          <SelectItem value="addon">Add-on</SelectItem>
                          <SelectItem value="custom">Custom</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">Due Date</Label>
                      <div className="mt-1">
                        <DatePicker
                          date={editingInvoice.due_date ? new Date(editingInvoice.due_date) : undefined}
                          onDateChange={(date) => setEditingInvoice({...editingInvoice, due_date: date ? date.toISOString().split('T')[0] : ''})}
                          placeholder="Select due date"
                        />
                      </div>
                    </div>
                  </div>
                  {isRecurringType(editingInvoice.type) && (
                    <div className="rounded-xl border border-swave-border bg-swave-bg p-4 space-y-3" data-testid="edit-invoice-contract-settings">
                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <Label className="text-xs font-semibold text-swave-text-muted">Contract Duration</Label>
                        <span className="text-[10px] px-2 py-1 rounded-full bg-swave-surface border border-swave-border text-swave-text-muted">
                          Default: {editingInvoice.contract_default_months || PACKAGE_CONTRACT_DEFAULTS[editingInvoice.client_tier] || 6} months
                        </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                          <Label className="text-xs">Contract Start</Label>
                          <div className="mt-1">
                            <DatePicker
                              date={editingInvoice.contract_start_date ? new Date(editingInvoice.contract_start_date) : undefined}
                              onDateChange={(date) => {
                                const contractStartDate = date ? date.toISOString().split('T')[0] : '';
                                setEditingInvoice({
                                  ...editingInvoice,
                                  contract_start_date: contractStartDate,
                                  contract_end_date: addMonthsToDate(contractStartDate, editingInvoice.contract_duration_months || editingInvoice.contract_default_months || 6)
                                });
                              }}
                              placeholder="Select contract start"
                            />
                          </div>
                        </div>
                        <div>
                          <Label className="text-xs">Duration (Months)</Label>
                          <Input
                            type="number"
                            min="1"
                            value={editingInvoice.contract_duration_months || ''}
                            onChange={(e) => {
                              const months = parseInt(e.target.value, 10) || '';
                              setEditingInvoice({
                                ...editingInvoice,
                                contract_duration_months: months,
                                contract_end_date: addMonthsToDate(editingInvoice.contract_start_date, months)
                              });
                            }}
                            className="bg-swave-surface border-swave-border mt-1"
                          />
                        </div>
                        <div>
                          <Label className="text-xs">Contract End</Label>
                          <div className="mt-1">
                            <DatePicker
                              date={editingInvoice.contract_end_date ? new Date(editingInvoice.contract_end_date) : undefined}
                              onDateChange={(date) => {
                                const contractEndDate = date ? date.toISOString().split('T')[0] : '';
                                setEditingInvoice({
                                  ...editingInvoice,
                                  contract_end_date: contractEndDate,
                                  contract_duration_months: getMonthsBetweenDates(editingInvoice.contract_start_date, contractEndDate)
                                });
                              }}
                              placeholder="Select contract end"
                            />
                          </div>
                        </div>
                      </div>
                      {editingInvoice.contract_warning && (
                        <div className={`rounded-lg border px-3 py-2 text-xs ${contractWarningClasses[editingInvoice.contract_warning_variant] || contractWarningClasses.info}`}>
                          {editingInvoice.contract_warning}
                        </div>
                      )}
                    </div>
                  )}
                  <div>
                    <Label className="text-xs">Notes (internal)</Label>
                    <Textarea 
                      value={editingInvoice.notes || ''}
                      onChange={(e) => setEditingInvoice({...editingInvoice, notes: e.target.value})}
                      placeholder="Internal notes about this invoice..."
                      className="bg-swave-bg border-swave-border mt-1"
                      rows={2}
                    />
                  </div>
                  <div className="flex gap-2 pt-2">
                    <Button onClick={updateInvoice} className="flex-1 bg-swave-primary hover:bg-swave-primary-glow">
                      Save Changes
                    </Button>
                    <Button variant="outline" onClick={() => setEditingInvoice(null)} className="border-swave-border">
                      Cancel
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
