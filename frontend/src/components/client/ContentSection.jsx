// ContentSection.jsx - Content Hub for Client Dashboard
import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock, CheckCircle2, Globe, FileText, Activity, PieChart, Calendar,
  Bell, Zap, ThumbsUp, ThumbsDown, Heart, MessageCircle, Send, Bookmark,
  Play, Image, Eye, Loader2, ChevronRight, List, ArrowUp, ArrowDown, X
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { toast } from 'sonner';
import { ContentCalendar } from './ContentCalendar';
import { platformConfig } from './constants';

// Status configuration for visual styling
const statusConfig = {
  draft: { bg: 'bg-gray-500/10', text: 'text-gray-400', label: 'Draft' },
  pending_review: { bg: 'bg-yellow-500/10', text: 'text-yellow-500', label: 'Pending' },
  approved: { bg: 'bg-green-500/10', text: 'text-green-500', label: 'Approved' },
  scheduled: { bg: 'bg-blue-500/10', text: 'text-blue-500', label: 'Scheduled' },
  published: { bg: 'bg-emerald-500/10', text: 'text-emerald-500', label: 'Published' },
  revision_requested: { bg: 'bg-orange-500/10', text: 'text-orange-500', label: 'Revisions' },
};

const resolveMediaUrl = (value) => {
  const url = typeof value === 'string' ? value : value?.url;
  if (!url) return '';
  if (!url.startsWith('http')) return `${process.env.REACT_APP_BACKEND_URL}${url}`;
  try {
    const parsed = new URL(url);
    if (parsed.pathname.startsWith('/api/uploads/')) {
      return `${process.env.REACT_APP_BACKEND_URL}${parsed.pathname}${parsed.search}`;
    }
  } catch (error) {
    console.warn('Failed to normalize client content media URL', error);
  }
  return url;
};

export default function ContentSection({
  user,
  profile,
  contentPosts,
  pendingApprovals,
  approvedPosts,
  publishedPosts,
  handleApprovePost,
  setPreviewPost,
  loadAllData
}) {
  const [viewMode, setViewMode] = useState('feed');
  const [expandedPost, setExpandedPost] = useState(null);
  const [selectedPostIds, setSelectedPostIds] = useState([]);
  const [bulkApproving, setBulkApproving] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [sendingFeedback, setSendingFeedback] = useState(false);
  const [mediaPreview, setMediaPreview] = useState(null); // For video/image preview modal
  
  // New state for list view filtering & sorting
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest');

  const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';
  
  // Filtered and sorted posts for list view
  const filteredPosts = useMemo(() => {
    let result = [...contentPosts];
    
    // Filter by status
    if (statusFilter !== 'all') {
      result = result.filter(p => p.status === statusFilter);
    }
    
    // Sort by date
    result.sort((a, b) => {
      const dateA = new Date(a.created_at || a.scheduled_date || 0);
      const dateB = new Date(b.created_at || b.scheduled_date || 0);
      return sortOrder === 'newest' ? dateB - dateA : dateA - dateB;
    });
    
    return result;
  }, [contentPosts, statusFilter, sortOrder]);

  const togglePostSelection = (postId) => {
    setSelectedPostIds(prev => 
      prev.includes(postId) 
        ? prev.filter(id => id !== postId)
        : [...prev, postId]
    );
  };

  const toggleSelectAll = () => {
    if (selectedPostIds.length === pendingApprovals.length) {
      setSelectedPostIds([]);
    } else {
      setSelectedPostIds(pendingApprovals.map(p => p.id));
    }
  };

  const handleBulkApprove = async () => {
    if (selectedPostIds.length === 0) return;
    
    setBulkApproving(true);
    let successCount = 0;
    
    for (const postId of selectedPostIds) {
      try {
        await handleApprovePost(postId);
        successCount++;
      } catch (error) {
        console.error(`Failed to approve post ${postId}:`, error);
      }
    }
    
    setBulkApproving(false);
    setSelectedPostIds([]);
    
    if (successCount > 0) {
      toast.success(`${successCount} post${successCount > 1 ? 's' : ''} approved!`);
      loadAllData?.();
    }
  };

  const handleRequestChanges = async () => {
    if (!selectedPost || !feedback.trim()) {
      toast.error('Please enter your feedback');
      return;
    }
    
    setSendingFeedback(true);
    try {
      const token = localStorage.getItem('swave_token');
      const response = await fetch(`${API_URL}/client/content/${selectedPost.id}/feedback`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ feedback: feedback.trim() })
      });
      
      if (response.ok) {
        toast.success('Feedback sent successfully!');
        setSelectedPost(null);
        setFeedback('');
        loadAllData?.();
      } else {
        const errorData = await response.json().catch(() => ({}));
        toast.error(errorData.detail || 'Failed to send feedback', {
          description: response.status === 404 
            ? 'Post not found. It may have been deleted.' 
            : 'Please try again or contact support.'
        });
      }
    } catch (error) {
      console.error('Feedback error:', error);
      toast.error('Failed to send feedback', {
        description: 'Check your internet connection and try again.'
      });
    } finally {
      setSendingFeedback(false);
    }
  };

  const clientAvatar = profile?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.business_name || 'U')}&background=7B61FF&color=fff&size=80`;

  return (
    <div className="space-y-4 sm:space-y-6">
      <Card className="overflow-hidden border-swave-primary/20 bg-gradient-to-r from-swave-primary/10 via-swave-secondary/10 to-transparent" data-testid="content-hub-shell">
        <CardContent className="relative p-4 sm:p-5">
          <div className="absolute inset-0 bg-swave-bg/84" />
          <div className="relative flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <Badge className="bg-pink-500/10 text-pink-400 border border-pink-500/20">Content Hub</Badge>
                <Badge variant="outline" className="border-swave-border/70 text-swave-text-muted">{contentPosts.length} total assets</Badge>
              </div>
              <h2 className="font-outfit text-xl sm:text-2xl font-bold tracking-tight">Review, schedule, and approve content without losing context.</h2>
              <div className="mt-2 flex flex-wrap gap-2 text-xs text-swave-text-muted">
                <span className="rounded-full border border-swave-border/60 bg-swave-surface/70 px-3 py-1">{pendingApprovals.length} pending</span>
                <span className="rounded-full border border-swave-border/60 bg-swave-surface/70 px-3 py-1">{approvedPosts.length} approved</span>
                <span className="rounded-full border border-swave-border/60 bg-swave-surface/70 px-3 py-1">{publishedPosts.length} published</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-swave-border/70 bg-swave-surface/90 p-1">
              <Button
                variant={viewMode === 'feed' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('feed')}
                className={`text-xs sm:text-sm h-8 sm:h-9 px-2.5 sm:px-3 rounded-xl ${viewMode === 'feed' ? 'bg-swave-primary text-white hover:bg-swave-primary-glow' : 'text-swave-text-muted hover:text-white'}`}
                data-testid="view-mode-feed"
              >
                <Activity className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                <span className="hidden sm:inline">Feed</span>
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('list')}
                className={`text-xs sm:text-sm h-8 sm:h-9 px-2.5 sm:px-3 rounded-xl ${viewMode === 'list' ? 'bg-swave-primary text-white hover:bg-swave-primary-glow' : 'text-swave-text-muted hover:text-white'}`}
                data-testid="view-mode-list"
              >
                <List className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                <span className="hidden sm:inline">List</span>
              </Button>
              <Button
                variant={viewMode === 'grid' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('grid')}
                className={`text-xs sm:text-sm h-8 sm:h-9 px-2.5 sm:px-3 rounded-xl ${viewMode === 'grid' ? 'bg-swave-primary text-white hover:bg-swave-primary-glow' : 'text-swave-text-muted hover:text-white'}`}
                data-testid="view-mode-grid"
              >
                <PieChart className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                <span className="hidden sm:inline">Grid</span>
              </Button>
              <Button
                variant={viewMode === 'calendar' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('calendar')}
                className={`text-xs sm:text-sm h-8 sm:h-9 px-2.5 sm:px-3 rounded-xl ${viewMode === 'calendar' ? 'bg-swave-primary text-white hover:bg-swave-primary-glow' : 'text-swave-text-muted hover:text-white'}`}
                data-testid="view-mode-calendar"
              >
                <Calendar className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                <span className="hidden sm:inline">Calendar</span>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Content Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
        {[
          { label: 'Pending', value: pendingApprovals.length, color: 'text-yellow-500', bg: 'bg-yellow-500/10', icon: Clock },
          { label: 'Approved', value: approvedPosts.length, color: 'text-green-500', bg: 'bg-green-500/10', icon: CheckCircle2 },
          { label: 'Published', value: publishedPosts.length, color: 'text-emerald-500', bg: 'bg-emerald-500/10', icon: Globe },
          { label: 'Total', value: contentPosts.length, color: 'text-blue-500', bg: 'bg-blue-500/10', icon: FileText }
        ].map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <Card className="bg-swave-surface border-swave-border hover:border-swave-primary/30 transition-all cursor-pointer">
              <CardContent className="p-3 sm:p-4">
                <div className="flex items-center justify-between mb-1.5 sm:mb-2">
                  <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl ${stat.bg} flex items-center justify-center`}>
                    <stat.icon className={`w-4 h-4 sm:w-5 sm:h-5 ${stat.color}`} />
                  </div>
                </div>
                <p className={`text-xl sm:text-2xl font-bold ${stat.color}`}>{stat.value}</p>
                <p className="text-xs sm:text-sm text-swave-text-muted">{stat.label}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
      
      {/* Pending Approvals Alert with Bulk Actions */}
      {pendingApprovals.length > 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-gradient-to-r from-yellow-500/10 to-orange-500/10 rounded-xl p-3 sm:p-4 border border-yellow-500/20"
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
            <div className="flex items-center gap-2 sm:gap-3 flex-1">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-yellow-500/20 flex items-center justify-center animate-pulse flex-shrink-0">
                <Bell className="w-5 h-5 sm:w-6 sm:h-6 text-yellow-500" />
              </div>
              <div>
                <p className="font-semibold text-yellow-400 text-sm sm:text-base">
                  {pendingApprovals.length} post{pendingApprovals.length > 1 ? 's' : ''} waiting
                </p>
                <p className="text-xs sm:text-sm text-swave-text-muted">
                  Review or bulk approve
                </p>
              </div>
            </div>
            
            {/* Bulk Actions */}
            {pendingApprovals.length > 1 && (
              <div className="flex items-center gap-2 sm:gap-3">
                <button
                  onClick={toggleSelectAll}
                  className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg bg-swave-surface border border-swave-border hover:border-swave-primary/50 transition-colors text-xs sm:text-sm"
                  data-testid="select-all-btn"
                >
                  <div className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded border-2 flex items-center justify-center transition-colors ${
                    selectedPostIds.length === pendingApprovals.length 
                      ? 'bg-swave-primary border-swave-primary' 
                      : 'border-swave-text-muted'
                  }`}>
                    {selectedPostIds.length === pendingApprovals.length && (
                      <CheckCircle2 className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white" />
                    )}
                  </div>
                  <span className="hidden sm:inline">{selectedPostIds.length === pendingApprovals.length ? 'Deselect All' : 'Select All'}</span>
                  <span className="sm:hidden">All</span>
                </button>
                
                <Button
                  onClick={handleBulkApprove}
                  disabled={selectedPostIds.length === 0 || bulkApproving}
                  size="sm"
                  className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white disabled:opacity-50 text-xs sm:text-sm h-8 sm:h-9"
                  data-testid="bulk-approve-btn"
                >
                  {bulkApproving ? (
                    <Loader2 className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2 animate-spin" />
                  ) : (
                    <Zap className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                  )}
                  <span className="hidden sm:inline">Approve {selectedPostIds.length > 0 ? `(${selectedPostIds.length})` : 'Selected'}</span>
                  <span className="sm:hidden">{selectedPostIds.length > 0 ? selectedPostIds.length : '0'}</span>
                </Button>
              </div>
            )}
          </div>
          
          {/* Selection indicator */}
          {selectedPostIds.length > 0 && (
            <div className="mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-yellow-500/20 flex items-center gap-2 text-xs sm:text-sm text-swave-text-muted">
              <CheckCircle2 className="w-3 h-3 sm:w-4 sm:h-4 text-green-500" />
              <span>{selectedPostIds.length} of {pendingApprovals.length} selected</span>
            </div>
          )}
        </motion.div>
      )}

      {/* Calendar View */}
      {viewMode === 'calendar' && (
        <ContentCalendar 
          posts={contentPosts}
          onPostClick={(post) => setPreviewPost(post)}
        />
      )}

      {/* List View - All Posts with Filters */}
      {viewMode === 'list' && (
        <div className="space-y-4">
          {/* Filters & Sort */}
          <div className="flex flex-wrap items-center gap-3 p-3 bg-swave-surface rounded-xl border border-swave-border">
            <div className="flex items-center gap-2">
              <span className="text-xs text-swave-text-muted">Status:</span>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-32 h-8 bg-swave-bg border-swave-border text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Posts</SelectItem>
                  <SelectItem value="draft">Drafts</SelectItem>
                  <SelectItem value="pending_review">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-swave-text-muted">Sort:</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSortOrder(prev => prev === 'newest' ? 'oldest' : 'newest')}
                className="h-8 border-swave-border text-xs gap-1"
              >
                {sortOrder === 'newest' ? <ArrowDown className="w-3 h-3" /> : <ArrowUp className="w-3 h-3" />}
                {sortOrder === 'newest' ? 'Newest First' : 'Oldest First'}
              </Button>
            </div>
            <div className="ml-auto text-xs text-swave-text-muted">
              {filteredPosts.length} post{filteredPosts.length !== 1 ? 's' : ''}
            </div>
          </div>
          
          {/* Posts List */}
          {filteredPosts.length > 0 ? (
            <div className="space-y-2">
              {filteredPosts.map((post) => {
                const platform = platformConfig[post.platform] || platformConfig.instagram;
                const PlatformIcon = platform.icon;
                const status = statusConfig[post.status] || statusConfig.draft;
                const mediaUrl = post.media_urls?.[0];
                const imageUrl = resolveMediaUrl(mediaUrl);
                const isVideo = typeof mediaUrl === 'object' 
                  ? mediaUrl?.is_video 
                  : imageUrl?.match(/\.(mp4|mov|webm)$/i);
                const isPending = post.status === 'pending_review';
                
                return (
                  <Card 
                    key={post.id}
                    className={`bg-swave-surface border-swave-border hover:bg-swave-surface/80 transition-all cursor-pointer border-l-4 ${
                      post.status === 'approved' ? 'border-l-green-500' :
                      post.status === 'pending_review' ? 'border-l-yellow-500' :
                      post.status === 'published' ? 'border-l-emerald-500' :
                      post.status === 'scheduled' ? 'border-l-blue-500' :
                      'border-l-gray-500'
                    }`}
                    onClick={() => setPreviewPost(post)}
                    data-testid={`list-post-${post.id}`}
                  >
                    <CardContent className="p-3 sm:p-4">
                      <div className="flex items-start gap-3">
                        {/* Thumbnail */}
                        {imageUrl ? (
                          <div 
                            className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden bg-swave-bg flex-shrink-0 relative cursor-pointer hover:ring-2 hover:ring-swave-primary transition-all"
                            onClick={(e) => {
                              e.stopPropagation();
                              setMediaPreview({ url: imageUrl, isVideo: !!isVideo });
                            }}
                          >
                            {isVideo ? (
                              <>
                                <video src={imageUrl} className="w-full h-full object-cover" preload="metadata" />
                                <div className="absolute inset-0 flex items-center justify-center bg-black/40 hover:bg-black/20 transition-colors">
                                  <Play className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
                                </div>
                              </>
                            ) : (
                              <img src={imageUrl} alt="" className="w-full h-full object-cover" />
                            )}
                          </div>
                        ) : (
                          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg bg-swave-bg flex items-center justify-center flex-shrink-0">
                            <FileText className="w-6 h-6 text-swave-text-muted" />
                          </div>
                        )}
                        
                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <h4 className="font-semibold text-sm sm:text-base truncate">{post.title || 'Untitled Post'}</h4>
                            <Badge className={`${status.bg} ${status.text} flex-shrink-0 text-[10px] sm:text-xs`}>
                              {status.label}
                            </Badge>
                          </div>
                          <p className="text-xs sm:text-sm text-swave-text-muted line-clamp-2 mb-2">{post.content}</p>
                          <div className="flex items-center gap-3 text-xs text-swave-text-muted">
                            <div className="flex items-center gap-1">
                              <PlatformIcon className={`w-3 h-3 ${platform.color}`} />
                              <span className="capitalize">{post.platform}</span>
                            </div>
                            {post.scheduled_date && (
                              <div className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                <span>{new Date(post.scheduled_date).toLocaleDateString()}</span>
                              </div>
                            )}
                          </div>
                        </div>
                        
                        {/* Quick Actions */}
                        <div className="flex flex-col gap-2 flex-shrink-0">
                          {isPending && (
                            <Button
                              onClick={(e) => { e.stopPropagation(); handleApprovePost(post.id); }}
                              size="sm"
                              className="bg-green-500 hover:bg-green-600 h-8 text-xs"
                            >
                              <CheckCircle2 className="w-3 h-3 mr-1" />
                              Approve
                            </Button>
                          )}
                          <Button
                            onClick={(e) => { e.stopPropagation(); setPreviewPost(post); }}
                            variant="outline"
                            size="sm"
                            className="border-swave-border h-8 text-xs"
                          >
                            <Eye className="w-3 h-3 mr-1" />
                            View
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card className="bg-swave-surface border-swave-border">
              <CardContent className="py-12 text-center">
                <FileText className="w-12 h-12 text-swave-text-muted mx-auto mb-4 opacity-50" />
                <p className="text-swave-text-muted">No posts found with the selected filter</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Feed View */}
      {viewMode === 'feed' && pendingApprovals.length > 0 && (
        <div className="max-w-xl mx-auto space-y-4 sm:space-y-6">
          {pendingApprovals.map((post, index) => {
            const platform = platformConfig[post.platform] || platformConfig.instagram;
            const PlatformIcon = platform.icon;
            const mediaUrl = post.media_urls?.[0];
            const isVideo = mediaUrl && (typeof mediaUrl === 'object' ? mediaUrl.is_video : mediaUrl?.match(/\.(mp4|mov|webm)$/i));
            const imageUrl = typeof mediaUrl === 'string' ? mediaUrl : mediaUrl?.url;
            const isExpanded = expandedPost === post.id;
            const isSelected = selectedPostIds.includes(post.id);
            
            return (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`bg-swave-surface rounded-xl sm:rounded-2xl border overflow-hidden shadow-lg transition-all ${
                  isSelected ? 'border-green-500 ring-2 ring-green-500/30' : 'border-swave-border'
                }`}
                data-testid={`content-post-${post.id}`}
              >
                {/* Post Header */}
                <div className="flex items-center justify-between p-3 sm:p-4 border-b border-swave-border/50">
                  <div className="flex items-center gap-2 sm:gap-3">
                    {pendingApprovals.length > 1 && (
                      <button
                        onClick={() => togglePostSelection(post.id)}
                        className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full border-2 flex items-center justify-center transition-all flex-shrink-0 ${
                          isSelected 
                            ? 'bg-green-500 border-green-500' 
                            : 'border-swave-text-muted hover:border-green-500'
                        }`}
                        data-testid={`select-post-${post.id}`}
                      >
                        {isSelected && <CheckCircle2 className="w-3 h-3 sm:w-4 sm:h-4 text-white" />}
                      </button>
                    )}
                    <div className="relative flex-shrink-0">
                      <img
                        src={clientAvatar}
                        alt={user?.business_name}
                        className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover border-2 border-swave-primary/30"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.business_name || 'U')}&background=7B61FF&color=fff&size=80`;
                        }}
                      />
                      <div className={`absolute -bottom-1 -right-1 w-5 h-5 sm:w-6 sm:h-6 rounded-full ${platform.bg} flex items-center justify-center border-2 border-swave-surface`}>
                        <PlatformIcon className={`w-2.5 h-2.5 sm:w-3 sm:h-3 ${platform.color}`} />
                      </div>
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm sm:text-base truncate">{user?.business_name || 'Your Business'}</p>
                      <div className="flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs text-swave-text-muted">
                        <span className="capitalize">{post.platform}</span>
                        <span>•</span>
                        <span className="truncate">{post.scheduled_date ? `${new Date(post.scheduled_date).toLocaleDateString()}` : 'Ready'}</span>
                      </div>
                    </div>
                  </div>
                  <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30 text-[10px] sm:text-xs px-1.5 sm:px-2">
                    <Clock className="w-2.5 h-2.5 sm:w-3 sm:h-3 mr-0.5 sm:mr-1" />
                    Pending
                  </Badge>
                </div>
                
                {/* Media Preview */}
                {imageUrl && (
                  <div className="relative aspect-square bg-swave-bg cursor-pointer" onClick={() => setPreviewPost(post)}>
                    {isVideo ? (
                      <div className="relative w-full h-full">
                        <video src={imageUrl} className="w-full h-full object-cover" preload="metadata" />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                          <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-white/90 flex items-center justify-center">
                            <Play className="w-6 h-6 sm:w-8 sm:h-8 text-swave-bg ml-1" />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <img src={imageUrl} alt="Post preview" className="w-full h-full object-cover" />
                    )}
                    {post.media_urls?.length > 1 && (
                      <div className="absolute top-2 sm:top-3 right-2 sm:right-3 px-1.5 sm:px-2 py-0.5 sm:py-1 bg-black/60 rounded-full text-[10px] sm:text-xs text-white flex items-center gap-1">
                        <Image className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                        {post.media_urls.length}
                      </div>
                    )}
                  </div>
                )}
                
                {/* Engagement Preview */}
                <div className="px-3 sm:px-4 py-2 sm:py-3 flex items-center gap-3 sm:gap-4 border-b border-swave-border/50">
                  <button className="flex items-center gap-1 text-swave-text-muted hover:text-red-500 transition-colors">
                    <Heart className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>
                  <button className="flex items-center gap-1 text-swave-text-muted hover:text-blue-500 transition-colors">
                    <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>
                  <button className="flex items-center gap-1 text-swave-text-muted hover:text-swave-primary transition-colors">
                    <Send className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>
                  <div className="flex-1" />
                  <button className="text-swave-text-muted hover:text-swave-secondary transition-colors">
                    <Bookmark className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>
                </div>
                
                {/* Caption */}
                <div className="px-3 sm:px-4 py-2 sm:py-3">
                  <p className={`text-xs sm:text-sm leading-relaxed ${!isExpanded && 'line-clamp-3'}`}>
                    <span className="font-semibold mr-1">{user?.business_name?.toLowerCase().replace(/\s/g, '') || 'yourbusiness'}</span>
                    {post.content}
                  </p>
                  {post.content?.length > 150 && (
                    <button 
                      onClick={() => setExpandedPost(isExpanded ? null : post.id)}
                      className="text-swave-text-muted text-xs sm:text-sm hover:text-white mt-1"
                    >
                      {isExpanded ? 'less' : 'more'}
                    </button>
                  )}
                  {post.hashtags && (
                    <p className="text-swave-secondary text-xs sm:text-sm mt-2">{post.hashtags}</p>
                  )}
                  {post.post_type && (
                    <Badge className="mt-2 bg-swave-bg text-swave-text-muted capitalize text-[10px] sm:text-xs">
                      {post.post_type}
                    </Badge>
                  )}
                </div>
                
                {/* Approval Actions */}
                <div className="p-3 sm:p-4 bg-swave-bg/50 border-t border-swave-border/50">
                  <div className="flex gap-2 sm:gap-3">
                    {post.canva_preview_link && (
                      <Button
                        onClick={() => window.open(post.canva_preview_link, '_blank', 'noopener,noreferrer')}
                        variant="outline"
                        size="sm"
                        className="border-swave-border text-xs sm:text-sm h-9 sm:h-10"
                        data-testid={`canva-preview-btn-${post.id}`}
                      >
                        <Eye className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                        <span className="hidden sm:inline">Canva Preview</span>
                        <span className="sm:hidden">Preview</span>
                      </Button>
                    )}
                    <Button
                      onClick={() => handleApprovePost(post.id)}
                      size="sm"
                      className="flex-1 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white shadow-lg shadow-green-500/20 text-xs sm:text-sm h-9 sm:h-10"
                      data-testid={`approve-btn-${post.id}`}
                    >
                      <ThumbsUp className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                      <span className="hidden sm:inline">Approve & Schedule</span>
                      <span className="sm:hidden">Approve</span>
                    </Button>
                    <Button
                      onClick={() => setSelectedPost(post)}
                      variant="outline"
                      size="sm"
                      className="flex-1 border-orange-500/30 text-orange-400 hover:bg-orange-500/10 text-xs sm:text-sm h-9 sm:h-10"
                      data-testid={`changes-btn-${post.id}`}
                    >
                      <ThumbsDown className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                      <span className="hidden sm:inline">Request Changes</span>
                      <span className="sm:hidden">Changes</span>
                    </Button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Grid View */}
      {viewMode === 'grid' && pendingApprovals.length > 0 && (
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader className="p-3 sm:p-6">
            <CardTitle className="font-outfit flex items-center gap-2 text-sm sm:text-base">
              <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-500" />
              Awaiting Approval ({pendingApprovals.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 sm:p-6 pt-0">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-4">
              {pendingApprovals.map((post) => {
                const platform = platformConfig[post.platform] || platformConfig.instagram;
                const PlatformIcon = platform.icon;
                const mediaUrl = post.media_urls?.[0];
                const imageUrl = resolveMediaUrl(mediaUrl);
                const isSelected = selectedPostIds.includes(post.id);
                
                return (
                  <motion.div
                    key={post.id}
                    layout
                    whileHover={{ scale: 1.02 }}
                    className={`bg-swave-bg rounded-lg sm:rounded-xl border overflow-hidden group relative ${
                      isSelected ? 'border-green-500 ring-2 ring-green-500/30' : 'border-swave-border'
                    }`}
                  >
                    {pendingApprovals.length > 1 && (
                      <button
                        onClick={(e) => { e.stopPropagation(); togglePostSelection(post.id); }}
                        className={`absolute top-1.5 sm:top-2 left-1.5 sm:left-2 z-10 w-5 h-5 sm:w-6 sm:h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                          isSelected 
                            ? 'bg-green-500 border-green-500' 
                            : 'bg-black/50 border-white/50 hover:border-green-500'
                        }`}
                      >
                        {isSelected && <CheckCircle2 className="w-3 h-3 sm:w-4 sm:h-4 text-white" />}
                      </button>
                    )}
                    <div 
                      className="aspect-square bg-swave-surface relative overflow-hidden cursor-pointer"
                      onClick={() => setPreviewPost(post)}
                    >
                      {imageUrl ? (
                        <img src={imageUrl} alt="Post preview" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-swave-surface">
                          <FileText className="w-8 h-8 text-swave-text-muted opacity-50" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                      <div className="absolute top-1.5 sm:top-2 right-1.5 sm:right-2">
                        <img
                          src={clientAvatar}
                          alt={user?.business_name}
                          className="w-6 h-6 sm:w-8 sm:h-8 rounded-full border-2 border-white/30"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.business_name || 'U')}&background=7B61FF&color=fff&size=80`;
                          }}
                        />
                      </div>
                    </div>
                    <div className="p-2 sm:p-3">
                      <div className="flex items-center gap-1.5 sm:gap-2 mb-1.5 sm:mb-2">
                        <div className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full ${platform.bg} flex items-center justify-center`}>
                          <PlatformIcon className={`w-2.5 h-2.5 sm:w-3 sm:h-3 ${platform.color}`} />
                        </div>
                        <span className="text-[10px] sm:text-xs font-medium capitalize truncate">{post.platform}</span>
                      </div>
                      <p className="text-[10px] sm:text-xs text-swave-text-muted line-clamp-2 mb-2 sm:mb-3">{post.content}</p>
                      <div className="flex gap-1.5 sm:gap-2">
                        <Button
                          onClick={() => handleApprovePost(post.id)}
                          className="flex-1 bg-green-500 hover:bg-green-600 h-7 sm:h-8 text-[10px] sm:text-xs px-1.5 sm:px-2"
                          size="sm"
                        >
                          <ThumbsUp className="w-2.5 h-2.5 sm:w-3 sm:h-3 mr-0.5 sm:mr-1" />
                          <span className="hidden sm:inline">Approve</span>
                        </Button>
                        <Button
                          onClick={() => setPreviewPost(post)}
                          variant="outline"
                          className="flex-1 border-swave-border h-7 sm:h-8 text-[10px] sm:text-xs px-1.5 sm:px-2"
                          size="sm"
                        >
                          <Eye className="w-2.5 h-2.5 sm:w-3 sm:h-3 mr-0.5 sm:mr-1" />
                          <span className="hidden sm:inline">View</span>
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {viewMode !== 'calendar' && pendingApprovals.length === 0 && (
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="py-8 sm:py-12 text-center">
            <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-3 sm:mb-4">
              <CheckCircle2 className="w-6 h-6 sm:w-8 sm:h-8 text-green-500" />
            </div>
            <h3 className="font-outfit text-base sm:text-lg font-semibold mb-2">All caught up!</h3>
            <p className="text-xs sm:text-sm text-swave-text-muted">No content pending approval</p>
          </CardContent>
        </Card>
      )}

      {/* Request Changes Modal */}
      <AnimatePresence>
        {selectedPost && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setSelectedPost(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-swave-surface rounded-2xl p-6 max-w-md w-full border border-swave-border"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-outfit text-lg font-bold mb-4">Request Changes</h3>
              <p className="text-sm text-swave-text-muted mb-4">
                Let your SWAVE team know what changes you'd like for this post.
              </p>
              <Textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Describe the changes you'd like..."
                className="bg-swave-bg border-swave-border mb-4 min-h-[120px]"
              />
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => setSelectedPost(null)}
                  className="flex-1 border-swave-border"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleRequestChanges}
                  disabled={sendingFeedback || !feedback.trim()}
                  className="flex-1 bg-swave-primary hover:bg-swave-primary/80"
                >
                  {sendingFeedback ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
                  Send Feedback
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Media Preview Modal */}
      <AnimatePresence>
        {mediaPreview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setMediaPreview(null)}
          >
            <button 
              onClick={() => setMediaPreview(null)}
              className="absolute top-4 right-4 text-white hover:text-gray-300 z-10"
            >
              <X className="w-8 h-8" />
            </button>
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="max-w-4xl w-full max-h-[80vh]"
              onClick={(e) => e.stopPropagation()}
            >
              {mediaPreview.isVideo ? (
                <video
                  src={resolveMediaUrl(mediaPreview.url)}
                  controls
                  autoPlay
                  className="w-full h-full max-h-[70vh] rounded-xl"
                  style={{ objectFit: 'contain' }}
                >
                  Your browser does not support video playback.
                </video>
              ) : (
                <img 
                  src={resolveMediaUrl(mediaPreview.url)} 
                  alt="Preview" 
                  className="w-full h-full max-h-[70vh] rounded-xl object-contain"
                />
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
