// Billing Section Component
import { CreditCard, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';

export function BillingSection({
  tier,
  tierUsage,
  pendingInvoices,
  invoices,
  payingInvoiceId,
  handlePayInvoice
}) {
  return (
    <div className="space-y-6">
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
                <div key={invoice.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-swave-surface rounded-xl">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{invoice.description || 'Monthly Service'}</p>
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
                      onClick={() => handlePayInvoice(invoice)}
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
                <div key={invoice.id} className="flex items-center justify-between p-4 bg-swave-bg rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center">
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                    </div>
                    <div>
                      <p className="font-medium">{invoice.description || 'Monthly Service'}</p>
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
