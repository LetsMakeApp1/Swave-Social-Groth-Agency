// SocialListeningSection.jsx - Real Platform Insights (replaces mocked social listening)
import { useState, useEffect } from 'react';
import { 
  Instagram, Facebook, Users, TrendingUp, Loader2,
  RefreshCw, BarChart3, Eye, Heart, MessageCircle, Link2,
  AlertTriangle, CheckCircle2, XCircle, ArrowUpRight, ArrowDownRight, Image
} from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Badge } from '../ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { toast } from 'sonner';
import axios from 'axios';
import { AIStrategyPanel } from '../shared/AIStrategyPanel';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const MetricCard = ({ label, value, icon: Icon, color = 'text-swave-primary', trend }) => (
  <div className="rounded-lg border border-swave-border bg-swave-bg p-3">
    <div className="flex items-center justify-between mb-1">
      <span className="text-[10px] text-swave-text-muted uppercase tracking-wider">{label}</span>
      <Icon className={`w-3.5 h-3.5 ${color}`} />
    </div>
    <p className="text-lg font-bold" data-testid={`metric-${label.toLowerCase().replace(/\s/g,'-')}`}>
      {typeof value === 'number' ? value.toLocaleString() : (value || '—')}
    </p>
    {trend !== undefined && trend !== null && (
      <div className={`flex items-center gap-1 text-[10px] mt-1 ${trend >= 0 ? 'text-green-400' : 'text-red-400'}`}>
        {trend >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
        {Math.abs(trend).toFixed(1)}%
      </div>
    )}
  </div>
);

export default function SocialListeningSection({ clients }) {
  const [selectedClient, setSelectedClient] = useState(null);
  const [insights, setInsights] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    loadSummary();
  }, []);

  useEffect(() => {
    if (selectedClient) loadClientInsights(selectedClient);
  }, [selectedClient]);

  const loadSummary = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.get(`${API_URL}/platform-insights/summary`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSummary(res.data);
      // Auto-select first connected account
      if (res.data.accounts?.length > 0 && !selectedClient) {
        setSelectedClient(res.data.accounts[0].client_id);
      }
    } catch (err) {
      console.error('Failed to load insights summary:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadClientInsights = async (clientId) => {
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.get(`${API_URL}/platform-insights/account/${clientId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setInsights(res.data);
    } catch (err) {
      console.error('Failed to load client insights:', err);
    }
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    try {
      const token = localStorage.getItem('swave_token');
      const params = selectedClient ? `?client_id=${selectedClient}` : '';
      await axios.post(`${API_URL}/platform-insights/sync-now${params}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Sync completed');
      if (selectedClient) loadClientInsights(selectedClient);
      loadSummary();
    } catch (err) {
      toast.error('Sync failed');
    } finally {
      setSyncing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="w-6 h-6 animate-spin text-swave-text-muted" />
      </div>
    );
  }

  const connectedAccounts = summary?.accounts || [];
  const hasConnected = connectedAccounts.length > 0;

  return (
    <div className="space-y-4" data-testid="social-listening-section">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 bg-gradient-to-r from-pink-500/10 to-purple-500/10 rounded-xl p-3 border border-pink-500/20">
        <div>
          <h3 className="font-semibold text-sm">Platform Insights</h3>
          <p className="text-xs text-swave-text-muted">
            {hasConnected 
              ? `${connectedAccounts.length} connected account${connectedAccounts.length > 1 ? 's' : ''}`
              : 'Connect client Instagram accounts to see real insights'
            }
          </p>
        </div>
        <div className="flex items-center gap-2">
          {hasConnected && (
            <Select value={selectedClient || ''} onValueChange={setSelectedClient}>
              <SelectTrigger className="w-48 bg-swave-bg border-swave-border h-8 text-xs">
                <SelectValue placeholder="Select account" />
              </SelectTrigger>
              <SelectContent>
                {connectedAccounts.map(acc => (
                  <SelectItem key={acc.client_id} value={acc.client_id}>
                    @{acc.username || acc.business_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Button size="sm" variant="outline" onClick={handleSyncNow} disabled={syncing} className="border-swave-border" data-testid="sync-insights-btn">
            {syncing ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" /> : <RefreshCw className="w-3.5 h-3.5 mr-1" />}
            Sync Now
          </Button>
        </div>
      </div>

      {/* No Connected Accounts */}
      {!hasConnected && (
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="py-12 text-center">
            <Instagram className="w-12 h-12 text-pink-500/30 mx-auto mb-4" />
            <h3 className="font-semibold mb-2">No Connected Accounts</h3>
            <p className="text-sm text-swave-text-muted max-w-md mx-auto mb-4">
              When clients connect their Instagram Business accounts, real platform metrics will appear here — followers, reach, engagement, and post performance.
            </p>
            <p className="text-xs text-swave-text-muted">
              Clients can connect via Settings or during onboarding.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Connected Accounts Overview */}
      {hasConnected && !selectedClient && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {connectedAccounts.map(acc => (
            <Card 
              key={acc.client_id} 
              className="bg-swave-surface border-swave-border cursor-pointer hover:ring-1 hover:ring-pink-500/30 transition-all"
              onClick={() => setSelectedClient(acc.client_id)}
            >
              <CardContent className="p-3">
                <div className="flex items-center gap-2 mb-2">
                  <Instagram className="w-4 h-4 text-pink-500" />
                  <span className="font-semibold text-sm">@{acc.username}</span>
                </div>
                <p className="text-xs text-swave-text-muted mb-2">{acc.business_name}</p>
                <div className="flex items-center gap-4 text-xs">
                  <span><Users className="w-3 h-3 inline mr-1" />{(acc.followers_count || 0).toLocaleString()} followers</span>
                </div>
                {acc.last_sync_at && (
                  <p className="text-[10px] text-swave-text-muted mt-2">
                    Last synced: {new Date(acc.last_sync_at).toLocaleString()}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Client Detail View */}
      {hasConnected && selectedClient && insights && (
        <div className="space-y-4">
          {/* Account Header */}
          {insights.connected && insights.account ? (
            <>
              <Card className="bg-swave-surface border-swave-border">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    {insights.account.profile_picture_url ? (
                      <img src={insights.account.profile_picture_url} alt="" className="w-12 h-12 rounded-full" />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-pink-500/20 flex items-center justify-center">
                        <Instagram className="w-6 h-6 text-pink-500" />
                      </div>
                    )}
                    <div>
                      <h3 className="font-semibold" data-testid="insight-username">@{insights.account.username}</h3>
                      <p className="text-xs text-swave-text-muted">{insights.account.account_type} Account</p>
                    </div>
                    <div className="ml-auto text-right">
                      {insights.last_sync_at && (
                        <p className="text-[10px] text-swave-text-muted">
                          Synced: {new Date(insights.account.last_sync_at).toLocaleString()}
                        </p>
                      )}
                      <Badge className="bg-green-500/10 text-green-400 border-none text-[10px] mt-1">
                        <CheckCircle2 className="w-3 h-3 mr-1" />Connected
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <MetricCard label="Followers" value={insights.metrics?.followers_count || insights.account.followers_count} icon={Users} color="text-pink-400" />
                <MetricCard label="Media Posts" value={insights.metrics?.media_count || insights.account.media_count} icon={Image} color="text-blue-400" />
                <MetricCard 
                  label="Impressions (28d)" 
                  value={insights.metrics?.impressions} 
                  icon={Eye} 
                  color="text-purple-400" 
                />
                <MetricCard 
                  label="Reach (28d)" 
                  value={insights.metrics?.reach} 
                  icon={TrendingUp} 
                  color="text-green-400" 
                />
              </div>

              {insights.metrics?.total_recent_likes !== undefined && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <MetricCard label="Recent Likes" value={insights.metrics.total_recent_likes} icon={Heart} color="text-red-400" />
                  <MetricCard label="Recent Comments" value={insights.metrics.total_recent_comments} icon={MessageCircle} color="text-blue-400" />
                  <MetricCard label="Posts Analyzed" value={insights.metrics.recent_posts_fetched} icon={BarChart3} color="text-swave-primary" />
                </div>
              )}

              {/* Published Posts Performance */}
              {insights.posts_performance?.length > 0 && (
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Published Content Performance</CardTitle>
                    <CardDescription>Posts published through SWAVE with real metrics</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {insights.posts_performance.map(post => (
                      <div key={post.id} className="flex items-center justify-between p-2 rounded-lg bg-swave-bg text-xs">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium truncate">{post.title || 'Untitled'}</p>
                          <p className="text-swave-text-muted">
                            {post.platform_published_at ? new Date(post.platform_published_at).toLocaleDateString() : '—'}
                          </p>
                        </div>
                        {post.platform_metrics && (
                          <div className="flex items-center gap-3 text-swave-text-muted">
                            <span className="flex items-center gap-1"><Heart className="w-3 h-3 text-red-400" />{post.platform_metrics.likes || 0}</span>
                            <span className="flex items-center gap-1"><MessageCircle className="w-3 h-3 text-blue-400" />{post.platform_metrics.comments || 0}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              {/* Historical Trend */}
              {insights.history?.length > 1 && (
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Follower Trend</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-end gap-1 h-24">
                      {insights.history.slice(-14).map((snap, idx) => {
                        const followers = snap.account_metrics?.followers_count || 0;
                        const max = Math.max(...insights.history.slice(-14).map(s => s.account_metrics?.followers_count || 0));
                        const pct = max > 0 ? (followers / max) * 100 : 10;
                        return (
                          <div 
                            key={idx} 
                            className="flex-1 bg-pink-500/40 rounded-t hover:bg-pink-500/60 transition-colors"
                            style={{ height: `${Math.max(pct, 5)}%` }}
                            title={`${snap.snapshot_date}: ${followers.toLocaleString()} followers`}
                          />
                        );
                      })}
                    </div>
                    <div className="flex justify-between text-[10px] text-swave-text-muted mt-1">
                      <span>{insights.history[Math.max(0, insights.history.length - 14)]?.snapshot_date}</span>
                      <span>{insights.history[insights.history.length - 1]?.snapshot_date}</span>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Data Source Note */}
              {insights.metrics?.source === 'cached' && (
                <p className="text-xs text-amber-400 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  Showing cached data. Live API metrics will be available once Meta credentials are configured.
                </p>
              )}

              {/* AI Strategy for this client */}
              <AIStrategyPanel clientId={selectedClient} />
            </>
          ) : (
            <div className="space-y-4">
              <Card className="bg-swave-surface border-swave-border">
                <CardContent className="py-8 text-center">
                  <XCircle className="w-8 h-8 text-swave-text-muted mx-auto mb-3" />
                  <p className="text-sm text-swave-text-muted">No platform data available for this client.</p>
                  <p className="text-xs text-swave-text-muted mt-1">Client needs to connect their Instagram account first.</p>
                </CardContent>
              </Card>
              {/* Still show strategy even without platform data */}
              <AIStrategyPanel clientId={selectedClient} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
