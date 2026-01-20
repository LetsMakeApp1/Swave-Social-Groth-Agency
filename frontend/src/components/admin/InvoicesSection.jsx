import { useState } from 'react';
import { Plus, CreditCard, Globe, DollarSign, Eye, Edit, Trash2, Send, X } from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { DatePicker } from '../ui/date-picker';

// Status configuration for invoices
const statusConfig = {
  paid: { bg: 'bg-green-500/10', text: 'text-green-500', label: 'Paid' },
  pending: { bg: 'bg-yellow-500/10', text: 'text-yellow-500', label: 'Pending' },
  overdue: { bg: 'bg-red-500/10', text: 'text-red-500', label: 'Overdue' },
  sent: { bg: 'bg-blue-500/10', text: 'text-blue-500', label: 'Sent' },
  cancelled: { bg: 'bg-gray-500/10', text: 'text-gray-400', label: 'Cancelled' },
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
  return (
    <div className="space-y-6">
      {/* Create Invoice */}
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader>
          <CardTitle className="font-outfit text-base flex items-center gap-2">
            <Plus className="w-5 h-5 text-green-500" />
            Create Invoice
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <Label className="text-xs">Client *</Label>
              <Select onValueChange={(value) => setNewInvoice({...newInvoice, client_id: value})}>
                <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                  <SelectValue placeholder="Select client" />
                </SelectTrigger>
                <SelectContent>
                  {clients.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Type</Label>
              <Select onValueChange={(value) => setNewInvoice({...newInvoice, type: value})} defaultValue="monthly">
                <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="onboarding">Onboarding Fee</SelectItem>
                  <SelectItem value="build_deposit">Build Deposit</SelectItem>
                  <SelectItem value="monthly">Monthly Plan</SelectItem>
                  <SelectItem value="addon">Add-on</SelectItem>
                  <SelectItem value="campaign">One-off Campaign</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Amount (EC$) *</Label>
              <Input 
                type="number"
                value={newInvoice.amount}
                onChange={(e) => setNewInvoice({...newInvoice, amount: e.target.value})}
                className="bg-swave-bg border-swave-border mt-1"
                placeholder="0.00"
              />
            </div>
            <div>
              <Label className="text-xs">Due Date</Label>
              <div className="mt-1">
                <DatePicker
                  date={newInvoice.due_date ? new Date(newInvoice.due_date) : undefined}
                  onDateChange={(date) => setNewInvoice({...newInvoice, due_date: date ? date.toISOString().split('T')[0] : ''})}
                  placeholder="Select due date"
                  minDate={new Date()}
                />
              </div>
            </div>
          </div>
          <div>
            <Label className="text-xs">Description</Label>
            <Input 
              value={newInvoice.description}
              onChange={(e) => setNewInvoice({...newInvoice, description: e.target.value})}
              className="bg-swave-bg border-swave-border mt-1"
              placeholder="Invoice description"
            />
          </div>
          <Button onClick={createInvoice} className="bg-green-600 hover:bg-green-700">
            <Send className="w-4 h-4 mr-2" />
            Create & Send Invoice
          </Button>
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
                return (
                  <div key={invoice.id} className="p-4 bg-swave-bg rounded-lg" data-testid={`invoice-${invoice.id}`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold">{invoice.invoice_number}</p>
                          <span className={`text-xs px-2 py-0.5 rounded ${status.bg} ${status.text}`}>
                            {status.label}
                          </span>
                        </div>
                        <p className="text-sm text-swave-text-muted">{invoice.client_name}</p>
                        <p className="text-xs text-swave-text-muted">
                          {invoice.description} • Due: {new Date(invoice.due_date).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-lg">EC${invoice.amount}</p>
                        <Select onValueChange={(status) => updateInvoiceStatus(invoice.id, status)}>
                          <SelectTrigger className="w-28 h-8 bg-swave-surface border-swave-border text-xs">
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
                        <Button variant="ghost" size="sm" onClick={() => setViewingInvoice(invoice)} data-testid={`view-invoice-${invoice.id}`}>
                          <Eye className="w-4 h-4 text-swave-primary" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setEditingInvoice(invoice)} data-testid={`edit-invoice-${invoice.id}`}>
                          <Edit className="w-4 h-4 text-blue-500" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => deleteInvoice(invoice.id)} data-testid={`delete-invoice-${invoice.id}`}>
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-swave-text-muted text-center py-8">
              No invoices yet. Create your first invoice above!
            </p>
          )}

          {/* Edit Invoice Modal */}
          {editingInvoice && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50" onClick={() => setEditingInvoice(null)}>
              <div className="bg-swave-surface border border-swave-border rounded-xl p-6 w-full max-w-md m-4" onClick={(e) => e.stopPropagation()}>
                <h3 className="font-outfit font-semibold text-lg mb-4">Edit Invoice</h3>
                <div className="space-y-4">
                  <div>
                    <Label className="text-xs">Invoice Number</Label>
                    <Input 
                      value={editingInvoice.invoice_number}
                      disabled
                      className="bg-swave-bg border-swave-border mt-1 opacity-50"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Amount (EC$)</Label>
                    <Input 
                      type="number"
                      value={editingInvoice.amount}
                      onChange={(e) => setEditingInvoice({...editingInvoice, amount: e.target.value})}
                      className="bg-swave-bg border-swave-border mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Description</Label>
                    <Input 
                      value={editingInvoice.description}
                      onChange={(e) => setEditingInvoice({...editingInvoice, description: e.target.value})}
                      className="bg-swave-bg border-swave-border mt-1"
                    />
                  </div>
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

          {/* View Invoice Modal (Read-Only) */}
          {viewingInvoice && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50" onClick={() => setViewingInvoice(null)}>
              <div className="bg-swave-surface border border-swave-border rounded-xl p-6 w-full max-w-md m-4" onClick={(e) => e.stopPropagation()} data-testid="view-invoice-modal">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-outfit font-semibold text-lg">Invoice Details</h3>
                  <Button variant="ghost" size="sm" onClick={() => setViewingInvoice(null)}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                
                <div className="space-y-4">
                  {/* Invoice Header */}
                  <div className="p-4 bg-swave-bg rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-2xl font-bold">{viewingInvoice.invoice_number}</span>
                      <span className={`text-xs px-3 py-1 rounded-full ${
                        viewingInvoice.status === 'paid' ? 'bg-green-500/20 text-green-400' :
                        viewingInvoice.status === 'overdue' ? 'bg-red-500/20 text-red-400' :
                        viewingInvoice.status === 'sent' ? 'bg-blue-500/20 text-blue-400' :
                        'bg-yellow-500/20 text-yellow-400'
                      }`}>
                        {viewingInvoice.status?.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-3xl font-bold text-swave-primary">EC${viewingInvoice.amount}</p>
                  </div>
                  
                  {/* Invoice Details */}
                  <div className="space-y-3">
                    <div className="flex justify-between py-2 border-b border-swave-border">
                      <span className="text-swave-text-muted">Client</span>
                      <span className="font-medium">{viewingInvoice.client_name}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-swave-border">
                      <span className="text-swave-text-muted">Description</span>
                      <span className="font-medium text-right max-w-[200px]">{viewingInvoice.description || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-swave-border">
                      <span className="text-swave-text-muted">Type</span>
                      <span className="font-medium capitalize">{viewingInvoice.type || 'Custom'}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-swave-border">
                      <span className="text-swave-text-muted">Due Date</span>
                      <span className="font-medium">{new Date(viewingInvoice.due_date).toLocaleDateString()}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-swave-border">
                      <span className="text-swave-text-muted">Created</span>
                      <span className="font-medium">{new Date(viewingInvoice.created_at).toLocaleDateString()}</span>
                    </div>
                    {viewingInvoice.paid_at && (
                      <div className="flex justify-between py-2 border-b border-swave-border">
                        <span className="text-swave-text-muted">Paid On</span>
                        <span className="font-medium text-green-400">{new Date(viewingInvoice.paid_at).toLocaleDateString()}</span>
                      </div>
                    )}
                    {viewingInvoice.payment_method && (
                      <div className="flex justify-between py-2 border-b border-swave-border">
                        <span className="text-swave-text-muted">Payment Method</span>
                        <span className="font-medium capitalize">{viewingInvoice.payment_method}</span>
                      </div>
                    )}
                  </div>
                  
                  {/* Actions */}
                  <div className="flex gap-2 pt-4">
                    <Button 
                      variant="outline" 
                      className="flex-1 border-swave-border"
                      onClick={() => {
                        setEditingInvoice(viewingInvoice);
                        setViewingInvoice(null);
                      }}
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Edit Invoice
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => setViewingInvoice(null)} 
                      className="border-swave-border"
                    >
                      Close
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
