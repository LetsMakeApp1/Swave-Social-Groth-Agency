// Billing Section Component
import { useState } from 'react';
import { CreditCard, AlertCircle, CheckCircle2, Loader2, X, Calendar, FileText, Download, ExternalLink, Mail, Globe, Printer, Clock } from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { motion, AnimatePresence } from 'framer-motion';

// SWAVE Logo
const SWAVE_LOGO = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg";

// Service catalog for display
const SERVICE_CATALOG = {
  'starter_monthly': { name: 'Starter Plan - Monthly', description: '8-12 posts/month, 2 platforms' },
  'growth_monthly': { name: 'Growth Plan - Monthly', description: '15-30 posts/month, 3 platforms' },
  'scale_monthly': { name: 'Scale Plan - Monthly', description: '30+ posts/month, unlimited platforms' },
};

// Professional Invoice Detail Modal (PDF-style)
const InvoiceDetailModal = ({ invoice, onClose, onPay, paying }) => {
  if (!invoice) return null;
  
  const subtotal = invoice.items?.reduce((sum, item) => sum + ((item.quantity || 1) * (item.rate || 0)), 0) || invoice.amount || 0;
  const total = subtotal;
  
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
        className="bg-white text-gray-900 rounded-xl max-w-2xl w-full my-8 shadow-2xl print:shadow-none print:rounded-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Action Bar (hidden on print) */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 print:hidden">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handlePrint} className="border-gray-300 text-gray-700 hover:bg-gray-100">
              <Printer className="w-4 h-4 mr-2" />
              Print
            </Button>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X className="w-5 h-5" />
          </Button>
        </div>
        
        {/* Invoice Content */}
        <div className="p-8 print:p-12">
          {/* Header */}
          <div className="flex justify-between items-start mb-8">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-br from-purple-600 to-pink-500 rounded-xl flex items-center justify-center shadow-lg">
                <img src={SWAVE_LOGO} alt="SWAVE" className="w-8 h-8 object-contain rounded" />
              </div>
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-purple-600 to-pink-500 bg-clip-text text-transparent">SWAVE</h1>
                <p className="text-xs text-gray-500">Growth Operating System</p>
              </div>
            </div>
            <div className="text-right">
              <h2 className="text-2xl font-bold text-gray-900">INVOICE</h2>
              <p className="text-sm font-semibold text-purple-600">{invoice.invoice_number || `INV-${invoice.id?.slice(-6).toUpperCase()}`}</p>
            </div>
          </div>
          
          {/* Status Badge */}
          <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full mb-6 ${
            invoice.status === 'paid' ? 'bg-green-100 text-green-700' :
            invoice.status === 'overdue' ? 'bg-red-100 text-red-700' :
            'bg-yellow-100 text-yellow-700'
          }`}>
            {invoice.status === 'paid' ? <CheckCircle2 className="w-4 h-4" /> : 
             invoice.status === 'overdue' ? <AlertCircle className="w-4 h-4" /> : 
             <Clock className="w-4 h-4" />}
            <span className="font-semibold text-sm">
              {invoice.status === 'paid' ? 'Paid' : invoice.status === 'overdue' ? 'Overdue' : 'Pending'}
            </span>
          </div>
          
          {/* Invoice Details */}
          <div className="grid grid-cols-2 gap-6 mb-8">
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-xs font-semibold text-gray-400 uppercase mb-2">Invoice Date</p>
              <p className="font-medium text-gray-900">
                {new Date(invoice.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-xs font-semibold text-gray-400 uppercase mb-2">Due Date</p>
              <p className={`font-medium ${invoice.status === 'overdue' ? 'text-red-600' : 'text-gray-900'}`}>
                {new Date(invoice.due_date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </div>
          </div>
          
          {/* Line Items */}
          <div className="mb-8">
            <p className="text-xs font-semibold text-gray-400 uppercase mb-3">Services</p>
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-purple-50 to-pink-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Description</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase w-16">Qty</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase w-24">Rate</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase w-24">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {invoice.items && invoice.items.length > 0 ? (
                    invoice.items.map((item, i) => {
                      const service = SERVICE_CATALOG[item.service_id];
                      return (
                        <tr key={i}>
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
                        <p className="font-medium text-gray-900">{invoice.description || 'Monthly Service'}</p>
                        <p className="text-xs text-gray-500">{invoice.type || 'Subscription'}</p>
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
            <div className="w-64">
              <div className="flex justify-between py-2 text-gray-600">
                <span>Subtotal</span>
                <span className="font-medium">EC${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-3 border-t border-gray-200 text-lg">
                <span className="font-bold text-gray-900">Total</span>
                <span className="font-bold text-purple-600">EC${total.toFixed(2)}</span>
              </div>
              {invoice.status !== 'paid' && (
                <div className="flex justify-between py-2 bg-purple-50 rounded-lg px-3 mt-2">
                  <span className="font-semibold text-purple-700">Amount Due</span>
                  <span className="font-bold text-purple-700">EC${total.toFixed(2)}</span>
                </div>
              )}
            </div>
          </div>
          
          {/* Paid info */}
          {invoice.status === 'paid' && invoice.paid_at && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
              <div className="flex items-center gap-2 text-green-700">
                <CheckCircle2 className="w-5 h-5" />
                <span className="font-semibold">Payment Received</span>
              </div>
              <p className="text-sm text-green-600 mt-1">
                Paid on {new Date(invoice.paid_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                {invoice.payment_method && ` via ${invoice.payment_method}`}
              </p>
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
          </div>
        </div>
        
        {/* Payment Action (for unpaid invoices) */}
        {invoice.status !== 'paid' && (
          <div className="p-6 border-t border-gray-200 bg-gray-50 print:hidden">
            <Button
              onClick={() => onPay(invoice)}
              disabled={paying}
              className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-semibold py-3"
            >
              {paying ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4 mr-2" />
                  Pay EC${total.toFixed(2)} Now
                </>
              )}
            </Button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};
            <p className="font-outfit text-4xl font-bold text-swave-primary">EC${invoice.amount}</p>
          </div>
          
          {/* Details */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-swave-bg flex items-center justify-center">
                <FileText className="w-5 h-5 text-swave-text-muted" />
              </div>
              <div>
                <p className="text-sm text-swave-text-muted">Description</p>
                <p className="font-medium">{invoice.description || 'Monthly Service'}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-swave-bg flex items-center justify-center">
                <Calendar className="w-5 h-5 text-swave-text-muted" />
              </div>
              <div>
                <p className="text-sm text-swave-text-muted">
                  {invoice.status === 'paid' ? 'Paid On' : 'Due Date'}
                </p>
                <p className="font-medium">
                  {invoice.status === 'paid' 
                    ? new Date(invoice.paid_at || invoice.created_at).toLocaleDateString('en-US', { 
                        year: 'numeric', month: 'long', day: 'numeric' 
                      })
                    : new Date(invoice.due_date).toLocaleDateString('en-US', { 
                        year: 'numeric', month: 'long', day: 'numeric' 
                      })
                  }
                </p>
              </div>
            </div>
            
            {invoice.type && (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-swave-bg flex items-center justify-center">
                  <CreditCard className="w-5 h-5 text-swave-text-muted" />
                </div>
                <div>
                  <p className="text-sm text-swave-text-muted">Type</p>
                  <p className="font-medium capitalize">{invoice.type}</p>
                </div>
              </div>
            )}
          </div>
        </div>
        
        {/* Actions */}
        <div className="p-6 border-t border-swave-border bg-swave-bg/50">
          <div className="flex gap-3">
            {invoice.status !== 'paid' ? (
              <>
                <Button
                  variant="outline"
                  onClick={onClose}
                  className="flex-1 border-swave-border"
                >
                  Close
                </Button>
                <Button
                  onClick={() => onPay(invoice)}
                  disabled={paying}
                  className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
                  data-testid="invoice-modal-pay-btn"
                >
                  {paying ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4 mr-2" />
                      Pay EC${invoice.amount}
                    </>
                  )}
                </Button>
              </>
            ) : (
              <Button
                variant="outline"
                onClick={onClose}
                className="w-full border-swave-border"
              >
                Close
              </Button>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export function BillingSection({
  tier,
  tierUsage,
  pendingInvoices,
  invoices,
  payingInvoiceId,
  handlePayInvoice
}) {
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  
  return (
    <div className="space-y-6">
      {/* Invoice Detail Modal */}
      <AnimatePresence>
        {selectedInvoice && (
          <InvoiceDetailModal
            invoice={selectedInvoice}
            onClose={() => setSelectedInvoice(null)}
            onPay={(inv) => {
              handlePayInvoice(inv);
              setSelectedInvoice(null);
            }}
            paying={payingInvoiceId === selectedInvoice?.id}
          />
        )}
      </AnimatePresence>
      
      {/* Plan Overview */}
      <Card className={`bg-gradient-to-r ${tier.gradient} bg-opacity-10 border-2 ${tier.border}`}>
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <p className="text-sm text-swave-text-muted mb-1">Current Plan</p>
              <h2 className={`font-outfit text-3xl font-bold ${tier.color}`}>{tier.name}</h2>
              <p className="text-swave-text-muted mt-1">
                EC${tierUsage?.monthly_cost || 0}/month
              </p>
            </div>
            <Button className="bg-swave-secondary hover:bg-swave-secondary-glow">
              Upgrade Plan
            </Button>
          </div>
        </CardContent>
      </Card>
      
      {/* Pending Invoices */}
      {pendingInvoices.length > 0 && (
        <Card className="bg-gradient-to-r from-orange-500/10 to-red-500/10 border-orange-500/30">
          <CardHeader>
            <CardTitle className="font-outfit flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-orange-500" />
              Outstanding Invoices
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {pendingInvoices.map((invoice) => (
                <div 
                  key={invoice.id} 
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-swave-surface rounded-xl cursor-pointer hover:bg-swave-surface-highlight transition-colors group"
                  onClick={() => setSelectedInvoice(invoice)}
                  data-testid={`invoice-row-${invoice.id}`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium truncate">{invoice.description || 'Monthly Service'}</p>
                      <ExternalLink className="w-4 h-4 text-swave-text-muted opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <p className="text-sm text-swave-text-muted">
                      Due: {new Date(invoice.due_date).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 sm:gap-4">
                    <div className="text-right">
                      <p className="font-bold text-lg">EC${invoice.amount}</p>
                      <Badge className={invoice.status === 'overdue' ? 'bg-red-500/10 text-red-400' : 'bg-yellow-500/10 text-yellow-400'}>
                        {invoice.status === 'overdue' ? 'Overdue' : 'Pending'}
                      </Badge>
                    </div>
                    <Button
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePayInvoice(invoice);
                      }}
                      disabled={payingInvoiceId === invoice.id}
                      className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-semibold px-4 py-2 shadow-lg hover:shadow-green-500/25 transition-all"
                      data-testid={`pay-invoice-${invoice.id}`}
                    >
                      {payingInvoiceId === invoice.id ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <CreditCard className="w-4 h-4 mr-2" />
                          Pay Now
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* Payment History */}
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader>
          <CardTitle className="font-outfit">Payment History</CardTitle>
        </CardHeader>
        <CardContent>
          {invoices.filter(i => i.status === 'paid').length > 0 ? (
            <div className="space-y-3">
              {invoices.filter(i => i.status === 'paid').map((invoice) => (
                <div 
                  key={invoice.id} 
                  className="flex items-center justify-between p-4 bg-swave-bg rounded-xl cursor-pointer hover:bg-swave-surface-highlight transition-colors group"
                  onClick={() => setSelectedInvoice(invoice)}
                  data-testid={`paid-invoice-row-${invoice.id}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center">
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{invoice.description || 'Monthly Service'}</p>
                        <ExternalLink className="w-4 h-4 text-swave-text-muted opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                      <p className="text-sm text-swave-text-muted">
                        {new Date(invoice.paid_at || invoice.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <p className="font-bold">EC${invoice.amount}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-swave-text-muted">
              <CreditCard className="w-10 h-10 mx-auto mb-2 opacity-50" />
              <p>No payment history yet</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default BillingSection;
