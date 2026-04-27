import { useState, useEffect } from 'react';
import { Sparkles, Target, AlertTriangle, CheckCircle2, Eye, Loader2, RefreshCw, ChevronRight, Info } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const priorityStyles = {
  high: { bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-l-red-400' },
  medium: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-l-amber-400' },
  low: { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-l-blue-400' },
};

export const AIStrategyPanel = ({ clientId, compact = false }) => {
  const [strategy, setStrategy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadStrategy = async () => {
    if (!clientId) return;
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.get(`${API_URL}/ai-strategies/${clientId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStrategy(res.data);
    } catch (err) {
      console.error('Failed to load strategy:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { loadStrategy(); }, [clientId]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadStrategy();
  };

  if (loading) {
    return (
      <Card className="bg-swave-surface border-swave-border" data-testid="ai-strategy-loading">
        <CardContent className="p-4 flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-swave-text-muted" />
          <span className="text-sm text-swave-text-muted">Generating strategy...</span>
        </CardContent>
      </Card>
    );
  }

  if (!strategy) return null;

  const actions = strategy.recommended_actions || [];
  const monitoring = strategy.monitoring_items || [];
  const confidence = strategy.confidence_notes || [];
  const dataSources = strategy.data_sources_used || [];

  if (compact) {
    return (
      <Card className="bg-swave-surface border-swave-border" data-testid="ai-strategy-compact">
        <CardContent className="p-3 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <span className="text-xs font-semibold">AI Strategy</span>
              {strategy.generated_by === 'ai' && <Badge className="bg-purple-500/10 text-purple-300 border-none text-[9px]">GPT</Badge>}
            </div>
            <Button size="sm" variant="ghost" onClick={handleRefresh} disabled={refreshing} className="h-6 w-6 p-0">
              <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
            </Button>
          </div>
          <p className="text-xs text-swave-text-muted">{strategy.current_state}</p>
          {strategy.primary_bottleneck && (
            <div className="flex items-start gap-2 p-2 rounded bg-amber-500/5 border border-amber-500/20">
              <Target className="w-3.5 h-3.5 text-amber-400 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-amber-300">{strategy.primary_bottleneck}</p>
            </div>
          )}
          {actions.length > 0 && (
            <div className="space-y-1">
              {actions.slice(0, 2).map((a, i) => (
                <div key={i} className="flex items-center gap-2 text-xs text-swave-text-muted">
                  <ChevronRight className="w-3 h-3 text-swave-primary flex-shrink-0" />
                  <span>{a.action}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-swave-surface border-swave-border" data-testid="ai-strategy-panel">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-purple-400" />
            Growth Strategy
            {strategy.generated_by === 'ai' && <Badge className="bg-purple-500/10 text-purple-300 border-none text-[10px]">AI-Generated</Badge>}
            {strategy.generated_by === 'rule_based' && <Badge className="bg-swave-bg text-swave-text-muted border-none text-[10px]">Data-Driven</Badge>}
          </CardTitle>
          <Button size="sm" variant="outline" onClick={handleRefresh} disabled={refreshing} className="border-swave-border h-7 text-xs" data-testid="refresh-strategy-btn">
            <RefreshCw className={`w-3 h-3 mr-1 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
        <CardDescription className="text-xs">
          Based on: {dataSources.join(', ') || 'available data'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Current State */}
        <div className="p-3 rounded-lg bg-swave-bg">
          <p className="text-xs font-medium text-swave-text mb-1">Current State</p>
          <p className="text-sm text-swave-text-muted">{strategy.current_state}</p>
        </div>

        {/* Primary Bottleneck */}
        {strategy.primary_bottleneck && (
          <div className="p-3 rounded-lg border border-amber-500/20 bg-amber-500/5">
            <div className="flex items-start gap-2">
              <Target className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs font-medium text-amber-400">Primary Bottleneck</p>
                <p className="text-sm text-swave-text-muted mt-0.5">{strategy.primary_bottleneck}</p>
              </div>
            </div>
          </div>
        )}

        {/* Recommended Actions */}
        {actions.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-swave-text">Recommended Actions</p>
            {actions.map((action, i) => {
              const pStyle = priorityStyles[action.priority] || priorityStyles.medium;
              return (
                <div key={i} className={`p-2.5 rounded-lg border-l-2 ${pStyle.border} bg-swave-bg`}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-medium">{action.action}</p>
                    <Badge className={`${pStyle.bg} ${pStyle.text} border-none text-[9px] flex-shrink-0`}>{action.priority}</Badge>
                  </div>
                  <p className="text-[11px] text-swave-text-muted mt-1">{action.rationale}</p>
                  {action.service_alignment && (
                    <Badge className="bg-swave-surface text-swave-text-muted border-none text-[9px] mt-1">{action.service_alignment}</Badge>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Monitoring Items */}
        {monitoring.length > 0 && (
          <div>
            <p className="text-xs font-medium text-swave-text mb-1.5 flex items-center gap-1">
              <Eye className="w-3 h-3" /> What to Monitor
            </p>
            <div className="flex flex-wrap gap-1.5">
              {monitoring.map((item, i) => (
                <Badge key={i} className="bg-swave-bg text-swave-text-muted border-none text-[10px]">{item}</Badge>
              ))}
            </div>
          </div>
        )}

        {/* Confidence Notes */}
        {confidence.length > 0 && (
          <div className="p-2.5 rounded-lg bg-swave-bg border border-swave-border">
            <p className="text-[10px] font-medium text-swave-text-muted flex items-center gap-1 mb-1">
              <Info className="w-3 h-3" /> Data Limitations
            </p>
            {confidence.map((note, i) => (
              <p key={i} className="text-[10px] text-swave-text-muted">{note}</p>
            ))}
          </div>
        )}

        {strategy.generated_at && (
          <p className="text-[10px] text-swave-text-muted text-right">
            Generated {new Date(strategy.generated_at).toLocaleString()}
          </p>
        )}
      </CardContent>
    </Card>
  );
};
