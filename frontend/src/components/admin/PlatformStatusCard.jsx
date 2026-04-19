import { useState, useEffect } from 'react';
import { Instagram, Facebook, CheckCircle2, AlertTriangle, XCircle, Shield, RefreshCw, Loader2, Send } from 'lucide-react';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const levelConfig = {
  ready: { icon: CheckCircle2, color: 'text-green-400', bg: 'bg-green-500/10' },
  connected_no_publish: { icon: Shield, color: 'text-blue-400', bg: 'bg-blue-500/10' },
  incomplete: { icon: AlertTriangle, color: 'text-amber-400', bg: 'bg-amber-500/10' },
  reconnect_required: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10' },
  error: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10' },
  not_connected: { icon: Instagram, color: 'text-swave-text-muted', bg: 'bg-swave-bg' },
};

export const PlatformStatusCard = ({ clientId }) => {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!clientId) return;
    const load = async () => {
      try {
        const token = localStorage.getItem('swave_token');
        const res = await axios.get(`${API_URL}/integrations/meta/status?client_id=${clientId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setStatus(res.data);
      } catch {
        // Silent fail
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [clientId]);

  const handleRequestReconnect = async () => {
    try {
      const token = localStorage.getItem('swave_token');
      await axios.post(`${API_URL}/integrations/meta/request-reconnect`, { client_id: clientId }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Reconnect request sent to client');
    } catch {
      toast.error('Failed to send request');
    }
  };

  if (loading) {
    return (
      <div className="rounded-lg border border-swave-border bg-swave-bg p-3 animate-pulse" data-testid="platform-status-loading">
        <div className="h-4 bg-swave-surface rounded w-1/2 mb-2" />
        <div className="h-3 bg-swave-surface rounded w-3/4" />
      </div>
    );
  }

  if (!status) return null;

  const readiness = status.readiness || { level: 'not_connected' };
  const cfg = levelConfig[readiness.level] || levelConfig.not_connected;
  const Icon = cfg.icon;
  const account = status.account;

  return (
    <div className="rounded-lg border border-swave-border bg-swave-bg p-3 space-y-2" data-testid="platform-status-card">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Instagram className="w-4 h-4 text-pink-500" />
          <span className="text-xs font-semibold">Platform Connection</span>
        </div>
        <Badge className={`${cfg.bg} ${cfg.color} border-none text-[10px]`} data-testid="admin-connection-badge">
          <Icon className="w-3 h-3 mr-1" />
          {readiness.label}
        </Badge>
      </div>

      {account && status.connected ? (
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-medium" data-testid="admin-ig-username">@{account.platform_username}</span>
            <span className="text-swave-text-muted">({account.account_type})</span>
            {account.fb_page_name && (
              <>
                <Facebook className="w-3 h-3 text-blue-500 ml-1" />
                <span className="text-swave-text-muted truncate">{account.fb_page_name}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-3 text-[10px] text-swave-text-muted">
            <span>Token: <span className={status.token_status === 'valid' ? 'text-green-400' : status.token_status === 'expiring_soon' ? 'text-amber-400' : 'text-red-400'}>{status.token_status?.replace('_', ' ')}</span></span>
            <span>Publish: <span className={status.publish_ready ? 'text-green-400' : 'text-amber-400'}>{status.publish_ready ? 'Ready' : 'Not ready'}</span></span>
            {account.last_sync_at && <span>Synced: {new Date(account.last_sync_at).toLocaleDateString()}</span>}
          </div>
          {readiness.level === 'reconnect_required' && (
            <Button size="sm" variant="outline" onClick={handleRequestReconnect} className="border-swave-border text-xs h-7 mt-1" data-testid="admin-request-reconnect">
              <Send className="w-3 h-3 mr-1" />
              Request Reconnect
            </Button>
          )}
        </div>
      ) : (
        <p className="text-xs text-swave-text-muted">{readiness.message}</p>
      )}
    </div>
  );
};
