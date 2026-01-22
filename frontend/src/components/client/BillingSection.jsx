// Billing Section Component
import { useState } from 'react';
import { CreditCard, AlertCircle, CheckCircle2, Loader2, X, Calendar, FileText, Download, ExternalLink } from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { motion, AnimatePresence } from 'framer-motion';

// Invoice Detail Modal
const InvoiceDetailModal = ({ invoice, onClose, onPay, paying }) => {
  if (!invoice) return null;
  
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-swave-surface border border-swave-border rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-swave-border">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-swave-text-muted mb-1">Invoice</p>
              <h2 className="font-outfit text-xl font-bold">{invoice.invoice_number || `INV-${invoice.id?.slice(-6).toUpperCase()}`}</h2>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-swave-bg transition-colors"
            >
              <X className="w-5 h-5 text-swave-text-muted" />
            </button>
          </div>
        </div>
        
        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Status Badge */}
          <div className="flex items-center justify-between">
            <span className="text-swave-text-muted">Status</span>
            <Badge className={
              invoice.status === 'paid' ? 'bg-green-500/10 text-green-400 border-green-500/30' :
              invoice.status === 'overdue' ? 'bg-red-500/10 text-red-400 border-red-500/30' :
              'bg-yellow-500/10 text-yellow-400 border-yellow-500/30'
            }>
              {invoice.status === 'paid' ? 'Paid' : invoice.status === 'overdue' ? 'Overdue' : 'Pending'}
            </Badge>
          </div>
          
          {/* Amount */}
          <div className="bg-swave-bg rounded-xl p-4 text-center">
            <p className="text-sm text-swave-text-muted mb-1">Amount Due</p>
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
