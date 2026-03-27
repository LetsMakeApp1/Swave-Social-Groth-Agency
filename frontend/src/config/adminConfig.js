// Admin Dashboard Configuration
// Centralized config for navigation, tabs, and settings

import {
  LayoutDashboard, Users, FileText, Megaphone, CheckSquare,
  BarChart3, CreditCard, Zap, UserCog, Settings, Inbox, MessageSquare, FileEdit, UserPlus
} from 'lucide-react';

// New Sidebar Navigation (as per spec)
export const sidebarItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'leads', label: 'Leads', icon: UserPlus },
  { id: 'clients', label: 'Clients', icon: Users },
  { id: 'content', label: 'Content', icon: FileText },
  { id: 'campaigns', label: 'Campaigns', icon: Megaphone },
  { id: 'approvals', label: 'Approvals', icon: CheckSquare },
  { id: 'requests', label: 'Requests', icon: Inbox },
  { id: 'proposals', label: 'Proposals', icon: FileEdit },
  { id: 'communications', label: 'Messages', icon: MessageSquare },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'billing', label: 'Billing', icon: CreditCard },
  { id: 'automations', label: 'Automations', icon: Zap },
  { id: 'team', label: 'Team', icon: UserCog },
  { id: 'settings', label: 'Settings', icon: Settings },
];


export const SIDEBAR_NAV = sidebarItems;

export const TIER_CONFIG = {
  pending: {
    label: 'Pending',
    color: 'text-yellow-400',
    bg: 'bg-yellow-500/20',
    border: 'border-yellow-500/30',
    price: 0,
    postLimit: 0,
    videoLimit: 0,
  },
  starter: {
    label: 'Starter',
    color: 'text-blue-400',
    bg: 'bg-blue-500/20',
    border: 'border-blue-500/30',
    price: 250,
    postLimit: 12,
    videoLimit: 0,
  },
  growth: {
    label: 'Growth',
    color: 'text-purple-400',
    bg: 'bg-purple-500/20',
    border: 'border-purple-500/30',
    price: 450,
    postLimit: 30,
    videoLimit: 4,
  },
  scale: {
    label: 'Scale',
    color: 'text-orange-400',
    bg: 'bg-orange-500/20',
    border: 'border-orange-500/30',
    price: 750,
    postLimit: 50,
    videoLimit: 8,
  },
};

export const STATUS_CONFIG = {
  lead: { label: 'Lead', color: 'text-gray-400', bg: 'bg-gray-500/20' },
  onboarding: { label: 'Onboarding', color: 'text-yellow-400', bg: 'bg-yellow-500/20' },
  building: { label: 'Building', color: 'text-blue-400', bg: 'bg-blue-500/20' },
  live: { label: 'Live', color: 'text-green-400', bg: 'bg-green-500/20' },
  paused: { label: 'Paused', color: 'text-orange-400', bg: 'bg-orange-500/20' },
  churned: { label: 'Churned', color: 'text-red-400', bg: 'bg-red-500/20' },
  // New onboarding status values
  not_started: { label: 'Not Started', color: 'text-gray-400', bg: 'bg-gray-500/20' },
  in_progress: { label: 'In Progress', color: 'text-yellow-400', bg: 'bg-yellow-500/20' },
  submitted: { label: 'Submitted', color: 'text-green-400', bg: 'bg-green-500/20' },
  new: { label: 'New', color: 'text-purple-400', bg: 'bg-purple-500/20' },
};

export const CHURN_RISK_CONFIG = {
  low: { label: 'Low', color: 'text-green-400', bg: 'bg-green-500/20' },
  medium: { label: 'Medium', color: 'text-yellow-400', bg: 'bg-yellow-500/20' },
  high: { label: 'High', color: 'text-orange-400', bg: 'bg-orange-500/20' },
  critical: { label: 'Critical', color: 'text-red-400', bg: 'bg-red-500/20' },
};

export const CONTENT_STATUS_CONFIG = {
  draft: { label: 'Draft', color: 'text-gray-400', bg: 'bg-gray-500/20', border: 'border-gray-500' },
  pending_review: { label: 'Pending', color: 'text-yellow-400', bg: 'bg-yellow-500/20', border: 'border-yellow-500' },
  approved: { label: 'Approved', color: 'text-green-400', bg: 'bg-green-500/20', border: 'border-green-500' },
  scheduled: { label: 'Scheduled', color: 'text-blue-400', bg: 'bg-blue-500/20', border: 'border-blue-500' },
  published: { label: 'Published', color: 'text-purple-400', bg: 'bg-purple-500/20', border: 'border-purple-500' },
  rejected: { label: 'Rejected', color: 'text-red-400', bg: 'bg-red-500/20', border: 'border-red-500' },
};

export const CAMPAIGN_STATUS_CONFIG = {
  planned: { label: 'Planned', color: 'text-gray-400', bg: 'bg-gray-500/20' },
  active: { label: 'Active', color: 'text-green-400', bg: 'bg-green-500/20' },
  paused: { label: 'Paused', color: 'text-yellow-400', bg: 'bg-yellow-500/20' },
  completed: { label: 'Completed', color: 'text-blue-400', bg: 'bg-blue-500/20' },
};

export const PLATFORM_ICONS = {
  instagram: { icon: 'Instagram', color: 'text-pink-500', bg: 'bg-pink-500/20' },
  facebook: { icon: 'Facebook', color: 'text-blue-500', bg: 'bg-blue-500/20' },
  tiktok: { icon: 'Music', color: 'text-black dark:text-white', bg: 'bg-gray-500/20' },
  twitter: { icon: 'Twitter', color: 'text-sky-500', bg: 'bg-sky-500/20' },
  linkedin: { icon: 'Linkedin', color: 'text-blue-600', bg: 'bg-blue-600/20' },
  youtube: { icon: 'Youtube', color: 'text-red-500', bg: 'bg-red-500/20' },
};

export const AUTOMATION_CATEGORIES = {
  upgrade: { label: 'Upgrade', color: 'text-purple-400', bg: 'bg-purple-500/20', icon: 'TrendingUp' },
  billing: { label: 'Billing', color: 'text-green-400', bg: 'bg-green-500/20', icon: 'CreditCard' },
  churn: { label: 'Churn', color: 'text-red-400', bg: 'bg-red-500/20', icon: 'AlertTriangle' },
  upsell: { label: 'Upsell', color: 'text-orange-400', bg: 'bg-orange-500/20', icon: 'Star' },
  engagement: { label: 'Engagement', color: 'text-blue-400', bg: 'bg-blue-500/20', icon: 'MessageSquare' },
};

// Default tiers data
export const DEFAULT_TIERS = [
  {
    id: 'starter',
    name: 'starter',
    display_name: 'Starter Plan',
    base_price_min: 250,
    base_price_max: 350,
    currency: 'XCD',
    post_limit: 12,
    video_limit: 0,
    campaign_limit: 1,
    video_allowed: false,
    automation_allowed: false,
    ads_allowed: false,
    features: ['12 posts/month', 'Basic analytics', 'Content calendar', 'Email support'],
  },
  {
    id: 'growth',
    name: 'growth',
    display_name: 'Growth Accelerator',
    base_price_min: 450,
    base_price_max: 600,
    currency: 'XCD',
    post_limit: 30,
    video_limit: 4,
    campaign_limit: 3,
    video_allowed: true,
    automation_allowed: true,
    ads_allowed: false,
    features: ['30 posts/month', '4 videos/month', 'Advanced analytics', 'Campaign management', 'Priority support'],
  },
  {
    id: 'scale',
    name: 'scale',
    display_name: 'Scale Enterprise',
    base_price_min: 750,
    base_price_max: 1200,
    currency: 'XCD',
    post_limit: 50,
    video_limit: 8,
    campaign_limit: 10,
    video_allowed: true,
    automation_allowed: true,
    ads_allowed: true,
    features: ['50 posts/month', '8 videos/month', 'Ad management', 'Dedicated manager', 'Custom integrations'],
  },
];
