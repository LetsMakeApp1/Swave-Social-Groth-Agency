import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import axios from 'axios';
import { Loader2, UserPlus, Eye, EyeOff, CheckCircle, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export default function JoinTeamPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { logout, isAuthenticated } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [inviteValid, setInviteValid] = useState(false);
  const [inviteData, setInviteData] = useState(null);
  const [error, setError] = useState(null);
  
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  
  const token = searchParams.get('token');

  // If user is logged in, log them out first
  useEffect(() => {
    if (isAuthenticated) {
      logout();
      toast.info('Logged out previous session to accept invitation');
    }
  }, [isAuthenticated, logout]);

  // Verify the invitation token
  useEffect(() => {
    const verifyInvite = async () => {
      if (!token) {
        setError('No invitation token provided');
        setLoading(false);
        return;
      }

      try {
        const response = await axios.get(`${API_URL}/team/invite/verify?token=${token}`);
        if (response.data.valid) {
          setInviteValid(true);
          setInviteData(response.data);
          setName(response.data.name || '');
        } else {
          setError(response.data.message || 'Invalid invitation');
        }
      } catch (err) {
        setError(err.response?.data?.detail || 'Failed to verify invitation');
      } finally {
        setLoading(false);
      }
    };

    verifyInvite();
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    
    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setSubmitting(true);
    try {
      const response = await axios.post(`${API_URL}/team/join`, null, {
        params: {
          token,
          password,
          name: name || undefined
        }
      });

      if (response.data.status === 'joined') {
        // Save the token
        localStorage.setItem('swave_token', response.data.access_token);
        
        // Set axios default header immediately
        axios.defaults.headers.common['Authorization'] = `Bearer ${response.data.access_token}`;
        
        toast.success('Welcome to SWAVE! Your account has been created.');
        
        // Small delay to ensure token is saved before redirect
        setTimeout(() => {
          // Redirect to admin for team members
          window.location.href = '/admin';
        }, 500);
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to join team');
      setSubmitting(false);
    }
  };

  const getRoleLabel = (role) => {
    const roles = {
      admin: 'Administrator',
      content_manager: 'Content Manager',
      account_manager: 'Account Manager',
      viewer: 'Viewer'
    };
    return roles[role] || role;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0B10] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 text-cyan-400 animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Verifying invitation...</p>
        </div>
      </div>
    );
  }

  if (error || !inviteValid) {
    return (
      <div className="min-h-screen bg-[#0A0B10] flex items-center justify-center p-4">
        <div className="bg-[#14151F] rounded-2xl p-8 max-w-md w-full text-center border border-red-500/20">
          <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <XCircle className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">Invalid Invitation</h2>
          <p className="text-gray-400 mb-6">{error || 'This invitation link is invalid or has expired.'}</p>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-3 bg-[#1C1D2A] text-gray-300 rounded-lg font-medium hover:bg-[#252637] transition-colors"
          >
            Go to Homepage
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0B10] flex items-center justify-center p-4">
      <div className="bg-[#14151F] rounded-2xl p-8 max-w-md w-full border border-[#2A2B3A]">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-cyan-500/20 to-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <UserPlus className="w-8 h-8 text-cyan-400" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">Join SWAVE Team</h1>
          <p className="text-gray-400">
            You've been invited to join as <span className="text-cyan-400 font-medium">{getRoleLabel(inviteData?.role)}</span>
          </p>
        </div>

        {/* Invite Info */}
        <div className="bg-[#1C1D2A] rounded-lg p-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold">
              {inviteData?.email?.[0]?.toUpperCase() || 'T'}
            </div>
            <div>
              <p className="text-white font-medium">{inviteData?.email}</p>
              <p className="text-gray-500 text-sm">Invited {inviteData?.invited_at ? new Date(inviteData.invited_at).toLocaleDateString() : 'recently'}</p>
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Your Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              className="w-full px-4 py-3 bg-[#1C1D2A] border border-[#2A2B3A] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500/50 transition-colors"
              data-testid="join-team-name-input"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Create Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password (min 6 characters)"
                className="w-full px-4 py-3 bg-[#1C1D2A] border border-[#2A2B3A] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500/50 transition-colors pr-12"
                required
                data-testid="join-team-password-input"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Confirm Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm your password"
                className="w-full px-4 py-3 bg-[#1C1D2A] border border-[#2A2B3A] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500/50 transition-colors pr-12"
                required
                data-testid="join-team-confirm-password-input"
              />
              {confirmPassword && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  {password === confirmPassword ? (
                    <CheckCircle className="w-5 h-5 text-green-500" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-500" />
                  )}
                </div>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !password || password !== confirmPassword}
            className="w-full py-3 bg-gradient-to-r from-cyan-500 to-purple-500 text-white font-semibold rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            data-testid="join-team-submit-btn"
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Creating Account...
              </>
            ) : (
              <>
                <UserPlus className="w-5 h-5" />
                Join Team
              </>
            )}
          </button>
        </form>

        <p className="text-center text-gray-500 text-sm mt-6">
          By joining, you agree to the SWAVE terms of service and privacy policy.
        </p>
      </div>
    </div>
  );
}
