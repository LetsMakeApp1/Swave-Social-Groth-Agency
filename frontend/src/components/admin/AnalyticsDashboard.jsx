import { useState, useEffect } from 'react';
import { 
  BarChart3, Target, PieChart, Download, Users, TrendingUp, Clock, ThumbsUp,
  ArrowUpRight, ArrowDownRight, Lightbulb, AlertTriangle, Sparkles, X, Plus,
  Loader2, DollarSign, CheckCircle2, Activity
} from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import EnhancedAnalytics from '../shared/EnhancedAnalytics';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export const AnalyticsDashboard = ({ leads, quizResults, clients, stats, tierConfig }) => {
  const [analyticsTab, setAnalyticsTab] = useState('overview');
  const [selectedClient, setSelectedClient] = useState(null);
  const [competitors, setCompetitors] = useState([]);
  const [competitorAnalysis, setCompetitorAnalysis] = useState(null);
  const [roiData, setRoiData] = useState(null);
  const [attributionData, setAttributionData] = useState(null);
  const [dashboardSummary, setDashboardSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [newCompetitor, setNewCompetitor] = useState({ platform: 'instagram', username: '', display_name: '' });
  const [addingCompetitor, setAddingCompetitor] = useState(false);
  const [exportingReport, setExportingReport] = useState(false);
  const [exportSettings, setExportSettings] = useState({ includeWatermark: true, format: 'pdf' });

  const analyticsTabOptions = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'performance', label: 'Performance', icon: Activity },
    { id: 'competitive', label: 'Competitive Analysis', icon: Target },
    { id: 'client-analytics', label: 'Client Analytics', icon: PieChart },
    { id: 'export', label: 'Export Reports', icon: Download },
  ];

  useEffect(() => {
    const loadSummary = async () => {
      try {
        const res = await axios.get(`${API_URL}/intelligence/analytics/dashboard-summary`);
        setDashboardSummary(res.data);
      } catch (err) {
        console.log('Could not load dashboard summary');
      }
    };
    loadSummary();
  }, []);

  useEffect(() => {
    if (selectedClient && analyticsTab === 'competitive') {
      loadCompetitors();
      loadCompetitorAnalysis();
    }
  }, [selectedClient, analyticsTab]);

  useEffect(() => {
    if (selectedClient && analyticsTab === 'client-analytics') {
      loadClientAnalytics();
    }
  }, [selectedClient, analyticsTab]);

  const loadCompetitors = async () => {
    try {
      const res = await axios.get(`${API_URL}/intelligence/competitors/${selectedClient}`);
      setCompetitors(res.data.competitors || []);
    } catch (err) {
      console.log('Could not load competitors');
    }
  };

  const loadCompetitorAnalysis = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/intelligence/competitors/analysis/${selectedClient}`);
      setCompetitorAnalysis(res.data);
    } catch (err) {
      console.log('Could not load analysis');
    } finally {
      setLoading(false);
    }
  };

  const loadClientAnalytics = async () => {
    setLoading(true);
    try {
      const [roiRes, attrRes] = await Promise.all([
        axios.get(`${API_URL}/intelligence/analytics/roi/${selectedClient}`),
        axios.get(`${API_URL}/intelligence/analytics/attribution/${selectedClient}`)
      ]);
      setRoiData(roiRes.data);
      setAttributionData(attrRes.data);
    } catch (err) {
      console.log('Could not load client analytics');
    } finally {
      setLoading(false);
    }
  };

  const addCompetitor = async () => {
    if (!newCompetitor.username || !selectedClient) return;
    setAddingCompetitor(true);
    try {
      await axios.post(`${API_URL}/intelligence/competitors/add/${selectedClient}`, newCompetitor);
      setNewCompetitor({ platform: 'instagram', username: '', display_name: '' });
      loadCompetitors();
      loadCompetitorAnalysis();
    } catch (err) {
      console.error('Failed to add competitor');
    } finally {
      setAddingCompetitor(false);
    }
  };

  const removeCompetitor = async (competitorId) => {
    try {
      await axios.delete(`${API_URL}/intelligence/competitors/${competitorId}`);
      loadCompetitors();
      loadCompetitorAnalysis();
    } catch (err) {
      console.error('Failed to remove competitor');
    }
  };

  const exportReport = async () => {
    setExportingReport(true);
    await new Promise(r => setTimeout(r, 2000));
    setExportingReport(false);
  };

  const priorityColors = {
    high: 'bg-red-500/20 text-red-400 border-red-500/30',
    medium: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    low: 'bg-green-500/20 text-green-400 border-green-500/30',
  };

  return (
    <div className="space-y-6">
      {/* Analytics Tab Navigation */}
      <div className="flex gap-2 flex-wrap">
        {analyticsTabOptions.map(tab => (
          <Button
            key={tab.id}
            variant={analyticsTab === tab.id ? 'default' : 'outline'}
            size="sm"
            onClick={() => setAnalyticsTab(tab.id)}
            className={analyticsTab === tab.id ? 'bg-swave-primary' : 'border-swave-border'}
            data-testid={`analytics-tab-${tab.id}`}
          >
            <tab.icon className="w-4 h-4 mr-2" />
            {tab.label}
          </Button>
        ))}
      </div>

      {/* Overview Tab */}
      {analyticsTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Leads', value: leads?.length || 0, change: '+12%', up: true, icon: Users, color: 'text-blue-500' },
              { label: 'Conversion Rate', value: `${stats?.conversion_rate || 0}%`, change: '+5%', up: true, icon: TrendingUp, color: 'text-green-500' },
              { label: 'Avg. Response Time', value: '2.4h', change: '-18%', up: true, icon: Clock, color: 'text-purple-500' },
              { label: 'Client Satisfaction', value: '94%', change: '+2%', up: true, icon: ThumbsUp, color: 'text-amber-500' },
            ].map((stat, i) => (
              <Card key={i} className="bg-swave-surface border-swave-border">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs text-swave-text-muted">{stat.label}</p>
                    <stat.icon className={`w-4 h-4 ${stat.color}`} />
                  </div>
                  <div className="flex items-end justify-between">
                    <p className="text-2xl font-bold">{stat.value}</p>
                    <span className={`text-xs flex items-center ${stat.up ? 'text-green-500' : 'text-red-500'}`}>
                      {stat.up ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                      {stat.change}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <Card className="bg-swave-surface border-swave-border">
              <CardHeader>
                <CardTitle className="font-outfit text-base">Quiz Results Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {['starter', 'growth', 'scale'].map((tier) => {
                    const count = quizResults?.filter(r => r.tier === tier).length || 0;
                    const total = quizResults?.length || 1;
                    const percent = Math.round((count / total) * 100);
                    const config = tierConfig[tier];
                    return (
                      <div key={tier}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className={config?.color}>{config?.label}</span>
                          <span className="text-swave-text-muted">{count} ({percent}%)</span>
                        </div>
                        <div className="h-2 bg-swave-bg rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all ${tier === 'starter' ? 'bg-blue-500' : tier === 'growth' ? 'bg-swave-primary' : 'bg-swave-secondary'}`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {dashboardSummary && (
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit text-base">Content Performance Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center p-3 bg-swave-bg rounded-lg">
                      <span className="text-sm text-swave-text-muted">Total Posts (30d)</span>
                      <span className="font-bold">{dashboardSummary.total_posts || 0}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-swave-bg rounded-lg">
                      <span className="text-sm text-swave-text-muted">Published</span>
                      <span className="font-bold text-green-500">{dashboardSummary.published_posts || 0}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-swave-bg rounded-lg">
                      <span className="text-sm text-swave-text-muted">Pending Approvals</span>
                      <span className="font-bold text-yellow-500">{dashboardSummary.pending_approvals || 0}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* Performance Tab - Enhanced Analytics */}
      {analyticsTab === 'performance' && (
        <div className="space-y-6">
          {/* Client Selector */}
          <Card className="bg-swave-surface border-swave-border">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Activity className="w-5 h-5 text-swave-primary" />
                  <div>
                    <h3 className="font-semibold">Performance Analytics</h3>
                    <p className="text-sm text-swave-text-muted">Detailed engagement and content metrics</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Label className="text-xs text-swave-text-muted">View for:</Label>
                  <select
                    value={selectedClient || ''}
                    onChange={(e) => setSelectedClient(e.target.value)}
                    className="bg-swave-bg border border-swave-border rounded-lg px-3 py-1.5 text-sm"
                    data-testid="performance-client-select"
                  >
                    <option value="">All Clients (Aggregated)</option>
                    {clients?.filter(c => c.role !== 'admin').map(client => (
                      <option key={client.id} value={client.id}>{client.business_name || client.email}</option>
                    ))}
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>
          
          {/* Enhanced Analytics Component */}
          <EnhancedAnalytics isAdmin={true} clientId={selectedClient} />
        </div>
      )}

      {/* Competitive Analysis Tab */}
      {analyticsTab === 'competitive' && (
        <div className="space-y-6">
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle className="font-outfit text-base flex items-center gap-2">
                <Target className="w-5 h-5 text-red-500" />
                Competitive Analysis
              </CardTitle>
              <CardDescription>Track and analyze your competitors' social media performance</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-4 items-end">
                <div className="flex-1 min-w-[200px]">
                  <Label className="text-xs">Select Client</Label>
                  <select
                    value={selectedClient || ''}
                    onChange={(e) => setSelectedClient(e.target.value)}
                    className="w-full mt-1 bg-swave-bg border border-swave-border rounded-lg p-2 text-sm"
                    data-testid="competitive-client-select"
                  >
                    <option value="">Choose a client...</option>
                    {clients?.filter(c => c.role !== 'admin').map(client => (
                      <option key={client.id} value={client.id}>{client.business_name || client.email}</option>
                    ))}
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          {selectedClient && (
            <>
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit text-sm">Add Competitor</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-3 items-end">
                    <div className="w-32">
                      <Label className="text-xs">Platform</Label>
                      <select
                        value={newCompetitor.platform}
                        onChange={(e) => setNewCompetitor({...newCompetitor, platform: e.target.value})}
                        className="w-full mt-1 bg-swave-bg border border-swave-border rounded-lg p-2 text-sm"
                      >
                        <option value="instagram">Instagram</option>
                        <option value="facebook">Facebook</option>
                        <option value="tiktok">TikTok</option>
                        <option value="twitter">Twitter/X</option>
                        <option value="linkedin">LinkedIn</option>
                      </select>
                    </div>
                    <div className="flex-1 min-w-[150px]">
                      <Label className="text-xs">Username/Handle</Label>
                      <Input
                        value={newCompetitor.username}
                        onChange={(e) => setNewCompetitor({...newCompetitor, username: e.target.value})}
                        placeholder="@competitor"
                        className="bg-swave-bg border-swave-border mt-1"
                        data-testid="competitor-username-input"
                      />
                    </div>
                    <div className="flex-1 min-w-[150px]">
                      <Label className="text-xs">Display Name (optional)</Label>
                      <Input
                        value={newCompetitor.display_name}
                        onChange={(e) => setNewCompetitor({...newCompetitor, display_name: e.target.value})}
                        placeholder="Competitor Name"
                        className="bg-swave-bg border-swave-border mt-1"
                      />
                    </div>
                    <Button 
                      onClick={addCompetitor}
                      disabled={addingCompetitor || !newCompetitor.username}
                      className="bg-swave-primary hover:bg-swave-primary-glow"
                      data-testid="add-competitor-btn"
                    >
                      {addingCompetitor ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4 mr-1" />}
                      Add
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {competitors.length > 0 && (
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="font-outfit text-sm">Tracked Competitors ({competitors.length})</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {competitors.map(comp => (
                        <div key={comp.id} className="p-3 bg-swave-bg rounded-lg border border-swave-border flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                              comp.platform === 'instagram' ? 'bg-pink-500/20 text-pink-500' :
                              comp.platform === 'facebook' ? 'bg-blue-500/20 text-blue-500' :
                              comp.platform === 'tiktok' ? 'bg-gray-800 text-white' :
                              comp.platform === 'twitter' ? 'bg-sky-500/20 text-sky-500' : 'bg-blue-600/20 text-blue-600'
                            }`}>
                              {comp.platform[0].toUpperCase()}
                            </div>
                            <div>
                              <div className="text-sm font-medium">{comp.display_name}</div>
                              <div className="text-xs text-swave-text-muted">@{comp.username}</div>
                            </div>
                          </div>
                          <Button variant="ghost" size="sm" onClick={() => removeCompetitor(comp.id)} className="text-red-500 hover:text-red-400 hover:bg-red-500/10">
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-swave-primary" />
                </div>
              ) : competitorAnalysis && (
                <div className="space-y-6">
                  <div className="grid lg:grid-cols-2 gap-6">
                    <Card className="bg-gradient-to-br from-swave-primary/20 to-swave-primary/5 border-swave-primary/30">
                      <CardHeader>
                        <CardTitle className="font-outfit text-sm text-swave-primary">Your Client</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          <div className="text-lg font-bold">{competitorAnalysis.client?.name || 'Client'}</div>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="p-2 bg-swave-bg rounded">
                              <div className="text-xs text-swave-text-muted">Posts (30d)</div>
                              <div className="text-xl font-bold">{competitorAnalysis.client?.posts_30_days || 0}</div>
                            </div>
                            <div className="p-2 bg-swave-bg rounded">
                              <div className="text-xs text-swave-text-muted">Avg Engagement</div>
                              <div className="text-xl font-bold">{competitorAnalysis.client?.avg_engagement || 0}</div>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {competitorAnalysis.client?.platforms?.map((p, i) => (
                              <span key={i} className="px-2 py-0.5 bg-swave-primary/20 text-swave-primary rounded text-xs capitalize">{p}</span>
                            ))}
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="bg-swave-surface border-swave-border">
                      <CardHeader>
                        <CardTitle className="font-outfit text-sm">Competitor Comparison</CardTitle>
                      </CardHeader>
                      <CardContent>
                        {competitorAnalysis.competitors?.length > 0 ? (
                          <div className="space-y-3">
                            {competitorAnalysis.competitors.map((comp, i) => (
                              <div key={i} className="p-3 bg-swave-bg rounded-lg">
                                <div className="flex justify-between items-center mb-2">
                                  <span className="font-medium text-sm">{comp.name}</span>
                                  <span className="text-xs text-swave-text-muted capitalize">{comp.platform}</span>
                                </div>
                                <div className="grid grid-cols-3 gap-2 text-xs">
                                  <div><div className="text-swave-text-muted">Posts</div><div className="font-bold">{comp.posts_30_days}</div></div>
                                  <div><div className="text-swave-text-muted">Engagement</div><div className="font-bold">{comp.avg_engagement}</div></div>
                                  <div><div className="text-swave-text-muted">Frequency</div><div className="font-bold">{comp.posting_frequency}</div></div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center text-swave-text-muted py-6">
                            <Target className="w-8 h-8 mx-auto mb-2 opacity-50" />
                            <p>Add competitors to see comparison</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>

                  <div className="grid lg:grid-cols-3 gap-6">
                    <Card className="bg-swave-surface border-swave-border">
                      <CardHeader>
                        <CardTitle className="font-outfit text-sm flex items-center gap-2">
                          <Lightbulb className="w-4 h-4 text-yellow-500" />Insights
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          {competitorAnalysis.insights?.length > 0 ? competitorAnalysis.insights.map((insight, i) => (
                            <div key={i} className={`p-3 rounded-lg border ${priorityColors[insight.priority] || priorityColors.medium}`}>
                              <div className="text-xs font-medium uppercase mb-1">{insight.type?.replace('_', ' ')}</div>
                              <div className="text-sm">{insight.message}</div>
                            </div>
                          )) : <p className="text-swave-text-muted text-sm">No insights yet</p>}
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="bg-swave-surface border-swave-border">
                      <CardHeader>
                        <CardTitle className="font-outfit text-sm flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-orange-500" />Content Gaps
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          {competitorAnalysis.content_gaps?.length > 0 ? competitorAnalysis.content_gaps.map((gap, i) => (
                            <div key={i} className="p-3 bg-orange-500/10 rounded-lg border border-orange-500/30">
                              <div className="text-sm mb-1">{gap.message}</div>
                              <div className="text-xs text-orange-400">Potential: {gap.potential_impact}</div>
                            </div>
                          )) : <p className="text-swave-text-muted text-sm">No gaps identified</p>}
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="bg-swave-surface border-swave-border">
                      <CardHeader>
                        <CardTitle className="font-outfit text-sm flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-swave-primary" />Opportunities
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          {competitorAnalysis.opportunities?.map((opp, i) => (
                            <div key={i} className="p-3 bg-swave-primary/10 rounded-lg border border-swave-primary/30">
                              <div className="text-sm font-medium text-swave-primary mb-1">{opp.title}</div>
                              <div className="text-xs text-swave-text-muted">{opp.description}</div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              )}
            </>
          )}

          {!selectedClient && (
            <Card className="bg-swave-surface border-swave-border">
              <CardContent className="py-12 text-center">
                <Target className="w-12 h-12 mx-auto mb-4 text-swave-text-muted opacity-50" />
                <h3 className="text-lg font-medium mb-2">Select a Client</h3>
                <p className="text-swave-text-muted">Choose a client above to view and manage their competitive analysis</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Client Analytics Tab */}
      {analyticsTab === 'client-analytics' && (
        <div className="space-y-6">
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle className="font-outfit text-base flex items-center gap-2">
                <PieChart className="w-5 h-5 text-purple-500" />Advanced Client Analytics
              </CardTitle>
              <CardDescription>Deep-dive into ROI, attribution, and performance metrics</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-4 items-end">
                <div className="flex-1 min-w-[200px]">
                  <Label className="text-xs">Select Client</Label>
                  <select
                    value={selectedClient || ''}
                    onChange={(e) => setSelectedClient(e.target.value)}
                    className="w-full mt-1 bg-swave-bg border border-swave-border rounded-lg p-2 text-sm"
                    data-testid="analytics-client-select"
                  >
                    <option value="">Choose a client...</option>
                    {clients?.filter(c => c.role !== 'admin').map(client => (
                      <option key={client.id} value={client.id}>{client.business_name || client.email}</option>
                    ))}
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          {selectedClient && loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-swave-primary" />
            </div>
          ) : selectedClient && roiData && attributionData ? (
            <>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="bg-gradient-to-br from-green-500/20 to-emerald-500/10 border-green-500/30">
                  <CardContent className="p-4">
                    <div className="text-xs text-swave-text-muted mb-1">Monthly Investment</div>
                    <div className="text-2xl font-bold">EC${roiData.investment?.monthly_cost}</div>
                    <div className="text-xs text-green-400 mt-1">{roiData.period}</div>
                  </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-blue-500/20 to-cyan-500/10 border-blue-500/30">
                  <CardContent className="p-4">
                    <div className="text-xs text-swave-text-muted mb-1">Total Reach</div>
                    <div className="text-2xl font-bold">{roiData.performance?.total_reach?.toLocaleString()}</div>
                    <div className="text-xs text-blue-400 mt-1">{roiData.performance?.total_posts} posts</div>
                  </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-purple-500/20 to-pink-500/10 border-purple-500/30">
                  <CardContent className="p-4">
                    <div className="text-xs text-swave-text-muted mb-1">Total Engagement</div>
                    <div className="text-2xl font-bold">{roiData.performance?.total_engagement?.toLocaleString()}</div>
                    <div className="text-xs text-purple-400 mt-1">{roiData.performance?.avg_engagement_per_post} avg/post</div>
                  </CardContent>
                </Card>
                <Card className={`bg-gradient-to-br ${roiData.roi?.roi_percentage >= 0 ? 'from-emerald-500/20 to-green-500/10 border-emerald-500/30' : 'from-red-500/20 to-orange-500/10 border-red-500/30'}`}>
                  <CardContent className="p-4">
                    <div className="text-xs text-swave-text-muted mb-1">ROI</div>
                    <div className="text-2xl font-bold">{roiData.roi?.roi_percentage}%</div>
                    <div className={`text-xs mt-1 ${roiData.roi?.roi_percentage >= 0 ? 'text-green-400' : 'text-red-400'}`}>{roiData.roi?.assessment}</div>
                  </CardContent>
                </Card>
              </div>

              <div className="grid lg:grid-cols-2 gap-6">
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader><CardTitle className="font-outfit text-sm">Cost Efficiency</CardTitle></CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center p-3 bg-swave-bg rounded-lg">
                        <span className="text-sm">Cost per Post</span>
                        <span className="font-bold text-lg">EC${roiData.efficiency?.cost_per_post}</span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-swave-bg rounded-lg">
                        <span className="text-sm">Cost per Engagement</span>
                        <span className="font-bold text-lg">EC${roiData.efficiency?.cost_per_engagement}</span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-swave-bg rounded-lg">
                        <span className="text-sm">CPM (Cost per 1K Reach)</span>
                        <span className="font-bold text-lg">EC${roiData.efficiency?.cpm}</span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-green-500/10 rounded-lg border border-green-500/30">
                        <span className="text-sm">Estimated Value Generated</span>
                        <span className="font-bold text-lg text-green-500">EC${roiData.roi?.estimated_value}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader><CardTitle className="font-outfit text-sm">Platform Attribution</CardTitle></CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {Object.entries(attributionData.platform_attribution || {}).map(([platform, data]) => {
                        const platformColor = platform === 'instagram' ? 'bg-pink-500' : platform === 'facebook' ? 'bg-blue-500' : platform === 'tiktok' ? 'bg-gray-800' : platform === 'twitter' ? 'bg-sky-500' : 'bg-purple-500';
                        return (
                          <div key={platform}>
                            <div className="flex justify-between text-sm mb-1">
                              <span className="capitalize">{platform}</span>
                              <span className="text-swave-text-muted">{data.attribution}% of engagement</span>
                            </div>
                            <div className="h-2 bg-swave-bg rounded-full overflow-hidden">
                              <div className={`h-full rounded-full ${platformColor}`} style={{ width: `${data.attribution}%` }} />
                            </div>
                            <div className="flex justify-between text-xs text-swave-text-muted mt-1">
                              <span>{data.posts} posts</span>
                              <span>{data.engagement_rate}% eng. rate</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="grid lg:grid-cols-2 gap-6">
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader><CardTitle className="font-outfit text-sm">Conversion Funnel</CardTitle></CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {[
                        { stage: 'Awareness (Reach)', value: attributionData.funnel?.awareness, color: 'bg-blue-500' },
                        { stage: 'Engagement', value: attributionData.funnel?.engagement, color: 'bg-purple-500' },
                        { stage: 'Conversion (Est.)', value: attributionData.funnel?.conversion_estimate, color: 'bg-green-500' },
                      ].map((item, i) => (
                        <div key={i} className="relative">
                          <div className="flex justify-between text-sm mb-1">
                            <span>{item.stage}</span>
                            <span className="font-medium">{item.value?.toLocaleString()}</span>
                          </div>
                          <div className={`h-8 ${item.color} rounded-lg flex items-center justify-center text-white text-xs font-medium`} style={{ width: `${Math.max(20, (item.value / (attributionData.funnel?.awareness || 1)) * 100)}%`, minWidth: '60px' }}>
                            {i === 0 ? '100%' : `${((item.value / (attributionData.funnel?.awareness || 1)) * 100).toFixed(1)}%`}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="font-outfit text-sm flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-swave-primary" />AI Recommendations
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {attributionData.recommendations?.map((rec, i) => (
                        <div key={i} className="p-3 bg-swave-primary/10 rounded-lg border border-swave-primary/30">
                          <div className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-swave-primary mt-0.5 flex-shrink-0" />
                            <span className="text-sm">{rec}</span>
                          </div>
                        </div>
                      ))}
                      <div className="p-3 bg-swave-bg rounded-lg">
                        <div className="text-xs text-swave-text-muted mb-1">Best Performing</div>
                        <div className="flex gap-3">
                          <span className="px-2 py-1 bg-swave-primary/20 text-swave-primary rounded text-xs capitalize">{attributionData.top_performers?.best_platform || 'N/A'}</span>
                          <span className="px-2 py-1 bg-purple-500/20 text-purple-400 rounded text-xs capitalize">{attributionData.top_performers?.best_content_type || 'N/A'}</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </>
          ) : !selectedClient && (
            <Card className="bg-swave-surface border-swave-border">
              <CardContent className="py-12 text-center">
                <PieChart className="w-12 h-12 mx-auto mb-4 text-swave-text-muted opacity-50" />
                <h3 className="text-lg font-medium mb-2">Select a Client</h3>
                <p className="text-swave-text-muted">Choose a client above to view their advanced analytics</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Export Reports Tab */}
      {analyticsTab === 'export' && (
        <div className="space-y-6">
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle className="font-outfit text-base flex items-center gap-2">
                <Download className="w-5 h-5 text-cyan-500" />Export Reports
              </CardTitle>
              <CardDescription>Generate branded reports for clients with watermark options</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="flex-1 min-w-[200px]">
                  <Label className="text-xs">Select Client</Label>
                  <select value={selectedClient || ''} onChange={(e) => setSelectedClient(e.target.value)} className="w-full mt-1 bg-swave-bg border border-swave-border rounded-lg p-2 text-sm">
                    <option value="">Choose a client...</option>
                    {clients?.filter(c => c.role !== 'admin').map(client => (
                      <option key={client.id} value={client.id}>{client.business_name || client.email}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label className="text-xs mb-2 block">Report Type</Label>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {[
                      { id: 'performance', label: 'Performance Report', icon: BarChart3, desc: 'Monthly content performance' },
                      { id: 'roi', label: 'ROI Analysis', icon: DollarSign, desc: 'Return on investment metrics' },
                      { id: 'competitive', label: 'Competitive Intel', icon: Target, desc: 'Competitor comparison' },
                      { id: 'growth', label: 'Growth Plan', icon: TrendingUp, desc: 'AI-generated strategy' },
                    ].map(report => (
                      <div key={report.id} className="p-4 bg-swave-bg rounded-lg border border-swave-border hover:border-swave-primary/50 cursor-pointer transition-all">
                        <report.icon className="w-6 h-6 text-swave-primary mb-2" />
                        <div className="font-medium text-sm">{report.label}</div>
                        <div className="text-xs text-swave-text-muted">{report.desc}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-4 bg-swave-bg rounded-lg border border-swave-border">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <Label className="text-sm font-medium">Include "Powered by Swave" Watermark</Label>
                      <p className="text-xs text-swave-text-muted mt-1">Add subtle branding to exported reports</p>
                    </div>
                    <button
                      onClick={() => setExportSettings({...exportSettings, includeWatermark: !exportSettings.includeWatermark})}
                      className={`relative w-12 h-6 rounded-full transition-colors ${exportSettings.includeWatermark ? 'bg-swave-primary' : 'bg-swave-border'}`}
                      data-testid="watermark-toggle"
                    >
                      <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${exportSettings.includeWatermark ? 'translate-x-7' : 'translate-x-1'}`} />
                    </button>
                  </div>

                  {exportSettings.includeWatermark && (
                    <div className="mt-4 p-4 bg-white rounded-lg">
                      <div className="text-gray-800 text-sm mb-8">
                        <div className="font-bold text-lg mb-2">Monthly Performance Report</div>
                        <div className="text-gray-600">Client: Sample Business</div>
                        <div className="text-gray-600">Period: January 2026</div>
                        <div className="h-20 bg-gray-100 rounded mt-4 flex items-center justify-center text-gray-400">[Report Content Preview]</div>
                      </div>
                      <div className="text-center text-[10px] text-gray-400 border-t border-gray-200 pt-3">
                        Powered by <span className="text-teal-500 font-medium">Swave</span> • Growth Operating System
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <Label className="text-xs mb-2 block">Export Format</Label>
                  <div className="flex gap-3">
                    {[{ id: 'pdf', label: 'PDF Document' }, { id: 'png', label: 'PNG Image' }, { id: 'csv', label: 'CSV Data' }].map(format => (
                      <button
                        key={format.id}
                        onClick={() => setExportSettings({...exportSettings, format: format.id})}
                        className={`px-4 py-2 rounded-lg text-sm transition-all ${exportSettings.format === format.id ? 'bg-swave-primary text-white' : 'bg-swave-bg border border-swave-border hover:border-swave-primary/50'}`}
                      >
                        {format.label}
                      </button>
                    ))}
                  </div>
                </div>

                <Button onClick={exportReport} disabled={!selectedClient || exportingReport} className="w-full bg-swave-primary hover:bg-swave-primary-glow" data-testid="export-report-btn">
                  {exportingReport ? (<><Loader2 className="w-4 h-4 mr-2 animate-spin" />Generating Report...</>) : (<><Download className="w-4 h-4 mr-2" />Export Report</>)}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-swave-primary/10 to-swave-secondary/10 border-swave-primary/30">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-swave-primary flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-medium text-sm mb-1">Strategic Watermark Placement</div>
                  <div className="text-xs text-swave-text-muted">
                    The "Powered by Swave" watermark appears subtly in exported reports, helping clients' teams and stakeholders discover your platform. Great for word-of-mouth growth when reports are shared internally or with investors.
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};
