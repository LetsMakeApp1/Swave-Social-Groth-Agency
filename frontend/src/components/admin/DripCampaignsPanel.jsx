import { useState, useEffect } from 'react';
import { Mail, FileText, BarChart3, Sparkles, CreditCard, Eye, MessageCircle, CheckCircle2, RefreshCw, Loader2 } from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export const DripCampaignsPanel = () => {
  const [campaigns, setCampaigns] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCampaigns();
  }, []);

  const loadCampaigns = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/intelligence/drip-campaigns`);
      setCampaigns(res.data.campaigns || []);
      setStats(res.data.stats || {});
    } catch (err) {
      console.log('Could not load drip campaigns');
    } finally {
      setLoading(false);
    }
  };

  const statusColors = {
    active: 'bg-green-500/20 text-green-400 border-green-500/30',
    completed: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    stopped: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
  };

  const emailTemplates = [
    { day: 1, title: 'Content Hub Introduction', icon: FileText, color: 'text-pink-500' },
    { day: 2, title: 'Performance Tracking', icon: BarChart3, color: 'text-green-500' },
    { day: 3, title: 'AI Growth Strategist', icon: Sparkles, color: 'text-purple-500' },
    { day: 4, title: 'Billing Made Easy', icon: CreditCard, color: 'text-cyan-500' },
    { day: 5, title: 'Dashboard Customization', icon: Eye, color: 'text-orange-500' },
    { day: 6, title: 'Support Team Intro', icon: MessageCircle, color: 'text-purple-400' },
    { day: 7, title: 'Final Welcome & Recap', icon: CheckCircle2, color: 'text-emerald-500' },
  ];

  return (
    <div className="space-y-6">
      {/* Campaign Stats */}
      <div className="grid sm:grid-cols-4 gap-4">
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-4">
            <div className="text-xs text-swave-text-muted mb-1">Total Campaigns</div>
            <div className="text-2xl font-bold">{stats?.total || 0}</div>
          </CardContent>
        </Card>
        <Card className="bg-green-500/10 border-green-500/30">
          <CardContent className="p-4">
            <div className="text-xs text-green-400 mb-1">Active</div>
            <div className="text-2xl font-bold text-green-500">{stats?.active || 0}</div>
          </CardContent>
        </Card>
        <Card className="bg-blue-500/10 border-blue-500/30">
          <CardContent className="p-4">
            <div className="text-xs text-blue-400 mb-1">Completed</div>
            <div className="text-2xl font-bold text-blue-500">{stats?.completed || 0}</div>
          </CardContent>
        </Card>
        <Card className="bg-gray-500/10 border-gray-500/30">
          <CardContent className="p-4">
            <div className="text-xs text-gray-400 mb-1">Stopped</div>
            <div className="text-2xl font-bold text-gray-500">{stats?.stopped || 0}</div>
          </CardContent>
        </Card>
      </div>

      {/* Email Sequence Preview */}
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader>
          <CardTitle className="font-outfit text-base flex items-center gap-2">
            <Mail className="w-5 h-5 text-swave-primary" />
            7-Day Email Sequence
          </CardTitle>
          <CardDescription>Automated onboarding emails for clients who skip the wizard</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {emailTemplates.map((email) => (
              <div key={email.day} className="p-3 bg-swave-bg rounded-lg border border-swave-border">
                <div className="flex items-center gap-2 mb-2">
                  <div className={`w-6 h-6 rounded flex items-center justify-center bg-swave-surface ${email.color}`}>
                    <email.icon className="w-3 h-3" />
                  </div>
                  <span className="text-xs text-swave-text-muted">Day {email.day}</span>
                </div>
                <div className="text-sm font-medium">{email.title}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Active Campaigns */}
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="font-outfit text-base">Campaign History</CardTitle>
              <CardDescription>Track all drip campaigns</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={loadCampaigns} className="border-swave-border">
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-swave-primary" />
            </div>
          ) : campaigns.length > 0 ? (
            <div className="space-y-3">
              {campaigns.map((campaign) => (
                <div key={campaign.id} className="p-4 bg-swave-bg rounded-lg border border-swave-border">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-swave-primary/20 flex items-center justify-center">
                        <Mail className="w-5 h-5 text-swave-primary" />
                      </div>
                      <div>
                        <div className="font-medium text-sm">{campaign.client_name}</div>
                        <div className="text-xs text-swave-text-muted">{campaign.client_email}</div>
                      </div>
                    </div>
                    <span className={`px-2 py-1 text-xs rounded border ${statusColors[campaign.status] || statusColors.active}`}>
                      {campaign.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-swave-text-muted">
                    <span>Day {campaign.current_day || 0}/7</span>
                    <span>•</span>
                    <span>{campaign.emails_sent?.length || 0} emails sent</span>
                    <span>•</span>
                    <span>Started {new Date(campaign.started_at).toLocaleDateString()}</span>
                  </div>
                  {/* Progress bar */}
                  <div className="mt-2 h-1.5 bg-swave-surface rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-swave-primary rounded-full transition-all"
                      style={{ width: `${((campaign.current_day || 0) / 7) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-swave-text-muted">
              <Mail className="w-10 h-10 mx-auto mb-3 opacity-50" />
              <p>No drip campaigns yet</p>
              <p className="text-xs mt-1">Campaigns start when clients skip the onboarding wizard</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
