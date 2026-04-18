// RouteGuard.jsx - State-driven route protection
// Implements the SWAVE navigation rules based on user state
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader2 } from 'lucide-react';

/**
 * Route Guard Logic (from spec):
 * 
 * 1. Public routes: Anyone can access
 * 2. Admin routes (/admin/*): Only role=admin
 * 3. Client routes (/app/*):
 *    - Must be authenticated with role=client
 *    - If onboarding_complete=false → force to /app/onboarding
 *    - If subscription_status in (pending, past_due, suspended) → force to /app/billing
 * 4. Legacy routes (/dashboard): Redirect to new structure
 */

// Loading spinner component
const LoadingScreen = () => (
  <div className="min-h-screen bg-swave-bg flex items-center justify-center">
    <div className="text-center">
      <Loader2 className="w-10 h-10 animate-spin text-swave-primary mx-auto mb-4" />
      <p className="text-swave-text-muted">Loading...</p>
    </div>
  </div>
);

// Public Route Guard - Redirects logged-in users away from public pages
export function PublicOnlyGuard({ children }) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();
  
  if (loading) return <LoadingScreen />;
  
  // If authenticated, redirect based on role
  if (isAuthenticated && user) {
    // Team members (admin, content_manager, etc) go to admin dashboard
    const teamRoles = ['admin', 'content_manager', 'account_manager', 'viewer'];
    if (user.is_admin || user.is_team_member || teamRoles.includes(user.role)) {
      return <Navigate to="/admin" replace />;
    }
    
    // Client team member — always go straight to client dashboard, no onboarding
    if (user.is_client_team_member) {
      return <Navigate to="/app/dashboard" replace />;
    }
    
    // Client - check onboarding status
    if (!user.onboarding_complete) {
      return <Navigate to="/app/onboarding" replace />;
    }
    return <Navigate to="/app/dashboard" replace />;
  }
  
  return children;
}

// Admin Route Guard - Only admins and team members can access
export function AdminGuard({ children }) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();
  
  if (loading) return <LoadingScreen />;
  
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  
  // Allow admin role, is_admin flag, is_team_member flag, or team roles
  const teamRoles = ['admin', 'content_manager', 'account_manager', 'viewer'];
  const isTeamMember = user?.is_team_member || teamRoles.includes(user?.role);
  
  if (!isTeamMember && !user?.is_admin) {
    // Client trying to access admin - redirect to their dashboard
    return <Navigate to="/app/dashboard" replace />;
  }
  
  return children;
}

// Client Route Guard - Enforces onboarding and subscription status
export function ClientGuard({ children, requireOnboarding = true, allowedStatuses = ['active'] }) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();
  
  if (loading) return <LoadingScreen />;
  
  // Not authenticated - redirect to login
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  
  // Admin trying to access client app - redirect to admin
  if (user?.role === 'admin' || user?.is_admin) {
    return <Navigate to="/admin" replace />;
  }
  
  // Client team members always have full dashboard access — bypass onboarding + subscription gates
  if (user?.is_client_team_member) {
    return children;
  }
  
  // Check onboarding status
  // Allow access if:
  // 1. Onboarding is complete, OR
  // 2. Onboarding was skipped by admin (user can access but sees reminder)
  if (requireOnboarding && !user?.onboarding_complete && !user?.onboarding_skipped) {
    // Only allow access to onboarding page
    if (location.pathname !== '/app/onboarding') {
      return <Navigate to="/app/onboarding" replace />;
    }
  }
  
  // Check subscription status (skip for billing and settings pages)
  const subscriptionStatus = user?.subscription_status || 'pending';
  const bypassPaths = ['/app/billing', '/app/settings', '/app/onboarding'];
  
  if (!bypassPaths.includes(location.pathname)) {
    if (['pending', 'past_due', 'suspended'].includes(subscriptionStatus)) {
      return <Navigate to="/app/billing" replace />;
    }
  }
  
  return children;
}

// Onboarding Guard - For the onboarding checklist page
export function OnboardingGuard({ children }) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();
  
  if (loading) return <LoadingScreen />;
  
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  
  // If onboarding is already complete, redirect to dashboard
  if (user?.onboarding_complete) {
    return <Navigate to="/app/dashboard" replace />;
  }
  
  // If onboarding was skipped by admin, user CAN access onboarding page
  // to complete it voluntarily, so we allow them through
  
  return children;
}

// Auth Guard - Simple check for authentication (any role)
export function AuthGuard({ children }) {
  const { loading, isAuthenticated } = useAuth();
  const location = useLocation();
  
  if (loading) return <LoadingScreen />;
  
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  
  return children;
}

// Post-login redirect helper
export function getPostLoginRedirect(user) {
  if (!user) return '/login';
  
  // Admin users and admin team members go to admin dashboard
  const teamRoles = ['admin', 'content_manager', 'account_manager', 'viewer'];
  if (user.role === 'admin' || user.is_admin || user.is_team_member || teamRoles.includes(user.role)) {
    return '/admin';
  }
  
  // Client team members — always go to client dashboard, bypass onboarding + billing gates
  if (user.is_client_team_member) {
    return '/app/dashboard';
  }
  
  // Client users - check onboarding status
  // Allow access if onboarding is complete OR was skipped by admin
  if (!user.onboarding_complete && !user.onboarding_skipped) {
    return '/app/onboarding';
  }
  
  // Check subscription status
  const subscriptionStatus = user.subscription_status || 'pending';
  if (['pending', 'past_due', 'suspended'].includes(subscriptionStatus)) {
    return '/app/billing';
  }
  
  // All good - go to client dashboard
  return '/app/dashboard';
}

export default {
  PublicOnlyGuard,
  AdminGuard,
  ClientGuard,
  OnboardingGuard,
  AuthGuard,
  getPostLoginRedirect
};
