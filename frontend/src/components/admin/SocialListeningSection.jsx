// SocialListeningSection.jsx - Admin Social Listening Management
import { useState, useEffect } from 'react';
import { 
  Ear, Search, Hash, Users, TrendingUp, AlertCircle, Plus, X, Loader2,
  Settings2, ChevronRight, Target, Lightbulb, BarChart3, Globe, RefreshCw,
  ArrowUpRight, ThumbsUp, ThumbsDown, Minus, Instagram, Facebook, Twitter, Music
} from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { toast } from 'sonner';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const platformIcons = {
  instagram: Instagram,
  facebook: Facebook,
  twitter: Twitter,
  tiktok: Music
};

const sentimentColors = {
  positive: { bg: 'bg-green-500/10', text: 'text-green-500', icon: ThumbsUp },
  negative: { bg: 'bg-red-500/10', text: 'text-red-500', icon: ThumbsDown },
  neutral: { bg: 'bg-gray-500/10', text: 'text-gray-400', icon: Minus }
};

export default function SocialListeningSection({ clients }) {
  const [selectedClient, setSelectedClient] = useState(null);
  const [config, setConfig] = useState(null);
  const [insights, setInsights] = useState([]);
  const [strategies, setStrategies] = useState([]);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  
  // Form states
  const [newKeyword, setNewKeyword] = useState('');
  const [newHashtag, setNewHashtag] = useState('');
  const [newCompetitor, setNewCompetitor] = useState('');

  useEffect(() => {
    loadOverview();
  }, []);

  useEffect(() => {
    if (selectedClient) {
      loadClientConfig();
      loadClientInsights();
      loadClientStrategies();
    }
  }, [selectedClient]);

  const loadOverview = async () => {
    try {
      const res = await axios.get(`${API_URL}/social-listening/overview`);
      setOverview(res.data);
    } catch (err) {
      console.log('Could not load overview');
    }
  };

  const loadClientConfig = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/social-listening/config/${selectedClient}`);
      setConfig(res.data);
    } catch (err) {
      toast.error('Failed to load configuration');
    } finally {
      setLoading(false);
    }
  };

  const loadClientInsights = async () => {
    try {
      const res = await axios.get(`${API_URL}/social-listening/insights/${selectedClient}`);
      setInsights(res.data.insights || []);
    } catch (err) {
      console.log('Could not load insights');
    }
  };

  const loadClientStrategies = async () => {
    try {
      const res = await axios.get(`${API_URL}/social-listening/strategies/${selectedClient}`);
      setStrategies(res.data.strategies || []);
    } catch (err) {
      console.log('Could not load strategies');
    }
  };

  const updateConfig = async (updates) => {
    if (!selectedClient || !config) return;
    
    try {
      const newConfig = { ...config, ...updates };
      await axios.put(`${API_URL}/social-listening/config/${selectedClient}`, newConfig);
      setConfig(newConfig);
      toast.success('Configuration updated');
      loadOverview();
    } catch (err) {
      toast.error('Failed to update configuration');
    }
  };

  const addKeyword = () => {
    if (!newKeyword.trim()) return;
    const keywords = [...(config?.keywords || []), newKeyword.trim()];
    updateConfig({ keywords });
    setNewKeyword('');
  };

  const removeKeyword = (keyword) => {
    const keywords = (config?.keywords || []).filter(k => k !== keyword);
    updateConfig({ keywords });
  };

  const addHashtag = () => {
    if (!newHashtag.trim()) return;
    const tag = newHashtag.trim().startsWith('#') ? newHashtag.trim() : `#${newHashtag.trim()}`;
    const hashtags = [...(config?.hashtags || []), tag];
    updateConfig({ hashtags });
    setNewHashtag('');
  };

  const removeHashtag = (hashtag) => {
    const hashtags = (config?.hashtags || []).filter(h => h !== hashtag);
    updateConfig({ hashtags });
  };

  const addCompetitor = () => {
    if (!newCompetitor.trim()) return;
    const competitors = [...(config?.competitors || []), newCompetitor.trim()];
    updateConfig({ competitors });
    setNewCompetitor('');
  };

  const removeCompetitor = (competitor) => {
    const competitors = (config?.competitors || []).filter(c => c !== competitor);
    updateConfig({ competitors });
  };

  const togglePlatform = (platform) => {
    const platforms = config?.platforms || [];
    const newPlatforms = platforms.includes(platform)
      ? platforms.filter(p => p !== platform)
      : [...platforms, platform];
    updateConfig({ platforms: newPlatforms });
  };

  const getClientName = (clientId) => {
    const client = clients?.find(c => c.id === clientId);
    return client?.business_name || 'Unknown Client';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-outfit text-xl font-bold flex items-center gap-2">
            <Ear className="w-6 h-6 text-swave-primary" />
            Social Listening
          </h2>
          <p className="text-sm text-swave-text-muted">Monitor client data for insights and strategy creation</p>
        </div>
        <Button
          onClick={loadOverview}
          variant="outline"
          className="border-swave-border"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-swave-border pb-2">
        {[
          { id: 'overview', label: 'Overview', icon: BarChart3 },
          { id: 'configure', label: 'Configure', icon: Settings2 },
          { id: 'insights', label: 'Insights', icon: Search },
          { id: 'strategies', label: 'AI Strategies', icon: Lightbulb }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              activeTab === tab.id 
                ? 'bg-swave-primary text-white' 
                : 'text-swave-text-muted hover:bg-swave-surface'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Client Selector */}
      {activeTab !== 'overview' && (
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-4">
            <label className="text-sm text-swave-text-muted mb-2 block">Select Client</label>
            <select
              value={selectedClient || ''}
              onChange={(e) => setSelectedClient(e.target.value)}
              className="w-full bg-swave-bg border border-swave-border rounded-lg px-4 py-2 text-white"
              data-testid="social-listening-client-select"
            >
              <option value="">Choose a client...</option>
              {clients?.map(client => (
                <option key={client.id} value={client.id}>
                  {client.business_name}
                </option>
              ))}
            </select>
          </CardContent>
        </Card>
      )}

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          {/* Summary Stats */}
          <div className="grid grid-cols-4 gap-4">
            <Card className="bg-swave-surface border-swave-border">
              <CardContent className="p-4 text-center">
                <Users className="w-8 h-8 text-swave-primary mx-auto mb-2" />
                <p className="text-2xl font-bold">{overview?.total_clients || 0}</p>
                <p className="text-sm text-swave-text-muted">Clients Configured</p>
              </CardContent>
            </Card>
            <Card className="bg-swave-surface border-swave-border">
              <CardContent className="p-4 text-center">
                <Search className="w-8 h-8 text-blue-500 mx-auto mb-2" />
                <p className="text-2xl font-bold">
                  {overview?.clients?.reduce((sum, c) => sum + c.keywords_count, 0) || 0}
                </p>
                <p className="text-sm text-swave-text-muted">Keywords Tracked</p>
              </CardContent>
            </Card>
            <Card className="bg-swave-surface border-swave-border">
              <CardContent className="p-4 text-center">
                <Hash className="w-8 h-8 text-pink-500 mx-auto mb-2" />
                <p className="text-2xl font-bold">
                  {overview?.clients?.reduce((sum, c) => sum + c.hashtags_count, 0) || 0}
                </p>
                <p className="text-sm text-swave-text-muted">Hashtags Monitored</p>
              </CardContent>
            </Card>
            <Card className="bg-swave-surface border-swave-border">
              <CardContent className="p-4 text-center">
                <TrendingUp className="w-8 h-8 text-green-500 mx-auto mb-2" />
                <p className="text-2xl font-bold">
                  {overview?.clients?.reduce((sum, c) => sum + c.total_insights, 0) || 0}
                </p>
                <p className="text-sm text-swave-text-muted">Insights Captured</p>
              </CardContent>
            </Card>
          </div>

          {/* Client List */}
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle className="text-base">Client Monitoring Status</CardTitle>
            </CardHeader>
            <CardContent>
              {overview?.clients?.length > 0 ? (
                <div className="space-y-3">
                  {overview.clients.map(client => (
                    <div 
                      key={client.client_id}
                      className="flex items-center justify-between p-3 bg-swave-bg rounded-lg border border-swave-border hover:border-swave-primary/50 transition-colors cursor-pointer"
                      onClick={() => { setSelectedClient(client.client_id); setActiveTab('configure'); }}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-swave-primary/20 flex items-center justify-center">
                          <Ear className="w-5 h-5 text-swave-primary" />
                        </div>
                        <div>
                          <p className="font-medium">{client.client_name}</p>
                          <div className="flex items-center gap-3 text-xs text-swave-text-muted">
                            <span>{client.keywords_count} keywords</span>
                            <span>•</span>
                            <span>{client.hashtags_count} hashtags</span>
                            <span>•</span>
                            <span>{client.competitors_count} competitors</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className="bg-blue-500/10 text-blue-400">
                          {client.total_insights} insights
                        </Badge>
                        <ChevronRight className="w-5 h-5 text-swave-text-muted" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-swave-text-muted">
                  <Ear className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No clients configured for social listening yet</p>
                  <p className="text-sm mt-1">Select a client to start monitoring</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Configure Tab */}
      {activeTab === 'configure' && selectedClient && config && (
        <div className="grid md:grid-cols-2 gap-6">
          {/* Keywords */}
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Search className="w-5 h-5 text-blue-500" />
                Keywords
              </CardTitle>
              <CardDescription>Track mentions of these terms</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Input
                  value={newKeyword}
                  onChange={(e) => setNewKeyword(e.target.value)}
                  placeholder="Add keyword..."
                  className="bg-swave-bg border-swave-border"
                  onKeyPress={(e) => e.key === 'Enter' && addKeyword()}
                  data-testid="add-keyword-input"
                />
                <Button onClick={addKeyword} className="bg-swave-primary">
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {config.keywords?.map((keyword, i) => (
                  <Badge key={i} className="bg-blue-500/10 text-blue-400 pl-3 pr-1 py-1">
                    {keyword}
                    <button onClick={() => removeKeyword(keyword)} className="ml-2 hover:text-white">
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
                {(!config.keywords || config.keywords.length === 0) && (
                  <p className="text-sm text-swave-text-muted">No keywords configured</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Hashtags */}
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Hash className="w-5 h-5 text-pink-500" />
                Hashtags
              </CardTitle>
              <CardDescription>Monitor these hashtags across platforms</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Input
                  value={newHashtag}
                  onChange={(e) => setNewHashtag(e.target.value)}
                  placeholder="Add hashtag..."
                  className="bg-swave-bg border-swave-border"
                  onKeyPress={(e) => e.key === 'Enter' && addHashtag()}
                  data-testid="add-hashtag-input"
                />
                <Button onClick={addHashtag} className="bg-swave-primary">
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {config.hashtags?.map((hashtag, i) => (
                  <Badge key={i} className="bg-pink-500/10 text-pink-400 pl-3 pr-1 py-1">
                    {hashtag}
                    <button onClick={() => removeHashtag(hashtag)} className="ml-2 hover:text-white">
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
                {(!config.hashtags || config.hashtags.length === 0) && (
                  <p className="text-sm text-swave-text-muted">No hashtags configured</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Competitors */}
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Target className="w-5 h-5 text-orange-500" />
                Competitors
              </CardTitle>
              <CardDescription>Track competitor accounts and activity</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Input
                  value={newCompetitor}
                  onChange={(e) => setNewCompetitor(e.target.value)}
                  placeholder="@competitor_handle"
                  className="bg-swave-bg border-swave-border"
                  onKeyPress={(e) => e.key === 'Enter' && addCompetitor()}
                  data-testid="add-competitor-input"
                />
                <Button onClick={addCompetitor} className="bg-swave-primary">
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {config.competitors?.map((competitor, i) => (
                  <Badge key={i} className="bg-orange-500/10 text-orange-400 pl-3 pr-1 py-1">
                    {competitor}
                    <button onClick={() => removeCompetitor(competitor)} className="ml-2 hover:text-white">
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
                {(!config.competitors || config.competitors.length === 0) && (
                  <p className="text-sm text-swave-text-muted">No competitors configured</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Platforms */}
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Globe className="w-5 h-5 text-cyan-500" />
                Platforms
              </CardTitle>
              <CardDescription>Select platforms to monitor</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                {Object.entries(platformIcons).map(([platform, Icon]) => (
                  <button
                    key={platform}
                    onClick={() => togglePlatform(platform)}
                    className={`flex items-center gap-2 p-3 rounded-lg border transition-colors ${
                      config.platforms?.includes(platform)
                        ? 'border-swave-primary bg-swave-primary/10 text-swave-primary'
                        : 'border-swave-border bg-swave-bg text-swave-text-muted hover:border-swave-primary/50'
                    }`}
                    data-testid={`platform-toggle-${platform}`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="capitalize">{platform}</span>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Insights Tab */}
      {activeTab === 'insights' && selectedClient && (
        <div className="space-y-4">
          {insights.length > 0 ? (
            insights.map((insight, i) => {
              const sentiment = sentimentColors[insight.sentiment] || sentimentColors.neutral;
              const PlatformIcon = platformIcons[insight.platform] || Globe;
              const SentimentIcon = sentiment.icon;
              
              return (
                <Card key={i} className="bg-swave-surface border-swave-border">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                      <div className={`w-10 h-10 rounded-lg ${sentiment.bg} flex items-center justify-center`}>
                        <SentimentIcon className={`w-5 h-5 ${sentiment.text}`} />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge className="bg-swave-bg capitalize">{insight.type}</Badge>
                          <PlatformIcon className="w-4 h-4 text-swave-text-muted" />
                          <span className="text-xs text-swave-text-muted">
                            {new Date(insight.captured_at).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-sm">{insight.content}</p>
                        {insight.engagement && (
                          <p className="text-xs text-swave-text-muted mt-2">
                            Engagement: {insight.engagement.toLocaleString()}
                          </p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          ) : (
            <Card className="bg-swave-surface border-swave-border">
              <CardContent className="py-12 text-center">
                <Search className="w-12 h-12 text-swave-text-muted mx-auto mb-4 opacity-50" />
                <p className="text-swave-text-muted">No insights captured yet</p>
                <p className="text-sm text-swave-text-muted mt-1">
                  Configure keywords and hashtags to start monitoring
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Strategies Tab */}
      {activeTab === 'strategies' && selectedClient && (
        <div className="space-y-4">
          {strategies.length > 0 ? (
            strategies.map((strategy, i) => (
              <Card key={i} className="bg-swave-surface border-swave-border">
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      strategy.priority === 'high' ? 'bg-red-500/10' : 'bg-yellow-500/10'
                    }`}>
                      <Lightbulb className={`w-5 h-5 ${
                        strategy.priority === 'high' ? 'text-red-500' : 'text-yellow-500'
                      }`} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h4 className="font-semibold">{strategy.title}</h4>
                        <Badge className={`capitalize ${
                          strategy.priority === 'high' 
                            ? 'bg-red-500/10 text-red-400' 
                            : 'bg-yellow-500/10 text-yellow-400'
                        }`}>
                          {strategy.priority} priority
                        </Badge>
                      </div>
                      <p className="text-sm text-swave-text-muted mb-3">{strategy.description}</p>
                      {strategy.action_items && (
                        <div className="space-y-1">
                          {strategy.action_items.map((item, j) => (
                            <div key={j} className="flex items-center gap-2 text-sm">
                              <ArrowUpRight className="w-4 h-4 text-swave-primary" />
                              <span>{item}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card className="bg-swave-surface border-swave-border">
              <CardContent className="py-12 text-center">
                <Lightbulb className="w-12 h-12 text-swave-text-muted mx-auto mb-4 opacity-50" />
                <p className="text-swave-text-muted">No strategies generated yet</p>
                <p className="text-sm text-swave-text-muted mt-1">
                  Capture insights to generate AI-powered strategies
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* No client selected message */}
      {activeTab !== 'overview' && !selectedClient && (
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="py-12 text-center">
            <Users className="w-12 h-12 text-swave-text-muted mx-auto mb-4 opacity-50" />
            <p className="text-swave-text-muted">Select a client to view their social listening data</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
