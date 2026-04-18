import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

// Session refresh interval (check every 5 minutes)
const SESSION_CHECK_INTERVAL = 5 * 60 * 1000;
// Refresh token if less than 4 hours remaining
const REFRESH_THRESHOLD_HOURS = 4;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('swave_token'));
  const [loading, setLoading] = useState(true);
  const [sessionStatus, setSessionStatus] = useState(null);
  
  const refreshTimerRef = useRef(null);
  const lastActivityRef = useRef(Date.now());

  // Track user activity
  const updateActivity = useCallback(() => {
    lastActivityRef.current = Date.now();
  }, []);

  // Refresh token function
  const refreshToken = useCallback(async () => {
    if (!token) return false;
    
    try {
      const response = await axios.post(
        `${API_URL}/auth/refresh-token`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      const { access_token, refreshed, expires_in_hours } = response.data;
      
      if (access_token) {
        localStorage.setItem('swave_token', access_token);
        setToken(access_token);
        axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
        
        setSessionStatus({
          valid: true,
          hoursRemaining: expires_in_hours,
          refreshed
        });
        
        return true;
      }
    } catch (error) {
      console.error('Token refresh failed:', error);
      
      // If refresh fails due to expired token, logout
      if (error.response?.status === 401) {
        logout();
      }
    }
    return false;
  }, [token]);

  // Check session status
  const checkSession = useCallback(async () => {
    if (!token) return;
    
    try {
      const response = await axios.get(`${API_URL}/auth/session-status`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const { valid, hours_remaining, needs_refresh } = response.data;
      
      setSessionStatus({
        valid,
        hoursRemaining: hours_remaining,
        needsRefresh: needs_refresh
      });
      
      // If session needs refresh and user has been active, refresh it
      if (needs_refresh && valid) {
        const timeSinceActivity = Date.now() - lastActivityRef.current;
        // Only refresh if user was active in the last 30 minutes
        if (timeSinceActivity < 30 * 60 * 1000) {
          await refreshToken();
        }
      }
      
      // If session is invalid, logout
      if (!valid) {
        logout();
      }
    } catch (error) {
      console.error('Session check failed:', error);
    }
  }, [token, refreshToken]);

  // Setup activity listeners and session check interval
  useEffect(() => {
    if (token) {
      // Add activity listeners
      const activityEvents = ['mousedown', 'keydown', 'scroll', 'touchstart'];
      activityEvents.forEach(event => {
        document.addEventListener(event, updateActivity, { passive: true });
      });
      
      // Start session check interval
      refreshTimerRef.current = setInterval(checkSession, SESSION_CHECK_INTERVAL);
      
      // Initial session check
      checkSession();
      
      return () => {
        activityEvents.forEach(event => {
          document.removeEventListener(event, updateActivity);
        });
        if (refreshTimerRef.current) {
          clearInterval(refreshTimerRef.current);
        }
      };
    }
  }, [token, checkSession, updateActivity]);

  // Handle visibility change (tab switch back)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && token) {
        // Check session when tab becomes visible again
        checkSession();
        updateActivity();
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [token, checkSession, updateActivity]);

  const fetchUser = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/auth/me`);
      setUser(response.data);
    } catch (error) {
      console.error('Failed to fetch user:', error);
      // Only logout on 401, not on network errors
      if (error.response?.status === 401) {
        logout();
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchUser();
    } else {
      setLoading(false);
    }
  }, [token, fetchUser]);

  const login = async (email, password) => {
    const response = await axios.post(`${API_URL}/auth/login`, { email, password });
    const { access_token, user: userData } = response.data;
    localStorage.setItem('swave_token', access_token);
    setToken(access_token);
    setUser(userData);
    axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
    updateActivity();
    return userData;
  };

  const register = async (email, password, businessName, phone, assessmentId = null, recommendedTier = null, requiresStrategyCall = false) => {
    const response = await axios.post(`${API_URL}/auth/register`, {
      email,
      password,
      business_name: businessName,
      phone,
      assessment_id: assessmentId,
      recommended_tier: recommendedTier,
      requires_strategy_call: requiresStrategyCall
    });
    const { access_token, user: userData } = response.data;
    localStorage.setItem('swave_token', access_token);
    setToken(access_token);
    setUser(userData);
    axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
    updateActivity();
    return userData;
  };

  const logout = () => {
    localStorage.removeItem('swave_token');
    setToken(null);
    setUser(null);
    setSessionStatus(null);
    delete axios.defaults.headers.common['Authorization'];
    if (refreshTimerRef.current) {
      clearInterval(refreshTimerRef.current);
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      token, 
      loading, 
      login, 
      register, 
      logout, 
      isAuthenticated: !!user,
      sessionStatus,
      refreshToken,
      checkSession,
      refreshUser: fetchUser
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
