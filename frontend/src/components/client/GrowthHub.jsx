// GrowthHub.jsx - New Client Dashboard Home (Phase 2 Retention Engine)
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Sparkles, Award, TrendingUp, Target, CheckCircle2, Clock,
  Calendar, BarChart3, Activity, Zap, Crown, Gift, Star,
  ArrowUpRight, ChevronRight, Heart, Eye, MessageCircle,
  Share2, Users, DollarSign, Flame, Trophy, Medal, Rocket,
  ArrowRight, X, Phone, FileText
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import { Button } from '../ui/button';
import { toast } from 'sonner';
import axios from 'axios';
import { API_URL, tierConfig, platformConfig } from './constants';
import { RequestProposalButton } from '../CustomProposalModal';

// Value Delivered Card
const ValueDeliveredCard = ({ stats, tier }) => {
  const totalValue = stats.postsCreated * 150 + stats.totalReach * 0.02 + stats.totalEngagement * 0.5;
  
  return (
    <Card className="bg-gradient-to-br from-swave-primary/10 to-purple-500/10 border-swave-primary/30">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <Gift className="w-5 h-5 text-swave-primary" />
          Value Delivered This Month
        </CardTitle>
        <CardDescription>Your social media growth at a glance</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-center mb-4">
          <p className="text-4xl font-bold text-swave-primary">
            EC${totalValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </p>
          <p className="text-sm text-swave-text-muted">estimated value generated</p>
        </div>
        
        <div className="grid grid-cols-3 gap-3">
          <div className="text-center p-3 bg-swave-bg/50 rounded-lg">
            <p className="text-xl font-bold">{stats.postsCreated}</p>
            <p className="text-xs text-swave-text-muted">Posts Created</p>
          </div>
          <div className="text-center p-3 bg-swave-bg/50 rounded-lg">
            <p className="text-xl font-bold">{(stats.totalReach / 1000).toFixed(1)}K</p>
            <p className="text-xs text-swave-text-muted">Total Reach</p>
          </div>
          <div className="text-center p-3 bg-swave-bg/50 rounded-lg">
            <p className="text-xl font-bold">{stats.totalEngagement.toLocaleString()}</p>
            <p className="text-xs text-swave-text-muted">Engagements</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// Achievements Panel
const AchievementsPanel = ({ achievements, nextMilestone }) => {
  return (
    <Card className="bg-swave-surface border-swave-border">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-500" />
            Achievements
          </CardTitle>
          <Badge className="bg-yellow-500/20 text-yellow-400">
            {achievements.filter(a => a.unlocked).length}/{achievements.length}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-4 gap-2 mb-4">
          {achievements.slice(0, 8).map((achievement, i) => (
            <div
              key={i}
              className={`aspect-square rounded-lg flex items-center justify-center transition-all ${
                achievement.unlocked
                  ? 'bg-gradient-to-br from-yellow-500/20 to-orange-500/20 border border-yellow-500/30'
                  : 'bg-swave-bg border border-swave-border opacity-40'
              }`}
              title={achievement.name}
            >
              <span className="text-2xl">{achievement.icon}</span>
            </div>
          ))}
        </div>
        
        {nextMilestone && (
          <div className="p-3 bg-swave-bg rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Next: {nextMilestone.name}</span>
              <span className="text-xs text-swave-text-muted">{nextMilestone.progress}%</span>
            </div>
            <Progress value={nextMilestone.progress} className="h-1.5" />
            <p className="text-xs text-swave-text-muted mt-2">{nextMilestone.description}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// Growth Streak
const GrowthStreak = ({ streak, longestStreak }) => {
  return (
    <Card className={`border-2 ${streak > 0 ? 'border-orange-500/50 bg-gradient-to-br from-orange-500/5 to-red-500/5' : 'border-swave-border bg-swave-surface'}`}>
      <CardContent className="p-4">
        <div className="flex items-center gap-4">
          <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${streak > 0 ? 'bg-gradient-to-br from-orange-500 to-red-500' : 'bg-swave-bg'}`}>
            <Flame className={`w-7 h-7 ${streak > 0 ? 'text-white' : 'text-swave-text-muted'}`} />
          </div>
          <div>
            <p className="text-3xl font-bold">{streak}</p>
            <p className="text-sm text-swave-text-muted">Day Streak</p>
          </div>
          {longestStreak > 0 && (
            <div className="ml-auto text-right">
              <p className="text-lg font-semibold">{longestStreak}</p>
              <p className="text-xs text-swave-text-muted">Best</p>
            </div>
          )}
        </div>
        {streak > 0 && (
          <p className="text-xs text-orange-400 mt-3">
            🔥 Keep engaging to maintain your streak!
          </p>
        )}
      </CardContent>
    </Card>
  );
};

// Services Overview
const ServicesOverview = ({ services, tier, onAddService }) => {
  return (
    <Card className="bg-swave-surface border-swave-border">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Crown className="w-5 h-5 text-yellow-500" />
            Your Services
          </CardTitle>
          <Badge className={`${tier.bg} ${tier.color}`}>{tier.name} Plan</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {services.map((service, i) => (
            <div
              key={i}
              className={`p-3 rounded-lg border ${
                service.active
                  ? 'bg-green-500/5 border-green-500/30'
                  : 'bg-swave-bg border-swave-border'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${service.active ? 'bg-green-500/20' : 'bg-swave-bg'}`}>
                    {service.active ? (
                      <CheckCircle2 className="w-4 h-4 text-green-400" />
                    ) : (
                      <service.icon className="w-4 h-4 text-swave-text-muted" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-sm">{service.name}</p>
                    <p className="text-xs text-swave-text-muted">{service.description}</p>
                  </div>
                </div>
                {!service.active && (
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="text-xs border-swave-primary text-swave-primary hover:bg-swave-primary/10"
                    onClick={() => onAddService(service)}
                    data-testid={`add-service-${service.id || i}`}
                  >
                    Add
                  </Button>
                )}
              </div>
              {service.active && service.usage && (
                <div className="mt-2 pt-2 border-t border-swave-border">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-swave-text-muted">{service.usage.label}</span>
                    <span>{service.usage.current} / {service.usage.limit}</span>
                  </div>
                  <Progress value={(service.usage.current / service.usage.limit) * 100} className="h-1" />
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};


// My Proposals Tracker - Client-facing component
const PROPOSAL_STATUS_CONFIG = {
  new: { label: 'Submitted', color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/30' },
  reviewing: { label: 'Under Review', color: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/30' },
  converted: { label: 'Accepted', color: 'text-green-400', bg: 'bg-green-500/10', border: 'border-green-500/30' },
  closed: { label: 'Closed', color: 'text-gray-400', bg: 'bg-gray-500/10', border: 'border-gray-500/30' },
};

const MyProposalsTracker = ({ user }) => {
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.email) { setLoading(false); return; }
    axios.get(`${API_URL}/proposals/my-proposals?email=${encodeURIComponent(user.email)}`)
      .then(res => setProposals(res.data.proposals || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.email]);

  return (
    <Card className="bg-gradient-to-br from-swave-primary/5 to-swave-cta/5 border-swave-primary/20" data-testid="my-proposals-tracker">
      <CardContent className="p-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-swave-primary/20 to-swave-cta/20 flex items-center justify-center">
            <FileText className="w-5 h-5 text-swave-primary" />
          </div>
          <div>
            <h3 className="font-outfit font-semibold">Custom Proposals</h3>
            <p className="text-xs text-swave-text-muted">
              {proposals.length > 0 ? `${proposals.length} proposal${proposals.length > 1 ? 's' : ''}` : 'Request a tailored proposal'}
            </p>
          </div>
        </div>

        {/* Show existing proposals */}
        {!loading && proposals.length > 0 && (
          <div className="space-y-2 mb-4">
            {proposals.map(p => {
              const st = PROPOSAL_STATUS_CONFIG[p.status] || PROPOSAL_STATUS_CONFIG.new;
              return (
                <div key={p.id} className={`p-3 rounded-lg bg-swave-bg/50 border ${st.border}`} data-testid={`proposal-item-${p.id}`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium truncate max-w-[160px]">{p.business_name}</span>
                    <Badge className={`${st.bg} ${st.color} text-[10px] px-2 py-0.5`}>{st.label}</Badge>
                  </div>
                  <p className="text-xs text-swave-text-muted line-clamp-2">{p.description}</p>
                  <p className="text-[10px] text-swave-text-muted mt-1">
                    {new Date(p.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {!loading && proposals.length === 0 && (
          <p className="text-sm text-swave-text-muted mb-4">
            Have specific requirements beyond your current plan? Request a custom proposal.
          </p>
        )}

        <RequestProposalButton 
          user={user}
          variant="outline"
          className="w-full border-swave-primary/30 hover:border-swave-primary/50 hover:bg-swave-primary/10"
        />
      </CardContent>
    </Card>
  );
};


// Main GrowthHub Component
export default function GrowthHub({
  user,
  tier,
  tierUsage,
  contentPosts,
  setActiveTab,
  pendingApprovals,
  pendingInvoices,
  onboardingStatus,
  onOpenOnboarding
}) {
  const [loading, setLoading] = useState(true);
  const [hubData, setHubData] = useState(null);
  const [error, setError] = useState(null);
  const [dismissedWelcome, setDismissedWelcome] = useState(false);
  
  // Check if welcome banner was dismissed in localStorage
  useEffect(() => {
    const dismissed = localStorage.getItem(`swave_welcome_dismissed_${user?.id}`);
    if (dismissed) setDismissedWelcome(true);
  }, [user?.id]);
  
  // Fetch data from backend API
  useEffect(() => {
    const fetchHubData = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem('swave_token');
        const res = await axios.get(`${API_URL}/growth-hub/data`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setHubData(res.data);
        setError(null);
      } catch (err) {
        console.error('Failed to fetch growth hub data:', err);
        setError('Failed to load growth data');
        // Fallback to local calculation if API fails
        setHubData(null);
      } finally {
        setLoading(false);
      }
    };
    
    fetchHubData();
  }, [contentPosts.length]); // Refetch when posts change
  
  // Fetch real platform metrics
  const [platformMetrics, setPlatformMetrics] = useState(null);
  useEffect(() => {
    const fetchPlatformMetrics = async () => {
      try {
        const token = localStorage.getItem('swave_token');
        const res = await axios.get(`${API_URL}/platform-insights/client-metrics`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setPlatformMetrics(res.data);
      } catch {
        // Silent — platform metrics are optional
      }
    };
    fetchPlatformMetrics();
  }, []);
  
  // Determine what actions the client needs to take
  const getActionItems = () => {
    const items = [];
    
    // Check if strategy call is required (for Start Now users)
    // This flag should be set when user registered from assessment without booking a call
    const requiresStrategyCall = user?.requires_strategy_call && !user?.strategy_call_completed;
    
    if (requiresStrategyCall) {
      items.push({
        id: 'strategy-call-required',
        title: 'Strategy Call Required Before Activation',
        description: 'Book a strategy call with our team to activate your services and align on your growth goals',
        priority: 'high',
        icon: Phone,
        action: () => window.location.href = '/book-call?type=strategy',
        buttonText: 'Book Strategy Call'
      });
    }
    
    // Check onboarding status (only if checklist not yet completed)
    // Calculate progress from user.onboarding_checklist to match the onboarding page
    const checklistSteps = ['business_info', 'brand_assets', 'social_accounts', 'posting_preferences', 'plan_approved'];
    const completedSteps = checklistSteps.filter(s => user?.onboarding_checklist?.[s]).length;
    const checklistProgress = Math.round((completedSteps / checklistSteps.length) * 100);

    if (!user?.onboarding_complete && completedSteps < checklistSteps.length) {
      items.push({
        id: completedSteps > 0 ? 'continue-onboarding' : 'complete-onboarding',
        title: completedSteps > 0 ? 'Continue Account Setup' : 'Complete Account Setup',
        description: completedSteps > 0
          ? `You're ${checklistProgress}% done — let's finish setting up your account`
          : 'Share your brand details and social accounts so we can start creating content',
        priority: 'high',
        icon: completedSteps > 0 ? Clock : Zap,
        action: () => onOpenOnboarding?.(),
        buttonText: completedSteps > 0 ? 'Continue' : 'Start Setup',
        progress: checklistProgress
      });
    }
    
    // Check for pending approvals
    if (pendingApprovals?.length > 0) {
      items.push({
        id: 'review-content',
        title: 'Review Pending Content',
        description: `${pendingApprovals.length} post${pendingApprovals.length > 1 ? 's' : ''} waiting for your approval`,
        priority: 'medium',
        icon: Eye,
        action: () => setActiveTab?.('content'),
        buttonText: 'Review Now'
      });
    }
    
    // Check for unpaid invoices
    if (pendingInvoices?.length > 0) {
      items.push({
        id: 'pay-invoice',
        title: 'Outstanding Invoice',
        description: `You have ${pendingInvoices.length} invoice${pendingInvoices.length > 1 ? 's' : ''} due`,
        priority: 'medium',
        icon: DollarSign,
        action: () => setActiveTab?.('billing'),
        buttonText: 'View Invoice'
      });
    }
    
    // If onboarding complete but no content yet
    if (onboardingStatus?.status === 'submitted' && contentPosts.length === 0) {
      items.push({
        id: 'wait-content',
        title: 'Content Coming Soon!',
        description: 'Our team is working on your first batch of content. You\'ll be notified when it\'s ready for review.',
        priority: 'info',
        icon: Sparkles,
        buttonText: null // No action button
      });
    }
    
    return items;
  };
  
  const actionItems = getActionItems();
  const showWelcomeBanner = !dismissedWelcome && !user?.onboarding_complete && (!onboardingStatus?.status || onboardingStatus?.status !== 'submitted');
  
  // Use API data or fallback to local calculation
  const stats = hubData?.stats ? {
    postsCreated: hubData.stats.post_count || 0,
    postsThisMonth: hubData.stats.posts_this_month || contentPosts.filter(p => {
      const postDate = new Date(p.created_at);
      const now = new Date();
      return postDate.getMonth() === now.getMonth() && postDate.getFullYear() === now.getFullYear();
    }).length,
    publishedPosts: hubData.stats.published_count || contentPosts.filter(p => p.status === 'published').length,
    totalReach: hubData.stats.total_reach || 0,
    totalEngagement: hubData.stats.total_engagement || 0
  } : {
    postsCreated: contentPosts.length,
    postsThisMonth: contentPosts.filter(p => {
      const postDate = new Date(p.created_at);
      const now = new Date();
      return postDate.getMonth() === now.getMonth() && postDate.getFullYear() === now.getFullYear();
    }).length,
    publishedPosts: contentPosts.filter(p => p.status === 'published').length,
    totalReach: contentPosts.reduce((sum, p) => sum + (p.reach || 0), 0),
    totalEngagement: contentPosts.reduce((sum, p) => sum + (p.engagement || 0), 0)
  };
  
  // Achievements from API or fallback
  const achievements = hubData?.achievements?.items || [
    { icon: '🚀', name: 'First Post', unlocked: contentPosts.length > 0 },
    { icon: '🎯', name: '10 Posts', unlocked: contentPosts.length >= 10 },
    { icon: '💯', name: '100 Posts', unlocked: contentPosts.length >= 100 },
    { icon: '⭐', name: 'First Approval', unlocked: contentPosts.some(p => p.status === 'approved' || p.status === 'published') },
    { icon: '🔥', name: '7 Day Streak', unlocked: false },
    { icon: '💎', name: 'Premium Member', unlocked: tier.name !== 'Starter' },
    { icon: '📈', name: '1K Reach', unlocked: stats.totalReach >= 1000 },
    { icon: '👑', name: 'Top Performer', unlocked: stats.totalEngagement >= 1000 }
  ];
  
  // Next milestone from API or fallback
  const nextMilestone = hubData?.next_milestone ? {
    name: hubData.next_milestone.name,
    progress: hubData.next_milestone.progress,
    description: `${hubData.next_milestone.remaining} more posts to unlock`
  } : {
    name: contentPosts.length < 10 ? '10 Posts' : contentPosts.length < 50 ? '50 Posts' : '100 Posts',
    progress: contentPosts.length < 10 
      ? (contentPosts.length / 10) * 100 
      : contentPosts.length < 50 
        ? ((contentPosts.length - 10) / 40) * 100 
        : ((contentPosts.length - 50) / 50) * 100,
    description: contentPosts.length < 10 
      ? `${10 - contentPosts.length} more posts to unlock`
      : contentPosts.length < 50
        ? `${50 - contentPosts.length} more posts to unlock`
        : `${100 - contentPosts.length} more posts to unlock`
  };
  
  // Streak from API or fallback
  const streak = hubData?.streak?.current || 0;
  const longestStreak = hubData?.streak?.longest || 0;
  
  // Services based on tier
  const tierName = user?.tier || 'starter';
  const services = [
    {
      name: 'Social Media Management',
      description: `${tierUsage?.posts_limit === -1 ? 'Unlimited' : tierUsage?.posts_limit || 12} posts/month`,
      icon: Share2,
      active: true,
      usage: tierUsage?.posts_limit !== -1 ? {
        label: 'Posts this month',
        current: tierUsage?.posts_used || 0,
        limit: tierUsage?.posts_limit || 12
      } : null
    },
    {
      name: 'Video Content (Reels)',
      description: 'Professional reels and video content',
      icon: Activity,
      active: tierUsage?.allow_reels || false
    },
    {
      name: 'Carousel Posts',
      description: 'Multi-image carousel content',
      icon: BarChart3,
      active: tierUsage?.allow_carousels || false
    },
    {
      name: 'Website Development',
      description: 'Professional business website',
      icon: Users,
      active: user?.has_website || false
    }
  ];
  
  // Handle adding a service
  const handleAddService = async (service) => {
    try {
      const token = localStorage.getItem('swave_token');
      await axios.post(`${API_URL}/payments/service-request`, {
        service_type: service.id || service.name.toLowerCase().replace(/ /g, '_'),
        service_name: service.name,
        notes: null
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success('Service request submitted!', {
        description: 'Our team will reach out to you shortly to discuss adding this service.',
      });
    } catch (error) {
      console.error('Service request failed:', error);
      toast.error('Failed to submit request', {
        description: 'Please try again or contact us directly.',
        action: {
          label: 'Contact Us',
          onClick: () => window.location.href = 'mailto:hello@swaveservices.com?subject=Add Service: ' + service.name
        }
      });
    }
  };
  
  return (
    <div className="space-y-4" data-testid="growth-hub">
      {/* What's Next - Action Items Banner */}
      {actionItems.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-swave-primary/10 via-swave-secondary/10 to-swave-primary/10 border border-swave-primary/25 rounded-xl p-4"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-swave-primary/20 flex items-center justify-center">
                <Target className="w-4.5 h-4.5 text-swave-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-base">What&apos;s Next?</h3>
                <p className="text-xs text-swave-text-muted">Your immediate client actions</p>
              </div>
            </div>
            {showWelcomeBanner && (
              <button
                onClick={() => {
                  localStorage.setItem(`swave_welcome_dismissed_${user?.id}`, 'true');
                  setDismissedWelcome(true);
                }}
                className="p-1 hover:bg-swave-surface rounded-lg transition-colors"
              >
                <X className="w-4 h-4 text-swave-text-muted" />
              </button>
            )}
          </div>
          
          <div className="space-y-2.5">
            {actionItems.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`flex items-center gap-3 p-3 rounded-xl transition-colors ${
                  item.priority === 'high' 
                    ? 'bg-swave-primary/10 border border-swave-primary/30' 
                    : item.priority === 'info'
                    ? 'bg-blue-500/10 border border-blue-500/30'
                    : 'bg-swave-surface border border-swave-border'
                }`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                  item.priority === 'high' ? 'bg-swave-primary/20' : 
                  item.priority === 'info' ? 'bg-blue-500/20' : 'bg-swave-bg'
                }`}>
                  <item.icon className={`w-6 h-6 ${
                    item.priority === 'high' ? 'text-swave-primary' : 
                    item.priority === 'info' ? 'text-blue-400' : 'text-swave-text-muted'
                  }`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="font-medium text-sm">{item.title}</h4>
                    {item.priority === 'high' && (
                      <Badge className="bg-swave-primary/20 text-swave-primary text-xs">Priority</Badge>
                    )}
                  </div>
                  <p className="text-xs text-swave-text-muted mt-0.5">{item.description}</p>
                  {item.progress !== undefined && item.progress > 0 && (
                    <div className="mt-2">
                      <Progress value={item.progress} className="h-1.5" />
                    </div>
                  )}
                </div>
                {item.buttonText && (
                  <Button
                    onClick={item.action}
                    size="sm"
                    className={`flex-shrink-0 ${
                      item.priority === 'high' 
                        ? 'bg-swave-primary hover:bg-swave-primary-glow' 
                        : 'bg-swave-surface border border-swave-border hover:bg-swave-bg'
                    }`}
                  >
                    {item.buttonText}
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                )}
              </motion.div>
            ))}
          </div>
          
          {/* Progress indicator for new clients */}
          {!user?.onboarding_complete && (
            <div className="mt-3 pt-3 border-t border-swave-border/50">
              <div className="flex items-center justify-between text-xs">
                <span className="text-swave-text-muted">Getting Started Progress</span>
                <span className="text-swave-primary font-medium">
                  {(() => {
                    const steps = ['business_info', 'brand_assets', 'social_accounts', 'posting_preferences', 'plan_approved'];
                    const done = steps.filter(s => user?.onboarding_checklist?.[s]).length;
                    return `${Math.round((done / steps.length) * 100)}%`;
                  })()}
                </span>
              </div>
              <Progress 
                value={(() => {
                  const steps = ['business_info', 'brand_assets', 'social_accounts', 'posting_preferences', 'plan_approved'];
                  const done = steps.filter(s => user?.onboarding_checklist?.[s]).length;
                  return Math.round((done / steps.length) * 100);
                })()}
                className="h-2 mt-2" 
              />
            </div>
          )}
        </motion.div>
      )}

      {/* Welcome Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`relative overflow-hidden rounded-xl p-5 lg:p-6 bg-gradient-to-r ${tier.gradient} bg-opacity-20`}
      >
        <div className="absolute inset-0 bg-swave-bg/80" />
        <div className="relative z-10">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Rocket className="w-4 h-4 text-swave-secondary" />
                <span className="text-xs text-swave-secondary uppercase tracking-[0.18em]">Growth Hub</span>
              </div>
              <h2 className="font-outfit text-2xl lg:text-3xl font-bold mb-2" data-testid="growth-hub-title">
                Your Growth Journey
              </h2>
              <p className="text-sm text-swave-text-muted max-w-xl leading-relaxed">
                Track progress, see what needs attention, and keep your brand moving without the clutter.
              </p>
            </div>
            <div className={`flex items-center gap-3 px-4 py-3 rounded-xl ${tier.bg} ${tier.border} border self-start lg:self-auto`}>
              <Award className={`w-7 h-7 ${tier.color}`} />
              <div>
                <p className="text-xs text-swave-text-muted">Your Plan</p>
                <p className={`font-bold text-base ${tier.color}`}>{tier.name}</p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
      
      {/* Priority Actions */}
      {(pendingApprovals.length > 0 || pendingInvoices.length > 0) && (
        <Card className="bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border-yellow-500/30">
          <CardContent className="p-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-xl bg-yellow-500/20 flex items-center justify-center">
                <Zap className="w-4.5 h-4.5 text-yellow-500" />
              </div>
              <div>
                <h3 className="font-outfit font-semibold text-base">Action Required</h3>
                <p className="text-xs text-swave-text-muted">Items needing your attention</p>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {pendingApprovals.length > 0 && (
                <button
                  onClick={() => setActiveTab('content')}
                  className="flex items-center gap-3 p-3 bg-swave-surface/50 rounded-xl border border-yellow-500/30 hover:border-yellow-500 transition-all group"
                  data-testid="action-pending-approvals"
                >
                  <div className="w-10 h-10 rounded-xl bg-yellow-500/20 flex items-center justify-center">
                    <Clock className="w-5 h-5 text-yellow-500" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className="font-semibold text-sm">{pendingApprovals.length} Content Pending</p>
                    <p className="text-xs text-swave-text-muted">Review and approve</p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-yellow-500" />
                </button>
              )}
              {pendingInvoices.length > 0 && (
                <button
                  onClick={() => setActiveTab('billing')}
                  className="flex items-center gap-3 p-3 bg-swave-surface/50 rounded-xl border border-orange-500/30 hover:border-orange-500 transition-all group"
                  data-testid="action-pending-invoices"
                >
                  <div className="w-10 h-10 rounded-xl bg-orange-500/20 flex items-center justify-center">
                    <DollarSign className="w-5 h-5 text-orange-500" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className="font-semibold text-sm">{pendingInvoices.length} Invoice{pendingInvoices.length > 1 ? 's' : ''} Due</p>
                    <p className="text-xs text-swave-text-muted">View and pay</p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-orange-500" />
                </button>
              )}
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* Main Grid */}
      <div className="grid xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.85fr)] gap-4 items-start">
        {/* Left Column */}
        <div className="space-y-4 min-w-0">
          {/* Value Delivered */}
          <ValueDeliveredCard stats={stats} tier={tier} />
          
          {/* Stats Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Published', value: stats.publishedPosts, icon: CheckCircle2, color: 'text-green-400', bg: 'bg-green-500/10' },
              { label: 'Pending', value: pendingApprovals.length, icon: Clock, color: 'text-yellow-400', bg: 'bg-yellow-500/10' },
              { label: 'This Month', value: stats.postsThisMonth, icon: Calendar, color: 'text-blue-400', bg: 'bg-blue-500/10' },
              { label: 'Total Posts', value: stats.postsCreated, icon: BarChart3, color: 'text-purple-400', bg: 'bg-purple-500/10' }
            ].map((stat, i) => (
              <Card key={i} className="bg-swave-surface border-swave-border">
                <CardContent className="p-3">
                  <div className={`w-9 h-9 rounded-xl ${stat.bg} flex items-center justify-center mb-2`}>
                    <stat.icon className={`w-4.5 h-4.5 ${stat.color}`} />
                  </div>
                  <p className="text-xl font-bold">{stat.value}</p>
                  <p className="text-xs text-swave-text-muted">{stat.label}</p>
                </CardContent>
              </Card>
            ))}
          </div>
          
          {/* Platform Metrics (real data from connected Instagram) */}
          {platformMetrics?.connected && platformMetrics.account && (
            <Card className="bg-swave-surface border-pink-500/20">
              <CardContent className="p-3">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-pink-500 to-purple-500 flex items-center justify-center">
                    {platformMetrics.account.profile_picture_url ? (
                      <img src={platformMetrics.account.profile_picture_url} alt="" className="w-7 h-7 rounded-full" />
                    ) : (
                      <Users className="w-4 h-4 text-white" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold" data-testid="client-ig-username">@{platformMetrics.account.username}</p>
                    <p className="text-[10px] text-swave-text-muted">Instagram Connected</p>
                  </div>
                  {platformMetrics.last_sync_at && (
                    <span className="text-[10px] text-swave-text-muted">
                      Synced {new Date(platformMetrics.last_sync_at).toLocaleDateString()}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="text-center p-2 rounded-lg bg-swave-bg">
                    <p className="text-lg font-bold text-pink-400" data-testid="client-followers">
                      {(platformMetrics.account.followers_count || 0).toLocaleString()}
                    </p>
                    <p className="text-[10px] text-swave-text-muted">Followers</p>
                  </div>
                  <div className="text-center p-2 rounded-lg bg-swave-bg">
                    <p className="text-lg font-bold text-blue-400">
                      {platformMetrics.metrics?.impressions?.toLocaleString() || '—'}
                    </p>
                    <p className="text-[10px] text-swave-text-muted">Impressions</p>
                  </div>
                  <div className="text-center p-2 rounded-lg bg-swave-bg">
                    <p className="text-lg font-bold text-green-400">
                      {platformMetrics.posts_published_via_swave || 0}
                    </p>
                    <p className="text-[10px] text-swave-text-muted">Published via SWAVE</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
        
        {/* Right Column */}
        <div className="space-y-4 min-w-0">
          {/* My Proposals Tracker */}
          <MyProposalsTracker user={user} />
          
          {/* Streak */}
          <GrowthStreak streak={streak} longestStreak={longestStreak} />
          
          {/* Achievements */}
          <AchievementsPanel achievements={achievements} nextMilestone={nextMilestone} />
          
          {/* Services */}
          <ServicesOverview services={services} tier={tier} onAddService={handleAddService} />
        </div>
      </div>
    </div>
  );
}
