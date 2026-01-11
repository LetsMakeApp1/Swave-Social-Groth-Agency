import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  LayoutDashboard, 
  Users, 
  Calendar, 
  BarChart3, 
  Settings,
  LogOut,
  Menu,
  X,
  TrendingUp,
  ArrowUpRight,
  Loader2
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';
const SWAVE_LOGO = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg";

const sidebarItems = [
  { icon: LayoutDashboard, label: 'Dashboard', active: true },
  { icon: Users, label: 'Customers', active: false },
  { icon: Calendar, label: 'Bookings', active: false },
  { icon: BarChart3, label: 'Analytics', active: false },
  { icon: Settings, label: 'Settings', active: false }
];

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user, logout, isAuthenticated, loading: authLoading } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, authLoading, navigate]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchStats();
    }
  }, [isAuthenticated]);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API_URL}/dashboard/stats`);
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-swave-bg flex items-center justify-center">
        <Loader2 className="w-12 h-12 animate-spin text-swave-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-swave-bg flex">
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex flex-col w-64 fixed h-screen bg-swave-surface/50 backdrop-blur-xl border-r border-swave-border">
        <div className="p-6">
          <Link to="/" className="flex items-center gap-3">
            <img src={SWAVE_LOGO} alt="SWAVE" className="h-10 w-10 object-contain" />
            <span className="font-outfit font-bold text-xl text-white">SWAVE</span>
          </Link>
        </div>

        <nav className="flex-1 px-4 py-6">
          <ul className="space-y-2">
            {sidebarItems.map((item, i) => (
              <li key={i}>
                <button
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    item.active 
                      ? 'bg-swave-primary/10 text-swave-primary' 
                      : 'text-swave-text-muted hover:bg-swave-surface hover:text-white'
                  }`}
                  data-testid={`sidebar-${item.label.toLowerCase()}`}
                >
                  <item.icon className="w-5 h-5" strokeWidth={1.5} />
                  <span className="font-medium">{item.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="p-4 border-t border-swave-border">
          <Button
            variant="ghost"
            onClick={handleLogout}
            className="w-full justify-start text-swave-text-muted hover:text-white"
            data-testid="logout-btn"
          >
            <LogOut className="w-5 h-5 mr-3" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="md:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-64 bg-swave-surface border-r border-swave-border">
            <div className="p-6 flex items-center justify-between">
              <Link to="/" className="flex items-center gap-3">
                <img src={SWAVE_LOGO} alt="SWAVE" className="h-8 w-8 object-contain" />
                <span className="font-outfit font-bold text-lg text-white">SWAVE</span>
              </Link>
              <button onClick={() => setSidebarOpen(false)} className="text-swave-text-muted">
                <X className="w-6 h-6" />
              </button>
            </div>
            <nav className="px-4 py-6">
              <ul className="space-y-2">
                {sidebarItems.map((item, i) => (
                  <li key={i}>
                    <button
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                        item.active 
                          ? 'bg-swave-primary/10 text-swave-primary' 
                          : 'text-swave-text-muted hover:bg-swave-surface hover:text-white'
                      }`}
                    >
                      <item.icon className="w-5 h-5" strokeWidth={1.5} />
                      <span className="font-medium">{item.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 md:ml-64">
        {/* Top Bar */}
        <header className="sticky top-0 z-40 bg-swave-bg/70 backdrop-blur-md border-b border-swave-border">
          <div className="px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button 
                className="md:hidden text-swave-text-muted"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu className="w-6 h-6" />
              </button>
              <h1 className="font-outfit text-2xl font-bold" data-testid="dashboard-title">
                Dashboard
              </h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="font-medium">{user?.business_name}</p>
                <p className="text-sm text-swave-text-muted">{user?.email}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-swave-primary/20 flex items-center justify-center">
                <span className="font-semibold text-swave-primary">
                  {user?.business_name?.charAt(0) || 'U'}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Dashboard Content */}
        <div className="p-6 space-y-6">
          {/* Welcome Banner */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-r from-swave-primary/20 to-swave-secondary/20 rounded-2xl p-6 border border-swave-primary/20"
          >
            <h2 className="font-outfit text-2xl font-bold mb-2">
              Welcome back, {user?.business_name}! 👋
            </h2>
            <p className="text-swave-text-muted">
              Here's what's happening with your business today.
            </p>
          </motion.div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-swave-text-muted">
                    Total Leads
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-end justify-between">
                    <p className="font-outfit text-3xl font-bold">
                      {stats?.total_leads || 0}
                    </p>
                    <div className="flex items-center text-swave-success text-sm">
                      <TrendingUp className="w-4 h-4 mr-1" />
                      <span>+12%</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-swave-text-muted">
                    Total Bookings
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-end justify-between">
                    <p className="font-outfit text-3xl font-bold">
                      {stats?.total_bookings || 0}
                    </p>
                    <div className="flex items-center text-swave-success text-sm">
                      <TrendingUp className="w-4 h-4 mr-1" />
                      <span>+8%</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-swave-text-muted">
                    Quiz Completions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-end justify-between">
                    <p className="font-outfit text-3xl font-bold">
                      {stats?.total_quiz_completions || 0}
                    </p>
                    <div className="flex items-center text-swave-success text-sm">
                      <TrendingUp className="w-4 h-4 mr-1" />
                      <span>+15%</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-swave-text-muted">
                    Conversion Rate
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-end justify-between">
                    <p className="font-outfit text-3xl font-bold">
                      {stats?.conversion_rate || 0}%
                    </p>
                    <div className="flex items-center text-swave-secondary text-sm">
                      <ArrowUpRight className="w-4 h-4 mr-1" />
                      <span>Goal: 25%</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Charts / Activity */}
          <div className="grid lg:grid-cols-2 gap-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              <Card className="bg-swave-surface border-swave-border h-full">
                <CardHeader>
                  <CardTitle className="font-outfit">Growth Overview</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-64 flex items-end gap-4 pt-4">
                    {[35, 55, 40, 65, 50, 75, 60].map((h, i) => (
                      <div key={i} className="flex-1 flex flex-col items-center gap-2">
                        <div 
                          className="w-full bg-gradient-to-t from-swave-primary to-swave-secondary rounded-t transition-all hover:opacity-80"
                          style={{ height: `${h}%` }}
                        />
                        <span className="text-xs text-swave-text-muted">
                          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
              <Card className="bg-swave-surface border-swave-border h-full">
                <CardHeader>
                  <CardTitle className="font-outfit">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Button 
                    className="w-full justify-start bg-swave-bg hover:bg-swave-surface-highlight border border-swave-border"
                    onClick={() => navigate('/quiz')}
                  >
                    <Users className="w-5 h-5 mr-3 text-swave-primary" />
                    Send Growth Quiz Link
                  </Button>
                  <Button 
                    className="w-full justify-start bg-swave-bg hover:bg-swave-surface-highlight border border-swave-border"
                  >
                    <Calendar className="w-5 h-5 mr-3 text-swave-secondary" />
                    Schedule Strategy Call
                  </Button>
                  <Button 
                    className="w-full justify-start bg-swave-bg hover:bg-swave-surface-highlight border border-swave-border"
                  >
                    <BarChart3 className="w-5 h-5 mr-3 text-swave-success" />
                    View Full Analytics
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </main>
    </div>
  );
}
