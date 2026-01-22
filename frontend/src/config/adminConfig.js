import { 
  LayoutDashboard, Users, FileText, MessageCircle, Settings, CreditCard, 
  BarChart3, DollarSign, Star, CheckCircle2, UserCheck, Search,
  Instagram, Facebook, PlayCircle, Globe, Hash, Eye, Image, Video, MessageSquare
} from 'lucide-react';

// Navigation Structure - All 10 Sections
export const sidebarItems = [
  { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard', color: 'text-swave-secondary' },
  { id: 'clients', icon: Users, label: 'Clients', color: 'text-swave-primary' },
  { id: 'content', icon: FileText, label: 'Content', color: 'text-pink-500' },
  { id: 'approvals', icon: CheckCircle2, label: 'Approvals', color: 'text-yellow-500' },
  { id: 'communications', icon: MessageCircle, label: 'Communications', color: 'text-green-500' },
  { id: 'reviews', icon: Star, label: 'Reviews', color: 'text-amber-500' },
  { id: 'social-listening', icon: Search, label: 'Social Listening', color: 'text-purple-500' },
  { id: 'analytics', icon: BarChart3, label: 'Analytics', color: 'text-green-500' },
  { id: 'revenue', icon: DollarSign, label: 'Revenue', color: 'text-emerald-500' },
  { id: 'invoices', icon: CreditCard, label: 'Invoices & Payments', color: 'text-cyan-500' },
  { id: 'team', icon: UserCheck, label: 'Team', color: 'text-indigo-500' },
  { id: 'settings', icon: Settings, label: 'Settings', color: 'text-gray-400' },
];

// Status Configuration
export const statusConfig = {
  // Client statuses
  onboarding: { bg: 'bg-yellow-500/10', text: 'text-yellow-500', label: 'Onboarding', dot: 'bg-yellow-500' },
  building: { bg: 'bg-blue-500/10', text: 'text-blue-500', label: 'Building', dot: 'bg-blue-500' },
  live: { bg: 'bg-green-500/10', text: 'text-green-500', label: 'Live', dot: 'bg-green-500' },
  new: { bg: 'bg-gray-500/10', text: 'text-gray-400', label: 'New', dot: 'bg-gray-400' },
  // Content statuses
  draft: { bg: 'bg-gray-500/10', text: 'text-gray-400', label: 'Draft', dot: 'bg-gray-400' },
  pending_review: { bg: 'bg-yellow-500/10', text: 'text-yellow-500', label: 'Pending Review', dot: 'bg-yellow-500' },
  approved: { bg: 'bg-green-500/10', text: 'text-green-500', label: 'Approved', dot: 'bg-green-500' },
  scheduled: { bg: 'bg-blue-500/10', text: 'text-blue-500', label: 'Scheduled', dot: 'bg-blue-500' },
  published: { bg: 'bg-emerald-500/10', text: 'text-emerald-500', label: 'Published', dot: 'bg-emerald-500' },
  failed: { bg: 'bg-red-500/10', text: 'text-red-500', label: 'Failed', dot: 'bg-red-500' },
  // Message statuses
  open: { bg: 'bg-yellow-500/10', text: 'text-yellow-500', label: 'Open', dot: 'bg-yellow-500' },
  replied: { bg: 'bg-green-500/10', text: 'text-green-500', label: 'Replied', dot: 'bg-green-500' },
  // Payment statuses
  paid: { bg: 'bg-green-500/10', text: 'text-green-500', label: 'Paid', dot: 'bg-green-500' },
  pending: { bg: 'bg-yellow-500/10', text: 'text-yellow-500', label: 'Pending', dot: 'bg-yellow-500' },
  overdue: { bg: 'bg-red-500/10', text: 'text-red-500', label: 'Overdue', dot: 'bg-red-500' },
};

// Tier Configuration
export const tierConfig = {
  starter: { label: 'Starter', color: 'text-blue-400', bg: 'bg-blue-500/10', posts: '8-12/mo' },
  growth: { label: 'Growth', color: 'text-swave-primary', bg: 'bg-swave-primary/10', posts: '15-30/mo' },
  scale: { label: 'Scale', color: 'text-swave-secondary', bg: 'bg-swave-secondary/10', posts: '30+/mo' },
};

// Platform icons
export const platformIcons = {
  instagram: { icon: Instagram, color: 'text-pink-500', bg: 'bg-pink-500/10', label: 'Instagram' },
  facebook: { icon: Facebook, color: 'text-blue-500', bg: 'bg-blue-500/10', label: 'Facebook' },
  tiktok: { icon: PlayCircle, color: 'text-white', bg: 'bg-black', label: 'TikTok' },
  linkedin: { icon: Globe, color: 'text-blue-600', bg: 'bg-blue-600/10', label: 'LinkedIn' },
  twitter: { icon: Hash, color: 'text-sky-500', bg: 'bg-sky-500/10', label: 'X (Twitter)' },
  snapchat: { icon: Eye, color: 'text-yellow-400', bg: 'bg-yellow-400/10', label: 'Snapchat' },
  pinterest: { icon: Image, color: 'text-red-500', bg: 'bg-red-500/10', label: 'Pinterest' },
  twitch: { icon: Video, color: 'text-purple-500', bg: 'bg-purple-500/10', label: 'Twitch' },
  threads: { icon: MessageSquare, color: 'text-white', bg: 'bg-gray-800', label: 'Threads' },
};

// Logo URL
export const SWAVE_LOGO = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg";
