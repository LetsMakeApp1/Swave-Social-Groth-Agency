import { 
  DollarSign, TrendingUp, Users, AlertTriangle, BarChart3, Zap, FileText, 
  RefreshCw, Search, CheckCircle, Calendar, Loader2
} from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

// Tier Configuration
const tierConfig = {
  starter: { label: 'Starter', color: 'text-blue-400', bg: 'bg-blue-500/10' },
  growth: { label: 'Growth', color: 'text-purple-400', bg: 'bg-purple-500/10' },
  scale: { label: 'Scale', color: 'text-orange-400', bg: 'bg-orange-500/10' },
};

export const RevenueSection = ({
  revenueData,
  loadingRevenue,
  loadRevenueData,
  upsellOpportunities,
  setActiveTab,
  // Auto-invoice
  handleAutoInvoice,
  generatingInvoices,
  autoInvoiceResults,
  // Reconciliation
  loadReconciliation,
  loadingReconciliation,
  reconciliationData,
  // Under-billed
  loadUnderBilled,
  loadingUnderBilled,
  underBilledData,
  handleInvoiceClient,
  // Schedule
  loadScheduleStatus,
  loadingSchedule,
  scheduleStatus,
  handleToggleSchedule,
  handleUpdateInvoiceDay,
  savingSchedule,
}) => {
  return (
    <div className="space-y-6">
      {loadingRevenue ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-swave-secondary" />
        </div>
      ) : revenueData ? (
        <>
          {/* Revenue Overview Cards */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="bg-gradient-to-br from-green-500/20 to-emerald-500/10 border-green-500/30">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-swave-text-muted">Monthly Revenue</span>
                  <DollarSign className="w-5 h-5 text-green-500" />
                </div>
                <p className="text-2xl font-bold">EC${revenueData.recurring_revenue?.mrr?.toLocaleString() || 0}</p>
                <p className={`text-xs mt-1 ${revenueData.current_period?.growth_percent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {revenueData.current_period?.growth_percent >= 0 ? '↑' : '↓'} {Math.abs(revenueData.current_period?.growth_percent || 0)}% vs last month
                </p>
              </CardContent>
            </Card>
            
            <Card className="bg-gradient-to-br from-blue-500/20 to-cyan-500/10 border-blue-500/30">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-swave-text-muted">Annual Revenue</span>
                  <TrendingUp className="w-5 h-5 text-blue-500" />
                </div>
                <p className="text-2xl font-bold">EC${revenueData.recurring_revenue?.arr?.toLocaleString() || 0}</p>
                <p className="text-xs mt-1 text-swave-text-muted">Projected annual</p>
              </CardContent>
            </Card>
            
            <Card className="bg-gradient-to-br from-purple-500/20 to-pink-500/10 border-purple-500/30">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-swave-text-muted">Avg Per Client</span>
                  <Users className="w-5 h-5 text-purple-500" />
                </div>
                <p className="text-2xl font-bold">EC${revenueData.recurring_revenue?.arpc?.toLocaleString() || 0}</p>
                <p className="text-xs mt-1 text-swave-text-muted">{revenueData.total_clients || 0} active clients</p>
              </CardContent>
            </Card>
            
            <Card className="bg-gradient-to-br from-yellow-500/20 to-orange-500/10 border-yellow-500/30">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-swave-text-muted">Outstanding</span>
                  <AlertTriangle className="w-5 h-5 text-yellow-500" />
                </div>
                <p className="text-2xl font-bold">EC${revenueData.outstanding?.total?.toLocaleString() || 0}</p>
                <p className="text-xs mt-1 text-red-400">
                  EC${revenueData.outstanding?.overdue?.toLocaleString() || 0} overdue
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Revenue by Tier */}
          <div className="grid lg:grid-cols-2 gap-6">
            <Card className="bg-swave-surface border-swave-border">
              <CardHeader>
                <CardTitle className="font-outfit text-base flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-swave-secondary" />
                  Revenue by Tier
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {Object.entries(revenueData.clients_by_tier || {}).map(([tier, data]) => {
                    const tc = tierConfig[tier] || { color: 'text-gray-400', bg: 'bg-gray-500/10', label: tier };
                    const totalMRR = revenueData.recurring_revenue?.mrr || 1;
                    const percent = ((data.monthly_revenue || 0) / totalMRR) * 100;
                    return (
                      <div key={tier} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className={`text-sm font-medium ${tc.color}`}>{tc.label}</span>
                            <span className="text-xs text-swave-text-muted">({data.count} clients)</span>
                          </div>
                          <span className="font-medium">EC${data.monthly_revenue?.toLocaleString()}/mo</span>
                        </div>
                        <div className="h-2 bg-swave-bg rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full ${tier === 'starter' ? 'bg-blue-500' : tier === 'growth' ? 'bg-purple-500' : 'bg-orange-500'}`}
                            style={{ width: `${Math.min(100, percent)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Monthly Trend */}
            <Card className="bg-swave-surface border-swave-border">
              <CardHeader>
                <CardTitle className="font-outfit text-base flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-green-500" />
                  Revenue Trend
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-end justify-between h-40 gap-2">
                  {revenueData.monthly_trend?.map((month, i) => {
                    const maxRevenue = Math.max(...revenueData.monthly_trend.map(m => m.revenue || 0), 1);
                    const height = ((month.revenue || 0) / maxRevenue) * 100;
                    return (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1">
                        <div className="flex-1 w-full flex items-end">
                          <div 
                            className="w-full bg-gradient-to-t from-swave-secondary to-swave-primary rounded-t"
                            style={{ height: `${Math.max(5, height)}%` }}
                          />
                        </div>
                        <span className="text-xs text-swave-text-muted">{month.month_short}</span>
                        <span className="text-xs font-medium">EC${(month.revenue / 1000).toFixed(1)}k</span>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Risk & Opportunities */}
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Churn Risk */}
            <Card className="bg-swave-surface border-swave-border">
              <CardHeader>
                <CardTitle className="font-outfit text-base flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-red-500" />
                  Revenue at Risk
                </CardTitle>
                <CardDescription>Monthly revenue from at-risk clients</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4 p-4 bg-red-500/10 rounded-lg border border-red-500/20">
                  <div className="text-center flex-1">
                    <p className="text-3xl font-bold text-red-400">
                      EC${revenueData.risk_analysis?.at_risk_mrr?.toLocaleString() || 0}
                    </p>
                    <p className="text-sm text-swave-text-muted">At-risk MRR</p>
                  </div>
                  <div className="h-12 w-px bg-swave-border" />
                  <div className="text-center flex-1">
                    <p className="text-3xl font-bold text-red-400">
                      {revenueData.risk_analysis?.at_risk_percent || 0}%
                    </p>
                    <p className="text-sm text-swave-text-muted">of total MRR</p>
                  </div>
                </div>
                <Button 
                  variant="outline" 
                  className="w-full mt-4 border-swave-border"
                  onClick={() => setActiveTab('clients')}
                >
                  View At-Risk Clients
                </Button>
              </CardContent>
            </Card>

            {/* Upsell Opportunities */}
            <Card className="bg-swave-surface border-swave-border">
              <CardHeader>
                <CardTitle className="font-outfit text-base flex items-center gap-2">
                  <Zap className="w-5 h-5 text-swave-secondary" />
                  Upsell Opportunities
                </CardTitle>
                <CardDescription>Clients ready for tier upgrade</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4 p-4 bg-swave-secondary/10 rounded-lg border border-swave-secondary/20 mb-4">
                  <div className="text-center flex-1">
                    <p className="text-3xl font-bold text-swave-secondary">
                      {upsellOpportunities?.count || 0}
                    </p>
                    <p className="text-sm text-swave-text-muted">Ready clients</p>
                  </div>
                  <div className="h-12 w-px bg-swave-border" />
                  <div className="text-center flex-1">
                    <p className="text-3xl font-bold text-swave-secondary">
                      +EC${upsellOpportunities?.total_potential_monthly_increase?.toLocaleString() || 0}
                    </p>
                    <p className="text-sm text-swave-text-muted">Potential MRR</p>
                  </div>
                </div>
                
                {upsellOpportunities?.opportunities?.slice(0, 3).map((opp, i) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b border-swave-border last:border-0">
                    <div>
                      <p className="font-medium text-sm">{opp.client_name}</p>
                      <p className="text-xs text-swave-text-muted">
                        {opp.current_tier} → {opp.suggested_tier}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-green-400">+EC${opp.price_increase}/mo</p>
                      <p className="text-xs text-swave-text-muted">Score: {opp.upsell_score}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Forecasts */}
          <Card className="bg-gradient-to-r from-swave-secondary/10 to-orange-500/10 border-swave-secondary/30">
            <CardHeader>
              <CardTitle className="font-outfit text-base flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-swave-secondary" />
                Revenue Forecast
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 gap-6">
                <div className="text-center p-4 bg-swave-bg rounded-lg">
                  <p className="text-sm text-swave-text-muted mb-1">Next Month Projected</p>
                  <p className="text-3xl font-bold">
                    EC${Math.round(revenueData.forecasts?.next_month_projected || 0).toLocaleString()}
                  </p>
                  <p className="text-xs text-green-400 mt-1">
                    Assumes 30% upsell conversion
                  </p>
                </div>
                <div className="text-center p-4 bg-swave-bg rounded-lg">
                  <p className="text-sm text-swave-text-muted mb-1">Next Quarter Projected</p>
                  <p className="text-3xl font-bold">
                    EC${Math.round(revenueData.forecasts?.next_quarter_projected || 0).toLocaleString()}
                  </p>
                  <p className="text-xs text-green-400 mt-1">
                    Assumes 50% upsell conversion
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Billing Intelligence Section */}
          <div className="border-t border-swave-border pt-6">
            <h3 className="font-outfit text-lg font-semibold mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 text-swave-secondary" />
              Billing Intelligence
            </h3>
            
            <div className="grid md:grid-cols-3 gap-4 mb-6">
              {/* Auto-Invoice Button */}
              <Card className="bg-swave-surface border-swave-border">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
                      <Zap className="w-5 h-5 text-green-500" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">Auto-Invoice</p>
                      <p className="text-xs text-swave-text-muted">Generate monthly invoices</p>
                    </div>
                  </div>
                  <Button 
                    onClick={handleAutoInvoice}
                    disabled={generatingInvoices}
                    className="w-full bg-green-500 hover:bg-green-600"
                    size="sm"
                    data-testid="auto-invoice-btn"
                  >
                    {generatingInvoices ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <FileText className="w-4 h-4 mr-2" />
                    )}
                    {generatingInvoices ? 'Generating...' : 'Generate All Invoices'}
                  </Button>
                </CardContent>
              </Card>

              {/* Reconciliation Button */}
              <Card className="bg-swave-surface border-swave-border">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                      <RefreshCw className="w-5 h-5 text-blue-500" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">Reconciliation</p>
                      <p className="text-xs text-swave-text-muted">Expected vs actual billing</p>
                    </div>
                  </div>
                  <Button 
                    onClick={loadReconciliation}
                    disabled={loadingReconciliation}
                    variant="outline"
                    className="w-full border-blue-500/30 text-blue-400 hover:bg-blue-500/10"
                    size="sm"
                    data-testid="reconciliation-btn"
                  >
                    {loadingReconciliation ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <BarChart3 className="w-4 h-4 mr-2" />
                    )}
                    View Report
                  </Button>
                </CardContent>
              </Card>

              {/* Under-billed Button */}
              <Card className="bg-swave-surface border-swave-border">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-lg bg-orange-500/20 flex items-center justify-center">
                      <AlertTriangle className="w-5 h-5 text-orange-500" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">Under-billed</p>
                      <p className="text-xs text-swave-text-muted">Missing invoice detection</p>
                    </div>
                  </div>
                  <Button 
                    onClick={loadUnderBilled}
                    disabled={loadingUnderBilled}
                    variant="outline"
                    className="w-full border-orange-500/30 text-orange-400 hover:bg-orange-500/10"
                    size="sm"
                    data-testid="under-billed-btn"
                  >
                    {loadingUnderBilled ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Search className="w-4 h-4 mr-2" />
                    )}
                    Find Issues
                  </Button>
                </CardContent>
              </Card>
            </div>

            {/* Auto-Invoice Results */}
            {autoInvoiceResults && (
              <Card className="bg-swave-surface border-green-500/30 mb-6">
                <CardHeader className="pb-2">
                  <CardTitle className="font-outfit text-base flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-500" />
                    Auto-Invoice Results
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid sm:grid-cols-4 gap-4 mb-4">
                    <div className="text-center p-3 bg-green-500/10 rounded-lg">
                      <p className="text-2xl font-bold text-green-400">{autoInvoiceResults.summary?.invoices_generated || 0}</p>
                      <p className="text-xs text-swave-text-muted">Invoices Created</p>
                    </div>
                    <div className="text-center p-3 bg-blue-500/10 rounded-lg">
                      <p className="text-2xl font-bold text-blue-400">EC${autoInvoiceResults.summary?.total_amount?.toLocaleString() || 0}</p>
                      <p className="text-xs text-swave-text-muted">Total Amount</p>
                    </div>
                    <div className="text-center p-3 bg-yellow-500/10 rounded-lg">
                      <p className="text-2xl font-bold text-yellow-400">{autoInvoiceResults.summary?.clients_skipped || 0}</p>
                      <p className="text-xs text-swave-text-muted">Already Invoiced</p>
                    </div>
                    <div className="text-center p-3 bg-red-500/10 rounded-lg">
                      <p className="text-2xl font-bold text-red-400">{autoInvoiceResults.summary?.errors || 0}</p>
                      <p className="text-xs text-swave-text-muted">Errors</p>
                    </div>
                  </div>
                  {autoInvoiceResults.generated?.length > 0 && (
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {autoInvoiceResults.generated.map((inv, i) => (
                        <div key={i} className="flex items-center justify-between p-2 bg-swave-bg rounded-lg text-sm">
                          <div>
                            <p className="font-medium">{inv.client_name}</p>
                            <p className="text-xs text-swave-text-muted">{inv.invoice_number}</p>
                          </div>
                          <p className="font-medium text-green-400">EC${inv.amount}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Reconciliation Report */}
            {reconciliationData && (
              <Card className="bg-swave-surface border-blue-500/30 mb-6">
                <CardHeader className="pb-2">
                  <CardTitle className="font-outfit text-base flex items-center gap-2">
                    <RefreshCw className="w-5 h-5 text-blue-500" />
                    Reconciliation Report - {reconciliationData.period?.month}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid sm:grid-cols-4 gap-4 mb-4">
                    <div className="text-center p-3 bg-swave-bg rounded-lg">
                      <p className="text-2xl font-bold">EC${reconciliationData.summary?.total_expected?.toLocaleString() || 0}</p>
                      <p className="text-xs text-swave-text-muted">Expected</p>
                    </div>
                    <div className="text-center p-3 bg-swave-bg rounded-lg">
                      <p className="text-2xl font-bold">EC${reconciliationData.summary?.total_invoiced?.toLocaleString() || 0}</p>
                      <p className="text-xs text-swave-text-muted">Invoiced</p>
                    </div>
                    <div className="text-center p-3 bg-swave-bg rounded-lg">
                      <p className="text-2xl font-bold text-green-400">EC${reconciliationData.summary?.total_paid?.toLocaleString() || 0}</p>
                      <p className="text-xs text-swave-text-muted">Paid</p>
                    </div>
                    <div className="text-center p-3 bg-swave-bg rounded-lg">
                      <p className={`text-2xl font-bold ${reconciliationData.summary?.net_discrepancy < 0 ? 'text-red-400' : 'text-green-400'}`}>
                        EC${Math.abs(reconciliationData.summary?.net_discrepancy || 0).toLocaleString()}
                      </p>
                      <p className="text-xs text-swave-text-muted">
                        {reconciliationData.summary?.net_discrepancy < 0 ? 'Under-billed' : 'Over-billed'}
                      </p>
                    </div>
                  </div>
                  {reconciliationData.summary?.under_billed_clients > 0 && (
                    <div className="p-3 bg-red-500/10 rounded-lg border border-red-500/20">
                      <p className="text-sm text-red-400">
                        ⚠️ {reconciliationData.summary.under_billed_clients} client(s) under-billed • 
                        Collection Rate: {reconciliationData.summary.collection_rate}%
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Under-billed Report */}
            {underBilledData && (
              <Card className="bg-swave-surface border-orange-500/30">
                <CardHeader className="pb-2">
                  <CardTitle className="font-outfit text-base flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-orange-500" />
                    Under-billed Services ({underBilledData.summary?.clients_affected || 0} clients)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {underBilledData.summary?.total_under_billed > 0 ? (
                    <>
                      <div className="p-4 bg-orange-500/10 rounded-lg border border-orange-500/20 mb-4">
                        <p className="text-3xl font-bold text-orange-400 text-center">
                          EC${underBilledData.summary.total_under_billed.toLocaleString()}
                        </p>
                        <p className="text-sm text-swave-text-muted text-center">Total unbilled revenue</p>
                      </div>
                      <div className="space-y-3 max-h-64 overflow-y-auto">
                        {underBilledData.clients?.map((client, i) => (
                          <div key={i} className="p-3 bg-swave-bg rounded-lg">
                            <div className="flex items-center justify-between mb-2">
                              <p className="font-medium">{client.client_name}</p>
                              <p className="font-bold text-orange-400">EC${client.under_billed_amount}</p>
                            </div>
                            <div className="space-y-1">
                              {client.issues?.map((issue, j) => (
                                <div key={j} className="flex items-center gap-2 text-xs">
                                  <span className={`w-2 h-2 rounded-full ${
                                    issue.type === 'no_monthly_invoice' ? 'bg-red-500' :
                                    issue.type === 'unbilled_extra_content' ? 'bg-yellow-500' : 'bg-orange-500'
                                  }`} />
                                  <span className="text-swave-text-muted">{issue.description}</span>
                                </div>
                              ))}
                            </div>
                            <Button 
                              size="sm" 
                              className="mt-2 bg-orange-500 hover:bg-orange-600"
                              onClick={() => handleInvoiceClient(client.client_id)}
                            >
                              <FileText className="w-3 h-3 mr-1" />
                              Generate Invoice
                            </Button>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-8 text-swave-text-muted">
                      <CheckCircle className="w-12 h-12 mx-auto mb-2 text-green-500 opacity-50" />
                      <p>All services properly billed!</p>
                      <p className="text-sm">No under-billed clients detected</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Scheduled Auto-Invoicing */}
            <Card className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 border-purple-500/30 mt-6">
              <CardHeader className="pb-2">
                <CardTitle className="font-outfit text-base flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-purple-500" />
                  Scheduled Auto-Invoicing
                </CardTitle>
                <CardDescription>
                  Automatically generate monthly invoices on a specific day
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loadingSchedule ? (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="w-6 h-6 animate-spin text-purple-500" />
                  </div>
                ) : scheduleStatus ? (
                  <div className="space-y-4">
                    {/* Status Toggle */}
                    <div className="flex items-center justify-between p-4 bg-swave-bg rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${scheduleStatus.enabled ? 'bg-green-500 animate-pulse' : 'bg-gray-500'}`} />
                        <div>
                          <p className="font-medium">
                            {scheduleStatus.enabled ? 'Auto-Invoicing Active' : 'Auto-Invoicing Disabled'}
                          </p>
                          <p className="text-xs text-swave-text-muted">
                            {scheduleStatus.enabled 
                              ? `Runs on day ${scheduleStatus.invoice_day} of each month`
                              : 'Enable to auto-generate monthly invoices'}
                          </p>
                        </div>
                      </div>
                      <Button
                        onClick={() => handleToggleSchedule(!scheduleStatus.enabled)}
                        disabled={savingSchedule}
                        variant={scheduleStatus.enabled ? "outline" : "default"}
                        size="sm"
                        className={scheduleStatus.enabled ? "border-red-500/30 text-red-400 hover:bg-red-500/10" : "bg-green-500 hover:bg-green-600"}
                      >
                        {savingSchedule ? <Loader2 className="w-4 h-4 animate-spin" /> : scheduleStatus.enabled ? 'Disable' : 'Enable'}
                      </Button>
                    </div>

                    {/* Invoice Day Selector */}
                    <div className="flex items-center gap-4 p-4 bg-swave-bg rounded-lg">
                      <div className="flex-1">
                        <p className="font-medium text-sm">Invoice Day</p>
                        <p className="text-xs text-swave-text-muted">Day of month to generate invoices</p>
                      </div>
                      <Select 
                        value={String(scheduleStatus.invoice_day)} 
                        onValueChange={(val) => handleUpdateInvoiceDay(parseInt(val))}
                        disabled={savingSchedule}
                      >
                        <SelectTrigger className="w-24 bg-swave-surface border-swave-border">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {[1, 5, 10, 15, 20, 25, 28].map(d => (
                            <SelectItem key={d} value={String(d)}>{d}{d === 1 ? 'st' : d === 2 ? 'nd' : d === 3 ? 'rd' : 'th'}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Next Run Info */}
                    {scheduleStatus.enabled && (
                      <div className="p-3 bg-purple-500/10 rounded-lg border border-purple-500/20">
                        <p className="text-sm">
                          <span className="text-purple-400">Next scheduled run:</span>{' '}
                          <span className="font-medium">
                            {new Date(scheduleStatus.next_scheduled_run).toLocaleDateString('en-US', {
                              weekday: 'long',
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })}
                          </span>
                        </p>
                      </div>
                    )}

                    {/* Recent Runs */}
                    {scheduleStatus.recent_runs?.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-sm font-medium text-swave-text-muted">Recent Runs</p>
                        <div className="space-y-2 max-h-32 overflow-y-auto">
                          {scheduleStatus.recent_runs.slice(0, 5).map((run, i) => (
                            <div key={i} className="flex items-center justify-between p-2 bg-swave-bg rounded text-xs">
                              <span>{new Date(run.run_date).toLocaleDateString()}</span>
                              <span className="text-green-400">{run.invoices_generated} invoices • EC${run.total_amount}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <Button onClick={loadScheduleStatus} variant="outline" size="sm">
                      Load Schedule Status
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      ) : (
        <div className="text-center py-12 text-swave-text-muted">
          <BarChart3 className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>Unable to load revenue data</p>
          <Button onClick={loadRevenueData} variant="outline" className="mt-4">
            Retry
          </Button>
        </div>
      )}
    </div>
  );
};
