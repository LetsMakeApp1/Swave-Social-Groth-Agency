// CockpitSection.jsx - Growth Cockpit Dashboard for Client
import { motion } from 'framer-motion';
import {
  Sparkles, Award, AlertCircle, Clock, CreditCard, ChevronRight,
  FileText, CheckCircle2, Calendar, Target, TrendingUp, Globe, BarChart3,
  Activity
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import { platformConfig } from './constants';

export default function CockpitSection({
  user,
  tier,
  tierUsage,
  pendingApprovals,
  pendingInvoices,
  approvedPosts,
  publishedPosts,
  contentPosts,
  setActiveTab
}) {
  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Welcome Hero */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`relative overflow-hidden rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 bg-gradient-to-r ${tier.gradient} bg-opacity-20`}
      >
        <div className="absolute inset-0 bg-swave-bg/80" />
        <div className="relative z-10">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 sm:gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1 sm:mb-2">
                <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-swave-secondary" />
                <span className="text-xs sm:text-sm text-swave-secondary">Growth Cockpit</span>
              </div>
              <h2 className="font-outfit text-lg sm:text-2xl lg:text-3xl font-bold mb-1 sm:mb-2" data-testid="welcome-message">
                Welcome back, {user?.business_name}!
              </h2>
              <p className="text-xs sm:text-sm text-swave-text-muted max-w-lg">
                Your growth journey is in full swing. Here's your command center for everything happening with your brand.
              </p>
            </div>
            <div className={`flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 sm:py-3 rounded-lg sm:rounded-xl ${tier.bg} ${tier.border} border`}>
              <Award className={`w-6 h-6 sm:w-8 sm:h-8 ${tier.color}`} />
              <div>
                <p className="text-[10px] sm:text-xs text-swave-text-muted">Your Plan</p>
                <p className={`font-bold text-sm sm:text-lg ${tier.color}`}>{tier.name}</p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
      
      {/* Priority Actions */}
      {(pendingApprovals.length > 0 || pendingInvoices.length > 0) && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border-yellow-500/30">
            <CardContent className="p-4">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-yellow-500/20 flex items-center justify-center">
                  <AlertCircle className="w-5 h-5 text-yellow-500" />
                </div>
                <div>
                  <h3 className="font-outfit font-semibold">Action Required</h3>
                  <p className="text-sm text-swave-text-muted">Items that need your attention</p>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {pendingApprovals.length > 0 && (
                  <button 
                    onClick={() => setActiveTab('content')}
                    className="flex items-center gap-3 p-4 bg-swave-surface/50 rounded-xl border border-yellow-500/30 hover:border-yellow-500 transition-all group"
                    data-testid="action-pending-approvals"
                  >
                    <div className="w-12 h-12 rounded-xl bg-yellow-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Clock className="w-6 h-6 text-yellow-500" />
                    </div>
                    <div className="flex-1 text-left">
                      <p className="font-semibold">{pendingApprovals.length} Content Pending</p>
                      <p className="text-sm text-swave-text-muted">Review and approve</p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-yellow-500 group-hover:translate-x-1 transition-transform" />
                  </button>
                )}
                {pendingInvoices.length > 0 && (
                  <button 
                    onClick={() => setActiveTab('billing')}
                    className="flex items-center gap-3 p-4 bg-swave-surface/50 rounded-xl border border-orange-500/30 hover:border-orange-500 transition-all group"
                    data-testid="action-pending-invoices"
                  >
                    <div className="w-12 h-12 rounded-xl bg-orange-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <CreditCard className="w-6 h-6 text-orange-500" />
                    </div>
                    <div className="flex-1 text-left">
                      <p className="font-semibold">{pendingInvoices.length} Invoice{pendingInvoices.length > 1 ? 's' : ''} Due</p>
                      <p className="text-sm text-swave-text-muted">View and pay</p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-orange-500 group-hover:translate-x-1 transition-transform" />
                  </button>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
      
      {/* Quick Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
        {[
          { label: 'Posts Published', value: publishedPosts.length, icon: FileText, color: 'text-pink-500', bg: 'bg-pink-500/10' },
          { label: 'Pending Approval', value: pendingApprovals.length, icon: Clock, color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
          { label: 'Approved', value: approvedPosts.length, icon: CheckCircle2, color: 'text-green-500', bg: 'bg-green-500/10' },
          { label: 'This Month', value: contentPosts.filter(p => new Date(p.created_at) >= new Date(new Date().setDate(1))).length, icon: Calendar, color: 'text-blue-500', bg: 'bg-blue-500/10' }
        ].map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.05 }}
          >
            <Card className="bg-swave-surface border-swave-border hover:border-swave-primary/30 transition-colors">
              <CardContent className="p-3 sm:p-4">
                <div className="flex items-center justify-between mb-2 sm:mb-3">
                  <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl ${stat.bg} flex items-center justify-center`}>
                    <stat.icon className={`w-4 h-4 sm:w-5 sm:h-5 ${stat.color}`} />
                  </div>
                </div>
                <p className="text-xl sm:text-2xl font-bold">{stat.value}</p>
                <p className="text-xs sm:text-sm text-swave-text-muted">{stat.label}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
      
      {/* Plan Usage */}
      {tierUsage && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="font-outfit text-lg flex items-center gap-2">
                    <Target className="w-5 h-5 text-swave-secondary" />
                    Plan Usage
                  </CardTitle>
                  <CardDescription>Your current usage this month</CardDescription>
                </div>
                <Badge className={`${tier.bg} ${tier.color}`}>{tier.name}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Posts */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm">Posts Used</span>
                    <span className="text-sm font-medium">
                      {tierUsage.posts_used || 0} / {tierUsage.posts_limit === -1 ? '∞' : tierUsage.posts_limit}
                    </span>
                  </div>
                  <Progress 
                    value={tierUsage.posts_limit === -1 ? 30 : ((tierUsage.posts_used || 0) / tierUsage.posts_limit) * 100} 
                    className="h-2"
                  />
                </div>
                
                {/* Features */}
                <div className="grid sm:grid-cols-3 gap-3 pt-2">
                  <div className={`p-3 rounded-lg ${tierUsage.allow_reels ? 'bg-green-500/10 border border-green-500/30' : 'bg-swave-bg border border-swave-border'}`}>
                    <p className="text-xs text-swave-text-muted mb-1">Reels/Videos</p>
                    <p className={`font-medium ${tierUsage.allow_reels ? 'text-green-400' : 'text-swave-text-muted'}`}>
                      {tierUsage.allow_reels ? 'Enabled' : 'Not Included'}
                    </p>
                  </div>
                  <div className={`p-3 rounded-lg ${tierUsage.allow_carousels ? 'bg-green-500/10 border border-green-500/30' : 'bg-swave-bg border border-swave-border'}`}>
                    <p className="text-xs text-swave-text-muted mb-1">Carousels</p>
                    <p className={`font-medium ${tierUsage.allow_carousels ? 'text-green-400' : 'text-swave-text-muted'}`}>
                      {tierUsage.allow_carousels ? 'Enabled' : 'Not Included'}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-swave-secondary/10 border border-swave-secondary/30">
                    <p className="text-xs text-swave-text-muted mb-1">AI Assistant</p>
                    <p className="font-medium text-swave-secondary">Active</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
      
      {/* Recent Activity & Performance Summary */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Content */}
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="font-outfit text-lg flex items-center gap-2">
                <Activity className="w-5 h-5 text-pink-500" />
                Recent Content
              </CardTitle>
              <button 
                onClick={() => setActiveTab('content')}
                className="text-sm text-swave-primary hover:underline"
              >
                View All
              </button>
            </div>
          </CardHeader>
          <CardContent>
            {contentPosts.length > 0 ? (
              <div className="space-y-3">
                {contentPosts.slice(0, 4).map((post) => {
                  const statusConfig = {
                    pending_review: { color: 'text-yellow-500', bg: 'bg-yellow-500/10', label: 'Pending' },
                    approved: { color: 'text-green-500', bg: 'bg-green-500/10', label: 'Approved' },
                    published: { color: 'text-emerald-500', bg: 'bg-emerald-500/10', label: 'Published' },
                    draft: { color: 'text-gray-400', bg: 'bg-gray-500/10', label: 'Draft' }
                  };
                  const status = statusConfig[post.status] || statusConfig.draft;
                  const platform = platformConfig[post.platform] || platformConfig.instagram;
                  const PlatformIcon = platform.icon;
                  
                  return (
                    <div key={post.id} className="flex items-center gap-3 p-3 bg-swave-bg rounded-lg">
                      <div className={`w-10 h-10 rounded-lg ${platform.bg} flex items-center justify-center`}>
                        <PlatformIcon className={`w-5 h-5 ${platform.color}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{post.content?.substring(0, 50)}...</p>
                        <p className="text-xs text-swave-text-muted">{new Date(post.created_at).toLocaleDateString()}</p>
                      </div>
                      <Badge className={`${status.bg} ${status.color}`}>{status.label}</Badge>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8 text-swave-text-muted">
                <FileText className="w-10 h-10 mx-auto mb-2 opacity-50" />
                <p>No content yet</p>
              </div>
            )}
          </CardContent>
        </Card>
        
        {/* Performance Summary */}
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="font-outfit text-lg flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-green-500" />
                Performance Summary
              </CardTitle>
              <Badge className="bg-green-500/10 text-green-400 text-xs">This Month</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Key Metrics */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-swave-bg rounded-lg">
                  <div className="flex items-center gap-2 mb-1">
                    <TrendingUp className="w-4 h-4 text-green-500" />
                    <span className="text-xs text-swave-text-muted">Content Output</span>
                  </div>
                  <p className="text-lg font-bold">{publishedPosts.length + approvedPosts.length}</p>
                  <p className="text-xs text-green-400">+{Math.round((publishedPosts.length / Math.max(contentPosts.length, 1)) * 100)}% published</p>
                </div>
                <div className="p-3 bg-swave-bg rounded-lg">
                  <div className="flex items-center gap-2 mb-1">
                    <Globe className="w-4 h-4 text-blue-500" />
                    <span className="text-xs text-swave-text-muted">Platforms Active</span>
                  </div>
                  <p className="text-lg font-bold">
                    {[...new Set(contentPosts.map(p => p.platform))].length}
                  </p>
                  <p className="text-xs text-blue-400">
                    {[...new Set(contentPosts.map(p => p.platform))].slice(0, 2).join(', ')}
                  </p>
                </div>
              </div>
              
              {/* Platform Breakdown */}
              <div className="space-y-2">
                <p className="text-xs text-swave-text-muted font-medium">Platform Distribution</p>
                {(() => {
                  const platformCounts = contentPosts.reduce((acc, post) => {
                    acc[post.platform] = (acc[post.platform] || 0) + 1;
                    return acc;
                  }, {});
                  const total = contentPosts.length || 1;
                  return Object.entries(platformCounts).slice(0, 3).map(([platform, count]) => {
                    const config = platformConfig[platform] || platformConfig.instagram;
                    const PlatformIcon = config.icon;
                    const percentage = Math.round((count / total) * 100);
                    return (
                      <div key={platform} className="flex items-center gap-3">
                        <PlatformIcon className={`w-4 h-4 ${config.color}`} />
                        <div className="flex-1">
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="capitalize">{platform}</span>
                            <span>{count} posts ({percentage}%)</span>
                          </div>
                          <Progress value={percentage} className="h-1.5" />
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
              
              {/* Info Note */}
              <div className="p-3 bg-swave-secondary/10 rounded-lg border border-swave-secondary/30">
                <div className="flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-swave-secondary mt-0.5" />
                  <div>
                    <p className="text-xs font-medium text-swave-secondary">Monthly Insights via Email</p>
                    <p className="text-xs text-swave-text-muted mt-0.5">
                      Detailed performance reports are sent to your email after each billing cycle.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
