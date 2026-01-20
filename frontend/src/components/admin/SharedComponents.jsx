import { motion } from 'framer-motion';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { Card, CardContent } from '../ui/card';

// Soft Hexagon Icon Container
export const HexIcon = ({ icon: Icon, size = 'md', variant = 'primary', className = '', glow = false }) => {
  const sizes = {
    sm: 'w-10 h-10',
    md: 'w-14 h-14',
    lg: 'w-20 h-20',
  };
  
  const variants = {
    primary: 'bg-gradient-to-br from-swave-primary/20 to-swave-primary-blue/20',
    cta: 'bg-gradient-to-br from-swave-cta/20 to-swave-cta-pink/20',
    secondary: 'bg-gradient-to-br from-swave-secondary/20 to-swave-secondary-purple/20',
    success: 'bg-gradient-to-br from-swave-success/20 to-swave-success/10',
  };
  
  const iconColors = {
    primary: 'text-swave-primary',
    cta: 'text-swave-cta',
    secondary: 'text-swave-secondary',
    success: 'text-swave-success',
  };
  
  return (
    <div className={`hex-soft ${sizes[size]} ${variants[variant]} flex items-center justify-center transition-all duration-300 hover:scale-110 ${glow ? 'glow-purple' : ''} ${className}`}>
      <Icon className={`${size === 'sm' ? 'w-4 h-4' : size === 'md' ? 'w-6 h-6' : 'w-8 h-8'} ${iconColors[variant]}`} />
    </div>
  );
};

// Glass Card Component
export const GlassCard = ({ children, className = '', hover = true, gradient = false }) => (
  <div className={`glass-card ${hover ? 'hover:border-swave-primary/30' : ''} ${gradient ? 'card-gradient-border' : ''} ${className}`}>
    {children}
  </div>
);

// Stat Card with Large Number
export const StatCard = ({ label, value, change, icon: Icon, trend = 'up', variant = 'primary' }) => {
  const variants = {
    primary: { gradient: 'from-swave-primary/10 to-swave-primary-blue/5', border: 'border-swave-primary/20', icon: 'text-swave-primary' },
    cta: { gradient: 'from-swave-cta/10 to-swave-cta-pink/5', border: 'border-swave-cta/20', icon: 'text-swave-cta' },
    secondary: { gradient: 'from-swave-secondary/10 to-swave-secondary-purple/5', border: 'border-swave-secondary/20', icon: 'text-swave-secondary' },
    success: { gradient: 'from-swave-success/10 to-swave-success/5', border: 'border-swave-success/20', icon: 'text-swave-success' },
  };
  
  const v = variants[variant];
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <Card className={`bg-gradient-to-br ${v.gradient} border ${v.border} hover:shadow-glow-purple transition-all duration-300 group overflow-hidden`}>
        <CardContent className="p-6 relative">
          <div className="absolute top-4 right-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <Icon className="w-16 h-16" />
          </div>
          <p className="text-xs uppercase tracking-widest text-swave-text-muted mb-2">{label}</p>
          <p className="stat-number-gradient text-4xl font-bold mb-2">{value}</p>
          {change && (
            <div className={`flex items-center gap-1 text-sm ${trend === 'up' ? 'text-swave-success' : 'text-swave-error'}`}>
              {trend === 'up' ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
              {change}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
};

// Animation variants for framer-motion
export const defaultAnimateProps = {
  ease: "easeInOut",
  duration: 0.3
};
