// Client Dashboard Constants and Configurations
import { 
  LayoutDashboard, FileText, BarChart3, CreditCard, MessageSquare,
  Instagram, Facebook, Twitter, Music, Rocket, Briefcase
} from 'lucide-react';

export const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

// Navigation items for the cockpit
// Note: Performance tab removed - insights are now delivered via email after invoice payment
export const navItems = [
  { id: 'hub', icon: Rocket, label: 'Growth Hub', color: 'text-swave-primary' },
  { id: 'cockpit', icon: LayoutDashboard, label: 'Dashboard', color: 'text-[#FF6B6B]' },
  { id: 'services', icon: Briefcase, label: 'My Services', color: 'text-emerald-500' },
  { id: 'content', icon: FileText, label: 'Content Hub', color: 'text-pink-500' },
  { id: 'billing', icon: CreditCard, label: 'Billing', color: 'text-cyan-500' },
  { id: 'support', icon: MessageSquare, label: 'Support', color: 'text-purple-500' },
];

// Tier configurations
export const tierConfig = {
  pending: { name: 'Pending', color: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/30', gradient: 'from-yellow-500 to-amber-500' },
  starter: { name: 'Starter', color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/30', gradient: 'from-blue-500 to-cyan-500' },
  growth: { name: 'Growth', color: 'text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/30', gradient: 'from-purple-500 to-pink-500' },
  scale: { name: 'Scale', color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/30', gradient: 'from-orange-500 to-red-500' }
};

// Platform icons
export const platformConfig = {
  instagram: { icon: Instagram, color: 'text-pink-500', bg: 'bg-pink-500/10' },
  facebook: { icon: Facebook, color: 'text-blue-500', bg: 'bg-blue-500/10' },
  tiktok: { icon: Music, color: 'text-white', bg: 'bg-black' },
  twitter: { icon: Twitter, color: 'text-sky-500', bg: 'bg-sky-500/10' }
};
