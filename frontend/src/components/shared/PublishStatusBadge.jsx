import { Instagram, Loader2, CheckCircle2, XCircle, Clock, RefreshCw, AlertTriangle } from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';

const publishConfig = {
  not_connected: { icon: AlertTriangle, color: 'text-gray-400', bg: 'bg-gray-500/10', label: 'Not Connected' },
  pending: { icon: Clock, color: 'text-blue-400', bg: 'bg-blue-500/10', label: 'Pending' },
  publishing: { icon: Loader2, color: 'text-purple-400', bg: 'bg-purple-500/10', label: 'Publishing...' },
  published: { icon: CheckCircle2, color: 'text-green-400', bg: 'bg-green-500/10', label: 'Live on IG' },
  failed: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10', label: 'Publish Failed' },
  retry_pending: { icon: RefreshCw, color: 'text-amber-400', bg: 'bg-amber-500/10', label: 'Retry Pending' },
};

export const PublishStatusBadge = ({ status, error, onRetry, showRetry = false, compact = false }) => {
  if (!status) return null;

  const cfg = publishConfig[status] || publishConfig.pending;
  const Icon = cfg.icon;
  const isAnimated = status === 'publishing';

  if (compact) {
    return (
      <span className={`inline-flex items-center gap-1 text-[10px] ${cfg.color}`} data-testid="publish-status-compact">
        <Icon className={`w-3 h-3 ${isAnimated ? 'animate-spin' : ''}`} />
        {cfg.label}
      </span>
    );
  }

  return (
    <div className="inline-flex items-center gap-2" data-testid="publish-status-badge">
      <Badge className={`${cfg.bg} ${cfg.color} border-none text-xs`}>
        <Icon className={`w-3 h-3 mr-1 ${isAnimated ? 'animate-spin' : ''}`} />
        {cfg.label}
      </Badge>
      {(status === 'failed' || status === 'retry_pending') && showRetry && onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry} className="h-6 text-[10px] border-red-500/30 text-red-400 hover:bg-red-500/10" data-testid="retry-publish-btn">
          <RefreshCw className="w-3 h-3 mr-1" />
          Retry
        </Button>
      )}
      {status === 'failed' && error && (
        <span className="text-[10px] text-red-400 max-w-[200px] truncate" title={error}>{error}</span>
      )}
    </div>
  );
};
