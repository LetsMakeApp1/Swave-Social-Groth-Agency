import { useState, useEffect, useCallback } from 'react';
import { Instagram, Facebook, Link2, Unlink, RefreshCw, AlertTriangle, CheckCircle2, XCircle, Loader2, ExternalLink, Shield } from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';
import { Badge } from '../ui/badge';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const readinessStyles = {
  ready: { icon: CheckCircle2, color: 'text-green-400', bg: 'bg-green-500/10', border: 'border-green-500/30' },
  connected_no_publish: { icon: Shield, color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/30' },
  incomplete: { icon: AlertTriangle, color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30' },
  reconnect_required: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/30' },
  error: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/30' },
  not_connected: { icon: Link2, color: 'text-swave-text-muted', bg: 'bg-swave-bg', border: 'border-swave-border' },
};

export const ConnectedAccounts = ({ isAdmin = false, clientId = null }) => {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);

  const fetchStatus = useCallback(async () => {
    try {
      const token = localStorage.getItem('swave_token');
      const params = clientId ? `?client_id=${clientId}` : '';
      const res = await axios.get(`${API_URL}/integrations/meta/status${params}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStatus(res.data);
    } catch (err) {
      console.error('Failed to fetch meta status:', err);
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    fetchStatus();
    // Check URL params for connect result
    const params = new URLSearchParams(window.location.search);
    const connectResult = params.get('meta_connect');
    if (connectResult === 'success') {
      toast.success('Instagram account connected successfully!');
      fetchStatus();
      // Clean URL
      window.history.replaceState({}, '', window.location.pathname);
    } else if (connectResult === 'error') {
      const reason = params.get('reason') || 'unknown';
      toast.error(`Instagram connection failed: ${reason.replace(/_/g, ' ')}`);
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [fetchStatus]);

  const handleConnect = async () => {
    setConnecting(true);
    try {
      const token = localStorage.getItem('swave_token');
      const params = clientId ? `?client_id=${clientId}` : '';
      const res = await axios.get(`${API_URL}/integrations/meta/connect${params}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.auth_url) {
        window.location.href = res.data.auth_url;
      } else if (res.data.detail) {
        toast.error(res.data.detail);
      }
    } catch (err) {
      const detail = err.response?.data?.detail || 'Failed to start connection';
      toast.error(detail);
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    if (!window.confirm('Disconnect your Instagram account? Published content will remain live, but new publishing will be disabled.')) return;
    setDisconnecting(true);
    try {
      const token = localStorage.getItem('swave_token');
      await axios.post(`${API_URL}/integrations/meta/disconnect`, { client_id: clientId }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Instagram account disconnected');
      fetchStatus();
    } catch (err) {
      toast.error('Failed to disconnect');
    } finally {
      setDisconnecting(false);
    }
  };

  const handleReconnect = () => handleConnect();

  const handleRequestReconnect = async () => {
    if (!clientId) return;
    try {
      const token = localStorage.getItem('swave_token');
      await axios.post(`${API_URL}/integrations/meta/request-reconnect`, { client_id: clientId }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Reconnect request sent to client');
    } catch (err) {
      toast.error('Failed to send reconnect request');
    }
  };

  if (loading) {
    return (
      <Card className="bg-swave-surface border-swave-border" data-testid="connected-accounts-loading">
        <CardContent className="p-4 flex items-center gap-3">
          <Loader2 className="w-5 h-5 animate-spin text-swave-text-muted" />
          <span className="text-sm text-swave-text-muted">Loading connection status...</span>
        </CardContent>
      </Card>
    );
  }

  const connected = status?.connected;
  const account = status?.account;
  const readiness = status?.readiness || { level: 'not_connected' };
  const style = readinessStyles[readiness.level] || readinessStyles.not_connected;
  const ReadinessIcon = style.icon;

  return (
    <Card className={`bg-swave-surface border ${style.border}`} data-testid="connected-accounts-card">
      <CardContent className="p-4 space-y-3">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Instagram className="w-5 h-5 text-pink-500" />
            <h3 className="font-semibold text-sm">Instagram Connection</h3>
          </div>
          <Badge className={`${style.bg} ${style.color} border-none text-xs`} data-testid="connection-status-badge">
            <ReadinessIcon className="w-3 h-3 mr-1" />
            {readiness.label || 'Not Connected'}
          </Badge>
        </div>

        {/* Connected State */}
        {connected && account ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-swave-bg">
              {account.profile_picture_url ? (
                <img src={account.profile_picture_url} alt="" className="w-10 h-10 rounded-full" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-pink-500/20 flex items-center justify-center">
                  <Instagram className="w-5 h-5 text-pink-500" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-sm" data-testid="connected-username">@{account.platform_username}</p>
                <p className="text-xs text-swave-text-muted">{account.account_type} Account</p>
              </div>
              {account.followers_count > 0 && (
                <div className="text-right">
                  <p className="text-sm font-semibold">{account.followers_count.toLocaleString()}</p>
                  <p className="text-xs text-swave-text-muted">followers</p>
                </div>
              )}
            </div>

            {/* Details row */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              {account.fb_page_name && (
                <div className="flex items-center gap-1.5 p-2 rounded bg-swave-bg">
                  <Facebook className="w-3.5 h-3.5 text-blue-500" />
                  <span className="truncate">{account.fb_page_name}</span>
                </div>
              )}
              {status.token_status && (
                <div className={`flex items-center gap-1.5 p-2 rounded bg-swave-bg ${status.token_status === 'expired' ? 'text-red-400' : status.token_status === 'expiring_soon' ? 'text-amber-400' : 'text-green-400'}`}>
                  <Shield className="w-3.5 h-3.5" />
                  <span>Token: {status.token_status.replace('_', ' ')}</span>
                </div>
              )}
            </div>

            {/* Readiness message */}
            <p className={`text-xs ${style.color}`}>{readiness.message}</p>

            {/* Actions */}
            <div className="flex items-center gap-2 pt-1">
              {readiness.level === 'reconnect_required' ? (
                <Button size="sm" onClick={handleReconnect} className="bg-red-500 hover:bg-red-600 text-white" data-testid="reconnect-btn">
                  <RefreshCw className="w-3.5 h-3.5 mr-1" />
                  Reconnect
                </Button>
              ) : null}
              {isAdmin && readiness.level === 'reconnect_required' && (
                <Button size="sm" variant="outline" onClick={handleRequestReconnect} className="border-swave-border" data-testid="request-reconnect-btn">
                  Send Reconnect Request
                </Button>
              )}
              <Button size="sm" variant="outline" onClick={handleDisconnect} disabled={disconnecting} className="border-red-500/30 text-red-400 hover:bg-red-500/10 ml-auto" data-testid="disconnect-btn">
                {disconnecting ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" /> : <Unlink className="w-3.5 h-3.5 mr-1" />}
                Disconnect
              </Button>
            </div>
          </div>
        ) : (
          /* Not Connected State */
          <div className="space-y-3">
            <p className="text-sm text-swave-text-muted">
              Connect your Instagram Business or Creator account to enable direct publishing from SWAVE.
            </p>
            <div className="p-3 rounded-lg bg-swave-bg text-xs text-swave-text-muted space-y-1">
              <p className="font-medium text-swave-text">Requirements:</p>
              <p>Instagram Business or Creator account</p>
              <p>Linked Facebook Page (you must be a Page admin)</p>
            </div>
            <Button onClick={handleConnect} disabled={connecting} className="w-full bg-gradient-to-r from-pink-500 to-purple-500 hover:opacity-90" data-testid="connect-instagram-btn">
              {connecting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Instagram className="w-4 h-4 mr-2" />}
              Connect Instagram
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
